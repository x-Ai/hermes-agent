"""``wake.status`` hints read in the language the connection announced (``i18n.client_locale``).

Desktop prints the hint under the wake-word switch as is, so an English remediation under a Chinese
UI is the bug: the listener's requirement hints and the failing-engine hint render through the
catalog inside the dispatcher's language scope. A connection that announced nothing stays English.
"""

import pytest

import pm
from agent import i18n
from speech.wake_word import listener
from tui_gateway import server
from tui_gateway.client_locale import remember_client_locale
from tui_gateway.transport import bind_transport, reset_transport


class _Transport:
    _closed = False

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
def wake_without_stt(monkeypatch):
    """A real requirements probe on a machine whose engine and mic are fine but STT is not set up."""
    monkeypatch.setattr(listener, "load_wake_word_config", lambda: {"provider": "openwakeword", "capture": "client"})
    monkeypatch.setattr(pm, "available", lambda _feature: True)
    monkeypatch.setattr(listener, "_audio_available", lambda: True)
    monkeypatch.setattr(listener, "_local_input_device_ready", lambda: True)
    monkeypatch.setattr(listener, "_stt_ready", lambda: False)
    monkeypatch.setattr(listener, "_tts_ready", lambda: True)
    monkeypatch.setattr(listener, "get_input_device_status", lambda _cfg=None: {"selector": "client"})


def _status(lang: str) -> dict:
    transport = _Transport()
    remember_client_locale(transport, lang)
    token = bind_transport(transport)
    try:
        return server.handle_request({"id": "s", "method": "wake.status",
                                      "params": {"surface": "gui", "client_capture": True}})["result"]
    finally:
        reset_transport(token)


@pytest.mark.parametrize(("lang", "hint"), [
    ("zh", "唤醒词需要先配置语音转文字，请运行 `hermes tools`（语音部分）或查看语音模式文档"),
    ("zh-hant", "喚醒詞需要先設定語音轉文字 — 請執行 `hermes tools`（語音區段），或參閱語音模式文件。"),
], ids=["zh", "zh-hant"])
def test_missing_stt_hint_is_in_the_connections_language(wake_without_stt, lang, hint):
    status = _status(lang)

    assert status["available"] is False
    assert status["hint"] == hint


def test_missing_stt_hint_stays_english_without_a_claim(wake_without_stt):
    assert _status("")["hint"] == (
        "Wake word needs speech-to-text configured — run `hermes tools` (Voice section) or see the voice-mode docs.")


def test_failing_engine_hint_is_in_the_connections_language(monkeypatch):
    monkeypatch.setattr(listener, "load_wake_word_config", lambda: {"enabled": True, "capture": "client"})
    monkeypatch.setattr(listener, "check_wake_word_requirements", lambda _cfg: {
        "available": True, "phrase": "hey hermes", "provider": "openwakeword", "hint": "", "capture": "client"})
    monkeypatch.setattr(listener, "owns_listener", lambda _owner: True)
    monkeypatch.setattr(listener, "is_listening", lambda: True)
    monkeypatch.setattr(listener, "audio_is_silent", lambda: False)
    monkeypatch.setattr(listener, "engine_error", lambda: "RuntimeError: boom")
    monkeypatch.setattr(listener, "get_input_device_status", lambda _cfg=None: {"selector": "client"})

    assert _status("zh")["hint"] == "唤醒引擎每一帧都出错，无法检测到唤醒短语：RuntimeError: boom"
