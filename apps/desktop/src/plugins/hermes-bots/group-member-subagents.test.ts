/**
 * A Desktop room member's children, read from `subagent.list` while a reply that dispatched them is on
 * screen — the path that keeps a reply's delegation card live after a Desktop restart, when no
 * `subagent.*` frame reaches the window.
 */

import { $subagentsBySession } from '@hermes/plugin-sdk'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import type { GroupMember } from './types'

const { requestForBot } = vi.hoisted(() => ({ requestForBot: vi.fn() }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock, createGroupGateway } = await import('./group-test-utils')
  // The real store the delegation card joins its rows from.
  const { $subagentsBySession, reconcileSubagentSnapshot } = await import('@/store/subagents')

  return { ...(await pluginSdkMock(createGroupGateway().host)), $subagentsBySession, reconcileSubagentSnapshot }
})

vi.mock('./routing', async importOriginal => ({ ...(await importOriginal<object>()), requestForBot }))

const MEMBER: GroupMember = { name: 'arbiter', title: '' }
const ROOM = 'Room'

const child = (index: number, extra: Record<string, unknown> = {}) => ({
  delegation_id: 'deleg_1',
  goal: `goal ${index}`,
  status: 'running',
  subagent_id: `sa-${index}`,
  task_index: index,
  ...extra
})

let roster: Record<string, unknown>[] = []

/** A gateway that answers `subagent.list` for `runtime` and nothing else: the poll must never resume. */
function gateway(runtime: string) {
  requestForBot.mockImplementation(async (_member: unknown, method: string, params: Record<string, unknown>) => {
    if (method !== 'subagent.list') {
      throw new Error(`unexpected ${method}`)
    }

    expect(params).toEqual({ session_id: runtime })

    return { delegations: [], subagents: roster.map(row => ({ ...row })) }
  })
}

const rows = (sid: string) => ($subagentsBySession.get()[sid] ?? []).map(row => `${row.goal}:${row.status}`)
const methods = () => requestForBot.mock.calls.map(call => call[1])

beforeEach(() => {
  vi.useFakeTimers()
  roster = []
  requestForBot.mockReset()
})

afterEach(async () => {
  vi.useRealTimers()
  ;(await import('./group-context-usage'))._resetGroupContextUsageForTests()
  $subagentsBySession.set({})
})

it('after a restart, waits for the room to hold the member’s session and never resumes it itself', async () => {
  const { watchGroupMemberSubagents } = await import('./group-member-subagents')
  const { noteGroupSessionRuntime } = await import('./group-context-usage')

  roster = [child(0, { last_tool: 'read_file' }), child(1)]
  gateway('rt-after-restart')

  // No runtime held yet: nothing is asked of the gateway, and the wait does not count toward resting.
  const stop = watchGroupMemberSubagents(ROOM, 't1', MEMBER)
  await vi.advanceTimersByTimeAsync(30_000)
  expect(methods()).toEqual([])

  // The room's open sweep resumed the session; the next poll reads its children under that runtime.
  noteGroupSessionRuntime(ROOM, 't1', MEMBER, 'rt-after-restart')
  await vi.advanceTimersByTimeAsync(5000)
  expect(rows('rt-after-restart')).toEqual(['goal 0:running', 'goal 1:running'])

  // The roster moves on, and the poll follows it.
  roster = [child(0)]
  await vi.advanceTimersByTimeAsync(5000)
  expect(rows('rt-after-restart')).toEqual(['goal 0:running'])
  expect(methods().every(method => method === 'subagent.list')).toBe(true)
  stop()
})

it('shares one poll between replies of one session, and rests once a few reads list no child', async () => {
  const { watchGroupMemberSubagents } = await import('./group-member-subagents')
  const { noteGroupSessionRuntime } = await import('./group-context-usage')

  noteGroupSessionRuntime(ROOM, 't1', MEMBER, 'rt-live')
  roster = [child(0)]
  gateway('rt-live')
  const lists = () => requestForBot.mock.calls.filter(call => call[1] === 'subagent.list').length

  const stopA = watchGroupMemberSubagents(ROOM, 't1', MEMBER)
  const stopB = watchGroupMemberSubagents(ROOM, 't1', MEMBER)
  await vi.advanceTimersByTimeAsync(5000)
  expect(lists()).toBe(2)
  expect(rows('rt-live')).toEqual(['goal 0:running'])

  roster = []
  await vi.advanceTimersByTimeAsync(15_000)
  const rested = lists()
  await vi.advanceTimersByTimeAsync(20_000)
  expect(lists()).toBe(rested)

  stopA()
  stopB()
})

it('drops a read the store moved under while it was in flight: the live frame is newer', async () => {
  const { watchGroupMemberSubagents } = await import('./group-member-subagents')
  const { noteGroupSessionRuntime } = await import('./group-context-usage')

  // The chat stream's own writer, which no plugin calls.
  const { upsertSubagent } = await import('@/store/subagents')

  noteGroupSessionRuntime(ROOM, 't1', MEMBER, 'rt-live')
  // The child finished on a live frame after the roster was read.
  requestForBot.mockImplementation(async (_member: unknown, method: string) => {
    if (method !== 'subagent.list') {
      throw new Error(`unexpected ${method}`)
    }

    upsertSubagent('rt-live', child(0, { status: 'completed' }), true, 'subagent.complete')

    return { subagents: [child(0), child(1)] }
  })

  const stop = watchGroupMemberSubagents(ROOM, 't1', MEMBER)
  await vi.advanceTimersByTimeAsync(0)

  expect(rows('rt-live')).toEqual(['goal 0:completed'])
  stop()
})
