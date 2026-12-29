"""``i18n.client_locale``: a connection announces the language its client renders; RPC bodies on that
connection, the sessions its prompts drive and their off-turn bodies render backend copy in it."""

from __future__ import annotations

import gc
import threading
import weakref

import pytest

from agent import i18n
from tui_gateway import server
from tui_gateway.client_locale import client_locale, remember_client_locale, remember_session_client_locale
from tui_gateway.transport import StdioTransport, TeeTransport, bind_transport, reset_transport

KEY = "core.failed_turn.notice"


class _Transport:
    def write(self, obj):
        return True

    def close(self):
        pass


@pytest.fixture(autouse=True)
def english_profile(monkeypatch):
    monkeypatch.delenv("HERMES_LANGUAGE", raising=False)
    i18n.reset_language_cache()
    yield
    i18n.reset_language_cache()


@pytest.fixture
def localized_method(monkeypatch):
    """A handler whose reply is backend-authored copy (what every ``_t()`` reply looks like)."""
    monkeypatch.setitem(server._methods, "test.localized",
                        lambda rid, params: server._ok(rid, {"text": i18n.t(KEY)}))


def _rpc(transport, method, params=None, rid="r"):
    return server.dispatch({"id": rid, "method": method, "params": params or {}}, transport)


def test_announce_binds_the_connection_and_its_rpc_bodies(localized_method):
    chinese, other = _Transport(), _Transport()
    assert _rpc(chinese, "i18n.client_locale", {"lang": "zh"})["result"] == {"lang": "zh"}

    assert _rpc(chinese, "test.localized")["result"]["text"] == i18n.t(KEY, lang="zh")
    assert _rpc(other, "test.localized")["result"]["text"] == i18n.t(KEY, lang="en")
    assert i18n.get_language() == "en"  # nothing leaks past the request


def test_withdrawing_or_naming_an_unknown_language_clears_the_claim(localized_method):
    transport = _Transport()
    _rpc(transport, "i18n.client_locale", {"lang": "zh"})
    assert _rpc(transport, "i18n.client_locale", {"lang": "xx-nope"})["result"] == {"lang": ""}
    assert _rpc(transport, "test.localized")["result"]["text"] == i18n.t(KEY, lang="en")

    _rpc(transport, "i18n.client_locale", {"lang": "zh_TW"})
    assert client_locale(transport) == "zh-hant"
    assert _rpc(transport, "i18n.client_locale", {})["result"] == {"lang": ""}
    assert client_locale(transport) == ""


def test_claim_rides_onto_the_session_only_when_the_submit_carries_one():
    transport = _Transport()
    remember_client_locale(transport, "ja")
    session = {}
    remember_session_client_locale(session, transport)
    assert session["client_locale"] == "ja"
    remember_session_client_locale(session, _Transport())  # relay / hosted submit: no claim
    assert session["client_locale"] == "ja"
    remember_session_client_locale(session, None)
    assert session["client_locale"] == "ja"


def test_every_session_scoped_rpc_carries_the_connections_claim_onto_the_session(monkeypatch):
    """A session resumed after a backend restart sees no prompt before its first history read; the
    claim must not wait for prompt.submit, or that session's first failed turn is written in English."""
    claimed, bare = _Transport(), _Transport()
    remember_client_locale(claimed, "zh")
    monkeypatch.setitem(server._sessions, "sid-locale", {"profile_home": None})  # an empty dict reads as "no session"

    token = bind_transport(claimed)
    try:
        session, err = server._sess_nowait({"session_id": "sid-locale"}, "r")
    finally:
        reset_transport(token)
    assert err is None and session["client_locale"] == "zh"

    token = bind_transport(bare)  # a later RPC from an unannounced connection keeps the claim
    try:
        server._sess_nowait({"session_id": "sid-locale"}, "r")
    finally:
        reset_transport(token)
    assert session["client_locale"] == "zh"


def test_session_runtime_scope_binds_the_sessions_client_language():
    with server._session_profile_runtime_scope({"profile_home": None, "client_locale": "zh"}, hydrate_secrets=False):
        assert i18n.t(KEY) == i18n.t(KEY, lang="zh")
    assert i18n.t(KEY) == i18n.t(KEY, lang="en")
    with server._session_profile_runtime_scope({"profile_home": None}, hydrate_secrets=False):
        assert i18n.t(KEY) == i18n.t(KEY, lang="en")


def test_session_runtime_scope_falls_back_to_the_connections_claim():
    """The model-switch confirm renders inside this scope during an RPC: a session with no claim of
    its own must not blank the language the request's connection announced."""
    transport = _Transport()
    remember_client_locale(transport, "zh")
    token = bind_transport(transport)
    try:
        with server._session_profile_runtime_scope({"profile_home": None}, hydrate_secrets=False):
            assert i18n.t(KEY) == i18n.t(KEY, lang="zh")
        with server._session_profile_runtime_scope({"profile_home": None, "client_locale": "ja"}, hydrate_secrets=False):
            assert i18n.t(KEY) == i18n.t(KEY, lang="ja")  # the session's own claim still wins
    finally:
        reset_transport(token)


def test_slotted_transports_can_carry_a_claim_and_doubles_that_cannot_are_tolerated():
    stdio = StdioTransport(lambda: None, threading.Lock())
    assert remember_client_locale(stdio, "de") == "de"
    assert client_locale(stdio) == "de"
    tee = TeeTransport(stdio)
    assert remember_client_locale(tee, "fr") == "fr"
    assert client_locale(tee) == "fr"
    opaque = object()  # not weak-referenceable
    assert remember_client_locale(opaque, "de") == ""
    assert client_locale(opaque) == ""


