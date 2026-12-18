"""Unit tests for ``gateway.session_config._project`` directory validation and ``~`` expansion."""

import os
from pathlib import Path
from types import SimpleNamespace

from gateway.session_config import _project


def test_project_expands_tilde_and_rejects_missing_dir_on_local_backend(tmp_path, monkeypatch):
    real_dir = tmp_path / "workspace"
    real_dir.mkdir()
    fallback_dir = tmp_path / "fallback"
    fallback_dir.mkdir()
    monkeypatch.setenv("HOME", str(tmp_path))

    policy = SimpleNamespace(cwd=str(fallback_dir))
    cfg = {"terminal": {"backend": "local", "cwd": str(fallback_dir)}}

    # Existing directory with tilde expands to its real absolute path.
    expanded = _project({"cwd": "~/workspace"}, policy, cfg)
    assert expanded["cwd"] == os.path.abspath(str(real_dir))

    # Non-existent path falls back to the configured/policy cwd so callers can reject typos.
    missing = _project({"cwd": str(tmp_path / "does-not-exist")}, policy, cfg)
    assert missing["cwd"] == str(fallback_dir)


def test_project_preserves_remote_path_on_non_local_backend(tmp_path):
    fallback_dir = tmp_path / "fallback"
    fallback_dir.mkdir()
    policy = SimpleNamespace(cwd=str(fallback_dir))
    cfg = {"terminal": {"backend": "ssh", "cwd": str(fallback_dir)}}

    remote = _project({"cwd": "/remote/only/path"}, policy, cfg)
    assert remote["cwd"] == "/remote/only/path"
