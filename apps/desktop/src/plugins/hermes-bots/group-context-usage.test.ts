/**
 * The room's per-member context readings: noted from what the engine already
 * receives (resume answers, usage frames), measured on demand, summarised for
 * the statusbar chip while the room's tab is in front.
 */

import type { PluginContext } from '@hermes/plugin-sdk'
import { atom, type WritableAtom } from 'nanostores'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { $canonicalGroupBindings, canonicalGroupAliasKey, canonicalGroupKey } from './canonical-group-registry'
import { $groupChats, $groupChatWorkspace } from './group-chat'
import {
  $groupRoomInFront,
  $groupSessionUsage,
  $groupUsageRefreshing,
  _resetGroupContextUsageForTests,
  fullestGroupUsage,
  groupContextChipStores,
  groupRoomPaneId,
  groupRoomUsageEntries,
  groupUsageDetail,
  groupUsageLabel,
  noteGroupSessionBreakdown,
  noteGroupSessionSnapshot,
  recordGroupSessionUsageEvent,
  refreshGroupSessionUsage,
  trackGroupRoomInFront
} from './group-context-usage'
import { startGroupContextUsage } from './group-context-usage-contrib'
import { groupSessionKey } from './group-membership'
import { dropGroupMainTab, groupChatMainTabs, recordGroupMainTab } from './group-panes'
import type * as Routing from './routing'
import type { GroupMember } from './types'

const { host, listeners, requestForBot, visibility } = vi.hoisted(() => ({
  host: {} as Record<string, unknown>,
  listeners: new Map<string, Set<(event: unknown) => void>>(),
  requestForBot: vi.fn(),
  visibility: new Map<string, WritableAtom<boolean>>()
}))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')
  const { compactNumber } = await import('@hermes/shared')

  return { ...(await pluginSdkMock(host)), compactNumber, STATUSBAR_CONTEXT_USAGE_AREA: 'statusBar.contextUsage' }
})
vi.mock('./routing', async importOriginal => ({
  ...(await importOriginal<typeof Routing>()),
  requestForBot
}))
vi.mock('./group-context-usage-panel', () => ({ GroupContextUsagePanel: () => null }))

const alpha = { name: 'alpha' } as GroupMember
const beta = { name: 'beta' } as GroupMember

function seatRoom(group: string, sessions: Record<string, string>) {
  $groupChats.set({
    ...$groupChats.get(),
    [group]: { log: [], members: [], roomId: `room-${group}`, sessions } as never
  })
}

function fire(type: string, event: unknown) {
  for (const listener of listeners.get(type) ?? []) {
    listener(event)
  }
}

beforeEach(() => {
  _resetGroupContextUsageForTests()
  requestForBot.mockReset()
  visibility.clear()
  listeners.clear()
  $canonicalGroupBindings.set({})
  $groupChats.set({})
  $groupChatWorkspace.set(null)
  delete host.state

  for (const group of [...groupChatMainTabs.keys()]) {
    dropGroupMainTab(group)
  }

  host.paneVisibility = (paneId: string) => visibility.get(paneId) ?? atom(false)

  host.onEvent = (type: string, listener: (event: unknown) => void) => {
    const set = listeners.get(type) ?? new Set()
    set.add(listener)
    listeners.set(type, set)

    return () => set.delete(listener)
  }

  seatRoom('Alpha', {
    [groupSessionKey('main', alpha)]: 'sid-alpha-main',
    [groupSessionKey('t2', alpha)]: 'sid-alpha-t2',
    [groupSessionKey('main', beta)]: 'sid-beta-main'
  })
})

