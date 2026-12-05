"""Desktop's Custom Endpoints Save keeps the model list Test last read from ``/models``.

A re-Test after the upstream changed its catalogue must save that list, not its union with
the old one: otherwise a retired model (and its per-model pins) can never leave the table or
the model picker.
"""

import pytest


@pytest.fixture
def client(_isolate_hermes_home):
    from starlette.testclient import TestClient

    from hermes_cli.web_server import _SESSION_HEADER_NAME, _SESSION_TOKEN, app

    client = TestClient(app)
    client.headers[_SESSION_HEADER_NAME] = _SESSION_TOKEN
    return client


ENDPOINT = {"id": "relay", "name": "relay", "base_url": "https://relay.example.com/v1", "model": "kept"}


def test_save_drops_models_the_new_catalogue_no_longer_lists(client):
    from hermes_cli.config import load_config

    client.post("/api/providers/custom-endpoints", json={
        **ENDPOINT, "models": ["kept", "retired"],
        "model_token_limits": {"kept": {"context_length": 200000}, "retired": {"context_length": 64000}},
    })
    client.post("/api/providers/custom-endpoints", json={**ENDPOINT, "models": ["kept", "added"]})

    entry = load_config()["providers"]["relay"]
    assert set(entry["models"]) == {"kept", "added"}
    assert entry["model_token_limits"] == {"kept": {"context_length": 200000}}
    row = next(e for e in client.get("/api/providers/custom-endpoints").json()["endpoints"] if e["id"] == "relay")
    assert row["models"] == ["kept", "added"]


def test_save_without_a_model_list_leaves_the_catalogue_alone(client):
    from hermes_cli.config import load_config

    client.post("/api/providers/custom-endpoints", json={**ENDPOINT, "models": ["kept", "other"]})
    client.post("/api/providers/custom-endpoints", json=ENDPOINT)  # older UI payload

    assert set(load_config()["providers"]["relay"]["models"]) == {"kept", "other"}
