"""Live member activity for the connections watching a hosted room (fork).

A room member's turn runs on a hidden ``room_plumbing`` session with no client transport: upstream
projects its tool / reasoning / streamed-text frames to the ``on_room_member_activity`` plugin hook and
writes nothing to the durable room log (deltas would exhaust a room's byte budget). The Desktop's room
view is built from exactly those frames — each member's activity, drawn by the chat's own renderer under
its typing row and then under its reply, and the per-member usage chips — so a connection can WATCH a
room: every projected frame of that room, plus the frames listed in ``EXTRA_KIND_BY_FRAME_TYPE``, is
re-emitted to the watching transports as one ``room.activity`` event stamped with the room coordinates.
Watches die with their transport; nothing is persisted or replayed.
"""

from __future__ import annotations

import logging
import threading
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

_lock = threading.Lock()
_watches: weakref.WeakKeyDictionary[Any, set[str]] = weakref.WeakKeyDictionary()
# Active hosted-room coordinates for canonical ``bot_room`` sessions (``SessionAuthority``).
_canonical_sessions: dict[str, dict[str, Any]] = {}


def watch(transport: Any, room_id: str, *, on: bool = True) -> bool:
    """Start (or stop) forwarding ``room_id``'s member activity to ``transport``; returns the new state."""
    room = str(room_id or "")
    if transport is None or not room:
        return False
    with _lock:
        rooms = _watches.get(transport)
        if on:
            if rooms is None:
                rooms = _watches[transport] = set()
            rooms.add(room)
            return True
        if rooms is not None:
            rooms.discard(room)
            if not rooms:
                _watches.pop(transport, None)
        return False


def unwatch_transport(transport: Any) -> None:
    """Drop every room watch held by a closing transport."""
    if transport is None:
        return
    with _lock:
        try:
            _watches.pop(transport, None)
        except TypeError:
            pass


def bind_canonical_session(session_id: str, coordinates: Mapping[str, Any] | None) -> None:
    """Associate a canonical ``bot_room`` session with its active room-task coordinates (None clears)."""
    sid = str(session_id or "")
    if not sid:
        return
    with _lock:
        if coordinates is None:
            _canonical_sessions.pop(sid, None)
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
    with _lock:
        targets = [transport for transport, rooms in list(_watches.items()) if room_id in rooms]
    if not targets:
        return 0
    body = {**{field: coordinates.get(field) for field in _COORDINATE_FIELDS},
            "kind": kind, "seq": seq, "session_id": sid,
            "payload": dict(payload) if isinstance(payload, Mapping) else {}}
    event = {"jsonrpc": "2.0", "method": "event", "params": {"type": "room.activity", "session_id": sid, "payload": body}}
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
    many transports took it. Cheap when nobody watches (one locked emptiness check)."""
    with _lock:
        if not _watches:
            return 0
    kind, payload = _classify(frame)
    if kind is None:
        return 0
    params = frame["params"]
    sid = str(params.get("session_id") or "")
    session = sessions.get(sid)
    hosted = session.get("_hosted_room_task") if isinstance(session, Mapping) else None
    if not isinstance(hosted, Mapping):
        return 0
    return _emit_room_activity(hosted, kind=kind, sid=sid, seq=params.get("seq"), payload=payload)


def forward_canonical(session_id: str, event_type: str, payload: Any, *, seq: Any = None) -> int:
    """Re-emit a canonical ``SessionAuthority`` execution frame to watchers of its hosted room."""
    with _lock:
        if not _watches:
            return 0
        coordinates = _canonical_sessions.get(str(session_id or ""))
    if coordinates is None:
        return 0
    kind = KIND_BY_FRAME_TYPE.get(str(event_type or "")) or EXTRA_KIND_BY_FRAME_TYPE.get(str(event_type or ""))
    if kind is None:
        return 0
    return _emit_room_activity(coordinates, kind=kind, sid=str(session_id), seq=seq, payload=payload)
