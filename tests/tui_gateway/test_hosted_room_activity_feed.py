"""Fork: a connection watching a hosted room receives its members' hidden-session activity as
``room.activity`` events; unwatched rooms and ordinary sessions stay silent; a dead watcher is dropped."""

from __future__ import annotations

import time

import pytest

from tui_gateway import hosted_room_activity_feed as feed
from tui_gateway import server


class _Watcher:
    def __init__(self, alive: bool = True) -> None:
        self.frames: list[dict] = []
        self.alive = alive

    def write(self, frame: dict) -> bool:
        if not self.alive:
            return False
        self.frames.append(frame)
        return True


HOSTED_TASK = {
    "room_id": "room-a", "task_id": "task-1", "thread_id": "thread-1", "turn_id": "turn-1",
    "execution_generation": 2, "member_id": "reviewer"}


@pytest.fixture
def quiet(monkeypatch):
    monkeypatch.setattr(server, "_stdio_transport", type("Sink", (), {"write": staticmethod(lambda _o: True)})())
    monkeypatch.setattr(feed, "_watches", type(feed._watches)())
    monkeypatch.setattr(feed, "_active_turns", {})
    yield


def _session(sid: str, hosted: bool):
    entry = {"session_key": sid, "transport": None, "agent": None, "created_at": time.time()}
    if hosted:
        entry["_hosted_room_task"] = dict(HOSTED_TASK)
    with server._sessions_lock:
        server._sessions[sid] = entry


def _forget(*sids: str):
    with server._sessions_lock:
        for sid in sids:
            server._sessions.pop(sid, None)


def test_watchers_get_the_members_frames_with_room_coordinates(quiet):
    watcher, other_room = _Watcher(), _Watcher()
    assert feed.watch(watcher, "room-a") is True
    assert feed.watch(other_room, "room-b") is True
    _session("room-sid", hosted=True)
    _session("plain-sid", hosted=False)
    try:
        server._emit("tool.start", "room-sid", {"tool_id": "call-1", "name": "terminal", "args": {"command": "ls"}})
        server._emit("session.info", "room-sid", {"title": "chrome, not activity"})
        server._emit("message.complete", "room-sid", {"usage": {"total_tokens": 10}})
        server._emit("tool.start", "plain-sid", {"tool_id": "call-2", "name": "terminal"})
    finally:
        _forget("room-sid", "plain-sid")

    assert other_room.frames == []
    kinds = [f["params"]["payload"]["kind"] for f in watcher.frames]
    assert kinds == ["tool.started", "turn.complete"]
    first = watcher.frames[0]
    assert first["method"] == "event" and first["params"]["type"] == "room.activity"
    body = first["params"]["payload"]
    assert {k: body[k] for k in HOSTED_TASK} == HOSTED_TASK
    assert body["session_id"] == "room-sid" and body["payload"]["args"] == {"command": "ls"}
    assert isinstance(body["seq"], int)


def test_unwatching_and_dead_transports_stop_the_feed(quiet):
    watcher, dead = _Watcher(), _Watcher(alive=False)
    feed.watch(watcher, "room-a")
    feed.watch(dead, "room-a")
    assert feed.watcher_count("room-a") == 2
    _session("room-sid", hosted=True)
    try:
        server._emit("reasoning.delta", "room-sid", {"text": "hm"})
        assert feed.watcher_count("room-a") == 1  # the dead transport was dropped on its first failed write
        assert feed.watch(watcher, "room-a", on=False) is False
        assert feed.watched_rooms(watcher) == frozenset()
        server._emit("reasoning.delta", "room-sid", {"text": "more"})
    finally:
        _forget("room-sid")
    assert [f["params"]["payload"]["kind"] for f in watcher.frames] == ["reasoning.delta"]
    assert feed.watcher_count("room-a") == 0


def test_an_approval_request_is_member_activity_too(quiet):
    watcher = _Watcher()
    feed.watch(watcher, "room-a")
    _session("room-sid", hosted=True)
    try:
        from tui_gateway import server_requests
        server_requests.send_async("approval", "room-sid", {"request_id": "req-1", "command": "rm -rf build"},
                                   lambda result: None)("test_done")
    finally:
        _forget("room-sid")
    assert [f["params"]["payload"]["kind"] for f in watcher.frames] == ["request.opened"]
    assert watcher.frames[0]["params"]["payload"]["payload"]["request_id"] == "req-1"


