import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

import {
  _resetCanonicalRoomLiveForTests,
  canonicalLiveTurn,
  canonicalTurnTraces,
  handleRoomActivity,
  noteCanonicalMemberReply
} from './canonical-room-live'
import { $groupSessionUsage, _resetGroupContextUsageForTests } from './group-context-usage'
import { runTimersInline } from './group-test-utils'
import { $groupLiveTraces } from './group-trace-live'
import type { GroupMember } from './types'

const GROUP = 'canonical:local:default:r1'
const ALPHA: GroupMember = { name: 'alpha', handle: 'alpha', title: 'Alpha', connectionId: 'local' }
const members = [ALPHA, { name: 'beta', handle: 'beta', title: null, connectionId: 'local' }]
const LIVE_KEY = `${GROUP}::alpha`

function frame(kind: string, payload: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  return {
    kind,
    member_id: 'alpha',
    payload,
    room_id: 'r1',
    session_id: 'sid-alpha',
    thread_id: 't1',
    turn_id: 'turn-1',
    ...extra
  }
}

beforeEach(() => {
  runTimersInline()
  _resetCanonicalRoomLiveForTests()
  _resetGroupContextUsageForTests()
  $groupLiveTraces.set({})
})

afterEach(() => {
  _resetCanonicalRoomLiveForTests()
})

