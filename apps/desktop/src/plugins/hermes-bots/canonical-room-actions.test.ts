import { atom } from 'nanostores'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const { host } = vi.hoisted(() => ({
  host: {
    notify: vi.fn(),
    onEvent: () => () => undefined,
    request: vi.fn(),
    requestProfile: vi.fn(),
    state: {} as Record<string, unknown>
  }
}))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})
vi.mock('./i18n', async () => {
  const { CANONICAL_GROUP_LOCALES } = await import('./canonical-group-locales')

  return {
    botsText: () => ({
      canonical: CANONICAL_GROUP_LOCALES.en,
      group: {
        canonicalActionFailed: (error: string) => `act:${error}`,
        canonicalAttachmentsUnsupported: (group: string) => `files:${group}`,
        canonicalSendFailed: (error: string) => `send:${error}`,
        limitsUnsupported: 'limits-unsupported',
        routedAttachmentsBlocked: (group: string) => `blocked:${group}`
      }
    })
  }
})

import { CANONICAL_GROUP_LOCALES } from './canonical-group-locales'
import { $canonicalGroupBindings, $disbandedGatewayRooms, forgetCanonicalGroup } from './canonical-group-registry'
import {
  canCreateCanonicalRoom,
  createCanonicalRoomWithSettings,
  disbandCanonicalRoom,
  renameCanonicalRoom,
  saveCanonicalRoomSettings,
  sendToCanonicalRoom,
  setCanonicalRoomSettings,
  stopCanonicalRoom
} from './canonical-room-actions'
import { _resetCanonicalRoomSyncForTests, syncCanonicalRoom } from './canonical-room-sync'
import { $groupChats, $groupChatWorkspace } from './group-chat'
import { stopGroupThread } from './group-rounds'

const binding = { connectionId: 'local', profile: 'default', roomId: 'r1' }
const KEY = 'canonical:local:default:r1'
const FEATURES = ['room_settings', 'member_sessions', 'room_live', 'activity_watch']
// A gateway that keeps a room's own discussion caps (tui_gateway/methods_groups_settings.py).
const LIMITS_FEATURES = [...FEATURES, 'room_limits']

const ROOM = {
  room_id: 'r1',
  name: 'Release room',
  members: [
    { member_id: 'alpha', profile: 'alpha', handle: 'alpha' },
    { member_id: 'beta', profile: 'beta', handle: 'beta' }
  ]
}

function script(overrides: Record<string, (params: Record<string, unknown>) => unknown> = {}, features = FEATURES) {
  const calls: Array<[string, Record<string, unknown>]> = []
  host.requestProfile.mockImplementation(async (_route: unknown, method: string, params: Record<string, unknown>) => {
    calls.push([method, params])

    if (overrides[method]) {
      return overrides[method](params)
    }

    switch (method) {
      case 'groups.capabilities':
        return { driver: true, features, methods: [] }

      case 'groups.state':
        return { room: ROOM, driver_status: { working: false } }

      case 'groups.log':
        return { events: [], has_more: false }

      case 'groups.settings.get':
        return {
          revision: 1,
          settings: {
            workspace: null,
            member_workspaces: {},
            thread_workspaces: {},
            handle: null,
            hold_detection: true
          }
        }

      case 'groups.member_sessions':
        return { sessions: [] }

      case 'groups.live':
        return { current: null, watching: false }

      case 'groups.create':
        return { room: { ...ROOM, room_id: 'r2', name: String(params.name) } }

      // The gateway's proof that the room ended (tui_gateway/methods_groups.py).
      case 'groups.disband':
        return { tombstone: { room_id: params.room_id, disbanded_at: 1 } }

      default:
        return {}
    }
  })

  return calls
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0))

beforeEach(async () => {
  host.state = { connectionId: atom('local'), gateway: atom('open'), profile: atom('default') }
  host.notify.mockReset()
  host.requestProfile.mockReset()
  _resetCanonicalRoomSyncForTests()
  $groupChats.set({})
})

afterEach(() => {
  _resetCanonicalRoomSyncForTests()
  $disbandedGatewayRooms.set(new Set())
})

