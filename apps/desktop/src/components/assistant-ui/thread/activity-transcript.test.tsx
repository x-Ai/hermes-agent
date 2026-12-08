import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { setRuntimeI18nLocale } from '@/i18n/runtime'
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
  it('draws a finished turn as the chat does: a thinking disclosure and one row per call', async () => {
    const { container } = render(<ActivityTranscript id="turn-1" parts={FINISHED} />)

    expect(container.querySelector('[data-slot="aui_assistant-message-content"]')).not.toBeNull()
    expect(container.querySelector('[data-slot="aui_thinking-disclosure"]')).not.toBeNull()
    // The chat's work log is one row per call: a run no longer sums into a line to open first.
    await waitFor(() => expect(container.querySelectorAll('[data-tool-row]')).toHaveLength(2))
    expect(container.querySelector('[data-tool-summary]')).toBeNull()
    expect(screen.getByText('Read finding.go')).toBeTruthy()
    expect(screen.getByText('Ran go test ./...')).toBeTruthy()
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

  it('keeps a running turn live: each open call is its own row, its timer ticking as the chat’s do', async () => {
    const { container } = render(
      <ActivityTranscript
        id="turn-3"
        parts={[tool('term-3', 'terminal', { command: 'sleep 5' }), tool('term-4', 'terminal', { command: 'sleep 6' })]}
        running
        sessionId="bot-session"
      />
    )

    await waitFor(() => expect(container.querySelectorAll('[data-tool-row]')).toHaveLength(2))
    expect(container.querySelectorAll('[data-tool-row] [data-slot="activity-timer"]')).toHaveLength(2)
    expect(screen.getAllByRole('status', { name: 'Running' })).toHaveLength(2)
    expect([...container.querySelectorAll('[data-tool-row]')].map(row => row.textContent)).toEqual([
      expect.stringContaining('sleep 5'),
      expect.stringContaining('sleep 6')
    ])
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

  describe('collapsible', () => {
    const foldToggle = (container: HTMLElement) =>
      container.querySelector('[data-slot="aui_activity-fold"] button[aria-expanded]') as HTMLButtonElement

    const body = (container: HTMLElement) => container.querySelector<HTMLElement>('[data-slot="aui_activity-body"]')

    it('folds a settled turn under one line saying how long it worked and what it did', async () => {
      const first = render(<ActivityTranscript collapsible id="fold-1" parts={FINISHED} />)

      expect(first.getByText('Worked for 4s · Explored finding.go, ran 1 command')).toBeTruthy()
      expect(foldToggle(first.container).getAttribute('aria-expanded')).toBe('false')
      expect(first.container.querySelector('[data-slot="aui_thinking-disclosure"]')).toBeNull()

      fireEvent.click(foldToggle(first.container))

      await waitFor(() => expect(first.container.querySelector('[data-slot="aui_thinking-disclosure"]')).not.toBeNull())
      first.unmount()

      // The reader's choice is the turn's: a later render of it (a scrolled-back reply) opens as left.
      const again = render(<ActivityTranscript collapsible id="fold-1" parts={FINISHED} />)

      expect(foldToggle(again.container).getAttribute('aria-expanded')).toBe('true')
      expect(again.container.querySelector('[data-slot="aui_thinking-disclosure"]')).not.toBeNull()
    })

    it('rests open while the turn runs and folds once it settles untouched', async () => {
      const parts = [tool('term-5', 'terminal', { command: 'make' })]
      const view = render(<ActivityTranscript collapsible id="fold-2" parts={parts} running />)

      expect(view.getByText('Working · Running make')).toBeTruthy()
      expect(body(view.container)?.hidden).toBe(false)

      view.rerender(<ActivityTranscript collapsible id="fold-2" parts={parts} running={false} />)

      expect(foldToggle(view.container).getAttribute('aria-expanded')).toBe('false')
      expect(body(view.container)).toBeNull()
    })

    it('keeps a live turn the reader folded folded when it lands, its thinking still timed', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })

      try {
        vi.setSystemTime(new Date('2026-12-05T10:00:00Z'))

        const parts: ChatMessagePart[] = [{ text: 'Weighing the fix.', timestamp: 100, type: 'reasoning' }]
        const view = render(<ActivityTranscript collapsible id="fold-3" parts={parts} running />)

        expect(await view.findByText('Thinking')).toBeTruthy()
        fireEvent.click(foldToggle(view.container))
        expect(body(view.container)?.hidden).toBe(true)

        vi.setSystemTime(new Date('2026-12-05T10:00:03Z'))
        view.rerender(<ActivityTranscript collapsible id="fold-3" parts={parts} running={false} />)

        expect(foldToggle(view.container).getAttribute('aria-expanded')).toBe('false')
        expect(view.getByText('Worked')).toBeTruthy()

        // Folded while it thought, the block was still watched: opened later, it reports its time.
        fireEvent.click(foldToggle(view.container))

        expect(await view.findByText('Thought for 3s')).toBeTruthy()
      } finally {
        vi.useRealTimers()
      }
    })

    it('re-reads its summary in the language the app switches to', async () => {
      const view = render(<ActivityTranscript collapsible id="fold-5" parts={FINISHED} />)

      expect(view.getByText(/Explored finding\.go, ran 1 command/)).toBeTruthy()

      act(() => setRuntimeI18nLocale('zh'))

      try {
        expect(view.getByText(/运行了 1 条命令/)).toBeTruthy()
      } finally {
        act(() => setRuntimeI18nLocale('en'))
      }
    })

    it('draws its notice inside the fold', () => {
      const notice = <span>2 earlier steps hidden</span>
      const view = render(<ActivityTranscript collapsible id="fold-4" notice={notice} parts={FINISHED} />)

      expect(view.queryByText('2 earlier steps hidden')).toBeNull()
      fireEvent.click(foldToggle(view.container))
      expect(view.getByText('2 earlier steps hidden')).toBeTruthy()
    })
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
