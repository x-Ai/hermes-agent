/**
 * A member reply's activity slot: the trace it carries (`GroupTurnActivity`), or, for a hosted room's
 * reply with none in memory, a marker that asks for it once the reply is on screen
 * (`requestCanonicalReplyActivity`). One observer serves every reply, each asking at most once per
 * mount, so a long room costs nothing for the replies nobody scrolls to.
 */

import { useValue } from '@hermes/plugin-sdk'
import { useEffect, useRef } from 'react'

import { requestCanonicalReplyActivity } from './canonical-room-sync'
import { $groupSessionUsage, groupSessionRuntime } from './group-context-usage'
import { watchGroupMemberSubagents } from './group-member-subagents'
import { readGroupTurnTrace } from './group-trace'
import { GroupTurnActivity } from './group-trace-view'
import type { GroupMember } from './types'

const onSeen = new WeakMap<Element, () => void>()
let observer: IntersectionObserver | null = null

function seenOnce(node: Element, seen: () => void): () => void {
  if (typeof IntersectionObserver !== 'function') {
    seen()

    return () => undefined
  }

  observer ??= new IntersectionObserver(entries => {
    for (const entry of entries) {
      const callback = entry.isIntersecting ? onSeen.get(entry.target) : undefined

      if (callback) {
        onSeen.delete(entry.target)
        observer?.unobserve(entry.target)
        callback()
      }
    }
  })

  onSeen.set(node, seen)
  observer.observe(node)

  return () => {
    onSeen.delete(node)
    observer?.unobserve(node)
  }
}

/** Renders nothing visible: a marker in the reply's activity slot. */
function ReplyActivityProbe({ entryId, group }: { entryId: string; group: string }) {
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = marker.current

    return node ? seenOnce(node, () => requestCanonicalReplyActivity(group, entryId)) : undefined
  }, [entryId, group])

  return <span aria-hidden className="block" data-slot="group-activity-probe" ref={marker} />
}

/** Watches its member's delegated children once the reply is on screen (`group-member-subagents.ts`). */
function SubagentWatchProbe({ group, member, thread }: { group: string; member: GroupMember; thread: string }) {
  const marker = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const node = marker.current
    let unwatch: () => void = () => undefined

    const unobserve = node
      ? seenOnce(node, () => {
          unwatch = watchGroupMemberSubagents(group, thread, member)
        })
      : () => undefined

    return () => {
      unobserve()
      unwatch()
    }
  }, [group, member, thread])

  return <span aria-hidden className="block" data-slot="group-subagent-watch" ref={marker} />
}

const DISPATCHED = /"status"\s*:\s*"dispatched"/

/** Whether the reply's activity holds a background `delegate_task` dispatch: children that outlive the
 *  turn and report only on the member's session. The stored result may be a JSON string, cut short. */
function dispatchesInBackground(trace: unknown, entryKey: string): boolean {
  return Boolean(
    readGroupTurnTrace(trace, entryKey)?.parts.some(part => {
      if (part.type !== 'tool-call' || part.toolName !== 'delegate_task') {
        return false
      }

      const result: unknown = part.result

      return typeof result === 'string'
        ? DISPATCHED.test(result)
        : (result as { status?: unknown } | null)?.status === 'dispatched'
    })
  )
}

interface GroupReplyActivityProps {
  entryId?: string
  /** The entry's render key: names an older stored trace that has no id of its own. */
  entryKey: string
  group: string
  /** The room is gateway-hosted: its replies' activity is held in memory only. */
  hosted: boolean
  /** Who spoke, and in which thread: a Desktop room's reply ran in that member's session for the thread. */
  member: GroupMember | null
  /** The member runs on another machine: its files and images stay inert, and its room session is
   *  not this gateway's to read. */
  remote: boolean
  /** The hosted member's room session, which the reply ran in: a delegation card in its activity lists
   *  that session's children (`canonical-room-delegations.ts`). */
  sessionId?: string
  thread?: string
  trace?: unknown
}

/** The session a reply's delegation cards list children of. A hosted room names its member's room
 *  session. A Desktop room drives each member's thread session on this window's own transport, so the
 *  chat's stream already files that session's `subagent.*` frames in the subagent store under the
 *  runtime id, as it does for a chat: the reply reads them there. Without it, background children
 *  (which outlive the turn that dispatched them) sat parked on the landed reply for as long as they ran. */
function useReplySession(
  group: string,
  member: GroupMember | null,
  thread: string | undefined,
  hostedSession?: string
) {
  const usage = useValue($groupSessionUsage)

  return hostedSession ?? (member ? groupSessionRuntime(group, thread || 'legacy', member, usage) : undefined)
}

export function GroupReplyActivity({
  entryId,
  entryKey,
  group,
  hosted,
  member,
  remote,
  sessionId,
  thread,
  trace
}: GroupReplyActivityProps) {
  const session = useReplySession(group, member, thread, sessionId)
  const watch = !hosted && !remote && member && dispatchesInBackground(trace, entryKey) ? member : null

  return (
    <>
      <GroupTurnActivity entryKey={entryKey} previewOnly={remote} sessionId={session} trace={trace} />
      {hosted && !remote && !trace && entryId ? <ReplyActivityProbe entryId={entryId} group={group} /> : null}
      {watch ? <SubagentWatchProbe group={group} member={watch} thread={thread || 'legacy'} /> : null}
    </>
  )
}