describe('handleRoomActivity', () => {
  it('feeds the live trace box from a watched member turn and names who is working', () => {
    const started: string[] = []
    handleRoomActivity(
      GROUP,
      members,
      frame('tool.started', { tool_id: 'c1', name: 'terminal', args: { command: 'ls' } }),
      {
        onTurnStarted: member => started.push(member.name)
      }
    )
    handleRoomActivity(GROUP, members, frame('reasoning.delta', { text: 'hm' }))
    handleRoomActivity(GROUP, members, frame('tool.completed', { tool_id: 'c1', name: 'terminal', summary: 'done' }))
    handleRoomActivity(GROUP, members, frame('message.interim', { text: 'half way' }))

    expect(started).toEqual(['alpha'])
    expect(canonicalLiveTurn(GROUP)).toEqual({ member: ALPHA, thread: 't1' })
    const live = $groupLiveTraces.get()[LIVE_KEY]
    expect(live?.parts.map(part => part.type)).toEqual(['tool-call', 'reasoning', 'text'])
    // The completion landed on the call the start opened: it is no longer running.
    expect(live?.parts[0]).toMatchObject({ toolCallId: 'c1', toolResultMetadata: { summary: 'done' } })
    expect(live?.parts[0].completedAt).toBeDefined()
    expect(live?.sessionId).toBe('sid-alpha')
  })

  it("puts a watched call's live progress on the member session's rows", async () => {
    const { $toolProgress } = await import('@/store/tool-progress')

    handleRoomActivity(GROUP, members, frame('tool.started', { tool_id: 'c1', name: 'mcp__meshy__refine' }))
    handleRoomActivity(GROUP, members, frame('tool.progress', { tool_id: 'c1', message: 'refining', percent: 50 }))

    expect(Object.values($toolProgress.get())).toEqual([{ message: 'refining', percent: 50 }])

    handleRoomActivity(GROUP, members, frame('tool.completed', { tool_id: 'c1', name: 'mcp__meshy__refine' }))

    expect($toolProgress.get()).toEqual({})
  })

  it('settles the live activity when the watched member starts writing its reply', () => {
    handleRoomActivity(GROUP, members, frame('reasoning.delta', { text: 'weighing it' }))

    expect($groupLiveTraces.get()[LIVE_KEY]?.replying).toBe(false)

    handleRoomActivity(GROUP, members, frame('message.delta', { text: 'The answer' }))

    const live = $groupLiveTraces.get()[LIVE_KEY]

    expect(live?.replying).toBe(true)
    // The reply's words are the room entry's own, not activity.
    expect(live?.parts.map(part => part.type)).toEqual(['reasoning'])
  })

  it('starts no turn from a reply token alone: a bare answer has no activity to settle', () => {
    const started: string[] = []

    handleRoomActivity(GROUP, members, frame('message.delta', { text: 'Short answer' }), {
      onTurnStarted: member => started.push(member.name)
    })

    expect(started).toEqual([])
    expect(canonicalLiveTurn(GROUP)).toBeNull()
    expect($groupLiveTraces.get()[LIVE_KEY]).toBeUndefined()
  })

  it("folds the recorded steps under the reply on the member's message.complete and adopts its usage", () => {
    handleRoomActivity(GROUP, members, frame('tool.started', { tool_id: 'c1', name: 'terminal' }))
    const liveId = $groupLiveTraces.get()[LIVE_KEY]?.id
    const completed: string[] = []
    handleRoomActivity(GROUP, members, frame('turn.complete', { usage: { context_used: 1200, context_max: 8000 } }), {
      onTurnComplete: member => completed.push(member.name)
    })

    expect(completed).toEqual(['alpha'])
    expect(canonicalLiveTurn(GROUP)).toBeNull()
    expect($groupLiveTraces.get()[LIVE_KEY]).toBeUndefined()
    const traces = canonicalTurnTraces(GROUP)
    expect(traces['turn-1']?.parts.map(part => part.type)).toEqual(['tool-call'])
    // The reply's activity keeps the live block's id: its open rows carry over.
    expect(traces['turn-1']?.id).toBe(liveId)
    const row = Object.values($groupSessionUsage.get()).find(entry => entry.memberKey === 'alpha')
    expect(row?.usage.context_used).toBe(1200)
  })

  it('finishes a turn from the durable reply when no complete frame was seen', () => {
    handleRoomActivity(GROUP, members, frame('message.interim', { text: 'working' }))
    noteCanonicalMemberReply(GROUP, ALPHA, 'turn-1')

    expect(canonicalLiveTurn(GROUP)).toBeNull()
    expect(canonicalTurnTraces(GROUP)['turn-1']?.parts.map(part => part.type)).toEqual(['text'])
  })

  it('does not let an older turn reply kill a newer live turn', () => {
    handleRoomActivity(
      GROUP,
      members,
      frame('tool.started', { tool_id: 'c1', name: 'terminal' }, { turn_id: 'turn-2' })
    )
    noteCanonicalMemberReply(GROUP, ALPHA, 'turn-1')

    expect(canonicalLiveTurn(GROUP)?.member.name).toBe('alpha')
    expect($groupLiveTraces.get()[LIVE_KEY]?.parts.map(part => part.type)).toEqual(['tool-call'])
    expect(canonicalTurnTraces(GROUP)['turn-1']).toBeUndefined()
  })

  it('ignores frames for members outside the room', () => {
    handleRoomActivity(
      GROUP,
      members,
      frame('tool.started', { tool_id: 'c1', name: 'terminal' }, { member_id: 'stranger' })
    )

    expect(canonicalLiveTurn(GROUP)).toBeNull()
    expect($groupLiveTraces.get()).toEqual({})
  })

  it('deduplicates replayed frames with the same or older seq while applying newer frames', () => {
    vi.useFakeTimers()
    handleRoomActivity(GROUP, members, frame('reasoning.delta', { text: 'Plan: ' }, { seq: 10 }))
    handleRoomActivity(GROUP, members, frame('tool.started', { tool_id: 'c1', name: 'read_file' }, { seq: 11 }))
    vi.advanceTimersByTime(150)

    // Reconnect replay resends seq 10 & 11, then a missed seq 12 lands.
    handleRoomActivity(GROUP, members, frame('reasoning.delta', { text: 'Plan: ' }, { seq: 10 }))
    handleRoomActivity(GROUP, members, frame('tool.started', { tool_id: 'c1', name: 'read_file' }, { seq: 11 }))
    handleRoomActivity(
      GROUP,
      members,
      frame('tool.completed', { tool_id: 'c1', name: 'read_file', result: 'ok' }, { seq: 12 })
    )
    vi.advanceTimersByTime(150)

    const live = $groupLiveTraces.get()[LIVE_KEY]
    expect(live?.parts.map(part => part.type)).toEqual(['reasoning', 'tool-call'])
    const reasoning = live?.parts[0]
    expect(reasoning?.type === 'reasoning' ? reasoning.text : '').toBe('Plan: ')
    const tool = live?.parts[1]
    expect(tool?.type === 'tool-call' ? tool.result : undefined).toBe('ok')
  })
})
