"""Which running dashboards ``hermes update`` itself started again.

An update stops each hand-started dashboard and respawns it detached; the update then exits, so on
macOS the new process's parent is launchd (ppid 1), exactly like a launchd job's. The backend scan
(``gateway migrate --backends``) cannot tell the two apart from the process table alone and reports
the backend's supervisor as unknown, which ``--apply`` refuses. This record names those processes by
pid *and* start time, so a recycled pid never matches.

It lives under the install root, not a profile home: one update respawns the dashboards of every
profile, and a profile's migrate run reads the same record.
"""

from __future__ import annotations

import contextlib
from pathlib import Path
from typing import Iterable

_RECORD = ("gateway", "dashboard_respawns.json")


def _record_path() -> Path:
    from hermes_constants import get_default_hermes_root
    return get_default_hermes_root().joinpath(*_RECORD)


def _live_entries(entries: Iterable) -> dict[int, int]:
    """``{pid: start_time}`` of the recorded processes that still run with their recorded start time."""
    from gateway.status import get_process_start_time
    live: dict[int, int] = {}
    for entry in entries:
        if not isinstance(entry, dict):
            continue
        pid, start = entry.get("pid"), entry.get("start_time")
        if isinstance(pid, int) and isinstance(start, int) and get_process_start_time(pid) == start:
            live[pid] = start
    return live


def _read() -> list:
    from utils.files import read_json_or_empty
    entries = read_json_or_empty(_record_path()).get("respawned")
    return entries if isinstance(entries, list) else []


def record_respawned(pids: Iterable[int]) -> None:
    """Add *pids* (just respawned, still running) to the record; entries of exited processes drop out."""
    from gateway.status import get_process_start_time
    from utils.files import atomic_json_write
    live = _live_entries(_read())
    for pid in pids:
        if (start := get_process_start_time(pid)) is not None:
            live[pid] = start
    path = _record_path()
    # Losing the record only costs the migrate tool its automatic stop; the update itself succeeded.
    with contextlib.suppress(OSError):
        path.parent.mkdir(parents=True, exist_ok=True)
        atomic_json_write(path, {"respawned": [{"pid": p, "start_time": s} for p, s in sorted(live.items())]})


def respawned_pids() -> set[int]:
    """Pids of running dashboards ``hermes update`` started again (pid and start time both match)."""
    return set(_live_entries(_read()))
