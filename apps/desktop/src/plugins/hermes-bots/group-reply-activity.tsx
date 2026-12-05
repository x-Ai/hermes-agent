/**
 * A member reply's activity slot: the trace it carries (`GroupTurnActivity`), or, for a hosted room's
 * reply with none in memory, a marker that asks for it once the reply is on screen
 * (`requestCanonicalReplyActivity`). One observer serves every reply, each asking at most once per
 * mount, so a long room costs nothing for the replies nobody scrolls to.
 */

import { useEffect, useRef } from 'react'

import { requestCanonicalReplyActivity } from './canonical-room-sync'
import { GroupTurnActivity } from './group-trace-view'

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

interface GroupReplyActivityProps {
  entryId?: string
  /** The entry's render key: names an older stored trace that has no id of its own. */
  entryKey: string
  group: string
  /** The room is gateway-hosted: its replies' activity is held in memory only. */
  hosted: boolean
  /** The member runs on another machine: its files and images stay inert, and its room session is
   *  not this gateway's to read. */
  remote: boolean
  /** The hosted member's room session, which the reply ran in: a delegation card in its activity lists
   *  that session's children (`canonical-room-delegations.ts`). */
  sessionId?: string
  trace?: unknown
}

export function GroupReplyActivity({
  entryId,
  entryKey,
  group,
  hosted,
  remote,
  sessionId,
  trace
}: GroupReplyActivityProps) {
  return (
    <>
      <GroupTurnActivity entryKey={entryKey} previewOnly={remote} sessionId={sessionId} trace={trace} />
      {hosted && !remote && !trace && entryId ? <ReplyActivityProbe entryId={entryId} group={group} /> : null}
    </>
  )
}
