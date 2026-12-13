"""Tool-surface cwd contract tests for gateway workspaces.

These cover the platform-neutral part of #29265: once the gateway has resolved
``TERMINAL_CWD``, the user-visible tool surfaces should agree on that workspace.

Unlike the system-prompt readers fixed in the gateway-cwd-resolver cluster
(agent/runtime_cwd.py), these tool sites already read ``TERMINAL_CWD``-first and
were deliberately left out of scope. This file is a *characterization* guard: it
pins the already-correct behavior so the supersession of PR #29365 is airtight
and a future refactor of these sites can't silently regress the contract.

The terminal's ``cd`` is part of the same contract: a gateway turn hands its
tools the session id as task id while the terminal records each ``cd`` under the
chat's session key, and every surface reads that record
(``tools.terminal_tool.tool_session_cwd``).
"""

from __future__ import annotations

import json
import os
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import patch

import pytest

from tools import code_execution_tool, terminal_tool
from tools.builtin.files import tool as file_tools


def test_terminal_env_config_uses_terminal_cwd(monkeypatch, tmp_path):
    """The terminal tool's default cwd should come from TERMINAL_CWD."""
    workspace = tmp_path / "workspace"
    workspace.mkdir()

    monkeypatch.setenv("TERMINAL_ENV", "local")
    monkeypatch.setenv("TERMINAL_CWD", str(workspace))

    config = terminal_tool._get_env_config()

    assert config["cwd"] == str(workspace)


def test_execute_code_project_mode_falls_back_when_terminal_cwd_missing(monkeypatch, tmp_path):
    """Invalid TERMINAL_CWD should not break execute_code project mode startup."""
    staging = tmp_path / "staging"
    staging.mkdir()

    monkeypatch.setenv("TERMINAL_CWD", str(tmp_path / "missing"))

    resolved = code_execution_tool._resolve_child_cwd("project", str(staging))

    assert Path(resolved).is_dir()
    assert Path(resolved) != tmp_path / "missing"


@pytest.fixture
def chat_workspace(tmp_path, monkeypatch):
    """A Desktop / Bot Mode chat's workspace (``TERMINAL_CWD``) on the local backend, with nothing recorded yet."""
    workspace = tmp_path / "ws"
    for rel in ("client/app.go", "server/main.go"):
        (workspace / rel).parent.mkdir(parents=True, exist_ok=True)
        (workspace / rel).write_text("needle\n")
    monkeypatch.setenv("HERMES_HOME", str(tmp_path / ".hermes"))
    monkeypatch.setenv("TERMINAL_ENV", "local")
    monkeypatch.setenv("TERMINAL_CWD", str(workspace))
    for table in ("_session_cwd", "_task_env_overrides", "_active_environments", "_container_aliases"):
        monkeypatch.setattr(terminal_tool, table, {})
    monkeypatch.setattr(file_tools, "_file_ops_cache", {})
    return workspace


@contextmanager
def _gateway_turn(session_key: str):
    """What ``gateway/run_turn_runner.py`` binds around a turn: the chat's routing key for approvals and cwd
    records, while the turn hands its tools the session id as ``task_id``. Yields that task id."""
    from approval.context import reset_current_session_key, set_current_session_key

    token = set_current_session_key(session_key)
    try:
        yield session_key.rsplit(":", 1)[-1]
    finally:
        reset_current_session_key(token)


def _same(a, b) -> bool:
    return os.path.realpath(a) == os.path.realpath(b)


@pytest.mark.platforms("posix")
def test_gateway_tool_surfaces_follow_the_terminal_cd(chat_workspace, tmp_path):
    """Every surface that resolves a relative path agrees with the terminal after its ``cd``. They looked the
    session's cwd record up by task id while the terminal keeps it under the session key, so in a Desktop chat
    read_file kept opening ``client/...`` from the workspace root after ``cd server``, and the model never saw
    that ``cd client && go test`` and ``git diff client/...`` would run in ``server/``."""
    from agent.subagents.child_run import _ChildRun

    server = chat_workspace / "server"
    with _gateway_turn("agent:main:local:dm:local-chat") as task_id:
        moved = json.loads(terminal_tool.terminal_tool("cd server", task_id=task_id))
        read = json.loads(file_tools.read_file_tool("main.go", task_id=task_id))
        written = json.loads(file_tools.write_file_tool("notes.txt", "x\n", task_id=task_id))
        found = json.loads(file_tools.search_tool("needle", path=".", task_id=task_id))
        listed = json.loads(file_tools.search_tool("*.go", target="files", path="..", task_id=task_id))
        opened = [json.loads(file_tools.read_file_tool(f, task_id=task_id)) for f in listed.get("files", [])]
        project_cwd = code_execution_tool._resolve_child_cwd("project", str(tmp_path), task_id=task_id)
        parent = type("Parent", (), {"_current_task_id": task_id})()
        child = type("Child", (), {"provider": "custom", "model": "m"})()
        with patch("agent.subagents.child_run._create_isolated_worktree", return_value=None):
            _ChildRun(child, parent, 0, "goal", "subagent-0-chat", None).seed_workspace()

    assert _same(moved["cwd"], server), moved
    assert "needle" in read.get("content", ""), read
    assert _same(written.get("resolved_path", ""), server / "notes.txt"), written
    assert [os.path.normpath(m["path"]) for m in found.get("matches", [])] == ["main.go"], found
    assert sorted(os.path.normpath(f) for f in listed.get("files", [])) == ["../client/app.go", "../server/main.go"]
    assert opened and not any(r.get("error") or r.get("not_found") for r in opened), opened
    assert _same(project_cwd, server)
    assert _same(terminal_tool.get_session_cwd("subagent-0-chat") or "", server)


@pytest.mark.platforms("posix")
def test_one_chats_cd_moves_no_other_chats_tools(chat_workspace):
    """Two chats share the profile's terminal env, so one's ``cd`` moves the env's live cwd; the other's reads,
    writes and searches still resolve in its own directory."""
    with _gateway_turn("agent:main:local:dm:local-a") as task_a:
        terminal_tool.terminal_tool("cd server", task_id=task_a)
    with _gateway_turn("agent:main:local:dm:local-b") as task_b:
        read = json.loads(file_tools.read_file_tool("client/app.go", task_id=task_b))
        listed = json.loads(file_tools.search_tool("*.go", target="files", path=".", task_id=task_b))
        written = json.loads(file_tools.write_file_tool("b.txt", "b\n", task_id=task_b))

    assert "needle" in read.get("content", ""), read
    assert sorted(os.path.normpath(f) for f in listed.get("files", [])) == ["client/app.go", "server/main.go"]
    assert _same(written.get("resolved_path", ""), chat_workspace / "b.txt"), written

