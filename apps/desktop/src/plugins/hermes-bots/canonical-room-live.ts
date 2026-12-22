/**
 * `room.activity` frames (a watched canonical room's members at work, see
 * `tui_gateway/hosted_room_activity_feed.py`) turned into what the legacy room
 * already renders: each working member's live activity at the end of the log
 * (`$groupLiveTraces`, through the same recorder the legacy turn poll feeds),
 * the per-member usage rows of the context chips, the finished activity a
 * member reply draws above its words, and a transient "who is working now"
 * between two polls of `groups.live`. Finished activity is held in memory only:
 * a reply this window did not record gets its activity rebuilt from the
 * member's room session instead (`canonical-reply-activity.ts`).
 */

import { noteGroupSessionRuntime, recordGroupSessionUsageEvent } from './group-context-usage'
import { groupMemberKey } from './group-membership'
import { GROUP_HOSTED_TRACE_CHARS, type GroupTurnTrace } from './group-trace'
import { finishedGroupTrace, type GroupLiveTraceRecorder, startGroupLiveTrace } from './group-trace-live'
import type { GroupMember } from './types'

export interface RoomActivityFrame {
  execution_generation?: null | number
  kind: string
  member_id?: null | string
  payload?: Record<string, unknown>
  room_id: string
  seq?: null | number
  session_id: string
  task_id?: null | string
  thread_id?: null | string
  turn_id?: null | string
}

type FrameHandler = (frame: { payload?: unknown; session_id?: string; type: string }) => void

interface LiveTurn {
  handlers: Map<string, Set<FrameHandler>>
  lastSeq: null | number
  member: GroupMember
  recorder: GroupLiveTraceRecorder
  sessionId: string
  thread: string
  turnId: null | string
}

/** Activity kind → the session frame type the legacy recorder understands. */
const FRAME_TYPE_BY_KIND: Record<string, string> = {
  // The reply's tokens: not activity, but the first one settles the activity before it.
  'message.delta': 'message.delta',
  'message.interim': 'message.interim',
  'reasoning.available': 'reasoning.available',
  'reasoning.delta': 'reasoning.delta',
  'tool.completed': 'tool.complete',
  'tool.progress': 'tool.progress',
  'tool.started': 'tool.start'
}

const FINISHED_TRACES_PER_ROOM = 64
const HEARD_TURNS_PER_ROOM = 256
/** Usage rows of canonical members share the pre-thread session key legacy rooms use. */
const USAGE_THREAD = 'legacy'

/** A reply's activity rebuilt from its member's room session (`canonical-reply-activity.ts`). */
export interface RebuiltCanonicalTrace {
  /** When the reply landed (seconds, the gateway's clock): the newest are kept. */
  at: number
  trace: GroupTurnTrace
  turnId: string
}

const liveTurns = new Map<string, Map<string, LiveTurn>>()
const finishedTraces = new Map<string, Map<string, GroupTurnTrace>>()
const rebuiltTraces = new Map<string, Map<string, RebuiltCanonicalTrace>>()
/** Turn ids whose end this window heard (`turn.complete`): whatever activity they had was recorded
 *  live, so a reply of theirs that shows none had none, and is never rebuilt. */
const heardTurns = new Map<string, Set<string>>()

export interface RoomActivityHooks {
  onTurnComplete?: (member: GroupMember) => void
  onTurnStarted?: (member: GroupMember, thread: string) => void
}

/** Finished member traces of `group` by turn id: those recorded live, else those rebuilt from the
 *  member's room session (the newest of each kept). */
export function canonicalTurnTraces(group: string): Record<string, GroupTurnTrace> {
  const rebuilt = [...(rebuiltTraces.get(group)?.values() || [])].map(({ trace, turnId }) => [turnId, trace] as const)

  return Object.fromEntries([...rebuilt, ...(finishedTraces.get(group) || [])])
}

/** Keep replies' rebuilt activity for `group` beside the recorded one, newest replies first. */
export function keepRebuiltCanonicalTraces(group: string, rebuilt: readonly RebuiltCanonicalTrace[]): void {
  if (!rebuilt.length) {
    return
  }

  const kept = new Map(rebuiltTraces.get(group))

  for (const entry of rebuilt) {
    kept.set(entry.turnId, entry)
  }

  const newest = [...kept.values()].sort((a, b) => b.at - a.at).slice(0, FINISHED_TRACES_PER_ROOM)
  rebuiltTraces.set(group, new Map(newest.map(entry => [entry.turnId, entry])))
}

/** Whether this window heard turn `turnId` of `group` end live. */
export function canonicalTurnHeard(group: string, turnId: string): boolean {
  return heardTurns.get(group)?.has(turnId) ?? false
}

function noteHeardTurn(group: string, turnId: string): void {
  const heard = heardTurns.get(group) || new Set<string>()
  heard.add(turnId)

  for (const oldest of heard) {
    if (heard.size <= HEARD_TURNS_PER_ROOM) {
      break
    }

    heard.delete(oldest)
  }

  heardTurns.set(group, heard)
}

/** The member a watched room is hearing from right now, from its frames alone. */
export function canonicalLiveTurn(group: string): { member: GroupMember; thread: string } | null {
  const turn = liveTurns.get(group)?.values().next().value

  return turn ? { member: turn.member, thread: turn.thread } : null
}

