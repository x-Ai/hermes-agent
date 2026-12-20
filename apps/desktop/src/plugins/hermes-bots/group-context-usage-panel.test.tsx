/**
 * The context popover for a group room in front: one row per member with its
 * room session's occupancy, a placeholder for a member that has not spoken,
 * and a measuring pass for the rows this window has no reading for yet.
 */

import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { $canonicalGroupBindings, canonicalGroupAliasKey } from './canonical-group-registry'
import { $botMeta, $lastRoster } from './data'
import { $groupChats } from './group-chat'
import {
  $groupRoomInFront,
  _resetGroupContextUsageForTests,
  noteGroupSessionRuntime,
  noteGroupSessionSnapshot,
  recordGroupSessionUsageEvent
} from './group-context-usage'
import { GroupContextUsagePanel, groupUsageSegments } from './group-context-usage-panel'
import { groupSessionKey } from './group-membership'
import { translateBots } from './i18n-test-helper'
import type * as Routing from './routing'
import type { GroupMember, RosterRow } from './types'

const { host, requestForBot } = vi.hoisted(() => ({
  host: {} as Record<string, unknown>,
  requestForBot: vi.fn()
}))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')
  const { compactNumber } = await import('@hermes/shared')
  const { useStore } = await import('@nanostores/react')
  const Passthrough = ({ children }: { children?: ReactNode }) => <>{children}</>

  return {
    ...(await pluginSdkMock(host)),
    Codicon: () => null,
    compactNumber,
    Tip: Passthrough,
    usePluginI18n: () => translateBots,
    useValue: useStore
  }
})
vi.mock('./routing', async importOriginal => ({
  ...(await importOriginal<typeof Routing>()),
  requestForBot
}))

const alpha = { name: 'alpha' } as GroupMember
const beta = { name: 'beta' } as GroupMember

beforeEach(() => {
  _resetGroupContextUsageForTests()
  $canonicalGroupBindings.set({})
  requestForBot.mockReset()
  requestForBot.mockRejectedValue(Object.assign(new Error('session not found'), { code: 4007 }))
  $lastRoster.set([{ name: 'alpha' }, { name: 'beta' }] as RosterRow[])
  $botMeta.set({ alpha: { groups: ['Alpha'] }, beta: { groups: ['Alpha'] } } as never)
  $groupChats.set({
    Alpha: {
      log: [],
      members: [],
      roomId: 'room-alpha',
      sessions: { [groupSessionKey('main', alpha)]: 'sid-alpha', [groupSessionKey('main', beta)]: 'sid-beta' }
    } as never
  })
  $groupRoomInFront.set('Alpha')
})

afterEach(() => {
  cleanup()
})

it('lists every member: the measured occupancy, or the placeholder for one that has not spoken', async () => {
  noteGroupSessionSnapshot('Alpha', 'main', alpha, {
    info: {
      usage: {
        avg_tps: 41.6,
        cache_hit_pct: 87.4,
        compressions: 2,
        context_max: 200_000,
        context_percent: 6,
        context_used: 12_000
      }
    },
    session_id: 'rt-a1'
  })

  render(<GroupContextUsagePanel />)

  expect(screen.getByText('Context usage · Alpha')).toBeTruthy()

  const figures = screen.getAllByTestId('group-context-usage-figure').map(node => node.textContent)

  expect(figures).toEqual(['12k/200k · 6%', 'No turn yet'])
  expect(screen.getByText('2 compressions · cache hit 87% · 42 t/s')).toBeTruthy()

  // Opening the popover measures only the member without a reading.
  await waitFor(() => expect(requestForBot).toHaveBeenCalled())
  expect(requestForBot.mock.calls.map(([member, method]) => [(member as GroupMember).name, method])).toEqual([
    ['beta', 'session.resume']
  ])
})

it('shows a zero compression count rather than hiding it', () => {
  noteGroupSessionSnapshot('Alpha', 'main', beta, {
    info: { usage: { compressions: 0, context_max: 200_000, context_percent: 1, context_used: 2_000 } },
    session_id: 'rt-b1'
  })

  render(<GroupContextUsagePanel />)

  expect(screen.getByText('0 compressions')).toBeTruthy()
})

it('projects a measured split onto the live occupancy for the bar', () => {
  const entry = {
    at: 0,
    seq: 1,
    categories: [
      { color: 'c1', id: 'system_prompt', label: 'System prompt', tokens: 4_000 },
      { color: 'c2', id: 'conversation', label: 'Conversation', tokens: 1_000 }
    ],
    group: 'Alpha',
    memberKey: 'alpha',
    runtime: 'rt-a1',
    thread: 'main',
    usage: { context_max: 100_000, context_used: 9_000 }
  }

  // The conversation bucket absorbs what grew since the measurement.
  expect(groupUsageSegments(entry).map(segment => [segment.id, segment.tokens])).toEqual([
    ['system_prompt', 4_000],
    ['conversation', 5_000]
  ])
  // No split yet: one conversation-coloured fill of the occupancy.
  expect(groupUsageSegments({ ...entry, categories: [] }).map(segment => [segment.id, segment.tokens])).toEqual([
    ['conversation', 9_000]
  ])
})

