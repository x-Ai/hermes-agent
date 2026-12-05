/**
 * The activity of a hosted room's member reply that this window did not record live (Desktop
 * restarted, or the room was not open while the member worked), rebuilt from the member's hidden
 * room session, so the reply draws it exactly as a recorded one: Chat's own row hydration
 * (`turnActivityParts`), the live trace's compaction and budget (`finishedGroupTrace`,
 * `GROUP_HOSTED_TRACE_CHARS`) and the same renderer.
 *
 * - Lazy: a reply asks only once it is on screen (`group-reply-activity.tsx`), never on a render,
 *   and a turn this window heard end live is never read for (`canonicalTurnHeard`).
 * - One read per member session: `session.transcript`, which never attaches, from the newest rows
 *   back to the member's oldest reply still waiting. Every waiting reply of that member is matched
 *   from the same rows, and a reply that was read for is never read for again, matched or not.
 * - Matched by time, never by words: a reply's turn is the last turn the session started at or
 *   before the reply landed (`created_at`), provided no other turn of that member ended in between.
 * - Local members only: `groups.member_sessions` names no session for a member on another
 *   gateway. Without that method nothing is read, and a reply shows no activity, as before.
 */

import { host } from '@hermes/plugin-sdk'

import { type CanonicalGroupBinding, canonicalGroupProfileRoute } from './canonical-groups'
import {
  canonicalTurnHeard,
  canonicalTurnTraces,
  keepRebuiltCanonicalTraces,
  type RebuiltCanonicalTrace
} from './canonical-room-live'
import { canonicalEntryId, type CanonicalMemberSession, type CanonicalRoomEvent } from './canonical-room-model'
import { failedTurnBoundaryRow, syntheticGroupUserRow } from './group-external-writes'
import { GROUP_HOSTED_TRACE_CHARS } from './group-trace'
import { type GroupTraceSourceRow, turnActivityParts } from './group-trace-capture'
import { finishedGroupTrace } from './group-trace-live'

/** `session.transcript`'s largest page. */
const PAGE_ROWS = 500
/** Pages one read takes at most on its way back to the oldest waiting reply. */
const READ_PAGES = 8

const REPLIES = new Set(['message.member'])
/** Room-log kinds that close one of a member's turns; each carries the turn's coordinates. */
const TURN_ENDINGS = new Set(['message.member', 'turn.cancelled', 'turn.failed', 'turn.settled'])

/** One `session.transcript` row: Chat's projection of a stored message (a compaction handoff is a
 *  `system` row, which neither opens a turn nor belongs to one). */
export interface HostedTranscriptRow extends GroupTraceSourceRow {
  timestamp?: number
}

interface TranscriptPage {
  next_cursor?: null | string
  reset?: boolean
  rows?: HostedTranscriptRow[]
}

interface MemberTurnEvent {
  /** Seconds, the gateway's clock. */
  at: number
  turnId: string
}

export interface CanonicalReplySources {
  binding: CanonicalGroupBinding
  events: readonly CanonicalRoomEvent[]
  /** `groups.member_sessions`; null on a gateway that does not offer it. */
  sessions: readonly CanonicalMemberSession[] | null
}

/** Turn ids a read was made for, by room: matched or not, never read for again. */
const readFor = new Map<string, Set<string>>()
/** The read in flight, by room and member session. */
const reading = new Map<string, Promise<boolean>>()

const text = (value: unknown) => (typeof value === 'string' ? value : '')

function rowTime(row: HostedTranscriptRow): null | number {
  const at = Number(row.timestamp)

  return Number.isFinite(at) && at > 0 ? at : null
}

/** A user row that opens a member turn: the room's prompt, not plumbing (an auto-continue or steer
 *  note). */
function opensTurn(row: HostedTranscriptRow): boolean {
  return row.role === 'user' && !syntheticGroupUserRow(row)
}

function turnsReadFor(key: string): Set<string> {
  const done = readFor.get(key) || new Set<string>()
  readFor.set(key, done)

  return done
}

/**
 * The rows of the turn a member reply closed, from that member's room session (oldest first): the
 * last turn the session started at or before `replyAt`, up to the next turn or the reply. Null
 * when the rows do not hold it: no turn started by then, or one of the member's other turns ended
 * (`endedAt`, from the room log) after that start, which makes the start an older turn's.
 */
export function hostedReplyTurnRows(
  rows: readonly HostedTranscriptRow[],
  replyAt: number,
  endedAt: readonly number[]
): HostedTranscriptRow[] | null {
  const start = rows.findLastIndex(row => opensTurn(row) && (rowTime(row) ?? Infinity) <= replyAt)
  const startedAt = start < 0 ? null : rowTime(rows[start])

  if (startedAt === null || endedAt.some(at => at >= startedAt && at < replyAt)) {
    return null
  }

  const kept: HostedTranscriptRow[] = []

  for (const row of rows.slice(start + 1)) {
    if (opensTurn(row) || (rowTime(row) ?? 0) > replyAt || failedTurnBoundaryRow(row)) {
      break
    }

    if (row.role === 'assistant' || row.role === 'tool') {
      kept.push(row)
    }
  }

  return kept
}