describe('readings', () => {
  it('notes a resume answer and keeps the occupancy when a later one carries none', () => {
    noteGroupSessionSnapshot('Alpha', 'main', alpha, {
      info: { usage: { compressions: 0, context_max: 200_000, context_percent: 6, context_used: 12_000 } },
      session_id: 'rt-a1'
    })

    expect(groupRoomUsageEntries('Alpha')).toMatchObject([
      { memberKey: 'alpha', runtime: 'rt-a1', thread: 'main', usage: { context_used: 12_000 } }
    ])

    // A session that has not run a turn in this backend process answers
    // `{context_max, context_pending}`: a new runtime id, no occupancy.
    noteGroupSessionSnapshot('Alpha', 'main', alpha, {
      info: { usage: { context_max: 250_000, context_pending: true } },
      session_id: 'rt-a2'
    })

    expect(groupRoomUsageEntries('Alpha')[0]).toMatchObject({
      runtime: 'rt-a2',
      usage: { context_max: 250_000, context_used: 12_000 }
    })
  })

  it('adopts a usage frame by runtime id and drops the measured split after a compaction', () => {
    noteGroupSessionSnapshot('Alpha', 'main', alpha, { session_id: 'rt-a1' })
    noteGroupSessionBreakdown('Alpha', 'main', alpha, 'rt-a1', {
      categories: [{ color: 'c1', id: 'system_prompt', label: 'System prompt', tokens: 4_000 }],
      context_max: 100_000,
      context_percent: 5,
      context_used: 5_000,
      ready: true
    })

    expect(groupRoomUsageEntries('Alpha')[0].categories).toHaveLength(1)

    recordGroupSessionUsageEvent({
      payload: { usage: { compressions: 0, context_max: 100_000, context_percent: 30, context_used: 30_000 } },
      session_id: 'rt-a1'
    })
    expect(groupRoomUsageEntries('Alpha')[0]).toMatchObject({
      categories: [{ id: 'system_prompt' }],
      usage: { context_used: 30_000 }
    })

    // Unknown runtime: not ours.
    recordGroupSessionUsageEvent({ payload: { usage: { context_used: 1 } }, session_id: 'rt-elsewhere' })
    expect(groupRoomUsageEntries('Alpha')[0].usage.context_used).toBe(30_000)

    // The compaction rewrote the transcript: the split measured before it is gone.
    recordGroupSessionUsageEvent({
      payload: { usage: { compressions: 1, context_max: 100_000, context_percent: 8, context_used: 8_000 } },
      session_id: 'rt-a1'
    })
    expect(groupRoomUsageEntries('Alpha')[0]).toMatchObject({
      categories: [],
      usage: { compressions: 1, context_used: 8_000 }
    })
  })

  it('treats a zeroed breakdown as no data and a deferred one as occupancy without a split', () => {
    noteGroupSessionSnapshot('Alpha', 'main', alpha, {
      info: { usage: { context_max: 100_000, context_used: 9_000 } },
      session_id: 'rt-a1'
    })

    noteGroupSessionBreakdown('Alpha', 'main', alpha, 'rt-a1', { categories: [], context_max: 0, context_used: 0 })
    expect(groupRoomUsageEntries('Alpha')[0].usage.context_used).toBe(9_000)

    noteGroupSessionBreakdown('Alpha', 'main', alpha, 'rt-a1', {
      categories: [],
      context_max: 100_000,
      context_used: 0,
      ready: false
    })
    expect(groupRoomUsageEntries('Alpha')[0]).toMatchObject({ categories: [], usage: { context_used: 9_000 } })
  })
})

describe('summary', () => {
  it('names the fullest member and formats like the core chip', () => {
    noteGroupSessionSnapshot('Alpha', 'main', alpha, {
      info: { usage: { context_max: 1_000_000, context_percent: 4, context_used: 40_000 } },
      session_id: 'rt-a1'
    })
    noteGroupSessionSnapshot('Alpha', 'main', beta, {
      info: { usage: { context_estimated: true, context_max: 200_000, context_percent: 23, context_used: 45_200 } },
      session_id: 'rt-b1'
    })

    const best = fullestGroupUsage(groupRoomUsageEntries('Alpha'))

    expect(best?.memberKey).toBe('beta')
    expect(groupUsageLabel(best!.usage)).toBe('~45.2k/200k')
    expect(groupUsageDetail(best!.usage)).toBe('[██░░░░░░░░] ~23%')
    expect(groupUsageDetail({ context_max: 1_000_000, context_used: 40_000 })).toBe('[░░░░░░░░░░] 4%')
    expect(groupUsageLabel({ context_max: 1_000_000 })).toBe('')
  })
})

