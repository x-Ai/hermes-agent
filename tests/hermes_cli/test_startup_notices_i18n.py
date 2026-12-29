"""Behaviour contracts for localized startup, plugin auto-update, migration and runtime notices.

Verifies:
- Background-queued notices (such as gateway plugin auto-update announcements) carry structured
  i18n payloads through ``left-core-notices.jsonl`` and render in the client's bound language
  when claimed on a user turn, while legacy plain-text JSONL rows still pass through verbatim.
- Plugin auto-update, Codex compression notices, credits notices and free-message countdown
  notices render in the active language while keeping values and commands intact.
- ``display.notice.credits_usage`` preserves ``$used`` before ``$cap`` across every built-in
  locale so the desktop toast gauge (``usageFraction``) computes ``used / cap`` accurately.
"""

from __future__ import annotations

import json
import logging
import re

import pytest

from agent.compaction.agent_init_compression_notice import _build_codex_gpt5_autoraise_notice
from agent.credits_tracker import CreditsState, evaluate_credits_notices, new_credits_latch
from agent.i18n import (
    bind_client_language,
    reset_client_language,
    supported_languages,
    t,
)
from hermes_cli import anon_auth, plugins_cadence
from hermes_cli.left_core_migration import notices as lcm_notices

_MONEY_RE = re.compile(r"\$(\d+(?:\.\d{2})?)")


def _in_lang(lang: str, fn):
    token = bind_client_language(lang)
    try:
        return fn()
    finally:
        reset_client_language(token)


@pytest.mark.parametrize("lang", ["en", "zh", "zh-hant"])
def test_plugin_auto_update_notice_renders_in_client_language_on_claim(tmp_path, monkeypatch, lang):
    """A plugin auto-update queued during a background gateway tick (with no client locale bound)
    must render in the client's language when claimed on the user's turn."""
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    outcomes = [
        {
            "name": "google",
            "status": "updated",
            "current": "006253fa" + "1" * 32,
            "latest": "b39209a8" + "2" * 32,
            "detail": "",
        },
        {
            "name": "hermes-mobile-app-connector",
            "status": "updated",
            "current": "49283ed8" + "1" * 32,
            "latest": "b9edfe2e" + "2" * 32,
            "detail": "",
        },
    ]

    # Queue in background (no client language bound -> default 'en' fallback at queue time).
    plugins_cadence._report_auto_apply(outcomes, logging.getLogger("test"))

    # Claim on a user turn whose client locale is bound to `lang`.
    claimed = _in_lang(lang, lambda: lcm_notices._claim_notices(tmp_path))
    assert len(claimed) == 1
    expected_names = (
        "google (006253fa → b39209a8), "
        "hermes-mobile-app-connector (49283ed8 → b9edfe2e)"
    )
    assert claimed[0] == t("cli.plugins.auto_updated", lang=lang, names=expected_names)
    assert "`hermes plugins auto-update off`" in claimed[0]
    if lang != "en":
        assert "Plugins updated automatically" not in claimed[0]


def test_deferred_notice_queue_keeps_legacy_plain_text_compatibility(tmp_path):
    """Pre-existing plain-text lines in left-core-notices.jsonl must still claim unchanged."""
    legacy_line = "✓ Legacy plain notice from an older release."
    queue_file = lcm_notices._notice_file(tmp_path)
    queue_file.parent.mkdir(parents=True, exist_ok=True)
    queue_file.write_text(json.dumps(legacy_line) + "\n", encoding="utf-8")

    claimed = _in_lang("zh", lambda: lcm_notices._claim_notices(tmp_path))
    assert claimed == [legacy_line]


@pytest.mark.parametrize("lang", ["en", "zh", "zh-hant"])
def test_deferred_notice_with_prefix_preserves_prefix_and_translates_body(tmp_path, lang):
    notice = lcm_notices.DeferredNotice(
        "cli.config_migration.browser_backend_off_removed",
        _prefix="  ✓ ",
    )
    lcm_notices.keep_startup_notice(notice, home=tmp_path)
    claimed = _in_lang(lang, lambda: lcm_notices._claim_notices(tmp_path))
    assert claimed == [
        "  ✓ " + t("cli.config_migration.browser_backend_off_removed", lang=lang)
    ]


@pytest.mark.parametrize("lang", ["zh", "zh-hant"])
def test_codex_autoraise_and_free_message_notices_localize(tmp_path, monkeypatch, lang):
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    autoraise = {"model": "openai-codex/gpt-5.5", "from": 0.5, "to": 0.8}
    autoraise_msg = _in_lang(lang, lambda: _build_codex_gpt5_autoraise_notice(autoraise, 272_000))
    assert "gpt-5.5" in autoraise_msg and "80%" in autoraise_msg and "50%" in autoraise_msg
    assert autoraise_msg != _in_lang("en", lambda: _build_codex_gpt5_autoraise_notice(autoraise, 272_000))

    emitted: list[str] = []

    class _FakeAgent:
        session_id = f"sess-{lang}"

        def _emit_notice(self, notice):
            emitted.append(notice.text)

        def _emit_notice_clear(self, *_a, **_kw):
            pass

    agent = _FakeAgent()
    _in_lang(lang, lambda: anon_auth.note_free_messages(agent, {"x-nous-free-messages-remaining": "3"}))
    _in_lang(lang, lambda: anon_auth.note_free_messages(agent, {"x-nous-free-messages-remaining": "0"}))
    assert emitted == [
        t("display.notice.free_messages_left_other", lang=lang, count=3),
        t("display.notice.free_messages_last", lang=lang),
    ]


@pytest.mark.parametrize("lang", ["en", "zh", "zh-hant"])
def test_credits_tracker_emits_localized_notices(lang):
    latch = new_credits_latch()
    state = CreditsState(remaining_micros=0, paid_access=False, from_header=True)
    to_show, _to_clear = _in_lang(lang, lambda: evaluate_credits_notices(state, latch))
    texts = [n.text for n in to_show]
    assert t("display.notice.credits_depleted", lang=lang) in texts


@pytest.mark.parametrize("lang", sorted(supported_languages()))
def test_credits_usage_preserves_used_before_cap_money_order_for_desktop_gauge(lang):
    """Desktop's usageFraction() parses the first two $amounts as (used, cap)."""
    rendered = t(
        "display.notice.credits_usage",
        lang=lang,
        glyph="•",
        used_usd="15.00",
        cap_usd="20.00",
    )
    amounts = [float(m.group(1)) for m in _MONEY_RE.finditer(rendered)]
    assert amounts == [15.0, 20.0], (
        f"{lang}: display.notice.credits_usage must place $used before $cap "
        f"(got {rendered!r})"
    )
