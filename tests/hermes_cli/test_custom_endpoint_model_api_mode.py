"""A custom endpoint may pin each model's protocol (``models.<id>.api_mode``).

One relay often fronts Chat Completions, Responses, Anthropic Messages and Gemini generateContent
models at once; the entry-level ``api_mode`` sent every model down one wire. The pin must reach the
runtime for that model (new chat, ``/model``, resume), leave unpinned models on the entry's
protocol, and a Gemini pin must get the Google provider's native client on the relay URL.
"""

from __future__ import annotations

from pathlib import Path
from types import SimpleNamespace

import pytest

import hermes_yaml as yaml

CONFIG = """model:
  provider: custom:relay
  default: gpt-x
providers:
  relay:
    name: relay
    base_url: https://relay.example/v1
    key_env: RELAY_KEY
    model: gpt-x
    api_mode: chat_completions
    models:
      gpt-x: {}
      claude-x: {api_mode: anthropic_messages}
      resp-x: {api_mode: codex_responses}
      gemini-x: {api_mode: gemini_generate_content}
  plain:
    name: plain
    base_url: https://plain.example/v1
    key_env: RELAY_KEY
    model: p1
    api_mode: codex_responses
    models:
      p1: {}
"""


@pytest.fixture
def home(tmp_path, monkeypatch):
    root = tmp_path / ".hermes"
    root.mkdir()
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    monkeypatch.setenv("HERMES_HOME", str(root))
    (root / "config.yaml").write_text(CONFIG, encoding="utf-8")
    (root / ".env").write_text("RELAY_KEY=sk-test\n", encoding="utf-8")
    return root


@pytest.mark.parametrize(("model", "api_mode"), [
    ("claude-x", "anthropic_messages"),
    ("resp-x", "codex_responses"),
    # generateContent is not a transport: it runs on chat_completions through the Google client.
    ("gemini-x", "chat_completions"),
    ("gpt-x", "chat_completions"),
])
def test_the_runtime_speaks_each_models_own_protocol(home, model, api_mode):
    from hermes_cli.runtime_provider import resolve_runtime_provider

    runtime = resolve_runtime_provider(requested="custom:relay", target_model=model)

    assert runtime["api_mode"] == api_mode
    assert runtime["base_url"] == "https://relay.example/v1"


def test_moving_off_a_pinned_model_returns_to_the_endpoint_protocol(home):
    """``/model`` and resume re-derive the wire per model, so a pinned model's wire never sticks."""
    from hermes_cli.model_switch import model_derived_api_mode
    from hermes_cli.runtime_provider import current_custom_provider_api_mode

    assert model_derived_api_mode("custom:relay", "claude-x") == "anthropic_messages"
    assert model_derived_api_mode("custom:relay", "gpt-x") == "chat_completions"
    assert model_derived_api_mode("relay", "resp-x") == "codex_responses"
    assert current_custom_provider_api_mode("custom:relay", model="claude-x") == "anthropic_messages"
    # An endpoint without per-model pins keeps one wire, decided where it always was.
    assert model_derived_api_mode("custom:plain", "p1") is None


def test_a_gemini_pin_gets_the_native_client_on_the_relay_url(home):
    from agent.agent_runtime_helpers import _provider_supplied_client
    from plugins.model_providers.google.native_adapter import GeminiNativeClient

    kwargs = {"api_key": "sk-test", "base_url": "https://relay.example/v1"}
    client = _provider_supplied_client(SimpleNamespace(provider="custom:relay", model="gemini-x"), kwargs)

    assert isinstance(client, GeminiNativeClient)
    assert client.base_url == "https://relay.example/v1"
    # Any other model on the same endpoint keeps the standard client path.
    assert _provider_supplied_client(SimpleNamespace(provider="custom:relay", model="gpt-x"), kwargs) is None


def test_auxiliary_tasks_follow_the_pin(home):
    from agent.auxiliary_client import resolve_provider_client
    from plugins.model_providers.google.native_adapter import GeminiNativeClient

    client, model = resolve_provider_client("custom:relay", model="gemini-x")

    assert model == "gemini-x"
    assert isinstance(client, GeminiNativeClient)


def test_the_desktop_saves_lists_and_clears_a_models_protocol(home):
    import hermes_cli.web_routers.config_env as mod
    from hermes_cli.web_models import CustomEndpointUpdate

    def save(**model_api_modes):
        return mod.upsert_custom_endpoint(CustomEndpointUpdate(
            id="relay", name="relay", base_url="https://relay.example/v1", api_key="", model="gpt-x",
            models=["gpt-x", "claude-x", "resp-x", "gemini-x"], model_api_modes=model_api_modes))

    assert save(**{"gpt-x": "codex_responses", "claude-x": ""})["ok"] is True

    rows = yaml.safe_load((home / "config.yaml").read_text(encoding="utf-8"))["providers"]["relay"]["models"]
    assert rows["gpt-x"]["api_mode"] == "codex_responses"
    assert "api_mode" not in rows["claude-x"]
    # A model the payload does not mention keeps its pin.
    assert rows["gemini-x"]["api_mode"] == "gemini_generate_content"
    listed = next(row for row in mod.list_custom_endpoints()["endpoints"] if row["id"] == "relay")
    assert listed["model_api_modes"] == {
        "gpt-x": "codex_responses", "resp-x": "codex_responses", "gemini-x": "gemini_generate_content"}
