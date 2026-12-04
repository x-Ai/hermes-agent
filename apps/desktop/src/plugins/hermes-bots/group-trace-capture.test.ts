import type { ChatMessagePart } from '@hermes/plugin-sdk'
import { describe, expect, it, vi } from 'vitest'

// The capture module reaches `@hermes/plugin-sdk` transitively (group-external-writes
// → group-chat); the shared mock carries the chat's real row hydration.
const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

const HEADER = '[Group chat: "Room"] You are @member, one participant in a group chat with Beta and the user.'

async function capture(messages: unknown[], before = 0): Promise<ChatMessagePart[]> {
  const { captureGroupTurnParts } = await import('./group-trace-capture')

  return captureGroupTurnParts(messages as never, before)
}

const shape = (parts: ChatMessagePart[]) =>
  parts.map(part =>
    part.type === 'tool-call' ? `tool:${part.toolName}` : `${part.type}:${'text' in part ? part.text : ''}`
  )

describe('captureGroupTurnParts', () => {
  it('hydrates the turn’s reasoning and tool calls as the chat does, leaving the reply out', async () => {
    const parts = await capture([
      { role: 'user', content: HEADER },
      { role: 'assistant', reasoning: 'I should read the file first.', content: '' },
      { role: 'tool', name: 'read_file', context: 'read src/app.ts', args: { path: 'src/app.ts' } },
      { role: 'assistant', content: 'Here is the answer.' }
    ])

    expect(shape(parts)).toEqual(['reasoning:I should read the file first.', 'tool:read_file'])
    expect(parts[1]).toMatchObject({ args: { path: 'src/app.ts' } })
  })

  it('keeps interim words written before a tool, not the final response', async () => {
    const parts = await capture([
      { role: 'user', content: HEADER },
      { role: 'assistant', content: 'Let me check that.' },
      { role: 'tool', name: 'terminal', context: 'ls', args: { command: 'ls' } },
      { role: 'assistant', content: 'Done — all good.' }
    ])

    expect(shape(parts)).toEqual(['text:Let me check that.', 'tool:terminal'])
  })

  it('leaves nothing for a bare answer with no thinking or tools', async () => {
    expect(
      await capture([
        { role: 'user', content: HEADER },
        { role: 'assistant', content: 'Short reply.' }
      ])
    ).toEqual([])
  })

  it('stops at a failed-turn boundary row', async () => {
    const parts = await capture([
      { role: 'user', content: HEADER },
      { role: 'assistant', reasoning: 'early thought', content: '' },
      { role: 'tool', name: 'read_file', context: 'read x' },
      { role: 'assistant', display_kind: 'failed_turn', content: 'This turn did not complete.' }
    ])

    expect(shape(parts)).toEqual(['reasoning:early thought', 'tool:read_file'])
  })

  it('only reads the rows after the submit baseline, up to the next real user row', async () => {
    const parts = await capture(
      [
        { role: 'assistant', reasoning: 'OLD turn thinking', content: 'old answer' },
        { role: 'user', content: HEADER },
        { role: 'tool', name: 'web_search', context: 'search hermes' },
        { role: 'assistant', content: 'new answer' },
        { role: 'user', content: 'a later message from the user' },
        { role: 'tool', name: 'terminal', context: 'NOT THIS TURN' }
      ],
      1
    )

    expect(shape(parts)).toEqual(['tool:web_search'])
  })
})