def test_claim_dies_with_its_connection(localized_method):
    transport = _Transport()
    token = bind_transport(transport)
    try:
        assert server.handle_request({"id": 1, "method": "i18n.client_locale", "params": {"lang": "zh"}})["result"]["lang"] == "zh"
    finally:
        reset_transport(token)
    assert client_locale(transport) == "zh"
    alive = weakref.ref(transport)
    del transport
    gc.collect()
    assert alive() is None  # the claim table holds no strong reference: the connection can go


@pytest.mark.asyncio
async def test_authority_admission_scope_binds_viewer_and_hosted_room_locale(tmp_path):
    """Canonical SessionAuthority turns (direct viewers and hosted-room ``bot_room`` turns) must
    bind the viewing client's announced language inside ``_admission_scope`` so deferred startup
    notices such as ``cli.plugins.auto_updated`` render in that language even when the drain task
    or hosted-room driver thread had no ambient client locale."""
    from types import SimpleNamespace
    from gateway.session_authority import LiveSession
    from gateway.session_contract import SessionActor, SessionRef
    from gateway.session_ingress import _admission_scope
    from hermes_cli.left_core_migration import notices as lcm_notices
    from tui_gateway.client_locale import remember_room_client_locale, resolve_authority_session_locale
    from tui_gateway.hosted_room_activity_feed import bind_canonical_session, unwatch_transport, watch

    viewer = _Transport()
    remember_client_locale(viewer, "zh")

    actor = SessionActor("local-user", str(tmp_path), frozenset({"session:read"}), "tx-viewer")
    live = LiveSession(source=SimpleNamespace(platform="local"), route="local:sess-1")
    live.subscribers["sub-1"] = actor
    authority = SimpleNamespace(
        profile_id=str(tmp_path),
        runner=SimpleNamespace(config=SimpleNamespace(multiplex_profiles=False)),
        sessions={"sess-1": live},
        events={"tx-viewer": viewer},
    )
    ref = SessionRef(str(tmp_path), "sess-1")
    row = {"admission_id": "adm-1", "owner_epoch": 1, "generation": 1, "payload": {"text": "hi"}}
    event = SimpleNamespace(internal=False, metadata={})

    # Queue a deferred plugin auto-update notice with no client locale bound (as background gateway ticks do).
    notice = lcm_notices.DeferredNotice("cli.plugins.auto_updated", names="google (1b6b4148 → 74185f30)")
    assert lcm_notices._queue_notice(tmp_path, notice) is True

    # Inside _admission_scope, the live subscriber's announced locale ("zh") is bound and wins over unset config.
    async with _admission_scope(authority, ref, None, row, event, {}):
        assert i18n.get_language() == "zh"
        claimed = lcm_notices._claim_notices(tmp_path)
    assert claimed == [i18n.t("cli.plugins.auto_updated", lang="zh", names="google (1b6b4148 → 74185f30)")]
    assert i18n.get_language() == "en"

    # Switching UI language on the live subscriber immediately applies to the next admission.
    remember_client_locale(viewer, "ja")
    async with _admission_scope(authority, ref, None, row, event, {}):
        assert i18n.get_language() == "ja"

    # Hosted-room member session: no direct session subscriber, only room interaction / watcher.
    room_id = "room-locale-test"
    bot_sid = "bot-room-sess-1"
    bot_live = LiveSession(source=SimpleNamespace(platform="local"), route=f"local:{bot_sid}")
    authority.sessions[bot_sid] = bot_live
    room_watcher = _Transport()
    remember_client_locale(room_watcher, "zh")
    remember_room_client_locale(room_id, room_watcher)
    bind_canonical_session(bot_sid, {"room_id": room_id, "thread_id": "t1", "member_id": "analyst",
                                     "turn_id": "u1", "task_id": "k1", "execution_generation": 1})
    try:
        assert resolve_authority_session_locale(authority, bot_sid) == "zh"
        assert lcm_notices._queue_notice(tmp_path, notice) is True
        async with _admission_scope(authority, SessionRef(str(tmp_path), bot_sid), None, row, event, {}):
            assert i18n.get_language() == "zh"
            bot_claimed = lcm_notices._claim_notices(tmp_path)
        assert bot_claimed == [i18n.t("cli.plugins.auto_updated", lang="zh", names="google (1b6b4148 → 74185f30)")]

        # A live room watcher switching language overrides the remembered room locale immediately.
        watch(room_watcher, room_id, on=True)
        remember_client_locale(room_watcher, "ja")
        assert resolve_authority_session_locale(authority, bot_sid) == "ja"
    finally:
        unwatch_transport(room_watcher)
        bind_canonical_session(bot_sid, None, expected_task_id="k1", expected_execution_generation=1)


def test_managed_worker_turn_scope_binds_client_locale():
    import json
    from gateway.session_managed_worker import worker_turn_scope

    frame = {
        "route": "local:worker-locale-test",
        "scope": {"execution_id": "admission-worker:adm-1"},
        "policy": {
            "request_json": json.dumps({
                "turn_v1": {"finite": False, "unattended": False, "yolo": False, "client_locale": "zh"},
            }),
        },
    }
    assert i18n.get_language() == "en"
    with worker_turn_scope(frame):
        assert i18n.get_language() == "zh"
    assert i18n.get_language() == "en"

    bad = {
        **frame,
        "policy": {"request_json": json.dumps({"turn_v1": {"finite": False, "unattended": False, "yolo": False, "client_locale": ""}})},
    }
    with pytest.raises(ValueError, match="invalid_managed_worker_bootstrap"):
        with worker_turn_scope(bad):
            pass