describe('the room in front', () => {
  it('follows the visible main-window tab, preferring the selected room in a split', () => {
    const stop = trackGroupRoomInFront()
    const chip = groupContextChipStores()
    const $alpha = atom(false)
    visibility.set(groupRoomPaneId('Alpha'), $alpha)

    expect($groupRoomInFront.get()).toBeNull()

    recordGroupMainTab('Alpha', () => undefined)
    expect($groupRoomInFront.get()).toBeNull()

    $alpha.set(true)
    expect($groupRoomInFront.get()).toBe('Alpha')
    expect(chip.active.get()).toBe(true)

    const $beta = atom(true)
    visibility.set(groupRoomPaneId('Beta'), $beta)
    recordGroupMainTab('Beta', () => undefined)
    expect($groupRoomInFront.get()).toBe('Alpha')

    $groupChatWorkspace.set('Beta')
    expect($groupRoomInFront.get()).toBe('Beta')

    $beta.set(false)
    expect($groupRoomInFront.get()).toBe('Alpha')

    dropGroupMainTab('Alpha')
    expect($groupRoomInFront.get()).toBeNull()

    $beta.set(true)
    expect($groupRoomInFront.get()).toBe('Beta')

    stop()
    expect($groupRoomInFront.get()).toBeNull()
  })
})

describe('measuring on demand', () => {
  it('resumes each stored member session, asks for its breakdown, and skips rows that already have a reading', async () => {
    requestForBot.mockImplementation(async (_member: GroupMember, method: string, params: Record<string, unknown>) => {
      if (method === 'session.resume') {
        if (params.session_id === 'sid-alpha-t2') {
          throw Object.assign(new Error('session not found'), { code: 4007 })
        }

        return {
          info: { usage: { context_max: 100_000, context_percent: 5, context_used: 5_000 } },
          session_id: `rt-${String(params.session_id)}`
        }
      }

      if (method === 'session.context_breakdown') {
        return {
          categories: [
            { color: 'c1', id: 'system_prompt', label: 'System prompt', tokens: 4_000 },
            { color: 'c2', id: 'conversation', label: 'Conversation', tokens: 1_200 }
          ],
          context_max: 100_000,
          context_percent: 5,
          context_used: 5_200,
          ready: true
        }
      }

      return {}
    })

    noteGroupSessionSnapshot('Alpha', 'main', beta, {
      info: { usage: { context_max: 100_000, context_percent: 1, context_used: 1_000 } },
      session_id: 'rt-b-known'
    })

    const pass = refreshGroupSessionUsage('Alpha', [alpha, beta], { onlyMissing: true })

    expect($groupUsageRefreshing.get().Alpha).toBe(true)
    await pass
    expect($groupUsageRefreshing.get().Alpha).toBe(false)

    const resumed = requestForBot.mock.calls
      .filter(([, method]) => method === 'session.resume')
      .map(([, , params]) => (params as { session_id: string }).session_id)

    // Beta already had a reading; alpha's two thread sessions were measured
    // (the one the gateway no longer has stayed as it was).
    expect(resumed.sort()).toEqual(['sid-alpha-main', 'sid-alpha-t2'])
    expect(requestForBot).toHaveBeenCalledWith(alpha, 'session.context_breakdown', {
      profile: 'alpha',
      session_id: 'rt-sid-alpha-main'
    })

    const all = $groupSessionUsage.get()

    const alphaMain = groupRoomUsageEntries('Alpha', all).find(
      entry => entry.thread === 'main' && entry.memberKey === 'alpha'
    )

    expect(alphaMain).toMatchObject({
      categories: [{ id: 'system_prompt' }, { id: 'conversation' }],
      runtime: 'rt-sid-alpha-main',
      usage: { context_used: 5_200 }
    })
    expect(groupRoomUsageEntries('Alpha', all).find(entry => entry.thread === 't2')).toBeUndefined()
  })
})