def test_a_running_tools_live_progress_reaches_the_watchers(quiet):
    # The room draws a member's running call as the chat does, live progress line included.
    watcher = _Watcher()
    feed.watch(watcher, "room-a")
    _session("room-sid", hosted=True)
    try:
        server._emit("tool.start", "room-sid", {"tool_id": "call-1", "name": "mcp__meshy__refine"})
        server._emit("tool.progress", "room-sid", {"tool_id": "call-1", "name": "mcp__meshy__refine",
                                                   "progress": 4, "total": 10, "percent": 40,
                                                   "message": "refining mesh"})
    finally:
        _forget("room-sid")
    assert [f["params"]["payload"]["kind"] for f in watcher.frames] == ["tool.started", "tool.progress"]
    progress = watcher.frames[1]["params"]["payload"]["payload"]
    assert progress["tool_id"] == "call-1" and progress["percent"] == 40 and progress["message"] == "refining mesh"


def test_watching_mid_turn_replays_coalesced_thinking_and_tools_once_and_clears_on_complete(quiet):
    _session("room-sid", hosted=True)
    try:
        # Activity emitted while nobody is watching (e.g. tab parked or opened mid-turn).
        server._emit("reasoning.delta", "room-sid", {"text": "Step 1. "})
        server._emit("reasoning.delta", "room-sid", {"text": "Step 2."})
        server._emit("tool.start", "room-sid", {"tool_id": "call-1", "name": "read_file", "args": {"path": "a.py"}})
        server._emit("tool.progress", "room-sid", {"tool_id": "call-1", "name": "read_file", "progress": 1, "total": 2, "percent": 50})
        server._emit("tool.complete", "room-sid", {"tool_id": "call-1", "name": "read_file", "result": "ok"})
        server._emit("tool.start", "room-sid", {"tool_id": "call-2", "name": "terminal"})
        server._emit("tool.progress", "room-sid", {"tool_id": "call-2", "name": "terminal", "progress": 1, "total": 10, "percent": 10})
        server._emit("tool.progress", "room-sid", {"tool_id": "call-2", "name": "terminal", "progress": 8, "total": 10, "percent": 80})

        late = _Watcher()
        assert feed.watch(late, "room-a") is True
        # Duplicate watch on the same transport must not replay again.
        assert feed.watch(late, "room-a") is True

        kinds = [f["params"]["payload"]["kind"] for f in late.frames]
        assert kinds == ["reasoning.delta", "tool.started", "tool.completed", "tool.started", "tool.progress"]
        assert late.frames[0]["params"]["payload"]["payload"]["text"] == "Step 1. Step 2."
        assert late.frames[-1]["params"]["payload"]["payload"]["percent"] == 80

        # Once the turn completes, a new watcher receives no stale replay.
        server._emit("message.complete", "room-sid", {"usage": {"total_tokens": 20}})
        after = _Watcher()
        assert feed.watch(after, "room-a") is True
        assert after.frames == []
    finally:
        _forget("room-sid")


def test_fenced_canonical_unbind_ignores_stale_task_and_clears_matching_task(quiet):
    watcher = _Watcher()
    feed.watch(watcher, "room-a")
    try:
        feed.bind_canonical_session("canon-sid", {
            "room_id": "room-a", "thread_id": "t1", "member_id": "pathfinder",
            "turn_id": "turn-2", "task_id": "task-2", "execution_generation": 2,
        })
        # Stale task_id or execution_generation must leave the active binding and replay buffer intact.
        feed.bind_canonical_session("canon-sid", None, expected_task_id="task-1", expected_execution_generation=1)
        feed.bind_canonical_session("canon-sid", None, expected_task_id="task-2", expected_execution_generation=1)
        assert feed.forward_canonical("canon-sid", "tool.start", {"tool_id": "c1", "name": "terminal"}, seq=1) == 1
        assert len(watcher.frames) == 1

        # Matching task_id + execution_generation clears both binding and replay buffer.
        feed.bind_canonical_session("canon-sid", None, expected_task_id="task-2", expected_execution_generation=2)
        assert feed.forward_canonical("canon-sid", "tool.complete", {"tool_id": "c1", "name": "terminal"}, seq=2) == 0
        late = _Watcher()
        assert feed.watch(late, "room-a") is True
        assert late.frames == []
    finally:
        feed.bind_canonical_session("canon-sid", None)
        feed.watch(watcher, "room-a", on=False)
