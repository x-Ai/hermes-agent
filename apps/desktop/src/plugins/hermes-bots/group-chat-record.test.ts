/**
 * The fork's fields on the one room record (`group-chat-record.ts`): a room's @handle and
 * working directories, and a gateway-hosted room, which never enters the stored room map.
 * Upstream's storage and hydration tests read HELD_GROUP_ROOM, which carries the fork's
 * fields too, so every writer and the window-load reader already cover their round trip;
 * the load-path cases (runtime reset, legacy threads, non-records) sit beside upstream's
 * in group-chat-hydrate-engine.test.ts.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

import { CANONICAL_ROOM_PREFS_KEY } from './canonical-room-prefs'
import type * as groupChat from './group-chat'
import { durableGroupChatRoom, hydrateDurableGroupChatRoom } from './group-chat-record'
import type * as groupChatView from './group-chat-view'
import { createGroupGateway, runTimersInline, scriptedStorage } from './group-test-utils'
import type { ScriptedGateway } from './group-test-utils'
import type { DurableGroupChat } from './types'

const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

interface Room {
  chat: typeof groupChat
  gateway: ScriptedGateway
  view: typeof groupChatView
}

async function loadRoom(): Promise<Room> {
  vi.resetModules()
  const gateway = createGroupGateway()

  for (const key of Object.keys(host)) {
    delete host[key]
  }

  Object.assign(host, gateway.host)

  const [chat, view, shared] = await Promise.all([
    import('./group-chat'),
    import('./group-chat-view'),
    import('./shared')
  ])

  shared.setPluginCtx(scriptedStorage(gateway.storage))

  return { chat, gateway, view }
}

const stored = (room: Room) => (room.gateway.storage.get('group-chats') || {}) as Record<string, DurableGroupChat>

const HOSTED_KEY = 'canonical:conn-1:dev:room-1'

beforeEach(() => {
  runTimersInline()
})

describe('the room record', () => {
  it('normalizes the @handle and working directories it writes', () => {
    const record = durableGroupChatRoom({
      log: [],
      watermarks: {},
      handle: '  Crew ',
      workspace: '/projects/app',
      memberWorkspaces: { dev: '/projects/dev' }
    })

    expect(record.handle).toBe('crew')
    expect(record.workspace).toBe('/projects/app')
    expect(record.memberWorkspaces).toEqual({ dev: '/projects/dev' })
    expect(record.threadWorkspaces).toEqual({})
  })

  it('restores every persisted field, not just the ones in the old whitelist', () => {
    const room = hydrateDurableGroupChatRoom({
      log: [{ at: 1, from: { kind: 'user', name: 'You' }, text: 'hi' }],
      watermarks: { dev: 1 },
      members: [{ name: 'dev' }],
      roomId: 'r-abc',
      image: 'data:image/png;base64,room',
      handle: 'crew',
      workspace: '/projects/app',
      memberWorkspaces: { dev: '/projects/dev' },
      threadWorkspaces: { 't-1': '/projects/thread' },
      holdDetection: false,
      heldMessages: { dev: ['m-1'] },
      holds: { dev: { at: 5 } }
    } as unknown as DurableGroupChat)

    // The fields an old whitelist dropped, which then came back only once the gateway mirror was
    // pulled (and never offline or for a preserved room).
    expect(room.workspace).toBe('/projects/app')
    expect(room.memberWorkspaces).toEqual({ dev: '/projects/dev' })
    expect(room.threadWorkspaces).toEqual({ 't-1': '/projects/thread' })
    expect(room.handle).toBe('crew')
    expect(room.holdDetection).toBe(false)
    expect(room.heldMessages).toEqual({ dev: ['m-1'] })

    expect(room.roomId).toBe('r-abc')
    expect(room.image).toBe('data:image/png;base64,room')
    expect(room.holds).toEqual({ dev: { at: 5 } })
    expect(room.members).toEqual([{ name: 'dev' }])
    expect(room.watermarks).toEqual({ dev: 1 })
  })

  it('defaults a record from an older build and guards every map shape', () => {
    const room = hydrateDurableGroupChatRoom({
      log: [],
      watermarks: 'oops',
      holds: ['nope'],
      heldMessages: 3
    } as unknown as DurableGroupChat)

    expect(room.watermarks).toEqual({})
    expect(room.holds).toEqual({})
    expect(room.heldMessages).toEqual({})
    expect(room.holdDetection).toBe(true)
    expect(room.handle).toBeNull()
    expect(room.workspace).toBeNull()
    expect(room.memberWorkspaces).toEqual({})
    expect(room.roomId).toBeNull()
  })
})

describe('a gateway-hosted room', () => {
  it('stays out of the stored room map through every writer; its row preferences ride their own key', async () => {
    const room = await loadRoom()

    room.chat.updateGroupChat('Local', r => ({ ...r, members: [{ name: 'alpha' }], roomId: 'room-local' }), {
      sync: false
    })
    room.chat.updateGroupChat(
      HOSTED_KEY,
      r => ({
        ...r,
        canonical: { connectionId: 'conn-1', profile: 'dev', roomId: 'room-1' },
        displayName: 'Hosted',
        pinned: true,
        sectionId: 's1'
      }),
      { sync: false }
    )

    expect(Object.keys(stored(room))).toEqual(['Local'])
    expect(room.gateway.storage.get(CANONICAL_ROOM_PREFS_KEY)).toEqual({
      [HOSTED_KEY]: { pinned: true, sectionId: 's1' }
    })

    room.gateway.storage.delete('group-chats')
    await room.chat.persistGroupChatRooms()
    expect(Object.keys(stored(room))).toEqual(['Local'])

    room.chat.updateGroupChat('Gone', r => ({ ...r, members: [{ name: 'beta' }] }), { sync: false })
    await room.view.disbandGroupChat('Gone', [])
    expect(Object.keys(stored(room))).toEqual(['Local'])
  })
})
