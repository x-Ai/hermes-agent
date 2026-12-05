/**
 * What a member did on its way to a reply, drawn by the chat's own renderer (`ActivityTranscript`):
 * the same thinking disclosures, tool runs under their group summary, command cards, read and search
 * rows, durations, exit badges, running and failed states as a 1:1 chat. The room adds only the
 * speaker's avatar and name around it.
 *
 * A finished reply carries its trace on the room entry (`group-trace.ts`) and draws it between its
 * name line and its words (`GroupTurnActivity`). While members work, each one's live activity
 * grows under its typing row at the end of the log (`GroupLiveActivity`, from `group-trace-live.ts`),
 * one block per member, so parallel members never mix. The reply's activity keeps the live block's
 * id, so its open rows and measured thinking times carry over when the reply lands.
 *
 * Both fold under one line (`collapsible`): a live block rests open, a landed reply's activity
 * rests folded so the room reads as its replies, and a reader's toggle on either carries over.
 */

import { ActivityTranscript, useValue } from '@hermes/plugin-sdk'
import { useEffect, useMemo, useRef } from 'react'

import { readGroupTurnTrace } from './group-trace'
import { $groupLiveTraces, type GroupLiveTrace } from './group-trace-live'
import { useBots } from './i18n'

interface GroupTurnActivityProps {
  /** The entry's render key: names an older stored trace that has no id of its own. */
  entryKey: string
  /** The member runs on another machine: its files and images stay inert here. */
  previewOnly?: boolean
  /** The session the turn ran in: a delegation card lists that session's children. */
  sessionId?: string
  trace?: unknown
}

/** A finished reply's activity, or nothing when it has none (a user line, a bare answer). */
export function GroupTurnActivity({ entryKey, previewOnly = false, sessionId, trace }: GroupTurnActivityProps) {
  const b = useBots()
  const read = readGroupTurnTrace(trace, `group-activity:${entryKey}`)

  if (!read) {
    return null
  }

  return (
    <div data-slot="group-activity">
      <ActivityTranscript
        collapsible
        id={read.id}
        notice={
          read.dropped ? (
            <div className="mb-1 text-[0.65rem] italic text-(--ui-text-quaternary)">
              {b.group.traceOmitted(read.dropped)}
            </div>
          ) : undefined
        }
        parts={read.parts}
        previewOnly={previewOnly}
        sessionId={sessionId}
      />
    </div>
  )
}

/** The live activities of `group`, oldest turn first. */
export function useGroupLiveActivities(group: string): GroupLiveTrace[] {
  const live = useValue($groupLiveTraces)

  return useMemo(
    () =>
      Object.values(live)
        .filter(entry => entry.group === group)
        .sort((a, b) => a.startedAt - b.startedAt),
    [group, live]
  )
}

// How close to the bottom (px) still counts as reading the newest line, as the room's own anchor.
const FOLLOW_THRESHOLD_PX = 80

/** Keep the room on its newest line while this block grows and the reader is there: the room itself
 *  re-anchors only when its log grows, and a live block grows without a new entry. */
function useFollowRoomBottom() {
  const ref = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const block = ref.current
    const viewport = block?.closest('[data-slot="scroll-area-viewport"]')

    if (!block || !(viewport instanceof HTMLElement) || typeof ResizeObserver !== 'function') {
      return undefined
    }

    const atBottom = () => viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight < FOLLOW_THRESHOLD_PX
    let following = atBottom()
    let height = block.offsetHeight

    const trackScroll = () => {
      following = atBottom()
    }

    const observer = new ResizeObserver(() => {
      const next = block.offsetHeight

      if (next > height && following) {
        viewport.scrollTop = viewport.scrollHeight
      }

      height = next
    })

    observer.observe(block)
    viewport.addEventListener('scroll', trackScroll, { passive: true })

    return () => {
      observer.disconnect()
      viewport.removeEventListener('scroll', trackScroll)
    }
  }, [])

  return ref
}

/** One working member's activity so far, under its typing row. It settles once the member writes its
 *  reply, as the chat's does once text follows it. */
export function GroupLiveActivity({ entry, previewOnly = false }: { entry: GroupLiveTrace; previewOnly?: boolean }) {
  const ref = useFollowRoomBottom()

  return (
    <div data-slot="group-activity-live" ref={ref}>
      <ActivityTranscript
        collapsible
        id={entry.id}
        parts={entry.parts}
        previewOnly={previewOnly}
        running={!entry.replying}
        sessionId={entry.sessionId}
      />
    </div>
  )
}
