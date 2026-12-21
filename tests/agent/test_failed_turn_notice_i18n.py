"""The failed-turn boundary row is written in the profile's language.

Contract: ``failed_turn_notice`` resolves ``core.failed_turn.*`` per call (hedged when a tool may have
run), the English rendering stays byte-identical to the legacy constants that
``untyped_failed_turn_display_kind`` still matches on older transcripts, and the gateway closer shares
the same text.
"""

import pytest

from agent import i18n
from agent.turn_failure_copy import (
    AUTOMATION_INTERRUPTED_NOTICE, FAILED_TURN_DISPLAY_KIND, FAILED_TURN_NOTICE, PARTIAL_FAILED_TURN_NOTICE,
    automation_interrupted_notice, failed_turn_notice, partial_failed_turn_notice, restart_interrupt_notice,
    shutdown_interrupt_notice, untyped_failed_turn_display_kind)


@pytest.fixture
def chinese(monkeypatch):
    monkeypatch.setenv("HERMES_LANGUAGE", "zh")
    i18n.reset_language_cache()
    yield
    i18n.reset_language_cache()


def test_english_rendering_matches_the_legacy_constants(monkeypatch, tmp_path):
    monkeypatch.delenv("HERMES_LANGUAGE", raising=False)
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))  # no config.yaml: nothing names a language
    i18n.reset_language_cache()
    try:
        assert failed_turn_notice([{"role": "user", "content": "hi"}]) == FAILED_TURN_NOTICE
        assert failed_turn_notice([{"role": "assistant", "tool_calls": [{}]}]) == PARTIAL_FAILED_TURN_NOTICE
        assert partial_failed_turn_notice() == PARTIAL_FAILED_TURN_NOTICE
        assert automation_interrupted_notice() == AUTOMATION_INTERRUPTED_NOTICE
        from gateway.session_settlement_recovery import RESTART_INTERRUPT_NOTICE, SHUTDOWN_INTERRUPT_NOTICE
        assert restart_interrupt_notice() == RESTART_INTERRUPT_NOTICE
        assert shutdown_interrupt_notice() == SHUTDOWN_INTERRUPT_NOTICE
    finally:
        i18n.reset_language_cache()


def test_notice_is_localized_and_hedges_when_a_tool_ran(chinese):
    plain = failed_turn_notice([{"role": "user", "content": "hi"}])
    hedged = failed_turn_notice([{"role": "tool", "content": "ran"}])
    assert plain == i18n.t("core.failed_turn.notice", lang="zh") != FAILED_TURN_NOTICE
    assert hedged == i18n.t("core.failed_turn.partial_notice", lang="zh") == partial_failed_turn_notice()
    assert "core.failed_turn" not in plain + hedged
    # Legacy rows carry the English text and no display_kind; the read-side matcher still types them.
    assert untyped_failed_turn_display_kind("assistant", FAILED_TURN_NOTICE) == FAILED_TURN_DISPLAY_KIND


def test_settled_automation_notice_is_localized_and_its_legacy_row_still_typed(chinese):
    """The unattended-turn closer (gateway/session_unattended_unknown.py) writes this copy; a row an older
    gateway wrote in English is typed by the read-side matcher like the other two notices."""
    notice = automation_interrupted_notice()
    assert notice == i18n.t("core.failed_turn.automation_interrupted", lang="zh") != AUTOMATION_INTERRUPTED_NOTICE
    assert "core.failed_turn" not in notice
    assert untyped_failed_turn_display_kind("assistant", AUTOMATION_INTERRUPTED_NOTICE) == FAILED_TURN_DISPLAY_KIND


@pytest.mark.parametrize("unattended", [False, True])
def test_the_owner_stop_notice_is_written_in_the_profiles_language(chinese, unattended):
    """GW-21 commits the restart / shutdown notice as the turn's own failed-turn boundary row, so it
    follows the other boundary notices: resolved per write, the neutral automation copy for a row
    nobody can resend."""
    from gateway.run import _INTERRUPT_REASON_GATEWAY_RESTART
    from gateway.session_settlement_recovery import RESTART_INTERRUPT_NOTICE, owner_stop_notice
    row = {"principal_id": "automation:webhook" if unattended else "user:desktop", "payload": {}}
    notice = owner_stop_notice({"result": {"interrupt_message": _INTERRUPT_REASON_GATEWAY_RESTART}}, "interrupted", row)
    expected = "core.failed_turn.automation_interrupted" if unattended else "core.failed_turn.restart_interrupted"
    assert notice == i18n.t(expected, lang="zh") != RESTART_INTERRUPT_NOTICE
    assert "core.failed_turn" not in notice
    assert owner_stop_notice({"result": {"interrupt_message": "user"}}, "interrupted", row) is None


