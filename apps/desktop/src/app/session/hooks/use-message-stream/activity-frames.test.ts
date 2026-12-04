import { afterEach, describe, expect, it } from 'vitest'

import { buildToolView, type ToolPart } from '@/components/assistant-ui/tool/fallback-model'
import type { ChatMessagePart } from '@/lib/chat-messages'
import { $toolProgress } from '@/store/tool-progress'
import type { SessionMessage } from '@/types/hermes'

import {
  activityPartsFromRows,
  applyActivityFrame,
  endActivityToolProgress,
  noteActivityToolProgress
} from './activity-frames'

const replay = (frames: { payload?: unknown; type: string }[], start = 100): ChatMessagePart[] =>
  frames.reduce<ChatMessagePart[]>((parts, frame, index) => applyActivityFrame(parts, frame, start + index), [])

const toolParts = (parts: ChatMessagePart[]) =>
  parts.filter((part): part is Extract<ChatMessagePart, { type: 'tool-call' }> => part.type === 'tool-call')

const viewOf = (part: ChatMessagePart) => buildToolView(part as ToolPart, '')

afterEach(() => {
  $toolProgress.set({})
})

describe('applyActivityFrame', () => {
  it('turns a command start and its completion into one row with its exit code and duration', () => {
    const started = replay([
      { type: 'tool.start', payload: { args: { command: 'go test ./...' }, name: 'terminal', tool_id: 'call-1' } }
    ])

    const [running] = toolParts(started)

    // Started, not finished: the row is the live one.
    expect(running).toMatchObject({ args: { command: 'go test ./...' }, toolCallId: 'call-1', toolName: 'terminal' })
    expect(running.result).toBeUndefined()
    expect(running.completedAt).toBeUndefined()

    const finished = applyActivityFrame(
      started,
      {
        type: 'tool.complete',
        payload: {
          duration_s: 1.25,
          name: 'terminal',
          result: JSON.stringify({ exit_code: 1, output: 'FAIL finding_test.go' }),
          tool_id: 'call-1'
        }
      },
      102
    )

    expect(toolParts(finished)).toHaveLength(1)

    const view = viewOf(toolParts(finished)[0])

    expect(view.terminalCommand).toBe('go test ./...')
    expect(view.terminalExitCode).toBe(1)
    expect(view.durationLabel).toBeTruthy()
  })

  it('marks a call the frame says failed as an error row', () => {
    const parts = replay([
      { type: 'tool.start', payload: { args: { path: 'missing.go' }, name: 'read_file', tool_id: 'call-2' } },
      { type: 'tool.complete', payload: { error: 'no such file', name: 'read_file', tool_id: 'call-2' } }
    ])

    const [call] = toolParts(parts)

    expect(call.isError).toBe(true)
    expect(viewOf(call).status).toBe('error')
  })

  it('streams reasoning into one block that a tool call closes, and opens a new block after it', () => {
    const parts = replay([
      { type: 'reasoning.delta', payload: { text: 'Let me ' } },
      { type: 'reasoning.delta', payload: { text: 'look.' } },
      { type: 'tool.start', payload: { args: { path: 'a.go' }, name: 'read_file', tool_id: 'c1' } },
      { type: 'tool.complete', payload: { name: 'read_file', result: '{"content":"x"}', tool_id: 'c1' } },
      { type: 'reasoning.delta', payload: { text: 'Now the fix.' } }
    ])

    expect(parts.map(part => part.type)).toEqual(['reasoning', 'tool-call', 'reasoning'])
    expect(parts[0]).toMatchObject({ completedAt: 102, text: 'Let me look.', timestamp: 100 })
    expect(parts[2]).toMatchObject({ text: 'Now the fix.' })
    expect(parts[2].completedAt).toBeUndefined()
  })

  it('lets a whole reasoning block replace the streamed one', () => {
    const parts = replay([
      { type: 'reasoning.delta', payload: { text: 'draft thou' } },
      { type: 'reasoning.available', payload: { text: 'The whole thought.' } }
    ])

    expect(parts).toEqual([expect.objectContaining({ text: 'The whole thought.', type: 'reasoning' })])
  })

  it('keeps sealed interim words between the tool runs they introduce', () => {
    const parts = replay([
      { type: 'message.interim', payload: { text: 'Checking the tests first.' } },
      { type: 'tool.start', payload: { args: { command: 'go test' }, name: 'terminal', tool_id: 'c1' } }
    ])

    expect(parts.map(part => part.type)).toEqual(['text', 'tool-call'])
    expect(parts[0]).toMatchObject({ completedAt: 100, text: 'Checking the tests first.' })
  })

  it('uses the frame timestamp when it has one, and ignores frames that are not activity', () => {
    const parts = replay([{ type: 'reasoning.delta', payload: { text: 'hm', timestamp: 42 } }])

    expect(parts[0]).toMatchObject({ timestamp: 42 })
    expect(applyActivityFrame(parts, { type: 'message.delta', payload: { text: 'the reply' } })).toBe(parts)
  })
})

describe('activityPartsFromRows', () => {
  it('hydrates stored reasoning and tool calls the way the chat does', () => {
    const rows = [
      {
        content: '',
        reasoning: 'Read the file first.',
        role: 'assistant',
        tool_calls: [{ function: { arguments: '{"path":"a.go"}', name: 'read_file' }, id: 'call-9', type: 'function' }]
      },
      { content: '', name: 'read_file', role: 'tool', tool_call_id: 'call-9' },
      { content: 'Done.', role: 'assistant' }
    ] as unknown as SessionMessage[]

    const parts = activityPartsFromRows(rows)

    expect(parts.map(part => part.type)).toEqual(['reasoning', 'tool-call', 'text'])
    expect(toolParts(parts)[0]).toMatchObject({ args: { path: 'a.go' }, toolCallId: 'call-9', toolName: 'read_file' })
  })
})

describe('tool progress of a detached session', () => {
  it('is set by tool.progress, retired by the call completing, and swept when the turn ends', () => {
    noteActivityToolProgress('bot-1', {
      type: 'tool.progress',
      payload: { message: 'refining', percent: 40, tool_id: 'c1' }
    })
    noteActivityToolProgress('bot-1', { type: 'tool.progress', payload: { message: 'meshing', tool_id: 'c2' } })

    expect(Object.values($toolProgress.get())).toEqual([
      { message: 'refining', percent: 40 },
      { message: 'meshing', percent: null }
    ])

    noteActivityToolProgress('bot-1', { type: 'tool.complete', payload: { tool_id: 'c1' } })
    expect(Object.values($toolProgress.get())).toEqual([{ message: 'meshing', percent: null }])

    endActivityToolProgress('bot-1')
    expect($toolProgress.get()).toEqual({})
  })
})
