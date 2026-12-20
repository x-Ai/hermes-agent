/**
 * A Desktop room's discussion caps in New group chat and Group settings: the fields start at the
 * caps in force, a cap the person changes lands on the room record (clamped into range), one left
 * alone is not pinned, and a cap set back to its default clears the room's own.
 */

import type * as HermesSdk from '@hermes/plugin-sdk'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as DataModule from './data'
import type * as GroupChatParts from './group-chat-parts'
import { translateBots } from './i18n-test-helper'
import type { GroupChat, GroupMember, RosterRow } from './types'

const mocks = vi.hoisted(() => ({
  notify: vi.fn(),
  // No gateway here hosts rooms (no `groups.capabilities` features): New group chat makes a Desktop room.
  request: vi.fn(async () => ({})),
  saveBotMeta: vi.fn()
}))

vi.mock('@hermes/plugin-sdk', async importOriginal => {
  const sdk = await importOriginal<typeof HermesSdk>()
  const { en } = await import('@/i18n/en')

  return {
    ...sdk,
    host: {
      ...sdk.host,
      connections: vi.fn(async () => []),
      notify: mocks.notify,
      openWorkspace: vi.fn(() => () => undefined),
      request: mocks.request,
      requestProfile: mocks.request,
      state: {
        ...sdk.host.state,
        connectionId: sdk.atom<string | null>('local'),
        gateway: sdk.atom('open'),
        profile: sdk.atom('default')
      }
    },
    useI18n: () => ({ locale: 'en', t: en }),
    // The plugin bundle normally lands via `ctx.i18n.register` at load.
    usePluginI18n: () => translateBots
  }
})
vi.mock('./data', async importOriginal => ({
  ...(await importOriginal<typeof DataModule>()),
  saveBotMeta: mocks.saveBotMeta
}))
vi.mock('./group-chat-parts', async importOriginal => ({
  ...(await importOriginal<typeof GroupChatParts>()),
  // The picture picker is unrelated to the caps; never request a model.
  GroupImageControls: () => null
}))

import { $imagenAvailable } from './avatar-image'
import { CreateGroupChatDialog } from './create-dialog'
import { $botMeta } from './data'
import { $groupChats } from './group-chat'
import { GroupChatWorkspace } from './group-chat-view'

const capField = (key: 'limitsMessages' | 'limitsRounds' | 'limitsTurnTimeout') =>
  screen.getByRole('spinbutton', { name: translateBots(`group.${key}`) }) as HTMLInputElement

beforeAll(() => {
  Element.prototype.scrollIntoView = () => undefined
  $imagenAvailable.set(false)
})

beforeEach(() => {
  vi.clearAllMocks()
  $botMeta.set({})
  $groupChats.set({})
})

afterEach(() => {
  cleanup()
  $groupChats.set({})
})

describe('New group chat', () => {
  const roster: RosterRow[] = [
    { connectionId: 'local', name: 'alpha' },
    { connectionId: 'local', name: 'beta' }
  ]

  /** The dialog with both bots picked, so Create is live and the room is named "Alpha, Beta". */
  async function create(caps: Partial<Record<'limitsMessages' | 'limitsRounds' | 'limitsTurnTimeout', string>> = {}) {
    render(<CreateGroupChatDialog onClose={() => undefined} open roster={roster} />)

    for (const checkbox of screen.getAllByRole('checkbox')) {
      fireEvent.click(checkbox)
    }

    const shown = [
      capField('limitsRounds').value,
      capField('limitsMessages').value,
      capField('limitsTurnTimeout').value
    ]

    for (const [key, value] of Object.entries(caps)) {
      fireEvent.change(capField(key as keyof typeof caps), { target: { value } })
    }

    fireEvent.click(screen.getByRole('button', { name: translateBots('group.createAction', 2) }))
    await waitFor(() => expect($groupChats.get()['Alpha, Beta']).toBeTruthy())

    return { room: $groupChats.get()['Alpha, Beta'], shown }
  }

  it('starts at 3 rounds, 10 messages, and 30 min timeout, and a room left there keeps no caps of its own', async () => {
    const { room, shown } = await create()

    expect(shown).toEqual(['3', '10', '30'])
    expect(room.maxRounds).toBeUndefined()
    expect(room.maxMessages).toBeUndefined()
    expect(room.turnTimeoutMinutes).toBeUndefined()
  })

  it('stores the caps set on the new room without an upper ceiling and allows 0 for unlimited timeout', async () => {
    const { room } = await create({ limitsMessages: '500', limitsRounds: '25', limitsTurnTimeout: '0' })

    expect(room).toMatchObject({ maxMessages: 500, maxRounds: 25, turnTimeoutMinutes: 0 })
  })
})

describe('Group settings', () => {
  const members: GroupMember[] = [{ name: 'alpha' }, { name: 'beta' }]

  async function openSettings(caps: Pick<GroupChat, 'maxMessages' | 'maxRounds' | 'turnTimeoutMinutes'>) {
    $groupChats.set({ Build: { log: [], members, roomId: 'room-1', sessions: {}, watermarks: {}, ...caps } })
    render(<GroupChatWorkspace group="Build" members={members} />)
    fireEvent.click(await screen.findByRole('button', { name: translateBots('group.settingsLabel', 'Build') }))
    await screen.findByTestId('group-limits-field')
  }

  const save = () =>
    act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    })

  it("shows the room's caps and saves changed ones without pinning the untouched ones", async () => {
    await openSettings({ maxRounds: 6 })
    expect([
      capField('limitsRounds').value,
      capField('limitsMessages').value,
      capField('limitsTurnTimeout').value
    ]).toEqual(['6', '10', '30'])

    fireEvent.change(capField('limitsMessages'), { target: { value: '24' } })
    fireEvent.change(capField('limitsTurnTimeout'), { target: { value: '0' } })
    await save()

    await waitFor(() =>
      expect($groupChats.get().Build).toMatchObject({ maxMessages: 24, maxRounds: 6, turnTimeoutMinutes: 0 })
    )
  })

  it("a cap set back to its default clears the room's own", async () => {
    await openSettings({ maxMessages: 24, maxRounds: 6, turnTimeoutMinutes: 0 })

    fireEvent.change(capField('limitsRounds'), { target: { value: '3' } })
    fireEvent.change(capField('limitsTurnTimeout'), { target: { value: '30' } })
    await save()

    await waitFor(() => expect($groupChats.get().Build?.maxRounds).toBeUndefined())
    expect($groupChats.get().Build?.turnTimeoutMinutes).toBeUndefined()
    expect($groupChats.get().Build?.maxMessages).toBe(24)
  })
})
