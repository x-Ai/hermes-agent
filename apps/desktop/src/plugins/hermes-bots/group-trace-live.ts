/**
 * The activity of a member turn IN FLIGHT, which the 1:1 chat shows while a turn streams, for a room
 * member whose session is hidden.
 *
 * Built from the gateway's own frames for the runtime ids the turn owns, through the chat stream's
 * reducers (`applyActivityFrame`): reasoning, tool calls with their arguments, output, duration and
 * error, and sealed interim commentary. They reach the plugin through `host.onEvent` on the socket the
 * turn holds, or as `room.activity` frames of a hosted room (`canonical-room-live.ts`). A gateway that
 * streams no tool progress (`display.tool_progress` off) still shows progress: each turn poll hands
 * in the parts of the transcript so far, adopted while no frame has arrived. Reply text is not
 * activity, but its first token settles the activity before it (`replying`), as the chat's settles
 * once text follows it: the thinking timer stops and its duration is kept for the finished reply.
 *
 * Runtime-only: the entry lives in `$groupLiveTraces` while the turn runs and is removed when it
 * ends. Its parts become the finished trace (`finishedGroupTrace`); its id is the trace id, so the
 * reply's activity opens where the live one was.
 */

import {
  ACTIVITY_FRAME_TYPES,
  applyActivityFrame,
  atom,
  type ChatMessagePart,
  endActivityToolProgress,
  host,
  noteActivityToolProgress,
  randomUuid
} from '@hermes/plugin-sdk'

import { groupMemberKey } from './group-membership'
import { compactGroupTrace, type GroupTurnTrace } from './group-trace'
import { tracePassText } from './group-trace-capture'
import type { GroupMember } from './types'

export interface GroupLiveTrace {
  group: string
  /** The turn's activity id; the finished trace keeps it. */
  id: string
  memberKey: string
  /** The runtime session the turn's frames came from (its live tool progress is keyed by it). */
  sessionId: string
  thread: string
  startedAt: number
  parts: ChatMessagePart[]
  /** The member is writing its reply: the activity before it is settled. */
  replying?: boolean
}

/** Live traces by `${group}::${memberKey}` — at most one turn per member runs at a time. */
export const $groupLiveTraces = atom<Record<string, GroupLiveTrace>>({})

export function groupLiveTraceKey(group: string, member: GroupMember): string {
  return `${group}::${groupMemberKey(member)}`
}

/** A fresh activity id for one member turn. */
export const newGroupActivityId = (): string => `group-activity:${randomUuid()}`

/** A gateway frame as the plugin event tap hands it over. */
interface LiveFrame {
  payload?: unknown
  session_id?: string
  type?: string
}

type EventTap = (type: string, listener: (event: LiveFrame) => void) => () => void

export interface GroupLiveTraceDeps {
  /** The event tap; `host.onEvent` by default (absent on a shell without it — the poll fallback still works). */
  onEvent?: EventTap
}

export interface GroupLiveTraceRecorder {
  /** The turn's activity id. */
  readonly id: string
  /** The activity so far. */
  parts(): ChatMessagePart[]
  /** Whether a frame was heard: the parts are then the stream's, with tool output and timings. */
  heardFrames(): boolean
  /** A poll's transcript parts of the turn so far — adopted only while no frame has arrived. */
  notePoll(parts: ChatMessagePart[] | null): void
  stop(): void
}

// Reasoning deltas arrive per token; coalesce them so the room repaints a few
// times a second, while tool and text frames flush at once (a step appearing
// is the transition the user is watching for).
const DELTA_FLUSH_MS = 120
const REPLY_DELTA = 'message.delta'

/** The activity a finished turn leaves under its reply: its parts without the reply's own words or a
 *  "(pass)", compacted for the room log to `budget`. Null when nothing is left to show. */