describe('the statusbar contribution', () => {
  it('registers the override, feeds usage frames into the readings, and retires with the plugin', () => {
    const disposeRegistration = vi.fn()
    const ctx = { register: vi.fn(() => disposeRegistration) } as unknown as PluginContext

    const stop = startGroupContextUsage(ctx)

    const registration = (ctx.register as ReturnType<typeof vi.fn>).mock.calls[0][0] as {
      area: string
      data: { active: { get: () => boolean }; detail: { get: () => string }; label: { get: () => string } }
      id: string
    }

    expect(registration).toMatchObject({ area: 'statusBar.contextUsage', id: 'group-context-usage' })
    expect(registration.data.active.get()).toBe(false)

    noteGroupSessionSnapshot('Alpha', 'main', alpha, { session_id: 'rt-a1' })
    fire('message.complete', {
      payload: { usage: { context_max: 100_000, context_percent: 20, context_used: 20_000 } },
      session_id: 'rt-a1',
      type: 'message.complete'
    })
    fire('session.usage', {
      payload: { usage: { context_max: 100_000, context_percent: 21, context_used: 21_000 } },
      session_id: 'rt-a1',
      type: 'session.usage'
    })

    expect(groupRoomUsageEntries('Alpha')[0].usage.context_used).toBe(21_000)

    visibility.set(groupRoomPaneId('Alpha'), atom(true))
    recordGroupMainTab('Alpha', () => undefined)

    expect(registration.data.active.get()).toBe(true)
    expect(registration.data.label.get()).toBe('21k/100k')
    expect(registration.data.detail.get()).toBe('[██░░░░░░░░] 21%')

    stop()

    expect(disposeRegistration).toHaveBeenCalledTimes(1)
    expect([...listeners.values()].every(set => set.size === 0)).toBe(true)
    expect($groupRoomInFront.get()).toBeNull()
  })
})

describe('the running member', () => {
  it('shows the throughput and cache hit of whichever member was heard from last', () => {
    const chip = groupContextChipStores()
    visibility.set(groupRoomPaneId('Alpha'), atom(true))
    const stop = trackGroupRoomInFront()
    recordGroupMainTab('Alpha', () => undefined)

    noteGroupSessionSnapshot('Alpha', 'main', alpha, { session_id: 'rt-a1' })
    noteGroupSessionSnapshot('Alpha', 'main', beta, { session_id: 'rt-b1' })
    expect(chip.cacheHit.get()).toBe('')
    expect(chip.tokensPerSecond.get()).toBe('')

    recordGroupSessionUsageEvent({
      payload: { usage: { avg_tps: 41.6, cache_hit_pct: 87.4, context_max: 100_000, context_used: 10_000 } },
      session_id: 'rt-a1'
    })
    expect(chip.cacheHit.get()).toBe('87%')
    expect(chip.tokensPerSecond.get()).toBe('42 t/s')

    // Beta speaks next: its figures take the items over.
    recordGroupSessionUsageEvent({
      payload: { usage: { avg_tps: 12.2, cache_hit_pct: 30, context_max: 100_000, context_used: 5_000 } },
      session_id: 'rt-b1'
    })
    expect(chip.tokensPerSecond.get()).toBe('12 t/s')
    expect(chip.cacheHit.get()).toBe('30%')

    // A snapshot without an occupancy still carries the running member's throughput;
    // its earlier cache reading stays until the provider reports again.
    noteGroupSessionSnapshot('Alpha', 'main', alpha, {
      info: { usage: { avg_tps: 55, context_max: 100_000, context_pending: true } },
      session_id: 'rt-a2'
    })
    expect(chip.tokensPerSecond.get()).toBe('55 t/s')
    expect(chip.cacheHit.get()).toBe('87%')

    stop()
  })

  it('keeps short ASCII pane ids unchanged while avoiding collisions between long CJK group names', () => {
    expect(groupRoomPaneId('portal-room')).toBe('plugin-workspace:hermes-bots:group:portal-room')
    expect(groupRoomPaneId('Design Team')).toBe('plugin-workspace:hermes-bots:group:design-team')

    const first = groupRoomPaneId('首席工程实施官 · 代码修改, 架构师')
    const second = groupRoomPaneId('首席工程实施官 · 代码修改, 测试员')
    expect(first).not.toBe(second)
    expect(first.startsWith('plugin-workspace:hermes-bots:group:')).toBe(true)
    expect(second.startsWith('plugin-workspace:hermes-bots:group:')).toBe(true)
  })
})