describe('sendToCanonicalRoom', () => {
  it('shows the message at once, pins a thread folder first, then sends through the gateway', async () => {
    const calls = script()
    await syncCanonicalRoom(KEY, binding)
    const room = $groupChats.get()[KEY]

    const thread = sendToCanonicalRoom(KEY, room, '  hello  ', null, [], { workspace: '/srv/project' })
    expect(thread).toMatch(/[0-9a-f-]{36}/)
    const optimistic = $groupChats.get()[KEY].log.at(-1)
    expect(optimistic).toMatchObject({ from: { kind: 'user' }, text: 'hello', thread })

    await flush()
    await flush()
    const names = calls.map(([method]) => method)
    expect(names.indexOf('groups.settings.set')).toBeLessThan(names.indexOf('groups.send'))
    expect(calls.find(([method]) => method === 'groups.settings.set')?.[1]).toMatchObject({
      patch: { thread_workspaces: { [thread as string]: '/srv/project' } },
      room_id: 'r1'
    })
    expect(calls.find(([method]) => method === 'groups.send')?.[1]).toMatchObject({
      event_id: optimistic?.id,
      payload: { text: 'hello', thread_id: thread },
      room_id: 'r1'
    })
    expect(host.notify).not.toHaveBeenCalled()
  })

  it('continues an existing thread, and withdraws the entry with a notice when the gateway refuses', async () => {
    script({ 'groups.send': () => Promise.reject(new Error('room is full')) })
    await syncCanonicalRoom(KEY, binding)
    const room = $groupChats.get()[KEY]

    expect(sendToCanonicalRoom(KEY, room, 'again', 't1', [])).toBe('t1')
    expect($groupChats.get()[KEY].log.at(-1)?.text).toBe('again')
    await flush()
    await flush()
    expect($groupChats.get()[KEY].log.some(entry => entry.text === 'again')).toBe(false)
    expect(host.notify).toHaveBeenCalledWith({ kind: 'error', message: 'send:room is full' })
  })

  const picture = { data: 'data:image/png;base64,AAAA', kind: 'image' as const, name: 'a.png' }

  it('uploads attachments to the room, binds them to the send and retires the entry by its durable id', async () => {
    const calls = script(
      {
        'groups.attachment.upload': params => ({
          attachment_id: 'att_' + '1'.repeat(32),
          kind: params.kind,
          mime: params.mime,
          name: params.name,
          size: 3,
          sha256: 'x',
          state: 'uncommitted'
        }),
        'groups.send': params => ({ accepted: true, event: { event_id: `user:${params.event_id}`, seq: 1 } })
      },
      ['room_settings', 'member_sessions', 'room_live', 'activity_watch', 'room_attachments']
    )

    await syncCanonicalRoom(KEY, binding)
    const room = $groupChats.get()[KEY]

    const thread = sendToCanonicalRoom(KEY, room, 'look', null, [picture])
    expect(thread).toMatch(/[0-9a-f-]{36}/)
    // The picture shows at once, from the composer's own bytes.
    expect($groupChats.get()[KEY].log.at(-1)?.images).toEqual([picture])

    await flush()
    await flush()
    expect(calls.find(([method]) => method === 'groups.attachment.upload')?.[1]).toMatchObject({
      data_base64: 'AAAA',
      kind: 'image',
      mime: 'image/png',
      name: 'a.png',
      room_id: 'r1'
    })
    expect(calls.find(([method]) => method === 'groups.send')?.[1]).toMatchObject({
      payload: {
        attachments: [
          { attachment_id: 'att_' + '1'.repeat(32), kind: 'image', mime: 'image/png', name: 'a.png', size: 3 }
        ],
        text: 'look',
        thread_id: thread
      }
    })
    // The pending entry now carries the gateway's event id, so the log echo replaces it instead of doubling it.
    const send = calls.find(([method]) => method === 'groups.send')?.[1]
    const shown = $groupChats.get()[KEY].log.filter(entry => entry.text === 'look')
    expect(shown.map(entry => entry.id)).toEqual([`user:${send?.event_id}`])
    expect(host.notify).not.toHaveBeenCalled()
  })

  it('refuses attachments up front when a member runs on another machine', async () => {
    const calls = script({
      'groups.state': () => ({
        room: {
          ...ROOM,
          members: [...ROOM.members, { member_id: 'far', profile: 'far', handle: 'far', target: { kind: 'peer' } }]
        },
        driver_status: { working: false }
      })
    })

    await syncCanonicalRoom(KEY, binding)
    const room = $groupChats.get()[KEY]

    expect(sendToCanonicalRoom(KEY, room, 'look', null, [picture])).toBeNull()
    expect(host.notify).toHaveBeenCalledWith({ kind: 'error', message: 'files:Release room' })
    expect(calls.some(([method]) => method === 'groups.send' || method === 'groups.attachment.upload')).toBe(false)
  })

  it('withdraws the entry when the gateway does not carry room attachments', async () => {
    const calls = script()
    await syncCanonicalRoom(KEY, binding)
    const room = $groupChats.get()[KEY]

    expect(sendToCanonicalRoom(KEY, room, '', null, [picture])).toMatch(/[0-9a-f-]{36}/)
    await flush()
    await flush()
    expect($groupChats.get()[KEY].log.some(entry => entry.images?.length)).toBe(false)
    expect(host.notify).toHaveBeenCalledWith({ kind: 'error', message: 'send:files:Release room' })
    expect(calls.some(([method]) => method === 'groups.send')).toBe(false)
  })
})

