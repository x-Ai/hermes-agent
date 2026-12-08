/**
 * New group chat's discussion caps on a gateway-hosted room: the caps the person set go to the room's
 * gateway (`groups.settings.set`) once it has created the room, and only to a gateway that keeps a
 * room's own (`room_limits`); an older one still makes the room, under its own caps, and says so.
 */
import { host } from '@hermes/plugin-sdk'
import type * as HermesSdk from '@hermes/plugin-sdk'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { answerGroupRequests, PEER_HOME, strictGroupCreation } from './canonical-group-contract-test-utils'
import { $canonicalGroupBindings } from './canonical-group-registry'
import { _resetCanonicalRoomPrefsForTests } from './canonical-room-prefs'
import { _resetCanonicalRoomSyncForTests } from './canonical-room-sync'
import { CreateGroupChatDialog } from './create-dialog'
import { $botMeta } from './data'
import { $groupChats } from './group-chat'
import { translateBots } from './i18n-test-helper'
import { setPluginCtx } from './shared'
import type { RosterRow } from './types'

const { request, notify } = vi.hoisted(() => ({ request: vi.fn(), notify: vi.fn() }))
vi.mock('@hermes/plugin-sdk', async importOriginal =>
  (await import('./canonical-group-contract-test-utils')).localGatewaySdkMock(
    await importOriginal<typeof HermesSdk>(),
    request,
    () => translateBots,
    { notify }
  )
)

const here: RosterRow = { name: 'default', connectionId: 'local' }
const beta: RosterRow = { name: 'beta', connectionId: 'local' }

beforeEach(() => {
  ;(host.state.gateway as ReturnType<typeof HermesSdk.atom<string>>).set('open')
  _resetCanonicalRoomPrefsForTests()
  // Each test's gateway lists its own features; the route's feature read is cached.
  _resetCanonicalRoomSyncForTests()
  $canonicalGroupBindings.set({})
  $botMeta.set({})
  $groupChats.set({})
  request.mockReset()
  notify.mockReset()
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  cleanup()
  _resetCanonicalRoomSyncForTests()
  setPluginCtx(null)
  localStorage.clear()
})

const box = (face: Element | null) =>
  face?.closest('label')?.querySelector('button[role="checkbox"]') as HTMLButtonElement

/** Create a hosted room for both bots with a round cap of 6 on a gateway listing `features`; the
 *  settings patches it was sent. */
async function createWithRoundCap(features: string[]) {
  const { rooms, create } = strictGroupCreation()
  const patches: unknown[] = []

  answerGroupRequests(request, {
    local: (method, params) => {
      if (method === 'groups.create') {
        return create(params)
      }

      if (method === 'groups.settings.set') {
        patches.push(params.patch)

        return { revision: 2 }
      }

      return (
        {
          'groups.capabilities': { ...PEER_HOME, features: [...PEER_HOME.features, ...features] },
          'groups.state': { room: rooms.get(params.room_id), driver_status: {} },
          'groups.log': { events: [], has_more: false },
          'groups.settings.get': { revision: 1, settings: { workspace: null, member_workspaces: {}, handle: null } }
        } as Record<string, unknown>
      )[method]
    }
  })

  const onCreated = vi.fn()
  const view = render(<CreateGroupChatDialog onClose={vi.fn()} onCreated={onCreated} open roster={[here, beta]} />)
  await waitFor(() => expect(request.mock.calls.some(call => call[1] === 'groups.capabilities')).toBe(true))
  await act(async () => {})
  fireEvent.click(box(view.baseElement.querySelector('[data-bot-face="default"]')))
  fireEvent.click(box(view.baseElement.querySelector('[data-bot-face="beta"]')))
  fireEvent.change(screen.getByRole('spinbutton', { name: translateBots('group.limitsRounds') }), {
    target: { value: '6' }
  })

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Create group (2)' }))
  })

  await waitFor(() => expect(onCreated).toHaveBeenCalledOnce())
  expect(onCreated.mock.calls[0][0]).toMatch(/^canonical:local:default:/)

  return patches
}

it('sends the caps set in New group chat to a gateway that keeps them', async () => {
  expect(await createWithRoundCap(['room_settings', 'room_limits'])).toEqual([{ max_rounds: 6 }])
  expect(notify).not.toHaveBeenCalledWith(expect.objectContaining({ kind: 'warning' }))
})

it('still makes the room on a gateway that cannot keep its caps, and says they were left out', async () => {
  expect(await createWithRoundCap(['room_settings'])).toEqual([])
  expect(notify).toHaveBeenCalledWith({ kind: 'warning', message: translateBots('group.limitsUnsupported') })
})