describe('the room workspace', () => {
  it('follows the in-front room workspace, normalizes trailing slashes, and works without host.state', () => {
    const stop = trackGroupRoomInFront()
    const chip = groupContextChipStores()
    const $alpha = atom(true)
    visibility.set(groupRoomPaneId('Alpha'), $alpha)
    recordGroupMainTab('Alpha', () => undefined)

    // No room folder configured and no host.state: returns '' without throwing.
    expect(chip.workspace.get()).toBe('')

    $groupChats.set({
      ...$groupChats.get(),
      Alpha: { ...$groupChats.get().Alpha, workspace: '/work/qorix///' } as never
    })
    expect(chip.workspace.get()).toBe('/work/qorix')

    // Clearing the room folder drops back to ''.
    $groupChats.set({
      ...$groupChats.get(),
      Alpha: { ...$groupChats.get().Alpha, workspace: null } as never
    })
    expect(chip.workspace.get()).toBe('')

    stop()
    expect(chip.workspace.get()).toBe('')
  })

  it('resolves canonical rooms opened by key, gateway owner record, and active-route alias', () => {
    const $connectionId = atom<null | string>('local')
    const $gatewayProfile = atom('default')
    host.state = { connectionId: $connectionId, gatewayProfile: $gatewayProfile }

    const stop = trackGroupRoomInFront()
    const chip = groupContextChipStores()
    const route = { connectionId: 'local', profile: 'default' }
    const canonicalKey = canonicalGroupKey(route, 'room-1')
    const remoteRoute = { connectionId: 'box', profile: 'team' }
    const remoteKey = canonicalGroupKey(remoteRoute, 'room-2')

    // 1) Opened directly by canonical key.
    visibility.set(groupRoomPaneId(canonicalKey), atom(true))
    recordGroupMainTab(canonicalKey, () => undefined)
    $groupChats.set({
      [canonicalKey]: {
        canonical: { ...route, roomId: 'room-1' },
        log: [],
        roomId: 'room-1',
        sessions: {},
        workspace: '/work/hosted-proj'
      } as never
    })
    expect(chip.workspace.get()).toBe('/work/hosted-proj')

    // 2) Opened by name with a recorded gateway owner pointing at the canonical projection.
    dropGroupMainTab(canonicalKey)
    visibility.set(groupRoomPaneId('OwnedRoom'), atom(true))
    recordGroupMainTab('OwnedRoom', () => undefined)
    $groupChats.set({
      ...$groupChats.get(),
      OwnedRoom: {
        engine: { ...route, kind: 'gateway', roomId: 'room-1' },
        log: [],
        roomId: 'room-1',
        sessions: {}
      } as never
    })
    expect(chip.workspace.get()).toBe('/work/hosted-proj')

    // 3) Opened by name via active-route alias binding, reacting to route changes.
    dropGroupMainTab('OwnedRoom')
    visibility.set(groupRoomPaneId('AliasRoom'), atom(true))
    recordGroupMainTab('AliasRoom', () => undefined)
    $groupChats.set({
      [canonicalKey]: {
        canonical: { ...route, roomId: 'room-1' },
        log: [],
        roomId: 'room-1',
        sessions: {},
        workspace: '/work/local-alias'
      } as never,
      [remoteKey]: {
        canonical: { ...remoteRoute, roomId: 'room-2' },
        log: [],
        roomId: 'room-2',
        sessions: {},
        workspace: '/srv/remote-alias'
      } as never
    })
    $canonicalGroupBindings.set({
      [canonicalGroupAliasKey(route, 'AliasRoom')]: { ...route, roomId: 'room-1', roomName: 'AliasRoom' },
      [canonicalGroupAliasKey(remoteRoute, 'AliasRoom')]: { ...remoteRoute, roomId: 'room-2', roomName: 'AliasRoom' }
    })
    expect(chip.workspace.get()).toBe('/work/local-alias')

    $connectionId.set('box')
    $gatewayProfile.set('team')
    expect(chip.workspace.get()).toBe('/srv/remote-alias')

    // 4) Once synced directly under the room name with canonical metadata, clearing its workspace
    //    must win over any older canonical-keyed copy instead of falling back to stale data.
    $groupChats.set({
      ...$groupChats.get(),
      AliasRoom: {
        canonical: { ...remoteRoute, roomId: 'room-2' },
        log: [],
        roomId: 'room-2',
        sessions: {},
        workspace: null
      } as never
    })
    expect(chip.workspace.get()).toBe('')

    stop()
  })
})

