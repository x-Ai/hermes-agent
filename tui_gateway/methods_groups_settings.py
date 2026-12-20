"""Fork extensions of the hosted-room JSON-RPC contract (see ``methods_groups.py``): per-room settings,
member session lookup, the live turn and the activity watch the Desktop's room view is built on.

Handlers are rebound onto server.py's globals at install (``method_ctx.bind_module``), which also
publishes this module's helpers and codes there; every fork import stays local to its handler."""

from .method_ctx import HandlerRegistry, bind_module

_registry = HandlerRegistry()
method = _registry.method

#: Advertised in ``groups.capabilities`` so a client feature-detects this gateway. ``room_limits``: the
#: settings carry the room's own ``max_rounds`` / ``max_messages`` and the driver enforces them;
#: ``room_turn_timeout``: the settings also carry ``turn_timeout_minutes`` (0 = unlimited).
FEATURES = ("room_settings", "member_sessions", "room_live", "activity_watch", "room_limits", "room_turn_timeout")
METHODS = ("groups.settings.get", "groups.settings.set", "groups.member_sessions", "groups.live", "groups.watch")

CODE_INVALID = 4130
CODE_CONFLICT = 4131
CODE_ROOM = 4132
CODE_NO_CONNECTION = 4133
CODE_INTERNAL = 5130


def _room_row(room_id):
    """The hosted room row (disbanded included) or a ``HostedRoomError``."""
    from gateway.hosted_rooms import room_state
    from tui_gateway.methods_groups import _active_store
    return room_state(_active_store(), placement="shared", room_id=room_id, include_disbanded=True)


@method("groups.settings.get")
def _(rid, params: dict) -> dict:
    """This fork's per-room settings (``gateway/hosted_room_settings.py``)."""
    from gateway.hosted_rooms import HostedRoomError, default_db_path
    from gateway.hosted_room_settings import RoomSettingsError, read_settings
    from tui_gateway.methods_groups import _forward_to_owner
    if (forwarded := _forward_to_owner(rid, "groups.settings.get", params)) is not None:
        return forwarded
    try:
        _room_row(params.get("room_id"))
        return _ok(rid, read_settings(default_db_path(), params.get("room_id")))
    except HostedRoomError as exc:
        return _err(rid, CODE_ROOM, str(exc))
    except RoomSettingsError as exc:
        return _err(rid, CODE_INVALID, str(exc), {"reason": exc.reason})


@method("groups.settings.set")
def _(rid, params: dict) -> dict:
    """Merge a settings patch; ``expected_revision`` makes it a compare-and-swap."""
    from gateway.hosted_rooms import HostedRoomError, default_db_path
    from gateway.hosted_room_settings import RoomSettingsConflictError, RoomSettingsError, write_settings
    from tui_gateway.methods_groups import _forward_to_owner
    if (forwarded := _forward_to_owner(rid, "groups.settings.set", params)) is not None:
        return forwarded
    try:
        _room_row(params.get("room_id"))
        return _ok(rid, write_settings(
            default_db_path(), params.get("room_id"), params.get("patch"),
            expected_revision=params.get("expected_revision")))
    except HostedRoomError as exc:
        return _err(rid, CODE_ROOM, str(exc))
    except RoomSettingsConflictError as exc:
        return _err(rid, CODE_CONFLICT, str(exc), {"reason": exc.reason, "revision": exc.revision})
    except RoomSettingsError as exc:
        return _err(rid, CODE_INVALID, str(exc), {"reason": exc.reason})