describe('room mutations', () => {
  it('stop, rename and settings go to the gateway and refresh the projection', async () => {
    let name = ROOM.name

    const calls = script({
      'groups.rename': params => {
        name = String(params.name)

        return { room: { ...ROOM, name } }
      },
      'groups.state': () => ({ room: { ...ROOM, name }, driver_status: { working: false } })
    })

    await syncCanonicalRoom(KEY, binding)
    const room = $groupChats.get()[KEY]

    await stopGroupThread(KEY, 't1')
    expect(calls.find(([method]) => method === 'groups.stop')?.[1]).toMatchObject({ room_id: 'r1' })

    expect(await renameCanonicalRoom(KEY, room, 'Renamed')).toBe(true)
    expect(calls.find(([method]) => method === 'groups.rename')?.[1]).toMatchObject({ name: 'Renamed', room_id: 'r1' })
    expect($groupChats.get()[KEY].displayName).toBe('Renamed')

    expect(await setCanonicalRoomSettings(KEY, room, { handle: 'release', workspace: '/srv/room' })).toBe(true)
    expect(calls.find(([method]) => method === 'groups.settings.set')?.[1]).toMatchObject({
      patch: { handle: 'release', workspace: '/srv/room' },
      room_id: 'r1'
    })
    expect(await stopCanonicalRoom(KEY, room, null)).toBeUndefined()
    expect(host.notify).not.toHaveBeenCalled()
  })

  // Group settings starts from the caps the room's driver reports and sends only the ones changed.
  it('Save sends only the cap the dialog changed, and the room then shows what its driver enforces', async () => {
    let caps = { max_messages: 10, max_rounds: 3 }

    const calls = script(
      {
        'groups.settings.set': params => {
          caps = { ...caps, ...(params.patch as Partial<typeof caps>) }

          return { revision: 2 }
        },
        'groups.state': () => ({ room: ROOM, driver_status: { working: false, ...caps } })
      },
      LIMITS_FEATURES
    )

    await syncCanonicalRoom(KEY, binding)
    const room = $groupChats.get()[KEY]
    expect(room.hosted?.limits).toEqual({ maxMessages: 10, maxRounds: 3 })

    const saved = await saveCanonicalRoomSettings(KEY, room, {
      handle: null,
      holdDetection: true,
      limits: { maxRounds: 6 },
      memberWorkspaces: {},
      members: room.members || [],
      name: 'Release room',
      workspace: ''
    })

    expect(saved).toBe(true)
    expect(calls.filter(([method]) => method === 'groups.settings.set').map(([, params]) => params)).toEqual([
      { patch: { max_rounds: 6 }, profile: 'default', room_id: 'r1' }
    ])
    expect($groupChats.get()[KEY].hosted?.limits).toEqual({ maxMessages: 10, maxRounds: 6 })
  })

  it("a gateway that cannot keep a room's own caps offers none", async () => {
    script({ 'groups.state': () => ({ room: ROOM, driver_status: { working: false, max_rounds: 3 } }) })
    await syncCanonicalRoom(KEY, binding)

    expect($groupChats.get()[KEY].hosted).toBeDefined()
    expect($groupChats.get()[KEY].hosted?.limits).toBeUndefined()
  })

  it('a refused rename is reported and leaves the dialog to the caller', async () => {
    script({ 'groups.rename': () => Promise.reject(new Error('taken')) })
    await syncCanonicalRoom(KEY, binding)

    expect(await renameCanonicalRoom(KEY, $groupChats.get()[KEY], 'Other')).toBe(false)
    expect(host.notify).toHaveBeenCalledWith({ kind: 'error', message: 'act:taken' })
  })

  it('disband removes the projection and the binding once the gateway agrees', async () => {
    const calls = script()
    await syncCanonicalRoom(KEY, binding)
    $canonicalGroupBindings.set({ [KEY]: binding })

    expect(await disbandCanonicalRoom(KEY, $groupChats.get()[KEY])).toBe(true)
    expect(calls.find(([method]) => method === 'groups.disband')?.[1]).toMatchObject({ room_id: 'r1' })
    expect($groupChats.get()[KEY]).toBeUndefined()
    expect($canonicalGroupBindings.get()[KEY]).toBeUndefined()
    expect($disbandedGatewayRooms.get().has(KEY)).toBe(true)
  })

  it('forgetCanonicalGroup also clears the projected canonical room record from $groupChats', async () => {
    script()
    await syncCanonicalRoom(KEY, binding)
    expect($groupChats.get()[KEY]?.canonical).toEqual(binding)

    forgetCanonicalGroup(binding)
    expect($groupChats.get()[KEY]).toBeUndefined()
  })

  // Upstream 5a9381988a: a resolved Disband without this room's tombstone, or a refusal, proves
  // nothing ended. The room, its binding and the open pane stay; the confirm dialog shows why.
  it.each([
    ['no tombstone', () => ({}), CANONICAL_GROUP_LOCALES.en.disbandUnconfirmed],
    ['another room', () => ({ tombstone: { room_id: 'r9', disbanded_at: 1 } }), CANONICAL_GROUP_LOCALES.en.disbandUnconfirmed],
    [
      'a refusal',
      () => Promise.reject(Object.assign(new Error('refused'), { code: 4001, data: { reason: 'room_stop_pending' } })),
      CANONICAL_GROUP_LOCALES.en.disbandKept.replace('{reason}', CANONICAL_GROUP_LOCALES.en.disbandStopPending)
    ]
  ])('disband keeps the room after %s and rejects with the reason', async (_case, answer, words) => {
    script({ 'groups.disband': answer })
    await syncCanonicalRoom(KEY, binding)
    $canonicalGroupBindings.set({ [KEY]: binding })
    $groupChatWorkspace.set(KEY)
    const room = $groupChats.get()[KEY]

    await expect(disbandCanonicalRoom(KEY, room)).rejects.toThrow(words)
    expect($groupChats.get()[KEY]).toEqual(room)
    expect($canonicalGroupBindings.get()[KEY]).toEqual(binding)
    expect($groupChatWorkspace.get()).toBe(KEY)
    expect(host.notify).not.toHaveBeenCalled()
  })
})

