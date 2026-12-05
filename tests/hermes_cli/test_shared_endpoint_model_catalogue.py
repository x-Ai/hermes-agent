"""A profile that shares the default profile's providers lists the default profile's catalogue of a
shared custom endpoint, not ``/models`` rows it cached itself.

Every profile caches an endpoint's ``/models`` answer in its own ``provider_models_cache.json``, and
the picker serves that over the declared ``models:`` for up to a week. So after the default profile
re-tested and saved a changed catalogue (or refreshed its picker), a sharing bot kept offering the
retired models and never the new ones — in Settings → Model → Main model and in the bot's editor.
"""

from __future__ import annotations

from pathlib import Path

import pytest

RELAY = "https://relay.example.com/v1"
PIN_RELAY = f"model:\n  provider: relay\n  default: kept\n  base_url: {RELAY}\n"


@pytest.fixture
def relay(tmp_path, monkeypatch):
    """The default profile, two profiles sharing its providers (one runs on the relay, one does not),
    an island with its own copy of the relay, and the relay's live catalogue (mutable)."""
    root = tmp_path / ".hermes"
    root.mkdir()
    monkeypatch.setattr(Path, "home", lambda: tmp_path)  # profile sharing is HOME-anchored
    monkeypatch.setenv("HERMES_HOME", str(root))
    monkeypatch.setattr("hermes_cli.auth._auth_file_path", lambda: root / "auth.json")
    (root / "config.yaml").write_text(PIN_RELAY, encoding="utf-8")
    (root / ".env").write_text("", encoding="utf-8")
    profiles = {
        "bot": PIN_RELAY,
        "other": "model:\n  provider: openrouter\n  default: x\n",
        "island": PIN_RELAY + f"providers:\n  relay:\n    name: relay\n    base_url: {RELAY}\n"
                              "    api_key: sk-relay\n    models:\n      kept: {}\n      retired: {}\n",
    }
    for name, config in profiles.items():
        home = root / "profiles" / name
        home.mkdir(parents=True)
        (home / "config.yaml").write_text(config, encoding="utf-8")
        if name != "island":
            (home / "profile.yaml").write_text("share_providers: true\n", encoding="utf-8")
    catalogue = ["kept", "retired"]
    monkeypatch.setattr("hermes_cli.models.fetch_api_models", lambda *_a, **_kw: list(catalogue))
    monkeypatch.setattr("agent.models_dev.fetch_models_dev", dict)
    _save(catalogue)
    # Each profile caches the relay's /models answer in its own home (a picker refresh is what
    # probes an endpoint a profile does not run on).
    for profile in (None, "bot", "island"):
        _listed(profile)
    _listed("other", refresh=True)
    return catalogue


def _save(models: list[str]) -> None:
    """The default profile's Custom Endpoints Save after a Test: the list /models returned."""
    from hermes_cli.web_models import CustomEndpointUpdate
    from hermes_cli.web_routers.config_env import upsert_custom_endpoint
    upsert_custom_endpoint(CustomEndpointUpdate(
        id="relay", name="relay", base_url=RELAY, model=models[0], api_key="sk-relay", models=list(models)))


def _listed(profile: str | None = None, *, refresh: bool = False) -> list[str]:
    """The relay row of the model options the Desktop reads for ``profile`` (None: the default)."""
    from hermes_cli.inventory import build_model_options_payload, load_picker_context
    from hermes_cli.web_server_profiles import _config_profile_scope
    with _config_profile_scope(profile):
        payload = build_model_options_payload(load_picker_context(), refresh=refresh)
    return next(row["models"] for row in payload["providers"] if row["slug"] == "relay")


def test_a_catalogue_the_default_profile_saves_reaches_every_sharing_profile(relay):
    relay[:] = ["kept", "added"]
    _save(relay)

    for profile in (None, "bot", "other"):
        assert _listed(profile) == ["kept", "added"], profile
    assert _listed("island") == ["kept", "retired"]  # an island keeps its own cache


def test_a_default_profile_picker_refresh_reaches_every_sharing_profile(relay):
    relay.append("added")
    _listed(refresh=True)

    for profile in ("bot", "other"):
        assert _listed(profile) == ["kept", "retired", "added"], profile
    assert _listed("island") == ["kept", "retired"]
