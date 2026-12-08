"""A custom endpoint may pin each model's protocol (``models.<id>.api_mode``).

One relay often fronts Chat Completions, Responses, Anthropic Messages and Gemini generateContent
models at once; the entry-level ``api_mode`` sent every model down one wire. The pin must reach the
runtime for that model (new chat, ``/model``, resume), leave unpinned models on the entry's
protocol, and a Gemini pin must get the Google provider's native client on the relay URL.
The Google provider ships as a catalog plugin, so a stub ``gemini`` profile stands in for it.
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


class _NativeClient:
    def __init__(self, **kwargs):
        self.kwargs = kwargs
        self.base_url = kwargs.get("base_url")


@pytest.fixture
def gemini_provider():
    """A ``gemini`` profile whose native-wire client records how the runtime built it."""
    import hermes_cli.auth
    import providers
    from providers.base import ProviderProfile

    class StubGemini(ProviderProfile):
        def create_client(self, **client_kwargs):
            return _NativeClient(**client_kwargs) if client_kwargs.get("native_wire") else None

    providers.list_providers()  # discovery first, so the stub survives it
    tables = (providers._REGISTRY, providers._SOURCES, hermes_cli.auth.PROVIDER_REGISTRY)
    saved = [(table, table.get("gemini")) for table in tables]
    providers.register_provider(StubGemini(
        name="gemini", base_url="https://generativelanguage.googleapis.com/v1beta", api_mode="chat_completions"))
    yield
    for table, value in saved:
        if value is None:
            table.pop("gemini", None)
        else:
            table["gemini"] = value
    providers._PROVIDER_LIST_CACHE = None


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


def test_a_gemini_pin_gets_the_native_client_on_the_relay_url(home, gemini_provider):
    from agent.agent_runtime_helpers import _provider_supplied_client

    kwargs = {"api_key": "sk-test", "base_url": "https://relay.example/v1"}
    client = _provider_supplied_client(SimpleNamespace(provider="custom:relay", model="gemini-x"), kwargs)

    assert isinstance(client, _NativeClient)
    assert client.base_url == "https://relay.example/v1"
    # Any other model on the same endpoint keeps the standard client path.
    assert _provider_supplied_client(SimpleNamespace(provider="custom:relay", model="gpt-x"), kwargs) is None


def test_auxiliary_tasks_follow_the_pin(home, gemini_provider):
    from agent.auxiliary_client import resolve_provider_client

    client, model = resolve_provider_client("custom:relay", model="gemini-x")

    assert model == "gemini-x"
    assert isinstance(client, _NativeClient)
    assert client.base_url == "https://relay.example/v1"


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


GEMINI_ENDPOINT = """
  gem:
    name: gem
    base_url: https://gem.example/v1beta
    key_env: RELAY_KEY
    model: g1
    transport: gemini_generate_content
    models:
      g1: {}
      c1: {api_mode: chat_completions}
"""


@pytest.fixture
def gemini_home(home):
    config = home / "config.yaml"
    config.write_text(config.read_text(encoding="utf-8") + GEMINI_ENDPOINT, encoding="utf-8")
    return home


def test_an_endpoint_pinned_to_gemini_runs_every_unpinned_model_through_the_native_client(
        gemini_home, gemini_provider):
    from agent.agent_runtime_helpers import _provider_supplied_client
    from agent.auxiliary_client import resolve_provider_client
    from hermes_cli.runtime_provider import resolve_runtime_provider

    # The runtime records the transport generateContent rides on, never a mode no transport serves.
    assert resolve_runtime_provider(requested="custom:gem", target_model="g1")["api_mode"] == "chat_completions"
    kwargs = {"api_key": "sk-test", "base_url": "https://gem.example/v1beta"}
    assert isinstance(_provider_supplied_client(SimpleNamespace(provider="custom:gem", model="g1"), kwargs),
                      _NativeClient)
    assert isinstance(resolve_provider_client("custom:gem", model="g1")[0], _NativeClient)
    # A model pinned to another wire leaves the endpoint's.
    assert _provider_supplied_client(SimpleNamespace(provider="custom:gem", model="c1"), kwargs) is None


def test_the_desktop_saves_lists_and_mirrors_an_endpoint_pinned_to_gemini(home):
    import hermes_cli.web_routers.config_env as mod
    from hermes_cli.web_models import CustomEndpointUpdate

    body = CustomEndpointUpdate(id="relay", name="relay", base_url="https://relay.example/v1", api_key="",
                                model="gpt-x", api_mode="gemini_generate_content", models=["gpt-x"])
    assert mod.upsert_custom_endpoint(body)["ok"] is True

    saved = yaml.safe_load((home / "config.yaml").read_text(encoding="utf-8"))
    assert saved["providers"]["relay"]["api_mode"] == "gemini_generate_content"
    # The main slot's mirror names the transport; the runtime picks the client from the entry.
    assert saved["model"]["api_mode"] == "chat_completions"
    listed = next(row for row in mod.list_custom_endpoints()["endpoints"] if row["id"] == "relay")
    assert listed["api_mode"] == "gemini_generate_content"


def test_test_probes_a_gemini_endpoint_the_way_its_client_calls_it():
    from hermes_cli.web_routers.config_env import _probe_auth_headers
    from hermes_cli.web_server_profiles import _parse_model_entries

    assert _probe_auth_headers("gemini_generate_content", "k", "bearer", "https://gem.example/v1beta") == {
        "x-goog-api-key": "k"}
    resp = SimpleNamespace(is_success=True, json=lambda: {
        "models": [{"name": "models/gemini-4-neon"}, {"name": "models/gemini-4-argon"}]})
    assert [row["id"] for row in _parse_model_entries(resp)] == ["gemini-4-neon", "gemini-4-argon"]