describe('canonical room context usage alignment', () => {
  it('aligns canonical member readings across unscoped descriptors, source-scoped local rows, and remote-hosted rows', async () => {
    const remoteKey = canonicalGroupKey({ connectionId: 'spark', profile: 'default' }, 'room-spark')
    $groupChats.set({
      [remoteKey]: {
        canonical: { connectionId: 'spark', profile: 'default', roomId: 'room-spark' },
        displayName: 'Spark team',
        log: [],
        members: [
          { connectionId: 'spark', name: 'alpha', targetProfile: 'alpha' },
          { connectionId: 'spark', name: 'beta', targetProfile: 'beta' }
        ],
        roomId: 'room-spark',
        sessions: { alpha: 'sid-spark-alpha', beta: 'sid-spark-beta' }
      } as never
    })

    // Live roster on a local-active desktop marks non-active connection rows with BOTH remoteSource and sourceScoped.
    const liveAlpha: GroupMember = {
      connectionId: 'spark',
      name: 'alpha',
      remoteSource: true,
      route: { connectionId: 'spark', mode: 'remote', profile: 'alpha', targetProfile: 'alpha' },
      sourceScoped: true,
      targetProfile: 'alpha'
    }
    const unscopedBeta: GroupMember = {
      connectionId: 'spark',
      name: 'beta',
      targetProfile: 'beta'
    }

    // Live activity recorded alpha via its unscoped canonicalRoomMembers descriptor.
    noteGroupSessionSnapshot(remoteKey, 'legacy', { connectionId: 'spark', name: 'alpha' } as GroupMember, {
      info: { usage: { context_max: 200_000, context_percent: 12, context_used: 24_000 } },
      session_id: 'sid-spark-alpha'
    })

    requestForBot.mockImplementation(async (_member: GroupMember, method: string, params: Record<string, unknown>) => {
      if (method === 'session.resume') {
        return {
          info: { usage: { context_max: 100_000, context_percent: 8, context_used: 8_000 } },
          session_id: String(params.session_id)
        }
      }

      if (method === 'session.context_breakdown') {
        return {
          categories: [{ color: 'c1', id: 'conversation', label: 'Conversation', tokens: 8_000 }],
          context_max: 100_000,
          context_percent: 8,
          context_used: 8_000,
          ready: true
        }
      }

      return {}
    })

    await refreshGroupSessionUsage(remoteKey, [liveAlpha, unscopedBeta], { onlyMissing: true })

    // Alpha already had a reading under the shared canonical key, so only beta was resumed.
    const resumedCalls = requestForBot.mock.calls.filter(([, method]) => method === 'session.resume')
    expect(resumedCalls).toHaveLength(1)
    expect(resumedCalls[0][0]).toMatchObject({
      connectionId: 'spark',
      name: 'beta',
      route: { connectionId: 'spark', mode: 'remote', profile: 'beta', targetProfile: 'beta' },
      sourceScoped: true
    })
    expect(requestForBot).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'beta', sourceScoped: true }),
      'session.context_breakdown',
      { profile: 'beta', session_id: 'sid-spark-beta' }
    )

    // Both readings share canonical member keys with no duplicates.
    const entries = groupRoomUsageEntries(remoteKey)
    expect(entries.map(e => [e.memberKey, e.usage.context_used]).sort()).toEqual([
      ['alpha', 24_000],
      ['beta', 8_000]
    ])

    // Explicit refresh (onlyMissing: false) also matches liveAlpha (sourceScoped + remoteSource)
    // against bare `room.sessions.alpha` and updates the same row without duplicating it.
    requestForBot.mockClear()
    await refreshGroupSessionUsage(remoteKey, [liveAlpha])
    expect(requestForBot).toHaveBeenCalledWith(
      liveAlpha,
      'session.resume',
      { omit_messages: true, profile: 'alpha', session_id: 'sid-spark-alpha' },
      { timeoutMs: 180_000 }
    )
    expect(groupRoomUsageEntries(remoteKey).filter(entry => entry.memberKey === 'alpha')).toHaveLength(1)
  })

  it('resolves statusbar context chip readings for a canonical room opened by name alias', () => {
    const $connectionId = atom<null | string>('local')
    const $gatewayProfile = atom('default')
    host.state = { connectionId: $connectionId, gatewayProfile: $gatewayProfile }

    const route = { connectionId: 'local', profile: 'default' }
    const canonicalKey = canonicalGroupKey(route, 'room-alias')
    const stop = trackGroupRoomInFront()
    const chip = groupContextChipStores()

    visibility.set(groupRoomPaneId('AliasRoom'), atom(true))
    recordGroupMainTab('AliasRoom', () => undefined)
    $groupChats.set({
      [canonicalKey]: {
        canonical: { ...route, roomId: 'room-alias' },
        displayName: 'AliasRoom',
        log: [],
        roomId: 'room-alias',
        sessions: { alpha: 'sid-a' }
      } as never
    })
    $canonicalGroupBindings.set({
      [canonicalGroupAliasKey(route, 'AliasRoom')]: { ...route, roomId: 'room-alias', roomName: 'AliasRoom' }
    })

    noteGroupSessionSnapshot(canonicalKey, 'legacy', { connectionId: 'local', name: 'alpha' } as GroupMember, {
      info: {
        usage: { avg_tps: 33, cache_hit_pct: 75, context_max: 100_000, context_percent: 30, context_used: 30_000 }
      },
      session_id: 'sid-a'
    })

    expect(chip.label.get()).toBe('30k/100k')
    expect(chip.detail.get()).toBe('[███░░░░░░░] 30%')
    expect(chip.cacheHit.get()).toBe('75%')
    expect(chip.tokensPerSecond.get()).toBe('33 t/s')

    stop()
  })

  it('keeps cache hit and tokens/sec when another member only updates its runtime id or breakdown', () => {
    const chip = groupContextChipStores()
    visibility.set(groupRoomPaneId('Alpha'), atom(true))
    const stop = trackGroupRoomInFront()
    recordGroupMainTab('Alpha', () => undefined)

    noteGroupSessionSnapshot('Alpha', 'legacy', alpha, {
      info: { usage: { avg_tps: 44, cache_hit_pct: 88, context_max: 100_000, context_used: 20_000 } },
      session_id: 'rt-a1'
    })
    expect(chip.cacheHit.get()).toBe('88%')
    expect(chip.tokensPerSecond.get()).toBe('44 t/s')

    // Another member's runtime indexing or breakdown (no avg_tps / cache_hit_pct) must not blank them.
    noteGroupSessionSnapshot('Alpha', 'legacy', beta, { session_id: 'rt-b1' })
    noteGroupSessionBreakdown('Alpha', 'legacy', beta, 'rt-b1', {
      categories: [{ color: 'c1', id: 'conversation', label: 'Conversation', tokens: 5_000 }],
      context_max: 100_000,
      context_percent: 5,
      context_used: 5_000,
      ready: true
    })

    expect(chip.cacheHit.get()).toBe('88%')
    expect(chip.tokensPerSecond.get()).toBe('44 t/s')

    // Once beta reports its own rate, beta's newer reading takes over.
    recordGroupSessionUsageEvent({
      payload: { usage: { avg_tps: 19, cache_hit_pct: 61, context_max: 100_000, context_used: 6_000 } },
      session_id: 'rt-b1'
    })
    expect(chip.cacheHit.get()).toBe('61%')
    expect(chip.tokensPerSecond.get()).toBe('19 t/s')

    stop()
  })

  it('auto-hydrates missing member usage when a room tab comes into front so Portal statusbar chips appear without opening the popover', async () => {
    const $connectionId = atom<null | string>('local')
    const $gatewayProfile = atom('default')
    host.state = { connectionId: $connectionId, gatewayProfile: $gatewayProfile }

    const route = { connectionId: 'local', profile: 'default' }
    const canonicalKey = canonicalGroupKey(route, 'room-portal')

    requestForBot.mockImplementation(async (_member: GroupMember, method: string, params: Record<string, unknown>) => {
      if (method === 'session.resume') {
        return {
          info: {
            usage: { avg_tps: 38, cache_hit_pct: 92, context_max: 200_000, context_percent: 15, context_used: 30_000 }
          },
          session_id: String(params.session_id)
        }
      }

      if (method === 'session.context_breakdown') {
        return {
          categories: [{ color: 'c1', id: 'conversation', label: 'Conversation', tokens: 30_000 }],
          context_max: 200_000,
          context_percent: 15,
          context_used: 30_000,
          ready: true
        }
      }

      return {}
    })

    const ctx = { register: vi.fn(() => vi.fn()) } as unknown as PluginContext
    const stop = startGroupContextUsage(ctx)
    const registration = (ctx.register as ReturnType<typeof vi.fn>).mock.calls[0][0] as {
      data: {
        cacheHit: { get: () => string }
        label: { get: () => string }
        tokensPerSecond: { get: () => string }
      }
    }

    try {
      visibility.set(groupRoomPaneId(canonicalKey), atom(true))
      recordGroupMainTab(canonicalKey, () => undefined)
      $groupChats.set({
        [canonicalKey]: {
          canonical: { ...route, roomId: 'room-portal' },
          displayName: '引擎对比',
          log: [],
          members: [{ connectionId: 'local', name: 'alpha', targetProfile: 'alpha' }],
          roomId: 'room-portal',
          sessions: { alpha: 'sid-alpha' }
        } as never
      })

      await vi.waitFor(() => {
        expect(registration.data.label.get()).toBe('30k/200k')
        expect(registration.data.cacheHit.get()).toBe('92%')
        expect(registration.data.tokensPerSecond.get()).toBe('38 t/s')
      })

      const callsAfterHydrate = requestForBot.mock.calls.length

      // Unrelated room log updates must not re-trigger session.resume polling.
      $groupChats.set({
        [canonicalKey]: {
          ...$groupChats.get()[canonicalKey],
          log: [{ at: 1, from: { kind: 'user', name: 'You' }, id: 'u1', text: 'hi' }]
        } as never
      })
      await Promise.resolve()
      expect(requestForBot.mock.calls.length).toBe(callsAfterHydrate)
    } finally {
      stop()
    }
  })
})