def _member_session(room_id: str, member: dict, lookup) -> dict:
    """One ``RoomMemberSession`` row: a local member's hidden session is found by its exact title, the
    same lookup the driver runs before a turn (``HostedRoomServerRPC.resolve_exact``)."""
    profile = str(member.get("profile") or "")
    target = member.get("target") if isinstance(member.get("target"), dict) else {}
    local = str(target.get("kind") or "local") == "local"
    row = {"member_id": str(member.get("member_id") or profile), "profile": profile, "local": local,
           "session_id": None, "root_id": None, "delegations": []}
    if not local or not profile:
        return row
    envelope = lookup({"profile": profile, "title": f"Group: {room_id}", "include_hidden": True})
    rows = (envelope.get("result") or {}).get("sessions") if isinstance(envelope, dict) else None
    if isinstance(rows, list) and rows and isinstance(rows[0], dict):
        row["root_id"] = rows[0].get("id")
        row["session_id"] = rows[0].get("resolved_id") or rows[0].get("id")
        row["delegations"] = _session_delegations(profile, {row["root_id"], row["session_id"]})
    return row


#: How much of a task's result (or error) a row carries: the room's delegate card shows one line of it.
_DELEGATION_SUMMARY_CHARS = 300
#: Newest finished delegations read per session id; the ledger keeps a finished one for a day.
_FINISHED_DELEGATIONS = 8


def _settled_task_status(status) -> str:
    """A finished child as the delegate card draws it: anything but a success is a failure (a timeout,
    an error, a stall or an ``unknown`` left by an owner that died), a stop is an interruption."""
    text = str(status or "").lower()
    if text in ("", "ok", "completed"):
        return "completed"
    return "interrupted" if text in ("interrupted", "cancelled", "canceled") else "failed"


def _delegation_tasks(delegation_id, state, task, result, live) -> list[dict]:
    """The rows of one ledger delegation, one per task of the call it covers (a unit split off a batch
    names its ``task_indexes`` into the whole call's ``goals``). A running unit's ``result`` holds the
    children that already finished (``record_unit_child``); a finished one holds the final result, or
    only an ``error`` when the unit crashed or stalled before any child answered."""
    task = task if isinstance(task, dict) else {}
    result = result if isinstance(result, dict) else {}
    goals = task.get("goals") if isinstance(task.get("goals"), list) and task["goals"] else [task.get("goal") or ""]
    indexes = [i for i in task.get("task_indexes") or range(len(goals)) if isinstance(i, int)]
    running = state == "running"
    if isinstance(result.get("results"), list):
        entries = result["results"]
    else:  # a single child's result is the whole result
        entries = [] if running or not result else [{**result, "task_index": indexes[0] if indexes else 0}]
    recorded = {e["task_index"]: e for e in entries if isinstance(e, dict) and isinstance(e.get("task_index"), int)}
    rows = []
    for index in indexes:
        goal = str((goals[index] if 0 <= index < len(goals) else goals[0]) or "")
        entry = recorded.get(index)
        row = {"delegation_id": str(delegation_id), "task_index": index, "goal": goal}
        if entry is None and running:
            child = next((r for r in live if r.get("delegation_id") == delegation_id and r.get("goal") == goal), {})
            row.update(status="running", model=child.get("model"), started_at=child.get("started_at"),
                       last_tool=child.get("last_tool"), tool_count=child.get("tool_count"))
        else:
            entry = entry or {"status": state, "error": result.get("error")}
            summary = str(entry.get("summary") or entry.get("error") or "")
            row.update(status=_settled_task_status(entry.get("status")),
                       summary=summary[:_DELEGATION_SUMMARY_CHARS] or None, model=entry.get("model"),
                       duration_seconds=entry.get("duration_seconds"))
        rows.append(row)
    return rows


def _session_delegations(profile: str, session_ids: set) -> list[dict]:
    """Tasks of the background delegations a member session dispatched (``parent_session_id`` is the
    spawner's durable id, its root or a compression tip), from the profile's own durable ledger: the
    room has no transport on that session, so ``subagent.list`` cannot answer for it, and the ledger
    survives a Desktop restart and records each child as it finishes. Oldest dispatch first; a store
    that cannot be read degrades to no rows, as ``subagent.list``'s failed-delegation read does."""
    from agent.subagents.registry import list_active_subagents

    ids = {str(sid) for sid in session_ids if sid}
    if not ids:
        return []
    try:
        with _profile_db({"profile": profile}) as db:
            if db is None:
                return []
            running = [(d.delegation_id, d.state, d.task, d.result, d.dispatched_at)
                       for d in db.coordination.list_inflight_delegations() if d.parent_session_id in ids]
            finished = [(d.delegation_id, d.state, d.task, d.result, d.dispatched_at) for sid in sorted(ids)
                        for d in db.coordination.list_finished_delegations(
                            parent_session_id=sid, limit=_FINISHED_DELEGATIONS)]
    except Exception:
        logger.debug("groups.member_sessions: delegation read failed for %s", profile, exc_info=True)
        return []
    live = [r for r in list_active_subagents() if r.get("owner_agent_session_id") in ids]
    rows = []
    for delegation_id, state, task, result, _dispatched_at in sorted(running + finished, key=lambda d: d[4] or 0):
        rows.extend(_delegation_tasks(delegation_id, state, task, result, live))
    return rows


