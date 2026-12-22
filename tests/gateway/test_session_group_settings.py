"""Canonical gateway hosted-room extensions: settings, member sessions, live turn, activity watch, workspace."""

from __future__ import annotations

import asyncio
from types import SimpleNamespace

import pytest

from gateway import hosted_rooms
from gateway.hosted_room_settings import read_settings
from gateway.session_authority import LiveSession, SessionAuthority
from gateway.session_controls import AuthorityConnection
from gateway.session_hosted_rpc import HostedRoomAuthorityRPC
from gateway.session_contract import SessionActor
from persistence_assembly import open_persistence, profile_scope, store_location
from tests.fixtures.storage_seed import seed_session
from tui_gateway.hosted_room_activity_feed import bind_canonical_session, forward_canonical

MEMBERS = [
    {"member_id": "default", "profile": "default", "handle": "hermes"},
    {"member_id": "coder", "profile": "default", "handle": "coder"},
]


class _FakeTransport:
    def __init__(self):
        self.frames: list[dict] = []

    def write(self, frame: dict) -> bool:
        self.frames.append(frame)
        return True


def _make_connection(tmp_path):
    home = tmp_path / ".hermes"
    home.mkdir(parents=True, exist_ok=True)
    db = open_persistence(profile_scope(home=home))
    epoch = db.runtime.begin_epoch(instance_id="inst-1")
    runner = SimpleNamespace(
        _draining=False,
        adapters={},
        session_store=SimpleNamespace(
            _generate_session_key=lambda src: f"bot_room:{src.chat_id}",
            _entries={},
            _get_entry=lambda key: None,
        ),
    )
    authority = SessionAuthority(
        runner,
        profile_id=str(home),
        instance_id="inst-1",
        epoch=epoch,
        persistence=db,
    )
    transport = _FakeTransport()
    connection = AuthorityConnection(authority, transport, {"user_id": "owner"})
    return home, db, authority, transport, connection


