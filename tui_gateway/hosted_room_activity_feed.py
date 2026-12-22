"""Live member activity for the connections watching a hosted room (fork).

A room member's turn runs on a hidden ``room_plumbing`` session with no client transport: upstream
projects its tool / reasoning / streamed-text frames to the ``on_room_member_activity`` plugin hook and
writes nothing to the durable room log (deltas would exhaust a room's byte budget). The Desktop's room
view is built from exactly those frames — each member's activity, drawn by the chat's own renderer under
its typing row and then under its reply, and the per-member usage chips — so a connection can WATCH a
room: every projected frame of that room, plus the frames listed in ``EXTRA_KIND_BY_FRAME_TYPE``, is
re-emitted to the watching transports as one ``room.activity`` event stamped with the room coordinates.
Watches die with their transport; nothing is persisted to disk, while a bounded in-memory buffer of the
currently in-flight turn is replayed once when a transport starts watching mid-turn and cleared as soon
as the turn ends.
"""

from __future__ import annotations

import logging
import threading
import time
import weakref
from collections.abc import Mapping
from typing import Any

from tui_gateway.hosted_room_member_activity import KIND_BY_FRAME_TYPE, KIND_BY_REQUEST_METHOD

logger = logging.getLogger(__name__)

EVENT_TYPE = "room.activity"
#: Beyond upstream's activity projection: the frames the usage chips are fed from, a whole reasoning
#: block, and a running tool's live progress line (the chat draws both on the member's activity too).
EXTRA_KIND_BY_FRAME_TYPE: Mapping[str, str] = {
    "message.complete": "turn.complete", "session.usage": "session.usage",
    "reasoning.available": "reasoning.available", "tool.progress": "tool.progress"}
_COORDINATE_FIELDS = ("room_id", "thread_id", "member_id", "turn_id", "task_id", "execution_generation")
_REPLAYABLE_KINDS = frozenset({
    "reasoning.delta", "reasoning.available", "message.interim", "message.delta",
    "tool.started", "tool.progress", "tool.completed"})
_MAX_ACTIVE_TURNS = 256
_MAX_FRAMES_PER_TURN = 128
_MAX_REASONING_CHARS = 32_768
_ACTIVE_TURN_TTL_SECONDS = 1800.0

_lock = threading.Lock()
_watches: weakref.WeakKeyDictionary[Any, set[str]] = weakref.WeakKeyDictionary()
# Active hosted-room coordinates for canonical ``bot_room`` sessions (``SessionAuthority``).
_canonical_sessions: dict[str, dict[str, Any]] = {}
# Bounded in-flight activity frames per (room_id, member_id) for mid-turn watch replay.
_active_turns: dict[tuple[str, str], dict[str, Any]] = {}


def _build_activity_event(
    coordinates: Mapping[str, Any], *, kind: str, sid: str, seq: Any, payload: Any
) -> dict[str, Any]:
    body = {**{field: coordinates.get(field) for field in _COORDINATE_FIELDS},
            "kind": kind, "seq": seq, "session_id": sid,
            "payload": dict(payload) if isinstance(payload, Mapping) else {}}
    return {"jsonrpc": "2.0", "method": "event", "params": {"type": "room.activity", "session_id": sid, "payload": body}}


def _copy_event(event: Mapping[str, Any]) -> dict[str, Any]:
    params = event["params"]
    body = params["payload"]
    inner = body["payload"]
    return {
        "jsonrpc": "2.0",
        "method": "event",
        "params": {
            "type": params["type"],
            "session_id": params["session_id"],
            "payload": {**body, "payload": dict(inner) if isinstance(inner, Mapping) else {}},
        },
    }


def _purge_expired_active_turns_locked(now: float) -> None:
    cutoff = now - _ACTIVE_TURN_TTL_SECONDS
    stale = [key for key, entry in _active_turns.items() if entry["updated_at"] < cutoff]
    for key in stale:
        _active_turns.pop(key, None)


def _ensure_active_turn_locked(
    key: tuple[str, str], coordinates: Mapping[str, Any], sid: str, now: float
) -> dict[str, Any]:
    turn_id = coordinates.get("turn_id")
    entry = _active_turns.get(key)
    same_turn = (
        entry is not None
        and entry["session_id"] == sid
        and (turn_id is None or entry["turn_id"] in (None, turn_id))
    )
    if not same_turn:
        _purge_expired_active_turns_locked(now)
        if len(_active_turns) >= _MAX_ACTIVE_TURNS:
            oldest = min(_active_turns, key=lambda k: _active_turns[k]["updated_at"])
            _active_turns.pop(oldest, None)
        entry = {"room_id": key[0], "member_id": key[1], "session_id": sid,
                 "turn_id": turn_id, "updated_at": now, "frames": []}
        _active_turns[key] = entry
        return entry
    entry["updated_at"] = now
    if turn_id is not None and entry["turn_id"] is None:
        entry["turn_id"] = turn_id
    return entry