it('shows displayName and aligns live/refreshed usage for a canonical room with source-scoped roster members', async () => {
  const key = 'canonical:local:default:room-1'
  const scopedAlpha = {
    connectionId: 'local',
    name: 'alpha',
    route: { connectionId: 'local', mode: 'local', profile: 'alpha', targetProfile: 'alpha' },
    sourceScoped: true
  } as RosterRow
  const scopedBeta = {
    connectionId: 'local',
    name: 'beta',
    route: { connectionId: 'local', mode: 'local', profile: 'beta', targetProfile: 'beta' },
    sourceScoped: true
  } as RosterRow

  $lastRoster.set([scopedAlpha, scopedBeta])
  $botMeta.set({} as never)
  $groupChats.set({
    [key]: {
      canonical: { connectionId: 'local', profile: 'default', roomId: 'room-1' },
      displayName: 'Release crew',
      log: [],
      members: [
        { connectionId: 'local', handle: 'alpha', name: 'alpha', targetProfile: 'alpha', title: 'Alpha' },
        { connectionId: 'local', handle: 'beta', name: 'beta', targetProfile: 'beta', title: 'Beta' }
      ],
      roomId: 'room-1',
      sessions: { alpha: 'sid-alpha', beta: 'sid-beta' }
    } as never
  })
  $groupRoomInFront.set(key)

  // Live activity frames note usage using canonicalRoomMembers (unscoped) descriptors.
  noteGroupSessionRuntime(
    key,
    'legacy',
    { connectionId: 'local', name: 'alpha', targetProfile: 'alpha' } as GroupMember,
    'sid-alpha'
  )
  recordGroupSessionUsageEvent({
    payload: { usage: { compressions: 0, context_max: 200_000, context_percent: 10, context_used: 20_000 } },
    session_id: 'sid-alpha'
  })

  requestForBot.mockImplementation(async (_member: GroupMember, method: string, params: Record<string, unknown>) => {
    if (method === 'session.resume') {
      return {
        info: { usage: { compressions: 1, context_max: 100_000, context_percent: 25, context_used: 25_000 } },
        session_id: String(params.session_id)
      }
    }

    if (method === 'session.context_breakdown') {
      return {
        categories: [{ color: 'c1', id: 'conversation', label: 'Conversation', tokens: 25_000 }],
        context_max: 100_000,
        context_percent: 25,
        context_used: 25_000,
        ready: true
      }
    }

    return {}
  })

  render(<GroupContextUsagePanel />)

  // Title uses the room's display name, never the raw `canonical:...` key.
  expect(screen.getByText('Context usage · Release crew')).toBeTruthy()
  expect(screen.queryByText(/canonical:local:default/)).toBeNull()

  // Alpha's live reading renders immediately; beta is measured on open and fills in.
  await waitFor(() => {
    const figures = screen.getAllByTestId('group-context-usage-figure').map(node => node.textContent)
    expect(figures).toEqual(['20k/200k · 10%', '25k/100k · 25%'])
  })

  // Only beta (missing reading) was resumed; breakdown carried profile.
  expect(requestForBot).toHaveBeenCalledWith(
    scopedBeta,
    'session.resume',
    { omit_messages: true, profile: 'beta', session_id: 'sid-beta' },
    { timeoutMs: 180_000 }
  )
  expect(requestForBot).toHaveBeenCalledWith(scopedBeta, 'session.context_breakdown', {
    profile: 'beta',
    session_id: 'sid-beta'
  })
  // Neither member duplicated into "2 threads".
  expect(screen.queryByText(/2 threads/)).toBeNull()
})

it('measures canonical room sessions that arrive after the popover mounts and resolves name-opened aliases', async () => {
  const key = 'canonical:local:default:room-2'
  host.state = {
    connectionId: { get: () => 'local', listen: () => () => undefined, subscribe: (fn: (v: string) => void) => (fn('local'), () => undefined) },
    gatewayProfile: { get: () => 'default', listen: () => () => undefined, subscribe: (fn: (v: string) => void) => (fn('default'), () => undefined) }
  }
  $lastRoster.set([
    {
      connectionId: 'local',
      name: 'alpha',
      route: { connectionId: 'local', mode: 'local', profile: 'alpha', targetProfile: 'alpha' },
      sourceScoped: true
    } as RosterRow
  ])
  $botMeta.set({} as never)
  $canonicalGroupBindings.set({
    [canonicalGroupAliasKey({ connectionId: 'local', profile: 'default' }, 'Alias crew')]: {
      connectionId: 'local',
      profile: 'default',
      roomId: 'room-2',
      roomName: 'Alias crew'
    }
  })
  $groupChats.set({
    [key]: {
      canonical: { connectionId: 'local', profile: 'default', roomId: 'room-2' },
      displayName: 'Alias crew',
      log: [],
      members: [{ connectionId: 'local', handle: 'alpha', name: 'alpha', targetProfile: 'alpha', title: 'Alpha' }],
      roomId: 'room-2',
      sessions: {}
    } as never
  })
  $groupRoomInFront.set('Alias crew')

  requestForBot.mockImplementation(async (_member: GroupMember, method: string, params: Record<string, unknown>) => {
    if (method === 'session.resume') {
      return {
        info: { usage: { context_max: 100_000, context_percent: 15, context_used: 15_000 } },
        session_id: String(params.session_id)
      }
    }

    if (method === 'session.context_breakdown') {
      return {
        categories: [{ color: 'c1', id: 'conversation', label: 'Conversation', tokens: 15_000 }],
        context_max: 100_000,
        context_percent: 15,
        context_used: 15_000,
        ready: true
      }
    }

    return {}
  })

  render(<GroupContextUsagePanel />)

  expect(screen.getByText('Context usage · Alias crew')).toBeTruthy()
  expect(requestForBot).not.toHaveBeenCalled()

  // Simulate `groups.member_sessions` landing after the popover opened.
  act(() => {
    $groupChats.set({
      [key]: {
        ...$groupChats.get()[key],
        sessions: { alpha: 'sid-late-alpha' }
      } as never
    })
  })

  await waitFor(() => {
    expect(screen.getByTestId('group-context-usage-figure').textContent).toBe('15k/100k · 15%')
  })
})
