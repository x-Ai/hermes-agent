import type { ChatMessagePart } from '@hermes/plugin-sdk'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { runTimersInline } from './group-test-utils'
import type { GroupMember } from './types'

const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

type Listener = (event: { payload?: unknown; session_id?: string; type?: string }) => void

/** A stand-in for `host.onEvent`: subscribe by type, emit a frame for a session. */
function gatewayStream() {
  const listeners = new Map<string, Set<Listener>>()

  return {
    onEvent: (type: string, listener: Listener) => {
      const set = listeners.get(type) ?? new Set<Listener>()
      set.add(listener)
      listeners.set(type, set)

      return () => {
        set.delete(listener)
      }
    },
    emit(type: string, session_id: string, payload: unknown) {
      for (const listener of listeners.get(type) ?? []) {
        listener({ payload, session_id, type })
      }
    },
    listening: () => [...listeners.values()].reduce((n, set) => n + set.size, 0)
  }
}

const MEMBER: GroupMember = { name: 'helper', title: '' }
const OTHER: GroupMember = { name: 'scout', title: '' }
const KEY = 'Room::helper'

// One module generation for the whole file: the SDK mock survives `vi.resetModules()`, so a reset
// would leave the test reading stores the mocked reducers never write. Each test clears them instead.
const load = () => import('./group-trace-live')

const shape = (parts: ChatMessagePart[] | undefined) =>
  (parts ?? []).map(part =>
    part.type === 'tool-call' ? `tool:${part.toolName}` : `${part.type}:${'text' in part ? part.text : ''}`
  )

const toolCall = (parts: ChatMessagePart[] | undefined, id: string) =>
  parts?.find(
    (part): part is Extract<ChatMessagePart, { type: 'tool-call' }> =>
      part.type === 'tool-call' && part.toolCallId === id
  )

beforeEach(() => {
  runTimersInline()
})

afterEach(async () => {
  vi.unstubAllGlobals()
  const [{ $groupLiveTraces }, { $toolProgress }] = await Promise.all([load(), import('@/store/tool-progress')])

  $groupLiveTraces.set({})
  $toolProgress.set({})
})

