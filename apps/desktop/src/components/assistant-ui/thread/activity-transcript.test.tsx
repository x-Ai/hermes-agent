import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import type { ChatMessagePart } from '@/lib/chat-messages'
import { $toolDisclosureStates } from '@/store/tool-view'

import { stubThreadEnvironment, stubThreadViewportSize } from '../test-utils'

import { ActivityTranscript } from './activity-transcript'

stubThreadEnvironment()
stubThreadViewportSize()

afterEach(() => {
  cleanup()
  $toolDisclosureStates.set({})
})

const reasoning = (text: string, timestamp = 100): ChatMessagePart => ({
  completedAt: timestamp + 2,
  text,
  timestamp,
  type: 'reasoning'
})

const tool = (toolCallId: string, toolName: string, args: Record<string, unknown>, result?: unknown): ChatMessagePart =>
  ({
    args,
    argsText: JSON.stringify(args),
    timestamp: 103,
    toolCallId,
    toolName,
    type: 'tool-call',
    ...(result === undefined ? {} : { completedAt: 104, result })
  }) as ChatMessagePart

const FINISHED: ChatMessagePart[] = [
  reasoning('Check the failing test first.'),
  tool('read-1', 'read_file', { path: 'finding.go' }, JSON.stringify({ content: 'package main' })),
  tool('term-1', 'terminal', { command: 'go test ./...' }, JSON.stringify({ exit_code: 1, output: 'FAIL' }))
]

describe('ActivityTranscript', () => {
  it('draws a finished turn as the chat does: a thinking disclosure and a run under its summary', async () => {
    const { container } = render(<ActivityTranscript id="turn-1" parts={FINISHED} />)

    expect(container.querySelector('[data-slot="aui_assistant-message-content"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="aui_thinking-disclosure"]')).not.toBeNull()
    expect(await screen.findByText('Explored finding.go, ran 1 command')).toBeTruthy()

    fireEvent.click(container.querySelector('[data-tool-summary] button[aria-expanded]') as HTMLButtonElement)

    await waitFor(() => expect(container.querySelectorAll('[data-tool-row]')).toHaveLength(2))
  })

  it('shows a command row with its command and exit code once opened', async () => {
    const { container } = render(
      <ActivityTranscript
        id="turn-2"
        parts={[
          tool('term-2', 'terminal', { command: 'go vet' }, JSON.stringify({ exit_code: 2, output: 'vet: bad' }))
        ]}
      />
    )

    const row = await waitFor(() => {
      const button = container.querySelector('[data-tool-row] button[aria-expanded]')

      expect(button).not.toBeNull()

      return button as HTMLButtonElement
    })

    fireEvent.click(row)

    await waitFor(() => expect(container.querySelector('[data-tool-row] code')?.textContent).toBe('$ go vet'))
    expect(container.textContent).toContain('exit 2')
  })

  it('keeps a running turn live: its open call ticks as the chat ticker does', async () => {
    const { container } = render(
      <ActivityTranscript
        id="turn-3"
        parts={[tool('term-3', 'terminal', { command: 'sleep 5' }), tool('term-4', 'terminal', { command: 'sleep 6' })]}
        running
        sessionId="bot-session"
      />
    )

    expect(await screen.findByText('Running 2 commands')).toBeTruthy()
    expect(container.querySelector('[data-tool-ticker]')).not.toBeNull()
  })

  it('draws nothing for a turn without activity', () => {
    const { container } = render(<ActivityTranscript id="turn-4" parts={[]} />)

    expect(container.innerHTML).toBe('')
  })

  it('carries a thinking block’s measured time from the live render to the finished one under the same id', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })

    try {
      vi.setSystemTime(new Date('2026-12-05T10:00:00Z'))

      const parts: ChatMessagePart[] = [{ text: 'Weighing the fix.', timestamp: 100, type: 'reasoning' }]
      const live = render(<ActivityTranscript id="turn-7" parts={parts} running />)

      expect(await live.findByText('Thinking')).toBeTruthy()

      // Three seconds of thinking, then the turn's reply starts and the live render settles.
      vi.setSystemTime(new Date('2026-12-05T10:00:03Z'))
      live.rerender(<ActivityTranscript id="turn-7" parts={parts} running={false} />)

      expect(await live.findByText('Thought for 3s')).toBeTruthy()
      live.unmount()

      // The finished reply mounts its own render of the same turn: it keeps the measured time.
      render(<ActivityTranscript id="turn-7" parts={parts} />)

      expect(await screen.findByText('Thought for 3s')).toBeTruthy()
    } finally {
      vi.useRealTimers()
    }
  })

  it('keeps another machine’s images inert under previewOnly', async () => {
    const parts: ChatMessagePart[] = [{ text: 'Rendered ![chart](/tmp/chart.png) here.', timestamp: 100, type: 'text' }]
    const local = render(<ActivityTranscript id="turn-5" parts={parts} />)

    await waitFor(() => expect(local.container.querySelector('img')).not.toBeNull())
    local.unmount()

    const remote = render(<ActivityTranscript id="turn-6" parts={parts} previewOnly />)

    await waitFor(() => expect(remote.container.textContent).toContain('chart'))
    expect(remote.container.querySelector('img')).toBeNull()
  })
})
