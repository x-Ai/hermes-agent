import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'

import { I18nProvider } from '@/i18n/context'
import type { ChatMessagePart } from '@/lib/chat-messages'
import { $subagentsBySession, reconcileSubagentSnapshot } from '@/store/subagents'

import { stubThreadEnvironment, stubThreadViewportSize } from '../test-utils'
import { ActivityTranscript } from '../thread/activity-transcript'

stubThreadEnvironment()
stubThreadViewportSize()

afterEach(() => {
  cleanup()
  $subagentsBySession.set({})
})

const SESSION = 'sid-room-member'
const GOALS = ['audit the stream parser', 'trace the auth chain', 'survey the prompts']

// A background dispatch answers at once, so the call's own result can only say its children were sent.
const DISPATCH = {
  args: { tasks: GOALS.map(goal => ({ goal })) },
  argsText: JSON.stringify({ tasks: GOALS.map(goal => ({ goal })) }),
  completedAt: 104,
  result: JSON.stringify({
    count: 3,
    delegation_id: 'deleg_room1',
    goals: GOALS,
    mode: 'background',
    status: 'dispatched'
  }),
  timestamp: 103,
  toolCallId: 'call-1',
  toolName: 'delegate_task',
  type: 'tool-call'
} as ChatMessagePart

/** A durable ledger task as a `subagent.list` row, the shape a Bot Mode room hands the store
 *  (`canonical-room-delegations.ts`): no live child id, the delegation id and task index instead. */
const task = (index: number, status: string, extra: Record<string, unknown> = {}) => ({
  delegation_id: 'deleg_room1',
  goal: GOALS[index],
  status,
  subagent_id: `delegation:deleg_room1:${index}`,
  task_index: index,
  ...extra
})

// Each task row reads its status aloud (`work-task.tsx`): checking while it works, then complete or failed.
const count = (status: string) =>
  screen
    .queryAllByRole('status')
    .filter(node => node.dataset.slot === 'aui_work-task-status' && node.dataset.status === status).length

it('draws background children from a session’s durable task snapshot: running, then settled per child', async () => {
  // A session no chat surface shows, as a Bot Mode room draws its member's reply.
  render(
    <I18nProvider configClient={null} initialLocale="en">
      <ActivityTranscript id="group-activity:turn-1" parts={[DISPATCH]} sessionId={SESSION} />
    </I18nProvider>
  )

  // The dispatch alone: parked, the look that read as "stopped" while the children worked.
  await screen.findByText(GOALS[0])
  expect([count('checking'), count('complete'), count('failed')]).toEqual([0, 0, 0])

  // One child of the batch already recorded its result; the other two are at work.
  act(() =>
    reconcileSubagentSnapshot(SESSION, [
      task(0, 'running', { tool_name: 'read_file' }),
      task(1, 'completed', { summary: 'auth chain traced' }),
      task(2, 'running')
    ])
  )
  await waitFor(() => expect([count('checking'), count('complete'), count('failed')]).toEqual([2, 1, 0]))

  act(() =>
    reconcileSubagentSnapshot(SESSION, [
      task(0, 'failed', { summary: 'HTTP 400: the endpoint rejected the request' }),
      task(1, 'completed', { summary: 'auth chain traced' }),
      task(2, 'completed', { summary: 'prompts surveyed' })
    ])
  )
  await waitFor(() => expect([count('checking'), count('complete'), count('failed')]).toEqual([0, 2, 1]))
  // The failed child's reason folds under its row, as every task's activity does.
  fireEvent.click(screen.getByRole('button', { name: new RegExp(GOALS[0]) }))
  expect(screen.getByText('HTTP 400: the endpoint rejected the request')).toBeTruthy()
})