/** The member's live turn that `frame` belongs to, if one is recording. */
function matchingLiveTurn(group: string, member: GroupMember, frame: RoomActivityFrame): LiveTurn | null {
  const existing = liveTurns.get(group)?.get(groupMemberKey(member))

  if (
    !existing ||
    existing.sessionId !== frame.session_id ||
    (existing.turnId !== null && existing.turnId !== (frame.turn_id || null))
  ) {
    return null
  }

  existing.turnId = frame.turn_id || existing.turnId

  return existing
}

function ensureLiveTurn(
  group: string,
  member: GroupMember,
  frame: RoomActivityFrame,
  hooks: RoomActivityHooks
): LiveTurn {
  const matched = matchingLiveTurn(group, member, frame)

  if (matched) {
    return matched
  }

  const byMember = liveTurns.get(group) || new Map<string, LiveTurn>()
  const memberKey = groupMemberKey(member)
  const thread = frame.thread_id || 'legacy'

  byMember.get(memberKey)?.recorder.stop()
  const handlers = new Map<string, Set<FrameHandler>>()

  const recorder = startGroupLiveTrace(group, member, thread, new Set([frame.session_id]), {
    onEvent: (type, handler) => {
      const set = handlers.get(type) || new Set<FrameHandler>()
      set.add(handler as FrameHandler)
      handlers.set(type, set)

      return () => {
        set.delete(handler as FrameHandler)
      }
    }
  })

  const turn: LiveTurn = {
    handlers,
    lastSeq: null,
    member,
    recorder,
    sessionId: frame.session_id,
    thread,
    turnId: frame.turn_id || null
  }

  byMember.set(memberKey, turn)
  liveTurns.set(group, byMember)
  hooks.onTurnStarted?.(member, thread)

  return turn
}

function finishLiveTurn(group: string, member: GroupMember, turnId: null | string): void {
  const byMember = liveTurns.get(group)
  const memberKey = groupMemberKey(member)
  const turn = byMember?.get(memberKey)

  if (!turn) {
    return
  }

  // An earlier turn's durable reply (e.g. initial log replay) must never kill a newer live turn.
  if (turnId && turn.turnId && turn.turnId !== turnId) {
    return
  }

  // The reply's words are its own log entry: its tokens only settle the activity, never join it.
  // The projection is held in memory only: a hosted room's traces get the larger budget.
  const trace = finishedGroupTrace(turn.recorder.id, turn.recorder.parts(), null, GROUP_HOSTED_TRACE_CHARS)
  const id = turnId || turn.turnId

  if (trace && id) {
    const traces = finishedTraces.get(group) || new Map<string, GroupTurnTrace>()
    traces.set(id, trace)

    while (traces.size > FINISHED_TRACES_PER_ROOM) {
      const oldest = traces.keys().next().value

      if (oldest === undefined) {
        break
      }

      traces.delete(oldest)
    }

    finishedTraces.set(group, traces)
  }

  turn.recorder.stop()
  byMember?.delete(memberKey)

  if (byMember && byMember.size === 0) {
    liveTurns.delete(group)
  }
}

/** Route one `room.activity` frame for `group` (its members as the projection seats them). */
export function handleRoomActivity(
  group: string,
  members: GroupMember[],
  frame: RoomActivityFrame,
  hooks: RoomActivityHooks = {}
): void {
  const memberId = String(frame.member_id || '')
  const member = members.find(m => m.name === memberId || m.targetProfile === memberId)

  if (!member || !frame.session_id) {
    return
  }

  if (frame.kind === 'turn.complete' || frame.kind === 'session.usage') {
    noteGroupSessionRuntime(group, USAGE_THREAD, member, frame.session_id)
    recordGroupSessionUsageEvent({ payload: frame.payload, session_id: frame.session_id })

    if (frame.kind === 'turn.complete') {
      if (frame.turn_id) {
        noteHeardTurn(group, frame.turn_id)
      }

      finishLiveTurn(group, member, frame.turn_id || null)
      hooks.onTurnComplete?.(member)
    }

    return
  }

  const type = FRAME_TYPE_BY_KIND[frame.kind]

  if (!type) {
    return
  }

  // A reply token only settles a turn whose activity is showing; on its own it starts no turn.
  const turn =
    type === 'message.delta' ? matchingLiveTurn(group, member, frame) : ensureLiveTurn(group, member, frame, hooks)

  if (!turn) {
    return
  }

  // Reconnect replay carries the session's monotonic `seq`; skip frames this turn already applied.
  const seq = typeof frame.seq === 'number' && Number.isFinite(frame.seq) ? frame.seq : null

  if (seq !== null) {
    if (turn.lastSeq !== null && seq <= turn.lastSeq) {
      return
    }

    turn.lastSeq = seq
  }

  for (const handler of turn.handlers.get(type) || []) {
    handler({ payload: frame.payload, session_id: frame.session_id, type })
  }
}

/** A member message landed in the log: the turn it closes is finished even
 *  when its `message.complete` frame was not seen (window opened mid-turn). */
export function noteCanonicalMemberReply(group: string, member: GroupMember, turnId: null | string): void {
  finishLiveTurn(group, member, turnId)
}

/** Stop every recorder of a room (the viewer closed or the room was disbanded). */
export function stopCanonicalRoomLive(group: string): void {
  for (const turn of liveTurns.get(group)?.values() || []) {
    turn.recorder.stop()
  }

  liveTurns.delete(group)
}

export function _resetCanonicalRoomLiveForTests(): void {
  for (const group of [...liveTurns.keys()]) {
    stopCanonicalRoomLive(group)
  }

  finishedTraces.clear()
  rebuiltTraces.clear()
  heardTurns.clear()
}
