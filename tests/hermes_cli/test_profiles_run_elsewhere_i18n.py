"""Fork: the "runs elsewhere" refusal (``shared.run_elsewhere.*``) reads in the profile's language without
initializing the home it refuses. ``load_config`` seeds SOUL.md and the directory skeleton into the home it
reads, and upstream's contract is that a home a plugin runs elsewhere gets nothing written on this host, so
the refusal resolves its language from config.yaml as written (``agent.i18n.language_without_loading_config``).
"""

from __future__ import annotations

from pathlib import Path

import pytest

from agent import i18n
from hermes_cli import profiles_run_elsewhere as pre

PLUGIN = "sandbox-plugin"


@pytest.fixture
def marked(tmp_path, monkeypatch):
    """The named profile ``ops`` as this process's home, its config.yaml in Chinese, marked as run elsewhere."""
    root = tmp_path / ".hermes"
    ops = root / "profiles" / "ops"
    ops.mkdir(parents=True)
    (root / "config.yaml").write_text("{}\n", encoding="utf-8")
    (ops / "config.yaml").write_text("display:\n  language: zh\n", encoding="utf-8")
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    monkeypatch.setenv("HERMES_HOME", str(ops))
    monkeypatch.delenv("HERMES_LANGUAGE", raising=False)
    pre.mark_profile_run_elsewhere("ops", PLUGIN, root=root)
    i18n.reset_language_cache()
    yield ops
    i18n.reset_language_cache()


def _files(folder: Path) -> dict[str, bytes]:
    return {path.name: path.read_bytes() for path in folder.iterdir() if path.is_file()}


def test_the_refusal_reads_in_the_profiles_language_and_writes_nothing_into_its_home(marked):
    before = _files(marked)
    with pytest.raises(pre.ProfileRunsElsewhere) as refused:
        pre.require_home_runs_here()
    marker = pre.run_elsewhere_dir() / "ops.json"
    assert str(refused.value) == i18n.t("shared.run_elsewhere.by_plugin", lang="zh", profile="ops", plugin=PLUGIN,
                                        marker=marker)
    assert _files(marked) == before  # no SOUL.md, nothing else
    assert not (marked / "sessions").exists()


def test_a_client_claim_still_wins_over_the_profiles_language(marked):
    token = i18n.bind_client_language("zh-hant")
    try:
        message = pre.run_elsewhere_refusal()
    finally:
        i18n.reset_client_language(token)
    assert message is not None and PLUGIN in message
    assert message == i18n.t("shared.run_elsewhere.by_plugin", lang="zh-hant", profile="ops", plugin=PLUGIN,
                             marker=pre.run_elsewhere_dir() / "ops.json")