export function finishedGroupTrace(
  id: string,
  parts: readonly ChatMessagePart[],
  reply: null | string,
  budget?: number
): GroupTurnTrace | null {
  const answer = String(reply || '')
    .replace(/\s+/g, ' ')
    .trim()

  const kept = parts.filter(part => {
    if (part.type !== 'text' && part.type !== 'reasoning') {
      return true
    }

    const text = part.text.replace(/\s+/g, ' ').trim()

    return Boolean(text) && !(part.type === 'text' && (text === answer || tracePassText(text)))
  })

  return compactGroupTrace(id, kept, budget)
}

export function startGroupLiveTrace(
  group: string,
  member: GroupMember,
  thread: string,
  runtimeIds: Set<string>,
  deps: GroupLiveTraceDeps = {}
): GroupLiveTraceRecorder {
  const key = groupLiveTraceKey(group, member)
  const memberKey = groupMemberKey(member)
  const id = newGroupActivityId()
  const startedAt = Date.now()
  let parts: ChatMessagePart[] = []
  let sessionId = [...runtimeIds][0] ?? ''
  let sawFrame = false
  let replying = false
  let stopped = false
  let flushTimer: null | ReturnType<typeof setTimeout> = null

  const flush = () => {
    if (flushTimer !== null) {
      clearTimeout(flushTimer)
      flushTimer = null
    }

    if (stopped) {
      return
    }

    $groupLiveTraces.set({
      ...$groupLiveTraces.get(),
      [key]: { group, id, memberKey, parts, replying, sessionId, startedAt, thread }
    })
  }

  const scheduleFlush = () => {
    if (flushTimer === null && !stopped) {
      flushTimer = setTimeout(flush, DELTA_FLUSH_MS)
    }
  }

  const onFrame = (event: LiveFrame) => {
    const frameSession = String(event?.session_id || '')

    if (stopped || !runtimeIds.has(frameSession) || !event.type) {
      return
    }

    if (event.type === REPLY_DELTA) {
      if (!replying && parts.length) {
        replying = true
        flush()
      }

      return
    }

    replying = false
    const frame = { payload: event.payload, type: event.type }

    // The stream is the ordered account of the turn from its first frame on: a
    // view adopted from a poll before it spoke is replaced, never appended to.
    if (!sawFrame) {
      parts = []
      sawFrame = true
    }

    sessionId = frameSession
    noteActivityToolProgress(frameSession, frame)
    parts = applyActivityFrame(parts, frame)

    if (event.type === 'reasoning.delta') {
      scheduleFlush()
    } else {
      flush()
    }
  }

  const tap = deps.onEvent ?? (typeof host.onEvent === 'function' ? (host.onEvent as EventTap) : null)
  const unsubscribes: Array<() => void> = []

  if (tap) {
    // The activity reducer's own frames, live tool progress and the reply's tokens. Read per turn,
    // not at import: the room modules load before (and in tests without) the SDK's activity surface.
    for (const type of [...ACTIVITY_FRAME_TYPES, 'tool.progress', REPLY_DELTA]) {
      try {
        unsubscribes.push(tap(type, onFrame))
      } catch {
        /* event tap unavailable — the poll fallback still shows progress */
      }
    }
  }

  return {
    id,
    parts: () => parts,
    heardFrames: () => sawFrame,
    notePoll(next) {
      if (sawFrame || stopped) {
        return
      }

      const polled = next ?? []

      if (JSON.stringify(polled) === JSON.stringify(parts)) {
        return
      }

      parts = polled
      flush()
    },
    stop() {
      if (stopped) {
        return
      }

      stopped = true

      if (flushTimer !== null) {
        clearTimeout(flushTimer)
        flushTimer = null
      }

      for (const unsubscribe of unsubscribes.splice(0)) {
        try {
          unsubscribe()
        } catch {
          /* disposer already ran */
        }
      }

      for (const runtimeId of runtimeIds) {
        endActivityToolProgress(runtimeId)
      }

      const all = $groupLiveTraces.get()

      // Only our own entry: a member runs one turn at a time, but a stop that
      // lands after the next turn's first flush must not erase that turn.
      if (all[key]?.id === id) {
        const { [key]: _gone, ...rest } = all

        $groupLiveTraces.set(rest)
      }
    }
  }
}