@method("groups.member_sessions")
def _(rid, params: dict) -> dict:
    """Each member's hidden room session, so a client can read its usage, its transcript and the state of
    the background delegations it dispatched."""
    from gateway.hosted_rooms import HostedRoomError
    from tui_gateway.methods_groups import _forward_to_owner
    if (forwarded := _forward_to_owner(rid, "groups.member_sessions", params)) is not None:
        return forwarded
    try:
        room = _room_row(params.get("room_id"))
    except HostedRoomError as exc:
        return _err(rid, CODE_ROOM, str(exc))
    room_id = str(room["room_id"])

    def lookup(query: dict) -> dict:  # the installed handler, as the driver's resolve_exact calls it
        return _methods["session.list"](rid, query)

    sessions = [_member_session(room_id, member, lookup)
                for member in (room.get("members") or []) if isinstance(member, dict)]
    return _ok(rid, {"room_id": room_id, "sessions": sessions})


@method("groups.live")
def _(rid, params: dict) -> dict:
    """The member turn running right now and whether this connection watches the room."""
    from gateway import hosted_room_driver as state
    from gateway.hosted_rooms import HostedRoomError
    from tui_gateway.hosted_room_activity_feed import watched_rooms
    from tui_gateway.methods_groups import _forward_to_owner, get_hosted_room_service
    if (forwarded := _forward_to_owner(rid, "groups.live", params)) is not None:
        return forwarded
    try:
        room = _room_row(params.get("room_id"))
    except HostedRoomError as exc:
        return _err(rid, CODE_ROOM, str(exc))
    room_id = str(room["room_id"])
    current = None
    service = get_hosted_room_service()
    if service is not None:
        for task in state.list_tasks(service.store, placement=service.placement, room_id=room_id):
            if task.get("status") in ("running", "stopping"):
                identity = task["identity"]
                current = {
                    "member_id": (task.get("payload") or {}).get("target_member_id"),
                    "thread_id": identity.thread_id, "turn_id": identity.turn_id, "task_id": identity.task_id,
                    "status": str(task.get("status")), "started_at": task.get("started_at")}
                break
    return _ok(rid, {"room_id": room_id, "current": current,
                     "watching": room_id in watched_rooms(current_transport())})


@method("groups.watch")
def _(rid, params: dict) -> dict:
    """Forward the room's member activity to this connection as ``room.activity`` events."""
    from gateway.hosted_rooms import HostedRoomError
    from tui_gateway.hosted_room_activity_feed import watch
    from tui_gateway.methods_groups import _forward_to_owner
    if (forwarded := _forward_to_owner(rid, "groups.watch", params)) is not None:
        return forwarded
    try:
        room = _room_row(params.get("room_id"))
    except HostedRoomError as exc:
        return _err(rid, CODE_ROOM, str(exc))
    transport = current_transport()
    if transport is None:
        return _err(rid, CODE_NO_CONNECTION, "no connection to watch from")
    room_id = str(room["room_id"])
    return _ok(rid, {"room_id": room_id, "watching": watch(transport, room_id, on=params.get("on", True) is not False)})


def register(server) -> None:
    """Publish this module's helpers + handlers onto ``server``, rebound to its globals."""
    bind_module(globals(), server, skip=("_",))
