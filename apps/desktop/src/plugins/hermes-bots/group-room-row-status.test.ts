import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createGroupGateway, runTimersInline, scriptedStorage } from './group-test-utils'
import type { GroupChat, GroupMember } from './types'

// A Desktop group chat's sidebar status comes from its own room engine: a running drive, a Stop that
// holds every member, a member's open prompt. These contracts drive the real engine and stores, so the
// row cannot drift from what the room itself does.

const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

const MEMBERS: GroupMember[] = [
  { name: 'alpha', title: '' },
  { name: 'beta', title: '' }
]

async function loadRoom() {
  vi.resetModules()
  const gateway = createGroupGateway()

  for (const key of Object.keys(host)) {
    delete host[key]
  }

  Object.assign(host, gateway.host)

  const [chat, rounds, status, shared] = await Promise.all([
    import('./group-chat'),
    import('./group-rounds'),
    import('./group-room-row-status'),
    import('./shared')
  ])

  shared.setPluginCtx(scriptedStorage(gateway.storage))

  // The plugin SDK mock's `useValue` reads the store, so the hook runs as a plain call here.
  const read = (group: string) => status.useGroupRoomRowStatus(group, MEMBERS)

  return { chat, read, rounds }
}

const runningRoom = { epoch: 1, holds: {}, log: [], members: MEMBERS, running: true, watermarks: {} }

beforeEach(() => {
  runTimersInline()
})

describe('a Desktop room', () => {
  it('reads in progress while its drive runs, paused once Stop holds every member, and not after a resume', async () => {
    const room = await loadRoom()
    room.chat.$groupChats.set({ Team: runningRoom } as unknown as Record<string, GroupChat>)
    expect(room.read('Team')).toBe('working')

    await room.rounds.stopGroupThread('Team', 't1', MEMBERS)
    expect(room.read('Team')).toBe('paused')

    const holds = room.chat.$groupChats.get().Team.holds
    const resumed = room.rounds.applyGroupHoldDirective(holds, { everyone: true, mentioned: [] }, '@all resume', {})
    room.chat.updateGroupChat('Team', team => ({ ...team, holds: resumed }), { sync: false })
    expect(room.read('Team')).toBeNull()
  })

  it('is not paused while only some members are held', async () => {
    const room = await loadRoom()
    room.chat.$groupChats.set({ Team: { ...runningRoom, running: false, holds: { alpha: { at: 1 } } } } as never)

    expect(room.read('Team')).toBeNull()
  })

  it('needs you mid-drive only for an open prompt; a room judged to wait shows it once the drive ends', async () => {
    const room = await loadRoom()
    room.chat.$groupChats.set({ Team: runningRoom } as unknown as Record<string, GroupChat>)
    room.chat.$groupNeedsYou.set({ Team: true })
    expect(room.read('Team')).toBe('working')

    room.chat.$groupClarify.set({ 'Team::alpha': { group: 'Team' } } as never)
    expect(room.read('Team')).toBe('needs-you')

    room.chat.$groupClarify.set({})
    room.chat.updateGroupChat('Team', team => ({ ...team, running: false }), { sync: false })
    expect(room.read('Team')).toBe('needs-you')
  })
})

describe('a gateway-hosted room', () => {
  // Its projection is refreshed only while a window shows the room, so a closed view's last read
  // (here: still running) must not become the row's status.
  it('says nothing, whatever its last read projection says', async () => {
    const room = await loadRoom()
    const canonical = { connectionId: 'local', profile: 'default', roomId: 'r1' }
    room.chat.$groupChats.set({ 'canonical:local:default:r1': { ...runningRoom, canonical } } as never)

    expect(room.read('canonical:local:default:r1')).toBeNull()
  })
})