def _append_reasoning_delta_locked(
    frames: list[dict[str, Any]], *, seq: Any, payload: Any, event: dict[str, Any]
) -> None:
    delta = payload.get("text") if isinstance(payload, Mapping) else None
    if not isinstance(delta, str) or not delta:
        return
    if frames and frames[-1]["params"]["payload"]["kind"] == "reasoning.delta":
        last_body = frames[-1]["params"]["payload"]
        cur = str(last_body["payload"].get("text") or "")
        if len(cur) < _MAX_REASONING_CHARS:
            last_body["payload"]["text"] = (cur + delta)[:_MAX_REASONING_CHARS]
        last_body["seq"] = seq
        return
    if len(frames) < _MAX_FRAMES_PER_TURN:
        copied = _copy_event(event)
        copied["params"]["payload"]["payload"]["text"] = delta[:_MAX_REASONING_CHARS]
        frames.append(copied)


def _append_tool_or_other_locked(
    frames: list[dict[str, Any]], *, kind: str, payload: Any, event: dict[str, Any]
) -> None:
    tool_id = payload.get("tool_id") if isinstance(payload, Mapping) else None
    if kind == "tool.progress" and isinstance(tool_id, str) and tool_id:
        for idx, existing in enumerate(frames):
            eb = existing["params"]["payload"]
            if eb["kind"] == "tool.progress" and eb["payload"].get("tool_id") == tool_id:
                frames[idx] = _copy_event(event)
                return
    elif kind == "tool.completed" and isinstance(tool_id, str) and tool_id:
        frames[:] = [
            existing for existing in frames
            if not (existing["params"]["payload"]["kind"] == "tool.progress"
                    and existing["params"]["payload"]["payload"].get("tool_id") == tool_id)
        ]
    if len(frames) < _MAX_FRAMES_PER_TURN:
        frames.append(_copy_event(event))


def _record_active_frame_locked(
    coordinates: Mapping[str, Any], *, kind: str, sid: str, seq: Any, payload: Any, event: dict[str, Any]
) -> None:
    room_id = str(coordinates.get("room_id") or "")
    member_id = str(coordinates.get("member_id") or "")
    if not room_id or not member_id:
        return
    key = (room_id, member_id)
    if kind == "turn.complete":
        _active_turns.pop(key, None)
        return
    if kind not in _REPLAYABLE_KINDS:
        return

    frames: list[dict[str, Any]] = _ensure_active_turn_locked(key, coordinates, sid, time.monotonic())["frames"]
    if kind == "reasoning.delta":
        _append_reasoning_delta_locked(frames, seq=seq, payload=payload, event=event)
        return
    if kind == "message.delta":
        if frames and frames[-1]["params"]["payload"]["kind"] == "message.delta":
            frames[-1]["params"]["payload"]["seq"] = seq
            return
        if len(frames) < _MAX_FRAMES_PER_TURN:
            frames.append(_build_activity_event(coordinates, kind=kind, sid=sid, seq=seq, payload={}))
        return
    _append_tool_or_other_locked(frames, kind=kind, payload=payload, event=event)


def _snapshot_active_room_frames_locked(room_id: str) -> list[dict[str, Any]]:
    _purge_expired_active_turns_locked(time.monotonic())
    replayed: list[dict[str, Any]] = []
    for entry in _active_turns.values():
        if entry["room_id"] == room_id:
            replayed.extend(_copy_event(frame) for frame in entry["frames"])
    return replayed


def watch(transport: Any, room_id: str, *, on: bool = True) -> bool:
    """Start (or stop) forwarding ``room_id``'s member activity to ``transport``; returns the new state."""
    room = str(room_id or "")
    if transport is None or not room:
        return False
    replay: list[dict[str, Any]] = []
    with _lock:
        rooms = _watches.get(transport)
        if on:
            already = rooms is not None and room in rooms
            if rooms is None:
                rooms = _watches[transport] = set()
            rooms.add(room)
            if not already:
                replay = _snapshot_active_room_frames_locked(room)
        else:
            if rooms is not None:
                rooms.discard(room)
                if not rooms:
                    _watches.pop(transport, None)
            return False
    for event in replay:
        try:
            ok = bool(transport.write(event))
        except Exception:
            logger.debug("room activity watcher replay failed", exc_info=True)
            ok = False
        if not ok:
            with _lock:
                _watches.pop(transport, None)
            return False
    return True


def unwatch_transport(transport: Any) -> None:
    """Drop every room watch held by a closing transport."""
    if transport is None:
        return
    with _lock:
        try:
            _watches.pop(transport, None)
        except TypeError:
            pass


