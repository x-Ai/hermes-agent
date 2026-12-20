"""Fork: the ``groups.settings.*`` / ``groups.member_sessions`` / ``groups.live`` / ``groups.watch`` RPCs
over a real hosted-room service, and their advertisement in ``groups.capabilities``."""

from __future__ import annotations

import pytest

import tui_gateway.server as srv
from tui_gateway import methods_groups
from tui_gateway.transport import bind_transport, reset_transport
from tui_gateway.methods_groups_settings import FEATURES, METHODS


@pytest.fixture
def home(tmp_path, monkeypatch):
    class DurableRunStore:
        durable = True

    path = tmp_path / ".hermes"
    path.mkdir()
    (path / "profiles" / "ops").mkdir(parents=True)
    (path / "profiles" / "ops" / "config.yaml").write_text("{}\n")
    monkeypatch.setenv("HERMES_HOME", str(path))
    monkeypatch.setattr(srv, "_run_idempotency_store", DurableRunStore(), raising=False)
    methods_groups.stop_hosted_room_service(timeout=1.0)
    methods_groups.start_hosted_room_service()
    yield path
    methods_groups.stop_hosted_room_service(timeout=1.0)


def _result(envelope):
    assert "error" not in envelope, envelope
    return envelope["result"]


def _create_room(room_id="room-1"):
    return _result(srv._methods["groups.create"](1, {
        "room_id": room_id, "name": "Release room",
        "members": [{"member_id": "default", "profile": "default", "handle": "hermes"},
                    {"member_id": "ops", "profile": "ops", "handle": "ops"}]}))["room"]


class _Transport:
    __slots__ = ("__weakref__", "frames")

    def __init__(self) -> None:
        self.frames = []

    def write(self, frame) -> bool:
        self.frames.append(frame)
        return True


def test_capabilities_advertise_the_fork_features_and_methods(home):
    caps = _result(srv._methods["groups.capabilities"](1, {}))
    assert set(FEATURES) <= set(caps["features"])
    assert set(METHODS) <= set(caps["methods"])
    # Upstream's wire order comes first; the fork's methods follow it (settings, then attachments).
    assert caps["methods"][: len(methods_groups._METHODS)] == list(methods_groups._METHODS)


def test_settings_round_trip_with_revision_cas_and_errors(home):
    _create_room()
    read = _result(srv._methods["groups.settings.get"](1, {"room_id": "room-1"}))
    assert read["revision"] == 0 and read["settings"]["workspace"] is None

    written = _result(srv._methods["groups.settings.set"](2, {
        "room_id": "room-1", "patch": {"workspace": "/srv/room", "handle": "@Release"}, "expected_revision": 0}))
    assert written["revision"] == 1 and written["settings"] == {
        **read["settings"], "workspace": "/srv/room", "handle": "release"}

    stale = srv._methods["groups.settings.set"](3, {"room_id": "room-1", "patch": {"workspace": "/x"}, "expected_revision": 0})
    assert stale["error"]["code"] == 4131 and stale["error"]["data"] == {"reason": "revision_conflict", "revision": 1}

    invalid = srv._methods["groups.settings.set"](4, {"room_id": "room-1", "patch": {"handle": "all"}})
    assert invalid["error"]["code"] == 4130 and invalid["error"]["data"]["reason"] == "invalid_handle"

    missing = srv._methods["groups.settings.get"](5, {"room_id": "no-such-room"})
    assert missing["error"]["code"] == 4132


def test_room_caps_round_trip_and_the_driver_enforces_what_it_reports(home):
    _create_room()
    service = methods_groups.get_hosted_room_service()
    assert service is not None
    driver = _result(srv._methods["groups.state"](1, {"room_id": "room-1"}))["driver_status"]
    assert (driver["max_rounds"], driver["max_messages"], driver["turn_timeout_minutes"]) == (3, 10, 30)

    written = _result(srv._methods["groups.settings.set"](2, {
        "room_id": "room-1", "patch": {"max_rounds": 25, "max_messages": 150, "turn_timeout_minutes": 0}}))
    assert (
        written["settings"]["max_rounds"],
        written["settings"]["max_messages"],
        written["settings"]["turn_timeout_minutes"],
    ) == (25, 150, 0)
    driver = _result(srv._methods["groups.state"](3, {"room_id": "room-1"}))["driver_status"]
    assert (driver["max_rounds"], driver["max_messages"], driver["turn_timeout_minutes"]) == (25, 150, 0)
    assert service.room_turn_timeout_seconds("room-1") is None

    updated = _result(srv._methods["groups.settings.set"](4, {
        "room_id": "room-1", "patch": {"turn_timeout_minutes": 45}}))
    assert updated["settings"]["turn_timeout_minutes"] == 45
    assert service.room_turn_timeout_seconds("room-1") == 2700.0
    driver = _result(srv._methods["groups.state"](5, {"room_id": "room-1"}))["driver_status"]
    assert driver["turn_timeout_minutes"] == 45

    cleared = _result(srv._methods["groups.settings.set"](6, {
        "room_id": "room-1", "patch": {"max_rounds": None, "turn_timeout_minutes": None}}))
    assert (
        cleared["settings"]["max_rounds"],
        cleared["settings"]["max_messages"],
        cleared["settings"]["turn_timeout_minutes"],
    ) == (None, 150, None)
    driver = _result(srv._methods["groups.state"](7, {"room_id": "room-1"}))["driver_status"]
    assert (driver["max_rounds"], driver["max_messages"], driver["turn_timeout_minutes"]) == (3, 150, 30)
    assert service.room_turn_timeout_seconds("room-1") == service.runtime.turn_timeout_seconds

    non_positive = srv._methods["groups.settings.set"](8, {"room_id": "room-1", "patch": {"max_messages": 0}})
    assert non_positive["error"]["code"] == 4130 and non_positive["error"]["data"]["reason"] == "invalid_limit"
    negative_timeout = srv._methods["groups.settings.set"](
        9, {"room_id": "room-1", "patch": {"turn_timeout_minutes": -1}})
    assert negative_timeout["error"]["code"] == 4130 and negative_timeout["error"]["data"]["reason"] == "invalid_limit"


