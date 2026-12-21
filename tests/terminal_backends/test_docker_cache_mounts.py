"""Tests for Docker profile cache mounts and pruned-archive mount gating."""

from __future__ import annotations

import pytest

from terminal_backends import docker as docker_env
from tests.terminal_backends.test_docker_environment import _make_dummy_env, _mock_subprocess_run
from tools.results import archive_pruned_originals


@pytest.mark.parametrize("persistent", [False, True])
def test_profile_cache_mounts_require_persistent_filesystem(monkeypatch, tmp_path, persistent):
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    monkeypatch.setattr(docker_env, "find_docker", lambda: "/usr/bin/docker")
    calls = _mock_subprocess_run(monkeypatch)

    _make_dummy_env(persistent_filesystem=persistent, persist_across_processes=False)

    args = next(cmd for cmd, _ in calls if cmd[1] == "run")
    for subdir in ("cache/documents", "cache/images", "attachments", "images", "composer-pastes"):
        source = str(tmp_path / subdir)
        if persistent:
            assert f"{source}:/root/.hermes/{subdir}:ro" in args
        else:
            assert not any(arg.startswith(f"{source}:") for arg in args)


@pytest.mark.parametrize("persistent", [False, True])
def test_prune_only_points_to_mounted_archives(monkeypatch, tmp_path, persistent):
    monkeypatch.setenv("HERMES_HOME", str(tmp_path))
    monkeypatch.setenv("TERMINAL_ENV", "docker")
    monkeypatch.setenv("TERMINAL_CONTAINER_PERSISTENT", str(persistent))
    monkeypatch.setattr(docker_env, "find_docker", lambda: "/usr/bin/docker")
    calls = _mock_subprocess_run(monkeypatch)
    _make_dummy_env(persistent_filesystem=persistent, persist_across_processes=False)
    args = next(cmd for cmd, _ in calls if cmd[1] == "run")
    original = [{"role": "tool", "content": "full result"}]
    rows, paths, kept = archive_pruned_originals(original, [{"role": "tool", "content": "short"}], "s1")
    mount = f"{tmp_path}/cache/pruned:/root/.hermes/cache/pruned:ro"
    if mount in args:
        assert paths and "/root/.hermes/cache/pruned/" in rows[0]["content"]
    else:
        assert rows == original
        assert not paths and kept == 1