def bind_canonical_session(
    session_id: str,
    coordinates: Mapping[str, Any] | None,
    *,
    expected_task_id: str | None = None,
    expected_execution_generation: int | None = None,
) -> None:
    """Associate a canonical ``bot_room`` session with its active room-task coordinates (None clears).

    When clearing (``coordinates is None``), optional ``expected_task_id`` and
    ``expected_execution_generation`` fence the unbind so scanning older terminal rows
    cannot clear a newer running turn's binding or replay buffer.
    """
    sid = str(session_id or "")
    if not sid:
        return
    with _lock:
        if coordinates is None:
            current = _canonical_sessions.get(sid)
            if current is None:
                return
            if expected_task_id is not None and current.get("task_id") != expected_task_id:
                return
            if (expected_execution_generation is not None
                    and current.get("execution_generation") != expected_execution_generation):
                return
            previous = _canonical_sessions.pop(sid, None)
            if previous is not None:
                key = (str(previous.get("room_id") or ""), str(previous.get("member_id") or ""))
                existing = _active_turns.get(key)
                prev_turn = previous.get("turn_id")
                if (existing is not None
                        and existing.get("session_id") == sid
                        and (prev_turn is None or existing.get("turn_id") in (None, prev_turn))):
                    _active_turns.pop(key, None)
        else:
            _canonical_sessions[sid] = {field: coordinates.get(field) for field in _COORDINATE_FIELDS}


def watched_rooms(transport: Any) -> frozenset[str]:
    if transport is None:
        return frozenset()
    with _lock:
        return frozenset(_watches.get(transport) or ())


def watcher_count(room_id: str) -> int:
    with _lock:
        return sum(1 for rooms in _watches.values() if room_id in rooms)


def _emit_room_activity(coordinates: Mapping[str, Any], *, kind: str, sid: str, seq: Any, payload: Any) -> int:
    room_id = str(coordinates.get("room_id") or "")
    if not room_id:
        return 0
    event = _build_activity_event(coordinates, kind=kind, sid=sid, seq=seq, payload=payload)
    with _lock:
        _record_active_frame_locked(coordinates, kind=kind, sid=sid, seq=seq, payload=payload, event=event)
        targets = [transport for transport, rooms in list(_watches.items()) if room_id in rooms]
    if not targets:
        return 0
    delivered = 0
    for transport in targets:
        try:
            ok = bool(transport.write(event))
        except Exception:
            logger.debug("room activity watcher write failed", exc_info=True)
            ok = False
        if ok:
            delivered += 1
        else:
            with _lock:
                _watches.pop(transport, None)
    return delivered


def _classify(frame: Mapping[str, Any]) -> tuple[str | None, Any]:
    params = frame.get("params")
    if not isinstance(params, Mapping):
        return None, None
    if frame.get("method") == "event":
        frame_type = str(params.get("type") or "")
        return KIND_BY_FRAME_TYPE.get(frame_type) or EXTRA_KIND_BY_FRAME_TYPE.get(frame_type), params.get("payload")
    if "id" in frame:
        return (KIND_BY_REQUEST_METHOD.get(str(frame.get("method") or "")),
                {k: v for k, v in params.items() if k != "session_id"})
    return None, None


def forward(frame: Mapping[str, Any], sessions: Mapping[str, Mapping[str, Any]]) -> int:
    """Re-emit ``frame`` to the watchers of the room its session is running a turn for; returns how
    many transports took it. Cheap for ordinary sessions (one dict lookup on ``sessions``)."""
    params = frame.get("params")
    if not isinstance(params, Mapping):
        return 0
    sid = str(params.get("session_id") or "")
    session = sessions.get(sid)
    hosted = session.get("_hosted_room_task") if isinstance(session, Mapping) else None
    if not isinstance(hosted, Mapping):
        return 0
    kind, payload = _classify(frame)
    if kind is None:
        return 0
    return _emit_room_activity(hosted, kind=kind, sid=sid, seq=params.get("seq"), payload=payload)


def forward_canonical(session_id: str, event_type: str, payload: Any, *, seq: Any = None) -> int:
    """Re-emit a canonical ``SessionAuthority`` execution frame to watchers of its hosted room."""
    sid = str(session_id or "")
    if not sid:
        return 0
    with _lock:
        coordinates = _canonical_sessions.get(sid)
    if coordinates is None:
        return 0
    kind = KIND_BY_FRAME_TYPE.get(str(event_type or "")) or EXTRA_KIND_BY_FRAME_TYPE.get(str(event_type or ""))
    if kind is None:
        return 0
    return _emit_room_activity(coordinates, kind=kind, sid=sid, seq=seq, payload=payload)
