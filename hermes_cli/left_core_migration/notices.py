"""Outcome notices no terminal showed: kept in the home and delivered once, to the next turn someone
sees (:func:`claim_kept_notices`), or deferred to the startup-warning sink.
"""

from __future__ import annotations

import logging
from contextlib import contextmanager
from pathlib import Path
from typing import Any

logger = logging.getLogger(__name__)


class DeferredNotice(str):
    """A localized notice string that also carries its i18n catalog key and format kwargs so
    :func:`_queue_notice` can store the key on disk and :func:`_claim_notices` can render it in
    the claiming turn's bound language (e.g. a Desktop client's OS locale when ``display.language``
    is unset). Behaves as an ordinary rendered ``str`` everywhere else (logs, CLI ``say()``)."""

    __slots__ = ("i18n_key", "i18n_kwargs", "i18n_prefix")

    def __new__(cls, key: str, *, _prefix: str = "", **kwargs: Any):
        from agent.i18n import t

        rendered = _prefix + t(key, **kwargs)
        obj = str.__new__(cls, rendered)
        obj.i18n_key = key
        obj.i18n_kwargs = kwargs
        obj.i18n_prefix = _prefix
        return obj

    def strip(self, chars: str | None = None) -> str:
        if chars is None:
            return DeferredNotice(self.i18n_key, **self.i18n_kwargs)
        return str.strip(self, chars)


def _encode_value(value: Any) -> Any:
    if isinstance(value, DeferredNotice):
        return {"__i18n__": _encode_deferred(value)}
    if isinstance(value, (str, int, float, bool)) or value is None:
        return value
    return str(value)


def _encode_deferred(notice: DeferredNotice) -> dict[str, Any]:
    spec: dict[str, Any] = {
        "k": notice.i18n_key,
        "a": {k: _encode_value(v) for k, v in notice.i18n_kwargs.items()},
    }
    if notice.i18n_prefix:
        spec["p"] = notice.i18n_prefix
    return spec


def _decode_value(value: Any) -> Any:
    if isinstance(value, dict) and isinstance(value.get("__i18n__"), dict):
        return _render_deferred(value["__i18n__"])
    return value


def _render_deferred(spec: dict[str, Any]) -> str:
    from agent.i18n import t

    key = spec.get("k")
    if not isinstance(key, str) or not key:
        return str(spec)
    raw_args = spec.get("a")
    kwargs = {k: _decode_value(v) for k, v in raw_args.items()} if isinstance(raw_args, dict) else {}
    prefix = spec.get("p")
    return (prefix if isinstance(prefix, str) else "") + t(key, **kwargs)


def defer_startup_notice(message: str, *, log: bool = True, home: Path | None = None) -> None:
    """Hand *message* to the active home's next turn someone sees (:func:`claim_kept_notices`), once.
    For boot-path work that runs before any agent exists. *log* False: the caller already logged it."""
    if log:
        logger.warning(message)
    keep_startup_notice(message, home=home)


def keep_startup_notice(message: str, *, home: Path | None = None) -> bool:
    """:func:`defer_startup_notice` without the log line, answering whether *message* was kept (False:
    unwritable home or lock timeout), for a caller that records what the user has been told."""
    if home is None:
        from hermes_constants import get_hermes_home
        home = Path(get_hermes_home())
    return _queue_notice(Path(home), message)


def _notice_file(home: Path) -> Path:
    return home / "cache" / "left-core-notices.jsonl"


@contextmanager
def _notices_locked(home: Path):
    """The cross-process lock every append and claim of *home*'s kept notices holds: an append never lands
    in a file a claimant already read, and a claimant never reads a half-written line."""
    import threading
    from hermes_cli.auth import _file_lock
    path = _notice_file(home)
    # A fresh holder: the helper's per-thread reentrancy must never skip one home's lock inside another's.
    with _file_lock(path.with_name(f"{path.name}.lock"), threading.local(), 5.0,
                    f"Timed out waiting for the left-core notice lock ({path})"):
        yield path


def _queue_notice(home: Path, message: str) -> bool:
    """Keep *message* for *home*'s next watched turn in ANY process (:func:`_claim_notices`): the process that
    produced it (a CLI resolving the provider, a gateway start) often runs no agent for that home itself.
    A line already kept is not kept again: every start with ``allow_lazy_installs`` off reports the same row."""
    import json
    if isinstance(message, DeferredNotice):
        line = json.dumps({"i18n": _encode_deferred(message)}, sort_keys=True, ensure_ascii=False)
    else:
        line = json.dumps(message)
    try:
        with _notices_locked(home) as path:
            if path.exists() and line in path.read_text(encoding="utf-8-sig").splitlines():
                return True
            with open(path, "a", encoding="utf-8") as fh:
                fh.write(line + "\n")
        return True
    except OSError as exc:  # unwritable home or lock timeout: the outcome is still logged
        logger.debug("left-core notice not kept for %s: %s", home, exc)
        return False


def _claim_notices(home: Path) -> list[str]:
    """Take every notice kept for *home*, exactly once across processes: read and removed under the notice
    lock, so of several agents starting at once only one gets (and delivers) them. A crash before the
    removal leaves them for the next claimant rather than losing them."""
    import json
    if not _notice_file(home).exists():  # the common case: no lock taken
        return []
    try:
        with _notices_locked(home) as path:
            lines = path.read_text(encoding="utf-8-sig").splitlines()
            path.unlink()
    except OSError:  # another claimant took them first, or the lock timed out (they stay kept)
        return []
    messages = []
    for line in dict.fromkeys(lines):
        try:
            parsed = json.loads(line)
        except ValueError:  # a line from outside Hermes: skip it only
            continue
        if isinstance(parsed, dict) and isinstance(parsed.get("i18n"), dict):
            messages.append(_render_deferred(parsed["i18n"]))
        else:
            messages.append(str(parsed))
    return messages


def claim_kept_notices() -> list[str]:
    """Every notice kept for the active home in any process, for a turn someone sees (exactly once)."""
    from hermes_constants import get_hermes_home
    return _claim_notices(Path(get_hermes_home()))
