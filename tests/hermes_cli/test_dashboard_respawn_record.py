"""A dashboard ``hermes update`` started again is one ``gateway migrate --backends`` can stop.

The update respawns each hand-started dashboard detached and exits, so on macOS the new process's
parent is launchd (ppid 1), like a launchd job's. The backend scan reported its supervisor as
unknown and ``--apply`` refused to stop it ("Its supervisor could not be identified"), after every
update. Real processes: the respawn runs in a child that exits, as the update does.
"""

from __future__ import annotations

import os
import signal
import subprocess
import sys
from contextlib import suppress
from pathlib import Path

import pytest

from tests.waiting import wait_until

_REPO = Path(__file__).resolve().parents[2]
_RESIDENT = "import os, sys, time\nopen(sys.argv[1], 'w').write(str(os.getpid()))\ntime.sleep(120)\n"


def _run_and_exit(code: str, *args: str) -> None:
    """Run *code* in a child of this test that exits, leaving what it started to launchd."""
    subprocess.run([sys.executable, "-c", code, *args], cwd=_REPO, check=True, timeout=60, env=os.environ.copy())


def _orphan(report: Path, *, via_update: bool) -> int:
    resident = [sys.executable, "-c", _RESIDENT, str(report)]
    if via_update:  # the update's own respawn, which also writes the record
        code = ("import json, sys\nfrom hermes_cli.main_dashboard import _respawn_dashboard_processes\n"
                "assert _respawn_dashboard_processes([json.loads(sys.argv[1])]) == []\n")
    else:  # a process some other program started detached
        code = ("import json, subprocess, sys\n"
                "subprocess.Popen(json.loads(sys.argv[1]), start_new_session=True, stdin=subprocess.DEVNULL)\n")
    import json
    _run_and_exit(code, json.dumps(resident))
    pid = wait_until(lambda: report.exists() and report.read_text().strip() and int(report.read_text()),
                     what="the resident to report")
    wait_until(lambda: _ppid(pid) == 1, what="the resident to be reparented to launchd")
    return pid


def _ppid(pid: int):
    from hermes_cli.dashboard_procs import _process_ppid
    return _process_ppid(pid)


def _classify(pid: int, monkeypatch):
    """The backend scan's verdict on *pid*, as ``gateway migrate --backends`` reads it."""
    from hermes_cli import gateway_migrate_backends as gmb
    monkeypatch.setattr(gmb, "_running_backends", lambda: [(pid, f"{sys.executable} -c resident")])
    return next(i.supervisor for i in gmb.collect_backends() if i.pid == pid)


@pytest.mark.platforms("macos")
@pytest.mark.live_system_guard_bypass  # the residents are launchd orphans by design: cleanup signals them
def test_a_dashboard_the_update_respawned_is_hand_started_and_an_unknown_orphan_stays_unknown(tmp_path, monkeypatch):
    home = tmp_path / "home"
    home.mkdir()
    monkeypatch.setenv("HERMES_HOME", str(home))
    pids: list[int] = []
    try:
        pids.append(_orphan(tmp_path / "respawned", via_update=True))
        pids.append(_orphan(tmp_path / "other", via_update=False))

        assert _classify(pids[0], monkeypatch) == "manual", "the update's respawn is still reported with no supervisor"
        # A ppid-1 process the update did not start may be any launchd job: never stopped on a guess.
        assert _classify(pids[1], monkeypatch) == "unknown"
    finally:
        for pid in pids:
            with suppress(ProcessLookupError):
                os.kill(pid, signal.SIGKILL)


@pytest.mark.platforms("posix")
def test_the_record_forgets_a_respawned_dashboard_once_its_pid_runs_something_else(tmp_path, monkeypatch):
    from hermes_cli.dashboard_respawn_record import record_respawned, respawned_pids
    monkeypatch.setenv("HERMES_HOME", str(tmp_path / "home"))
    first = subprocess.Popen([sys.executable, "-c", "import time; time.sleep(120)"])
    try:
        record_respawned([first.pid])
        assert respawned_pids() == {first.pid}
    finally:
        first.kill()
        first.wait()
    assert respawned_pids() == set()  # gone, and a recycled pid would carry another start time
