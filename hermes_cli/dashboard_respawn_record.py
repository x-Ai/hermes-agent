"""Which running dashboards ``hermes update`` itself started again.

The update respawns each hand-started dashboard detached and exits, so on macOS the new process's
parent is launchd (ppid 1), like a launchd job's, and the backend scan cannot name its supervisor.
Only the spawner knows; this record says so, by pid *and* start time so a recycled pid never matches.
It lives under the install root because one update respawns every profile's dashboards.
"""

from __future__ import annotations

import contextlib
from pathlib import Path
from typing import Iterable

from gateway.status import get_process_start_time
from hermes_constants import get_default_hermes_root
from utils.files import atomic_json_write, read_json_or_empty


def _path() -> Path:
    return get_default_hermes_root() / "gateway" / "dashboard_respawns.json"


def _live() -> dict[str, int]:
    """``{pid: start_time}`` of the recorded processes still running with their recorded start time."""
    return {pid: start for pid, start in read_json_or_empty(_path()).items()
            if pid.isdigit() and start == get_process_start_time(int(pid))}


def record_respawned(pids: Iterable[int]) -> None:
    """Add *pids* (just respawned, still running); entries of exited processes drop out."""
    live = _live()
    live.update({str(pid): start for pid in pids if (start := get_process_start_time(pid)) is not None})
    # A lost record only costs the migrate tool its automatic stop; the update itself succeeded.
    with contextlib.suppress(OSError):
        _path().parent.mkdir(parents=True, exist_ok=True)
        atomic_json_write(_path(), live)


def respawned_pids() -> set[int]:
    """Pids of running dashboards ``hermes update`` started again."""
    return {int(pid) for pid in _live()}
