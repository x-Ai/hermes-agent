"""Per-room turn timeout overrides for ``HostedRoomRuntime`` (positive deadline and 0 = unlimited)."""

from __future__ import annotations

import time
from pathlib import Path

from gateway import hosted_room_driver as state
from persistence.gateway.hosted_rooms import HostedTaskIdentity
from tests.tui_gateway.test_hosted_room_driver_runtime import (
    ROOM_ID,
    FakeSessionRPC,
    _admit,
    _identity,
    _runtime,
    _wait_for,
    db as db_fixture,
    store_fixture,
)

db = db_fixture
store = store_fixture


def test_room_turn_timeout_override_supports_per_room_deadline_and_unlimited(db: Path, store):
    short_identity = _identity(task_id="task-short")
    _admit(store, short_identity)
    rpc = FakeSessionRPC(auto_complete=False)
    runtime = _runtime(
        store,
        rpc,
        active_poll_interval_seconds=0.01,
        turn_timeout_seconds=30.0,
        room_turn_timeout=lambda _room_id: 0.04,
    )

    runtime.start()
    _wait_for(lambda: state.get_task(store, short_identity, placement="profile")["status"] == "failed")
    assert runtime.stop(timeout=5.0)
    failed = state.get_task(store, short_identity, placement="profile")
    assert failed["result"]["reason_code"] == "turn_deadline_exceeded"
    assert failed["result"]["timeout_seconds"] == 0.04

    unlimited_identity = HostedTaskIdentity(ROOM_ID, "task-unlimited", "thread-1", "turn-2")
    _admit(store, unlimited_identity)
    unlimited_rpc = FakeSessionRPC(auto_complete=False)
    unlimited_runtime = _runtime(
        store,
        unlimited_rpc,
        active_poll_interval_seconds=0.01,
        turn_timeout_seconds=0.03,
        room_turn_timeout=lambda _room_id: None,
    )

    unlimited_runtime.start()
    _wait_for(lambda: any(call[0] == "submit" and call[1]["task"] == unlimited_identity for call in unlimited_rpc.calls))
    # Wait past the fallback 0.03 s timeout so the turn proves it does not expire when
    # room_turn_timeout returns None (0 min = unlimited).
    started = time.monotonic()
    _wait_for(lambda: time.monotonic() - started >= 0.08)
    assert state.get_task(store, unlimited_identity, placement="profile")["status"] == "running"
    unlimited_rpc.complete(unlimited_identity.task_id)
    _wait_for(lambda: state.get_task(store, unlimited_identity, placement="profile")["status"] == "settled")
    assert unlimited_runtime.stop(timeout=5.0)
