import type { ChatMessagePart } from '@hermes/plugin-sdk'
import { describe, expect, it } from 'vitest'

import {
  compactGroupTrace,
  GROUP_HOSTED_TRACE_CHARS,
  GROUP_TRACE_CHARS,
  GROUP_TRACE_FIELD_CHARS,
  GROUP_TRACE_TRUNCATION_MARK,
  groupTraceChars,
  isGroupTurnTrace,
  readGroupTurnTrace,
  retainGroupTraces
} from './group-trace'

const toolPart = (id: string, result: unknown, args: Record<string, unknown> = { command: 'go test' }) =>
  ({
    args,
    argsText: JSON.stringify(args),
    result,
    toolCallId: id,
    toolName: 'terminal',
    type: 'tool-call'
  }) as ChatMessagePart

describe('compactGroupTrace', () => {
  it('cuts long tool output but keeps the fields the row reads, as a JSON string the row parses', () => {
    const output = 'x'.repeat(GROUP_TRACE_FIELD_CHARS * 3)
    const trace = compactGroupTrace('turn-1', [toolPart('c1', JSON.stringify({ exit_code: 1, output }))])
    const stored = trace?.parts[0] as Extract<ChatMessagePart, { type: 'tool-call' }>
    const result = JSON.parse(String(stored.result)) as { exit_code: number; output: string }

    expect(result.exit_code).toBe(1)
    expect(result.output.length).toBe(GROUP_TRACE_FIELD_CHARS)
    expect(result.output).toContain(GROUP_TRACE_TRUNCATION_MARK)
    // assistant-ui derives the args text again; storing it would double every call's arguments.
    expect('argsText' in stored).toBe(false)
  })

  it('cuts a string from the middle, so a cut traceback still names its exception', () => {
    const frames = Array.from({ length: 40 }, (_, index) => `  File "<cell>", line ${index}, in step`).join('\n')
    const exception = 'subprocess.CalledProcessError: returned non-zero exit status 1.'
    const error = `Traceback (most recent call last):\n${frames}\n${exception}`
    // A budget only the 500-char tier fits: a long turn's traces land there.
    const trace = compactGroupTrace('turn-1b', [toolPart('c1', JSON.stringify({ error, status: 'error' }))], 1_000)
    const stored = JSON.parse(String((trace?.parts[0] as { result: string } | undefined)?.result)) as { error: string }

    expect(stored.error.length).toBe(500)
    expect(stored.error.startsWith('Traceback (most recent call last):')).toBe(true)
    expect(stored.error.endsWith(exception)).toBe(true)
  })

  it('keeps every step of a long turn within the budget by cutting outputs harder, not dropping steps', () => {
    const big = 'y'.repeat(GROUP_TRACE_FIELD_CHARS - 100)

    const parts = Array.from({ length: 40 }, (_, index) =>
      toolPart(`c${index}`, JSON.stringify({ exit_code: 0, output: big }), { command: `step ${index}` })
    )

    const trace = compactGroupTrace('turn-2', parts)

    expect(groupTraceChars(trace)).toBeLessThanOrEqual(GROUP_TRACE_CHARS)
    expect(trace?.dropped).toBeUndefined()
    expect(trace?.parts.map(part => (part as Extract<ChatMessagePart, { type: 'tool-call' }>).args?.command)).toEqual(
      parts.map((_, index) => `step ${index}`)
    )
    // A row still reads its exit code from the cut output.
    expect(JSON.parse(String((trace?.parts[0] as { result: string } | undefined)?.result)).exit_code).toBe(0)
  })

  it('drops the oldest steps, counted, only when even the tightest cut does not fit', () => {
    const parts = Array.from({ length: 600 }, (_, index) => toolPart(`c${index}`, 'z'.repeat(400)))
    const trace = compactGroupTrace('turn-2b', parts)

    expect(groupTraceChars(trace)).toBeLessThanOrEqual(GROUP_TRACE_CHARS + 1_000)
    expect(trace?.dropped).toBeGreaterThan(0)
    expect((trace?.dropped ?? 0) + (trace?.parts.length ?? 0)).toBe(600)
    expect((trace?.parts.at(-1) as { toolCallId: string } | undefined)?.toolCallId).toBe('c599')
    // The same turn fits whole in a hosted room's larger in-memory budget.
    expect(compactGroupTrace('turn-2c', parts, GROUP_HOSTED_TRACE_CHARS)?.dropped).toBeUndefined()
  })

  it('leaves nothing to store for a turn without activity', () => {
    expect(compactGroupTrace('turn-3', [])).toBeNull()
  })
})

describe('readGroupTurnTrace', () => {
  it('draws a trace stored before traces were chat parts through the same parts', () => {
    const read = readGroupTurnTrace(
      {
        dropped: 1,
        steps: [
          { kind: 'reasoning', text: 'weighing it' },
          {
            context: 'go test',
            kind: 'tool',
            name: 'terminal',
            note: 'exit 1',
            failed: true,
            args: '{"command":"go test"}'
          },
          { kind: 'text', text: 'Checking.' }
        ]
      },
      'group-activity:old'
    )

    expect(read?.id).toBe('group-activity:old')
    expect(read?.dropped).toBe(1)
    expect(read?.parts.map(part => part.type)).toEqual(['reasoning', 'tool-call', 'text'])
    expect(read?.parts[1]).toMatchObject({ args: { command: 'go test' }, isError: true, toolName: 'terminal' })
  })

  it('reads a current trace as it is, and nothing from a malformed or empty one', () => {
    const trace = { id: 'turn-4', parts: [{ text: 'hm', type: 'reasoning' }] }

    expect(isGroupTurnTrace(trace)).toBe(true)
    expect(readGroupTurnTrace(trace, 'fallback')).toBe(trace)
    expect(readGroupTurnTrace({ id: 'turn-5', parts: [] }, 'fallback')).toBeNull()
    expect(readGroupTurnTrace({ parts: 'nope' }, 'fallback')).toBeNull()
    expect(isGroupTurnTrace({ id: 'x', parts: [{ text: 'no type' }] })).toBe(false)
  })
})

describe('retainGroupTraces', () => {
  it('drops the oldest traces past the room budget and keeps every entry’s text', () => {
    const trace = (id: string) => ({ id, parts: [{ text: 'z'.repeat(400), type: 'reasoning' }] as ChatMessagePart[] })

    const log = [
      { text: 'one', trace: trace('a') },
      { text: 'two', trace: trace('b') },
      { text: 'three', trace: trace('c') }
    ]

    const budget = groupTraceChars(log[2].trace) * 2 + 10
    const kept = retainGroupTraces(log, budget)

    expect(kept.map(entry => entry.text)).toEqual(['one', 'two', 'three'])
    expect(kept.map(entry => Boolean(entry.trace))).toEqual([false, true, true])
    expect(retainGroupTraces(log, budget * 10)).toBe(log)
  })
})