def test_member_sessions_and_live_turn_before_any_turn_ran(home):
    _create_room()
    sessions = _result(srv._methods["groups.member_sessions"](1, {"room_id": "room-1"}))
    assert sessions["room_id"] == "room-1"
    assert [(s["member_id"], s["profile"], s["local"], s["session_id"]) for s in sessions["sessions"]] == [
        ("default", "default", True, None), ("ops", "ops", True, None)]

    live = _result(srv._methods["groups.live"](2, {"room_id": "room-1"}))
    assert live == {"room_id": "room-1", "current": None, "watching": False}


def test_watch_binds_the_calling_connection_and_live_reports_it(home):
    _create_room()
    transport = _Transport()
    token = bind_transport(transport)
    try:
        assert _result(srv._methods["groups.watch"](1, {"room_id": "room-1"})) == {"room_id": "room-1", "watching": True}
        assert _result(srv._methods["groups.live"](2, {"room_id": "room-1"}))["watching"] is True
        assert _result(srv._methods["groups.watch"](3, {"room_id": "room-1", "on": False}))["watching"] is False
        assert _result(srv._methods["groups.live"](4, {"room_id": "room-1"}))["watching"] is False
    finally:
        reset_transport(token)
    no_connection = srv._methods["groups.watch"](5, {"room_id": "room-1"})
    assert no_connection["error"]["code"] == 4133


def _seed_member_session(home, session_id="ops-room-session"):
    """The ops member's hidden room session, as the driver's first turn leaves it: titled ``Group: room-1``."""
    from persistence.conversation.sessions import NewSession
    from persistence_assembly import open_persistence, profile_scope

    db = open_persistence(profile_scope(home=home / "profiles" / "ops"), eager=True)
    db.sessions.create(NewSession(session_id=session_id, source="desktop"))
    db.sessions.set_title(session_id, "Group: room-1")
    return db


def _ops_delegations(sessions):
    row = next(s for s in sessions["sessions"] if s["member_id"] == "ops")
    return [(t["delegation_id"], t["task_index"], t["goal"], t["status"], t.get("summary")) for t in row["delegations"]]


def test_member_sessions_report_a_background_delegation_as_its_ledger_records_it(home):
    """A room's delegate card has no transport on the member's session, so ``subagent.list`` cannot answer
    for it: the member row carries the delegation's tasks from the member profile's durable ledger, running
    until each child's result is recorded, then settled per child (anything but a success is a failure)."""
    import time

    from persistence.authority.coordination import OwnerStamp

    _create_room()
    db = _seed_member_session(home)
    goals = ["audit the stream parser", "trace the auth chain", "survey the prompts"]
    db.coordination.record_delegation_dispatch(
        delegation_id="deleg_room1", origin_session="", origin_ui_session_id="",
        parent_session_id="ops-room-session", dispatched_at=time.time(), owner=OwnerStamp(pid=1, started_at=None),
        task={"goal": "3 parallel subagents", "goals": goals, "is_batch": True})

    sessions = _result(srv._methods["groups.member_sessions"](1, {"room_id": "room-1"}))
    default = next(s for s in sessions["sessions"] if s["member_id"] == "default")
    assert default["delegations"] == []
    assert _ops_delegations(sessions) == [("deleg_room1", i, goal, "running", None) for i, goal in enumerate(goals)]

    # One child of the still-running unit finished: only its row settles.
    db.coordination.record_unit_child(delegation_id="deleg_room1", entry={
        "task_index": 1, "status": "completed", "summary": "auth chain traced", "duration_seconds": 12.5})
    assert [t[3] for t in _ops_delegations(_result(srv._methods["groups.member_sessions"](2, {"room_id": "room-1"})))] == [
        "running", "completed", "running"]

    db.coordination.record_delegation_completion(
        delegation_id="deleg_room1", state="completed", completed_at=time.time(), event={"delegation_id": "deleg_room1"},
        result={"results": [
            {"task_index": 0, "status": "error", "summary": None, "error": "HTTP 400: " + "x" * 1000},
            {"task_index": 1, "status": "completed", "summary": "auth chain traced"},
            {"task_index": 2, "status": "completed", "summary": "prompts surveyed"}]})
    settled = _ops_delegations(_result(srv._methods["groups.member_sessions"](3, {"room_id": "room-1"})))
    assert [(t[1], t[3]) for t in settled] == [(0, "failed"), (1, "completed"), (2, "completed")]
    assert settled[0][4].startswith("HTTP 400: ") and len(settled[0][4]) == 300
    assert settled[2][4] == "prompts surveyed"
    db.close()
