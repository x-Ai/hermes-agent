/**
 * A Desktop room member's delegated children, read from `subagent.list` while a reply that dispatched
 * them is on screen: the room's copy of the chat's safety net (`use-subagent-snapshot.ts`).
 *
 * The chat's stream files a member session's `subagent.*` frames in the subagent store under the
 * runtime id this window holds, and the reply's delegation card reads them there
 * (`group-reply-activity.tsx`). After a Desktop restart no frame comes: children spawned under the old
 * runtime report to a transport that is gone, so their card sat parked until they finished. Opening the
 * room resumes each member session it shows and names the runtime it got (`group-external-writes.ts`),
 * and the gateway lists a session's children by lineage, so a reply that dispatched children reads that
 * roster every 5 s while the window is visible, as the chat does.
 *
 * Like the chat's, this read never takes a session: it reads only a runtime this window already holds.
 * A resume rebuilds the member's agent and can continue an interrupted turn, and a card on screen is no
 * reason to do either. Until a runtime is held the watch waits, and the card stays parked, as it does
 * for children nothing here watches. One poll serves every reply of the session, and it rests once a
 * few reads in a row list no child (they all finished) or fail. Live frames stay authoritative: a read
 * the store moved under is dropped.
 */

import { $subagentsBySession, reconcileSubagentSnapshot } from '@hermes/plugin-sdk'

import { groupSessionRuntime } from './group-context-usage'
import { groupSessionKey } from './group-membership'
import { requestForBot } from './routing'
import type { GroupMember } from './types'

const POLL_MS = 5000
/** Consecutive reads that fail or list no child before a watch rests until it is watched anew. A
 *  freshly resumed session lists nothing until the gateway has rebuilt its agent, hence not one. */
const MAX_IDLE_READS = 3

interface SubagentListAnswer {
  delegations?: Record<string, unknown>[]
  subagents?: Record<string, unknown>[]
}

interface Watch {
  stop: () => void
  watchers: number
}

const watches = new Map<string, Watch>()

function startWatch(group: string, thread: string, member: GroupMember, rest: () => void): () => void {
  let stopped = false
  let pending = false
  let idle = 0

  const stop = () => {
    stopped = true
    clearInterval(timer)
  }

  const read = async () => {
    const runtime = groupSessionRuntime(group, thread, member)

    // No held runtime is not an idle read: the room's open sweep may not have reached this member yet.
    if (stopped || pending || !runtime) {
      return
    }

    pending = true

    try {
      const before = $subagentsBySession.get()[runtime]

      const answer = await requestForBot<SubagentListAnswer>(member, 'subagent.list', { session_id: runtime })

      if (!stopped && before === $subagentsBySession.get()[runtime] && Array.isArray(answer?.subagents)) {
        reconcileSubagentSnapshot(runtime, answer.subagents, answer.delegations ?? [])
      }

      idle = answer?.subagents?.length ? 0 : idle + 1
    } catch {
      // Gone (4007), not owned, or an older gateway.
      idle++
    } finally {
      pending = false

      if (!stopped && idle >= MAX_IDLE_READS) {
        stop()
        rest()
      }
    }
  }

  const timer = setInterval(() => {
    if (typeof document === 'undefined' || document.visibilityState === 'visible') {
      void read()
    }
  }, POLL_MS)

  void read()

  return stop
}

/** Keep `member`'s children in `thread` of `group` read into the subagent store until the returned stop
 *  is called. Watches of one session share one poll. A member on a source this window cannot reach is
 *  not watched. */
export function watchGroupMemberSubagents(group: string, thread: string, member: GroupMember): () => void {
  if (member.sourceMissing || member.sourceReachable === false) {
    return () => undefined
  }

  const key = `${group}\u0000${groupSessionKey(thread, member)}`
  let watch = watches.get(key)

  if (!watch) {
    const fresh: Watch = { stop: () => undefined, watchers: 0 }
    watches.set(key, fresh)
    // A rested watch leaves the table, so the next reply to come into view reads again.
    fresh.stop = startWatch(group, thread, member, () => {
      if (watches.get(key) === fresh) {
        watches.delete(key)
      }
    })
    watch = fresh
  }

  watch.watchers++

  const held = watch

  return () => {
    held.watchers--

    if (held.watchers <= 0) {
      held.stop()

      if (watches.get(key) === held) {
        watches.delete(key)
      }
    }
  }
}