describe('creation', () => {
  const route = { connectionId: 'local', profile: 'default' }

  const members = [
    { name: 'alpha', connectionId: 'local', handle: 'alpha' },
    { name: 'beta', connectionId: 'local', handle: 'beta' }
  ]

  it('needs two same-connection members and a gateway with room settings', async () => {
    script()
    expect(await canCreateCanonicalRoom(route, members)).toBe(true)
    expect(await canCreateCanonicalRoom(route, [members[0]])).toBe(false)
    expect(await canCreateCanonicalRoom(route, [members[0], { name: 'far', connectionId: 'other' }])).toBe(false)
    expect(await canCreateCanonicalRoom(route, [members[0], { name: 'far', remoteSource: true }])).toBe(false)
    _resetCanonicalRoomSyncForTests()
    script({}, ['room_identity'])
    expect(await canCreateCanonicalRoom(route, members)).toBe(false)
  })

  it('creates the room, applies the handle and folder, and projects it', async () => {
    const calls = script({
      'groups.state': () => ({ room: { ...ROOM, room_id: 'r2', name: 'Fresh' }, driver_status: {} })
    })

    const key = await createCanonicalRoomWithSettings(route, 'Fresh', members, {
      handle: 'fresh',
      workspace: '/srv/fresh'
    })

    expect(key).toBe('canonical:local:default:r2')
    expect(calls.find(([method]) => method === 'groups.create')?.[1]).toMatchObject({
      members: [
        { handle: 'alpha', member_id: 'alpha', profile: 'alpha', target: { kind: 'local', profile: 'alpha' } },
        { handle: 'beta', member_id: 'beta', profile: 'beta', target: { kind: 'local', profile: 'beta' } }
      ],
      name: 'Fresh'
    })
    expect(calls.find(([method]) => method === 'groups.settings.set')?.[1]).toMatchObject({
      patch: { handle: 'fresh', workspace: '/srv/fresh' },
      room_id: 'r2'
    })
    expect($canonicalGroupBindings.get()[key]).toEqual({ ...route, roomId: 'r2', roomName: 'Fresh' })
    expect($groupChats.get()[key]?.displayName).toBe('Fresh')
  })
  it('sets the caps New group chat asked for on a gateway that keeps them', async () => {
    const calls = script(
      { 'groups.state': () => ({ room: { ...ROOM, room_id: 'r2', name: 'Fresh' }, driver_status: {} }) },
      LIMITS_FEATURES
    )

    await createCanonicalRoomWithSettings(route, 'Fresh', members, { handle: 'fresh', max_messages: 24, max_rounds: 6 })

    expect(calls.filter(([method]) => method === 'groups.settings.set').map(([, params]) => params)).toEqual([
      { patch: { handle: 'fresh', max_messages: 24, max_rounds: 6 }, profile: 'default', room_id: 'r2' }
    ])
    expect(host.notify).not.toHaveBeenCalled()
  })

  // An older gateway refuses a whole settings patch that names a key it does not know: the caps
  // stay behind so the room still gets its handle, and a notice says they did.
  it('still creates the room with its handle on an older gateway, leaving the caps behind with a notice', async () => {
    const calls = script({
      'groups.state': () => ({ room: { ...ROOM, room_id: 'r2', name: 'Fresh' }, driver_status: {} })
    })

    const key = await createCanonicalRoomWithSettings(route, 'Fresh', members, {
      handle: 'fresh',
      max_messages: 24,
      max_rounds: 6
    })

    expect(key).toBe('canonical:local:default:r2')
    expect(calls.filter(([method]) => method === 'groups.settings.set').map(([, params]) => params)).toEqual([
      { patch: { handle: 'fresh' }, profile: 'default', room_id: 'r2' }
    ])
    expect(host.notify).toHaveBeenCalledWith({ kind: 'warning', message: 'limits-unsupported' })
  })

  it('restores the caller draft only when send proves nothing was admitted', async () => {
    const onNotAdmitted = vi.fn()
    script({
      'groups.send': () => {
        throw Object.assign(new Error('room closed'), { data: { admitted: false } })
      }
    })
    await syncCanonicalRoom(KEY, binding)
    sendToCanonicalRoom(KEY, $groupChats.get()[KEY], 'keep my words', null, [], { onNotAdmitted })
    await flush()
    expect(onNotAdmitted).toHaveBeenCalledTimes(1)

    // Ambiguous failure (socket lost / no admitted:false proof): never restore (risk of duplicate send).
    const onAmbiguous = vi.fn()
    script({
      'groups.send': () => {
        throw new Error('socket closed')
      }
    })
    sendToCanonicalRoom(KEY, $groupChats.get()[KEY], 'maybe sent', null, [], { onNotAdmitted: onAmbiguous })
    await flush()
    expect(onAmbiguous).not.toHaveBeenCalled()
  })
})
