"""``accept_omitted_bearer`` (``agent/endpoint_auth.py``) wraps every client a named custom endpoint's
OpenAI-wire builder returns, including the stand-in that ``aux_probe_mode`` returns while a tool's
availability check runs."""

from tools.vision_tools import check_video_requirements


def test_a_named_custom_main_provider_keeps_the_vision_check_answering(tmp_path, monkeypatch):
    """The vision and video tools' check resolves the main provider's client in probe mode, where the
    builder answers a stub that raises on every attribute it was not built with. The auth wrapper must
    hand that stub back untouched: a raise reaches the registry, which drops ``vision_analyze`` and
    ``video_analyze`` from the turn."""
    home = tmp_path / ".hermes"
    home.mkdir()
    monkeypatch.setenv("HERMES_HOME", str(home))
    monkeypatch.setenv("LAB_API_KEY", "sk-probe")
    (home / "config.yaml").write_text(
        "model:\n  default: lab-model\n  provider: lab\n  base_url: https://llm.lab.invalid/v1\n"
        "  key_env: LAB_API_KEY\n"
        "providers:\n  lab:\n    base_url: https://llm.lab.invalid/v1\n")
    assert check_video_requirements() is True
