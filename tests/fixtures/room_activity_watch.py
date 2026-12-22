"""A fake connection watching a hosted room, and a barrier for its queued delivery.

``tui_gateway.hosted_room_activity_feed`` queues each watching connection's ``room.activity`` frames on
its own FIFO mailbox that a drain thread writes out, so what a watcher received is read through
:func:`delivered`, never straight off ``frames`` right after an emit.
"""

from __future__ import annotations

import itertools

from tests.waiting import wait_until
from tui_gateway import hosted_room_activity_feed as feed

_BARRIER = "room-activity-barrier:"
_barriers = itertools.count()


class RoomWatcher:
    """A watching connection's transport; a dead one fails every write, as a closed socket does."""

    def __init__(self, alive: bool = True) -> None:
        self.frames: list[dict] = []
        self.alive = alive

    def write(self, frame: dict) -> bool:
        if not self.alive:
            return False
        self.frames.append(frame)
        return True


def _frame_session(frame: dict) -> str:
    return str(frame["params"]["payload"].get("session_id") or "")


def delivered(watcher, room: str) -> list[dict]:
    """Every frame queued for ``watcher`` so far, in order. A barrier frame queued now on ``room`` arrives
    after all of them (each connection's mailbox is FIFO); a ``session.usage`` frame never enters the
    room's mid-turn replay buffer, so the barrier leaves later watchers' replays untouched."""
    sid = f"{_BARRIER}{next(_barriers)}"
    feed.bind_canonical_session(sid, {"room_id": room, "member_id": sid, "task_id": sid})
    try:
        assert feed.forward_canonical(sid, "session.usage", {}) >= 1, f"nothing watches {room}"
    finally:
        feed.bind_canonical_session(sid, None)
    wait_until(lambda: any(_frame_session(frame) == sid for frame in list(watcher.frames)),
               what=f"the delivery barrier on {room}")
    return [frame for frame in list(watcher.frames) if not _frame_session(frame).startswith(_BARRIER)]