def test_exhausted_copy_is_localized_with_custom_endpoint_and_preserves_english(monkeypatch, tmp_path):
    """exhausted_copy resolves core.exhausted.* in the active language and stays byte-identical in English."""
    from agent.stream_max_lifetime import StreamLifetimeExceeded
    from agent.turn_failure_copy import exhausted_copy, provider_label_for

    monkeypatch.delenv("HERMES_LANGUAGE", raising=False)
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    i18n.reset_language_cache()
    try:
        en_text = exhausted_copy(
            "unknown", label=provider_label_for("custom"), attempts=3, summary="HTTP 502: bad gateway",
        )
        assert en_text == (
            "Custom endpoint didn't answer after 3 attempts — it looks temporarily unavailable. "
            "Wait a minute and send /retry, or switch models with /model. "
            "To avoid this in future, add a backup provider with `hermes fallback add`.\n\n"
            "Provider said: HTTP 502: bad gateway"
        )
        token = i18n.bind_client_language("zh")
        try:
            zh_text = exhausted_copy(
                "unknown", label=provider_label_for("custom"), attempts=3, summary="HTTP 502: bad gateway",
            )
            assert "自定义端点" in zh_text
            assert "Custom endpoint" not in zh_text
            assert "didn't answer" not in zh_text
            assert "temporarily unavailable" not in zh_text
            assert "Provider said:" not in zh_text
            assert "/retry" in zh_text and "/model" in zh_text and "`hermes fallback add`" in zh_text
            assert "HTTP 502: bad gateway" in zh_text

            zh_reset = exhausted_copy(
                "rate_limit", label="OpenRouter", attempts=1, summary="429", reset_seconds=3600,
            )
            assert "OpenRouter" in zh_reset and "~1h" in zh_reset and "Provider said:" not in zh_reset

            zh_stream = exhausted_copy(
                "timeout", label="OpenRouter", attempts=3, summary="cut",
                error=StreamLifetimeExceeded(121.0, 120.0),
            )
            assert "agent.stream_max_lifetime" in zh_stream and "120" in zh_stream and "3" in zh_stream
            assert "still streaming" not in zh_stream
        finally:
            i18n.reset_client_language(token)
    finally:
        i18n.reset_language_cache()


def test_content_policy_copy_is_localized_and_preserves_english(monkeypatch, tmp_path):
    """content_policy_copy and content_policy_next_steps resolve core.content_policy.* in the active
    language while keeping English byte-identical to the legacy constant."""
    from agent.turn_failure_copy import (
        CONTENT_POLICY_NEXT_STEPS, content_policy_copy, content_policy_next_steps, provider_label_for,
    )

    monkeypatch.delenv("HERMES_LANGUAGE", raising=False)
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    i18n.reset_language_cache()
    try:
        assert content_policy_next_steps() == CONTENT_POLICY_NEXT_STEPS
        assert content_policy_copy(label=provider_label_for("custom"), summary="Content Exists Risk") == (
            "Custom endpoint's safety filter refused this request, so the model didn't answer. "
            f"{CONTENT_POLICY_NEXT_STEPS}\n\nProvider said: Content Exists Risk"
        )
        assert content_policy_copy(label="", summary="") == (
            "The provider's safety filter refused this request, so the model didn't answer. "
            f"{CONTENT_POLICY_NEXT_STEPS}\n\nProvider said: the model returned no explanation"
        )

        token = i18n.bind_client_language("zh")
        try:
            zh_text = content_policy_copy(label=provider_label_for("custom"), summary="Content Exists Risk")
            assert "自定义端点" in zh_text
            assert "安全过滤器" in zh_text
            assert "Custom endpoint" not in zh_text
            assert "safety filter refused" not in zh_text
            assert "Provider said:" not in zh_text
            assert "/model" in zh_text and "/new" in zh_text
            assert "Content Exists Risk" in zh_text

            zh_fallback = content_policy_copy(label="", summary="")
            assert "模型服务商" in zh_fallback
            assert "模型未返回说明" in zh_fallback
            assert "The provider" not in zh_fallback
            assert "no explanation" not in zh_fallback
        finally:
            i18n.reset_client_language(token)
    finally:
        i18n.reset_language_cache()