describe('startGroupLiveTrace', () => {
  it('reduces the turn’s frames into chat parts, a call live until its completion lands', async () => {
    const live = await load()
    const stream = gatewayStream()
    live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1']), stream)

    stream.emit('reasoning.delta', 'rt-1', { text: 'Let me ' })
    stream.emit('reasoning.delta', 'rt-1', { text: 'look.' })
    stream.emit('reasoning.delta', 'rt-other', { text: 'NOT OURS' })
    stream.emit('tool.start', 'rt-1', { tool_id: 'c1', name: 'terminal', args: { command: 'go test' } })

    let entry = live.$groupLiveTraces.get()[KEY]

    expect(shape(entry?.parts)).toEqual(['reasoning:Let me look.', 'tool:terminal'])
    expect(entry?.sessionId).toBe('rt-1')
    expect(toolCall(entry?.parts, 'c1')?.result).toBeUndefined()

    stream.emit('tool.complete', 'rt-1', {
      duration_s: 0.4,
      name: 'terminal',
      result: JSON.stringify({ exit_code: 0, output: 'ok' }),
      tool_id: 'c1'
    })
    stream.emit('message.interim', 'rt-1', { text: 'Checking one more thing.' })

    entry = live.$groupLiveTraces.get()[KEY]

    expect(shape(entry?.parts)).toEqual(['reasoning:Let me look.', 'tool:terminal', 'text:Checking one more thing.'])
    expect(toolCall(entry?.parts, 'c1')).toMatchObject({ toolResultMetadata: { duration_s: 0.4 } })
  })

  it('keeps parallel members apart: each member’s frames build its own activity', async () => {
    const live = await load()
    const stream = gatewayStream()
    live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1']), stream)
    live.startGroupLiveTrace('Room', OTHER, 't1', new Set(['rt-2']), stream)

    stream.emit('tool.start', 'rt-1', { tool_id: 'a', name: 'read_file', args: { path: 'a.go' } })
    stream.emit('tool.start', 'rt-2', { tool_id: 'b', name: 'web_search', args: { query: 'hermes' } })
    stream.emit('reasoning.delta', 'rt-2', { text: 'scout thinks' })

    const all = live.$groupLiveTraces.get()

    expect(shape(all['Room::helper']?.parts)).toEqual(['tool:read_file'])
    expect(shape(all['Room::scout']?.parts)).toEqual(['tool:web_search', 'reasoning:scout thinks'])
    expect(all['Room::helper']?.id).not.toBe(all['Room::scout']?.id)
  })

  it('settles the activity once the reply streams, as the chat’s settles once text follows it', async () => {
    const live = await load()
    const stream = gatewayStream()
    const recorder = live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1']), stream)

    // A reply token before any activity has nothing to settle, and is not a frame of the activity.
    stream.emit('message.delta', 'rt-1', { text: 'Hi' })

    expect(live.$groupLiveTraces.get()[KEY]).toBeUndefined()
    expect(recorder.heardFrames()).toBe(false)

    stream.emit('reasoning.delta', 'rt-1', { text: 'Thinking it over.' })

    expect(live.$groupLiveTraces.get()[KEY]?.replying).toBe(false)

    stream.emit('message.delta', 'rt-1', { text: 'The answer' })

    expect(live.$groupLiveTraces.get()[KEY]?.replying).toBe(true)
    expect(shape(live.$groupLiveTraces.get()[KEY]?.parts)).toEqual(['reasoning:Thinking it over.'])

    // The model goes on to a tool: its words were interim, and the activity is live again.
    stream.emit('message.interim', 'rt-1', { text: 'The answer' })
    stream.emit('tool.start', 'rt-1', { tool_id: 'c1', name: 'terminal', args: { command: 'ls' } })

    expect(live.$groupLiveTraces.get()[KEY]?.replying).toBe(false)
  })

  it('adopts the poll transcript only while no frame has arrived', async () => {
    const live = await load()
    const stream = gatewayStream()
    const recorder = live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1']), stream)

    const polled = [
      { args: { command: 'ls' }, toolCallId: 'p1', toolName: 'terminal', type: 'tool-call' }
    ] as ChatMessagePart[]

    recorder.notePoll(polled)

    expect(shape(live.$groupLiveTraces.get()[KEY]?.parts)).toEqual(['tool:terminal'])
    expect(recorder.heardFrames()).toBe(false)

    // The stream speaks: it is the authoritative, ordered account from here on.
    stream.emit('tool.start', 'rt-1', { tool_id: 'c9', name: 'web_search', args: { query: 'hermes' } })
    recorder.notePoll(polled)

    expect(shape(live.$groupLiveTraces.get()[KEY]?.parts)).toEqual(['tool:web_search'])
    expect(recorder.heardFrames()).toBe(true)
  })

  it('shows a call’s live progress on its session and retires it when the turn stops', async () => {
    const live = await load()
    const { $toolProgress } = await import('@/store/tool-progress')
    const stream = gatewayStream()
    const recorder = live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1']), stream)

    stream.emit('tool.start', 'rt-1', { tool_id: 'c1', name: 'mcp__meshy__refine' })
    stream.emit('tool.progress', 'rt-1', { message: 'refining mesh', percent: 40, tool_id: 'c1' })

    expect(Object.values($toolProgress.get())).toEqual([{ message: 'refining mesh', percent: 40 }])

    recorder.stop()

    expect($toolProgress.get()).toEqual({})
  })

  it('stop removes its own entry and unsubscribes; late frames are not resurrected', async () => {
    const live = await load()
    const stream = gatewayStream()
    const first = live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1']), stream)

    stream.emit('tool.start', 'rt-1', { tool_id: 'c1', name: 'read_file' })

    const next = live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1b']), stream)

    stream.emit('tool.start', 'rt-1b', { tool_id: 'c2', name: 'terminal' })
    // The previous turn's stop lands after the next turn's first flush: that turn stays.
    first.stop()

    expect(shape(live.$groupLiveTraces.get()[KEY]?.parts)).toEqual(['tool:terminal'])

    next.stop()
    stream.emit('tool.start', 'rt-1b', { tool_id: 'c3', name: 'late' })

    expect(live.$groupLiveTraces.get()[KEY]).toBeUndefined()
    expect(stream.listening()).toBe(0)
  })

  it('coalesces reasoning deltas into one repaint per tick', async () => {
    vi.unstubAllGlobals()
    vi.useFakeTimers()

    try {
      const live = await load()
      const stream = gatewayStream()
      live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1']), stream)

      stream.emit('reasoning.delta', 'rt-1', { text: 'a' })
      stream.emit('reasoning.delta', 'rt-1', { text: 'b' })

      // Deltas alone wait for the flush tick.
      expect(live.$groupLiveTraces.get()[KEY]).toBeUndefined()

      vi.advanceTimersByTime(200)

      expect(shape(live.$groupLiveTraces.get()[KEY]?.parts)).toEqual(['reasoning:ab'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('works without an event tap: the poll transcript is the whole live view', async () => {
    const live = await load()
    // The scripted host has no onEvent, and no deps are injected.
    const recorder = live.startGroupLiveTrace('Room', MEMBER, 't1', new Set(['rt-1']))

    recorder.notePoll([{ text: 'from the transcript', type: 'reasoning' }] as ChatMessagePart[])

    expect(shape(live.$groupLiveTraces.get()[KEY]?.parts)).toEqual(['reasoning:from the transcript'])

    recorder.stop()

    expect(live.$groupLiveTraces.get()[KEY]).toBeUndefined()
  })
})

describe('finishedGroupTrace', () => {
  it('keeps the turn’s id and activity, without the reply’s own words or a pass', async () => {
    const { finishedGroupTrace } = await load()

    const parts = [
      { text: 'thinking', type: 'reasoning' },
      { text: '(pass)', type: 'text' },
      { args: { command: 'ls' }, toolCallId: 'c1', toolName: 'terminal', type: 'tool-call' },
      { text: 'The  answer.', type: 'text' }
    ] as ChatMessagePart[]

    const trace = finishedGroupTrace('group-activity:1', parts, 'The answer.')

    expect(trace?.id).toBe('group-activity:1')
    expect(shape(trace?.parts)).toEqual(['reasoning:thinking', 'tool:terminal'])
    expect(
      finishedGroupTrace(
        'group-activity:2',
        [{ text: 'The answer.', type: 'text' }] as ChatMessagePart[],
        'The answer.'
      )
    ).toBeNull()
  })
})
