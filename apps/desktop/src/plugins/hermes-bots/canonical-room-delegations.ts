/**
 * A hosted room member's background delegations, kept in the subagent store under the member's room
 * session: the store a `delegate_task` card joins its rows from, as the chat's card does.
 *
 * The chat fills that store from the session's `subagent.*` frames and its `subagent.list` snapshot.
 * Neither reaches a room: the window holds no transport on a member's hidden session, so the gateway
 * answers `subagent.list` for it with "not owned", and a gateway-owned room's turns publish their
 * frames on the member's own stream. A room's card therefore drew background children as parked (the
 * dispatch result alone) for as long as they ran, and never saw them finish. `groups.member_sessions`
 * instead reads each member session's delegations from its profile's durable ledger: running until a
 * child's result is recorded (a batch records each child as it finishes), then settled, with the live
 * child's latest tool while it runs. Each poll reconciles them here; a gateway that predates the
 * snapshot sends no `delegations`, and the store is left as it was.
 */

import { reconcileSubagentSnapshot } from '@hermes/plugin-sdk'

import type { CanonicalDelegationTask, CanonicalMemberSession } from './canonical-room-model'

/** One ledger task as a `subagent.list` row. The id is the one the store gives a durable delegation
 *  task, and the delegation id and task index are what the card joins a row by. */
function taskRow(task: CanonicalDelegationTask): Record<string, unknown> {
  return {
    delegation_id: task.delegation_id,
    duration_seconds: task.duration_seconds ?? undefined,
    goal: task.goal,
    model: task.model ?? undefined,
    started_at: task.started_at ?? undefined,
    status: task.status,
    subagent_id: `delegation:${task.delegation_id}:${task.task_index}`,
    summary: task.summary ?? undefined,
    task_index: task.task_index,
    tool_count: task.tool_count ?? undefined,
    // The latest tool reads as the row's activity line, a new one each time the child moves on.
    tool_name: task.last_tool ?? undefined
  }
}

export function noteCanonicalMemberDelegations(sessions: readonly CanonicalMemberSession[] | null): void {
  for (const session of sessions || []) {
    if (session?.session_id && Array.isArray(session.delegations)) {
      reconcileSubagentSnapshot(session.session_id, session.delegations.map(taskRow))
    }
  }
}
