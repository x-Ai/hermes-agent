"""A workspace move clears the saved terminal cwd too (#41128 follow-up): the next command after a
move runs in the new folder even when the session had ``cd``-ed before it. The file tools read the
same record, so they agree with the terminal before and after the move."""
import json
import os

import pytest

from gateway.session_terminal_cwd import persist_turn_cwd, restore_turn_cwd
from tests.fixtures.storage_holder import raw_holder
from tests.gateway.test_session_resume_config_refresh import (
    _Backend, _call, _connect, _home, _mutate, _owner_authority, _policy, _terminal)


def _read(authority, sid, path):
    """One read_file as the session's turn makes it: ``_terminal``'s binding (the route as session key,
    the session id as task id)."""
    from gateway.session_context import clear_session_vars, set_session_vars
    from gateway.session_policy import policy_scope
    from tools.registry import registry
    tokens = set_session_vars(platform='local', session_key=authority.sessions[sid].route, session_id=sid)
    try:
        with policy_scope(_policy(authority, sid), authority=authority):
            return json.loads(registry.dispatch('read_file', {'path': path}, task_id=sid))
    finally:
        clear_session_vars(tokens)


@pytest.mark.asyncio
@pytest.mark.platforms('posix')
async def test_file_tools_start_in_each_sessions_folder_follow_its_own_cd_and_its_move(tmp_path, monkeypatch):
    """Bot Mode runs each group member in its own session, created in the folder the room picks for it
    (its own folder, else the thread's, else the room's) and moved when that pick changes. Its file tools
    agree with its terminal: they start in its folder, follow its own ``cd`` and never another session's,
    and a move after a ``cd`` wins, because the move drops the record the ``cd`` left."""
    from tools import terminal_tool
    from tools.builtin.files import tool as file_tools
    monkeypatch.setattr(terminal_tool, '_active_environments', {})
    monkeypatch.setattr(terminal_tool, '_session_cwd', {})
    monkeypatch.setattr(file_tools, '_file_ops_cache', {})
    home = _home(monkeypatch)
    files = ('alpha/top.txt', 'alpha/sub/inner.txt', 'beta/notes.txt', 'beta/other.txt', 'gamma/notes.txt')
    for rel in files:
        (tmp_path / rel).parent.mkdir(parents=True, exist_ok=True)
        (tmp_path / rel).write_text(f'{rel} body\n')
    store, authority = await _owner_authority(home)
    owner = _connect(authority)

    async def member(name):  # the Desktop's member-session create (group-turns.ts): a picked folder
        return (await _call(owner, 'session.create', request_id=name, source='gui', cwd=str(tmp_path / name),
                            cwd_explicit=True, follow_profile_config=True))['session_id']

    def content(sid, path):  # each file is read once: a repeat read answers "unchanged" without content
        return _read(authority, sid, path).get('content', '')
    try:
        alpha, beta = await member('alpha'), await member('beta')
        assert 'alpha/top.txt body' in content(alpha, 'top.txt')
        assert 'beta/notes.txt body' in content(beta, 'notes.txt')
        assert _terminal(authority, alpha, 'cd sub')['exit_code'] == 0
        assert 'alpha/sub/inner.txt body' in content(alpha, 'inner.txt')
        assert 'beta/other.txt body' in content(beta, 'other.txt')
        await _mutate(owner, store, alpha, 'move', 'workspace', {'cwd': str(tmp_path / 'gamma')})
        assert 'gamma/notes.txt body' in content(alpha, 'notes.txt')
        pwd = _terminal(authority, alpha, 'pwd')['output'].strip()
        assert os.path.realpath(pwd) == os.path.realpath(tmp_path / 'gamma')
    finally:
        await owner.close()
        store.close_all_db_handles()


@pytest.mark.asyncio
async def test_a_workspace_move_after_a_cd_runs_the_next_command_in_the_new_folder(tmp_path, monkeypatch):
    from tools import terminal_tool
    built = []
    monkeypatch.setattr(terminal_tool, '_active_environments', {})
    monkeypatch.setattr(terminal_tool, '_session_cwd', {})
    monkeypatch.setattr(terminal_tool, '_pre_exec_block', lambda *a, **k: None)
    monkeypatch.setattr(terminal_tool, '_create_configured_env',
                        lambda config, env_type, **k: built.append(_Backend(env_type, k['cwd'])) or built[-1])
    home = _home(monkeypatch)
    sub, moved = tmp_path / 'sub', tmp_path / 'tree'
    sub.mkdir(), moved.mkdir()
    store, authority = await _owner_authority(home)
    owner = _connect(authority)

    def turn(sid, command):  # TurnRunner.run_sync's order around the turn
        route, policy = authority.sessions[sid].route, _policy(authority, sid)
        start = restore_turn_cwd(authority.runner, route, policy)
        try:
            _terminal(authority, sid, command)
        finally:
            persist_turn_cwd(authority.runner, route, start)
    try:
        sid = (await _call(owner, 'session.create', request_id='t', source='cli', cwd=str(tmp_path)))['session_id']
        turn(sid, f'cd {sub}')
        await _mutate(owner, store, sid, 'move', 'workspace', {'cwd': str(moved)})
        turn(sid, 'pwd')
        assert built[-1].ran[-1] == str(moved), [(backend.cwd, backend.ran) for backend in built]
    finally:
        await owner.close()
        store.close_all_db_handles()


@pytest.mark.asyncio
async def test_a_refresh_whose_cwd_save_fails_still_publishes_its_committed_policy(tmp_path, monkeypatch):
    """The refresh commits the new policy, then drops the session's saved cwd. A routing store that
    refuses that save (here: state.db rejects it and the sessions.json fallback is a directory) must
    not leave the live policy behind the committed one: restore refuses that pair, and a retry finds
    nothing moved and never publishes."""
    import json
    from gateway.session_contract import SessionRef
    from gateway.session_local_recovery import restore_local_session
    from gateway.session_policy import restore_policy
    from gateway.session_policy_refresh import commit_refresh
    from tests.gateway.test_session_resume_config_refresh import AFTER
    home = _home(monkeypatch)
    store, authority = await _owner_authority(home)
    owner = _connect(authority)
    try:
        sid = (await _call(owner, 'session.create', request_id='t', source='cli', cwd=str(tmp_path)))['session_id']
        assert store.set_session_metadata(authority.sessions[sid].route, 'terminal_cwd', str(tmp_path))
        mirror = store.sessions_dir / 'sessions.json'
        mirror.unlink(missing_ok=True)
        mirror.mkdir()
        raw_holder(store.persistence)._write_sql("CREATE TRIGGER refuse_routes BEFORE DELETE ON gateway_routing "
                                                 "BEGIN SELECT RAISE(ABORT, 'routing disk unavailable'); END")
        (home / 'config.yaml').write_text(AFTER)
        assert await commit_refresh(authority, SessionRef(authority.profile_id, sid))
        stored = restore_policy(authority.persistence.bindings.receipt(sid).policy)
        backends = [json.loads(p.terminal_json)['TERMINAL_ENV'] for p in (stored, _policy(authority, sid))]
        assert backends == ['docker', 'docker']
        raw_holder(store.persistence)._write_sql('DROP TRIGGER refuse_routes')
        mirror.rmdir()
        restore_local_session(authority, sid)
    finally:
        await owner.close()
        store.close_all_db_handles()