@pytest.mark.asyncio
async def test_canonical_group_settings_live_watch_and_member_sessions(tmp_path, monkeypatch):
    home, db, _authority, transport, connection = _make_connection(tmp_path)
    monkeypatch.setenv("HERMES_HOME", str(home))
    try:
        caps = await connection.dispatch({"id": 1, "method": "groups.capabilities", "params": {}})
        assert "error" not in caps, caps
        features = set(caps["result"]["features"])
        assert {
            "room_settings", "member_sessions", "room_live", "activity_watch",
            "room_limits", "room_turn_timeout", "room_attachments",
        } <= features
        methods = set(caps["result"]["methods"])
        assert {"groups.settings.get", "groups.settings.set", "groups.member_sessions", "groups.live", "groups.watch"} <= methods

        # Create a room directly in this authority's state.db.
        hosted_rooms.create_room(
            db, placement="profile", room_id="room-1", name="Team", members=MEMBERS,
            authority_gateway_id=hosted_rooms.local_authority_gateway_id(),
        )

        # 1. Default settings read from state.db (NOT shared-state.db).
        initial = await connection.dispatch({"id": 2, "method": "groups.settings.get", "params": {"room_id": "room-1"}})
        assert "error" not in initial, initial
        assert initial["result"]["revision"] == 0
        assert initial["result"]["settings"]["workspace"] is None

        # 2. Write settings and verify persistence in state.db + CAS conflict.
        updated = await connection.dispatch({
            "id": 3,
            "method": "groups.settings.set",
            "params": {
                "room_id": "room-1",
                "expected_revision": 0,
                "patch": {"workspace": "/srv/app", "max_rounds": 6, "max_messages": 24, "turn_timeout_minutes": 0, "handle": "core"},
            },
        })
        assert "error" not in updated, updated
        assert updated["result"]["revision"] == 1
        assert updated["result"]["settings"]["workspace"] == "/srv/app"
        assert updated["result"]["settings"]["max_rounds"] == 6
        assert updated["result"]["settings"]["max_messages"] == 24
        assert updated["result"]["settings"]["turn_timeout_minutes"] == 0
        assert read_settings(store_location(db.scope), "room-1")["settings"]["workspace"] == "/srv/app"

        conflict = await connection.dispatch({
            "id": 4,
            "method": "groups.settings.set",
            "params": {"room_id": "room-1", "expected_revision": 0, "patch": {"max_rounds": 4}},
        })
        assert conflict["error"]["data"]["reason"] == "revision_conflict"
        assert conflict["error"]["data"]["revision"] == 1

        # 3. Member sessions lookup finds the hidden `Group: <room_id>` session on this authority's store.
        seed_session(db, "sess-room-1", "bot_room", title="Group: room-1", hidden=True)
        members = await connection.dispatch({"id": 5, "method": "groups.member_sessions", "params": {"room_id": "room-1"}})
        assert "error" not in members, members
        assert members["result"]["room_id"] == "room-1"
        assert members["result"]["sessions"][0]["session_id"] == "sess-room-1"
        assert members["result"]["sessions"][0]["root_id"] == "sess-room-1"

        # 4. Watch + live + canonical activity forwarding.
        live_before = await connection.dispatch({"id": 6, "method": "groups.live", "params": {"room_id": "room-1"}})
        assert live_before["result"] == {"room_id": "room-1", "current": None, "watching": False}

        watched = await connection.dispatch({"id": 7, "method": "groups.watch", "params": {"room_id": "room-1", "on": True}})
        assert watched["result"] == {"room_id": "room-1", "watching": True}

        live_after = await connection.dispatch({"id": 8, "method": "groups.live", "params": {"room_id": "room-1"}})
        assert live_after["result"]["watching"] is True

        bind_canonical_session("sess-room-1", {
            "room_id": "room-1",
            "thread_id": "t1",
            "member_id": "default",
            "turn_id": "turn-1",
            "task_id": "task-1",
            "execution_generation": 1,
        })
        assert forward_canonical("sess-room-1", "tool.start", {"tool": "terminal"}) == 1
        assert len(transport.frames) == 1
        assert transport.frames[0]["params"]["type"] == "room.activity"
        assert transport.frames[0]["params"]["payload"]["room_id"] == "room-1"
        assert transport.frames[0]["params"]["payload"]["kind"] == "tool.started"

        unwatched = await connection.dispatch({"id": 9, "method": "groups.watch", "params": {"room_id": "room-1", "on": False}})
        assert unwatched["result"] == {"room_id": "room-1", "watching": False}
        assert forward_canonical("sess-room-1", "reasoning.delta", {"text": "while hidden"}, seq=2) == 0

        # Re-watching mid-turn replays the buffered activity (including steps missed while unwatched).
        transport.frames.clear()
        rewatched = await connection.dispatch({"id": 10, "method": "groups.watch", "params": {"room_id": "room-1", "on": True}})
        assert rewatched["result"] == {"room_id": "room-1", "watching": True}
        assert [f["params"]["payload"]["kind"] for f in transport.frames] == ["tool.started", "reasoning.delta"]
        assert transport.frames[1]["params"]["payload"]["payload"]["text"] == "while hidden"

        # Ending the canonical session clears the active-turn buffer so a later watch sees no stale replay.
        bind_canonical_session("sess-room-1", None)
        await connection.dispatch({"id": 11, "method": "groups.watch", "params": {"room_id": "room-1", "on": False}})
        transport.frames.clear()
        await connection.dispatch({"id": 12, "method": "groups.watch", "params": {"room_id": "room-1", "on": True}})
        assert transport.frames == []
    finally:
        bind_canonical_session("sess-room-1", None)
        await connection.close()
        db.close()


def test_hosted_room_authority_rpc_set_workspace_rehomes_session(hosted_owner, tmp_path, monkeypatch):
    authority, loop, _, _ = hosted_owner
    monkeypatch.setattr(authority.runner, "_evict_cached_agent", lambda route: None, raising=False)
    monkeypatch.setattr(
        authority.runner, "_adapter_for_source", lambda src: authority.runner.adapters.get(src.platform), raising=False
    )
    target_dir = tmp_path / "project"
    target_dir.mkdir()
    principal = SessionActor(
        "owner", authority.profile_id,
        frozenset({"session:create", "session:read", "session:submit", "session:control", "session:approve"}),
        "hosted:room-1:default",
    )
    rpc = HostedRoomAuthorityRPC(
        authority, loop, room_id="room-1", member_id="default", profile="default",
        principal=principal, authorize=lambda *args: True,
    )
    created = rpc.create(profile="default", title="Group: room-1", source="bot_room")
    sid = created["session_id"]

    result = rpc.set_workspace(profile="default", session_id=sid, cwd=str(target_dir))
    assert result["cwd"] == str(target_dir.resolve())
    from gateway.session_policy import restore_policy
    assert restore_policy(authority.persistence.bindings.receipt(sid).policy).cwd == str(target_dir.resolve())