function memberTurnEvents(
  events: readonly CanonicalRoomEvent[],
  memberId: string,
  kinds: ReadonlySet<string>
): MemberTurnEvent[] {
  return events.flatMap(event => {
    const at = Number(event.created_at)
    const turnId = text(event.payload?.turn_id)

    return kinds.has(event.kind) && text(event.payload?.member_id) === memberId && turnId && Number.isFinite(at)
      ? [{ at, turnId }]
      : []
  })
}

/** The member session's rows, newest pages first, until they reach back to a turn that started at
 *  or before `oldest` (or the transcript or the page budget ends). */
async function readSessionRows(
  binding: CanonicalGroupBinding,
  session: CanonicalMemberSession,
  oldest: number
): Promise<HostedTranscriptRow[]> {
  const route = canonicalGroupProfileRoute({ connectionId: binding.connectionId, profile: session.profile })
  let rows: HostedTranscriptRow[] = []
  let cursor: null | string = null

  for (let page = 0; page < READ_PAGES; page++) {
    const answer: TranscriptPage | undefined = await host.requestProfile<TranscriptPage>(route, 'session.transcript', {
      limit: PAGE_ROWS,
      order: 'latest',
      profile: session.profile,
      session_id: session.session_id,
      ...(cursor ? { cursor } : {})
    })

    const fresh = Array.isArray(answer?.rows) ? answer.rows : []
    // Each latest-order page is older than the last; a reset starts again from the newest rows.
    rows = answer?.reset ? fresh : [...fresh, ...rows]
    cursor = text(answer?.next_cursor) || null

    if (!cursor || rows.some(row => opensTurn(row) && (rowTime(row) ?? Infinity) <= oldest)) {
      break
    }
  }

  return rows
}

/**
 * The member reply `entryId` is on screen with no activity in memory: rebuild its activity, and
 * that of the member's other replies still waiting, from one read of the member's room session.
 * Resolves true when any reply got some.
 */
export function rebuildCanonicalReplyActivity(
  key: string,
  sources: CanonicalReplySources,
  entryId: string
): Promise<boolean> {
  const reply = sources.events.find(event => event.kind === 'message.member' && canonicalEntryId(event) === entryId)
  const memberId = text(reply?.payload?.member_id)
  const session = sources.sessions?.find(row => row.member_id === memberId)

  if (!reply || !session?.local || !session.session_id) {
    return Promise.resolve(false)
  }

  const slot = `${key}\n${session.session_id}`
  const pending = reading.get(slot)

  if (pending) {
    // That read may not cover this reply (it landed meanwhile): ask again once it settles.
    return pending.then(() => rebuildCanonicalReplyActivity(key, sources, entryId))
  }

  const traced = canonicalTurnTraces(key)
  const done = turnsReadFor(key)

  const waiting = memberTurnEvents(sources.events, memberId, REPLIES).filter(
    ({ turnId }) => !(turnId in traced) && !done.has(turnId) && !canonicalTurnHeard(key, turnId)
  )

  if (!waiting.some(({ turnId }) => turnId === text(reply.payload?.turn_id))) {
    return Promise.resolve(false)
  }

  const endings = memberTurnEvents(sources.events, memberId, TURN_ENDINGS)

  const read = readSessionRows(sources.binding, session, Math.min(...waiting.map(({ at }) => at)))
    .then(rows => {
      const rebuilt: RebuiltCanonicalTrace[] = []

      for (const { at, turnId } of waiting) {
        const others = endings.filter(ending => ending.turnId !== turnId).map(ending => ending.at)
        const turn = hostedReplyTurnRows(rows, at, others)
        const parts = turn ? turnActivityParts(turn) : []
        const trace = finishedGroupTrace(`canonical-turn:${turnId}`, parts, null, GROUP_HOSTED_TRACE_CHARS)

        if (trace) {
          rebuilt.push({ at, trace, turnId })
        }
      }

      keepRebuiltCanonicalTraces(key, rebuilt)

      return rebuilt.length > 0
    })
    // A gateway without `session.transcript`, a refusal or a dropped socket: no activity, as before.
    .catch(() => false)
    .finally(() => {
      waiting.forEach(({ turnId }) => done.add(turnId))
      reading.delete(slot)
    })

  reading.set(slot, read)

  return read
}

/** The room was disbanded: its replies' read marks go with it. */
export function forgetCanonicalReplyActivity(key: string): void {
  readFor.delete(key)
}
