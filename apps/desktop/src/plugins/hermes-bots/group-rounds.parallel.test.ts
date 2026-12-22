/**
 * The parallel first round (group-round-wave.ts): members one user send
 * @-mentions together start working at once, then read each other's replies
 * in the serial rounds after it. A send that names nobody keeps the serial
 * round-robin, where each speaker builds on the one before (upstream's
 * 5d4aa4fcb2), and Stop reaches every member still mid-turn.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'

import type * as groupChat from './group-chat'
import type * as groupRounds from './group-rounds'
import { createGroupGateway, drain, runTimersInline, scriptedStorage } from './group-test-utils'
import type { GatewayOptions, ScriptedGateway } from './group-test-utils'
import type { GroupMember } from './types'

const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

interface Room {
  chat: typeof groupChat
  gateway: ScriptedGateway
  rounds: typeof groupRounds
}

async function loadRoom(options: GatewayOptions = {}): Promise<Room> {
  vi.resetModules()
  const gateway = createGroupGateway(options)

  for (const key of Object.keys(host)) {
    delete host[key]
  }

  Object.assign(host, gateway.host)

  const [chat, rounds, shared] = await Promise.all([
    import('./group-chat'),
    import('./group-rounds'),
    import('./shared')
  ])

  shared.setPluginCtx(scriptedStorage(gateway.storage))

  return { chat, gateway, rounds }
}

const MEMBERS: GroupMember[] = [
  { name: 'research', title: '' },
  { name: 'builder', title: '' },
  { name: 'ops', title: '' }
]

/** Each member's first turn waits on one shared gate and then reports; every later turn passes. */
function gatedFirstTurns() {
  let open!: () => void

  const gate = new Promise<void>(resolve => {
    open = resolve
  })

  const seen = new Map<string, number>()

  const turn: GatewayOptions['turn'] = async ({ profile }) => {
    const count = (seen.get(profile) ?? 0) + 1
    seen.set(profile, count)

    if (count > 1) {
      return '(pass)'
    }

    await gate

    return `${profile} result`
  }

  return { open, turn }
}

const memberTexts = (room: Room, group: string) =>
  (room.chat.$groupChats.get()[group]?.log || []).filter(entry => entry.from.kind === 'member').map(entry => entry.text)

const promptsOf = (room: Room, profile: string) =>
  room.gateway.calls.filter(call => call.profile === profile).map(call => call.prompt)

async function settle(room: Room, group: string) {
  await drain(() => Boolean(room.chat.$groupChats.get()[group]?.running))
}

beforeEach(() => {
  runTimersInline()
})

describe('parallel first round', () => {
  it('starts members @-mentioned together at once, then lets each read the other’s reply', async () => {
    const { open, turn } = gatedFirstTurns()
    const room = await loadRoom({ turn })
    const presence = await import('./group-presence')
    const { botRosterKey } = await import('./data')

    room.rounds.sendToGroupChat('Crew', MEMBERS, '@research @builder each check your own module')
    await drain(() => room.gateway.calls.length < 2)

    // Both turns are in flight before either has answered.
    expect(room.gateway.calls.map(call => call.profile)).toEqual(['research', 'builder'])
    expect(memberTexts(room, 'Crew')).toEqual([])
    expect([...presence.$activeGroupMemberKeys.get()].sort()).toEqual(
      MEMBERS.slice(0, 2)
        .map(member => botRosterKey(member))
        .sort()
    )

    open()
    await settle(room, 'Crew')

    expect([...memberTexts(room, 'Crew')].sort()).toEqual(['builder result', 'research result'])
    // The serial round after the wave hands each member its sibling's reply.
    expect(promptsOf(room, 'research')[1]).toContain('builder result')
    expect(promptsOf(room, 'builder')[1]).toContain('research result')
    expect(promptsOf(room, 'ops')).toEqual([])
    expect(room.chat.$groupChats.get().Crew.turns).toEqual({})
  })

  it('keeps a message that names nobody one member at a time, each building on the last', async () => {
    const { open, turn } = gatedFirstTurns()
    const room = await loadRoom({ turn })

    room.rounds.sendToGroupChat('Crew', MEMBERS, 'what should we ship next?')
    await drain(() => room.gateway.calls.length < 2)

    expect(room.gateway.calls.map(call => call.profile)).toEqual(['research'])

    open()
    await settle(room, 'Crew')

    expect(memberTexts(room, 'Crew')).toEqual(['research result', 'builder result', 'ops result'])
    expect(promptsOf(room, 'builder')[0]).toContain('research result')
    expect(promptsOf(room, 'ops')[0]).toContain('builder result')
  })

  it('caps how many start at once at the room’s message cap', async () => {
    const { open, turn } = gatedFirstTurns()
    const room = await loadRoom({ turn })
    room.chat.updateGroupChat('Crew', current => ({ ...current, maxMessages: 2 }), { sync: false })

    room.rounds.sendToGroupChat('Crew', MEMBERS, '@all status, please')
    await drain(() => room.gateway.calls.length < 3)

    expect(room.gateway.calls.map(call => call.profile)).toEqual(['research', 'builder'])

    open()
    await settle(room, 'Crew')

    expect(memberTexts(room, 'Crew')).toHaveLength(2)
    expect(promptsOf(room, 'ops')).toEqual([])
  })

  it('Stop interrupts every member still working in the wave and posts none of their replies', async () => {
    const { open, turn } = gatedFirstTurns()
    const room = await loadRoom({ turn })

    const thread = room.rounds.sendToGroupChat('Crew', MEMBERS, '@research @builder dig in')
    await drain(() => room.gateway.calls.length < 2)

    await room.rounds.stopGroupThread('Crew', thread, MEMBERS)

    const interrupted = room.gateway.rpcFor('session.interrupt').map(call => call.params.session_id)

    expect(new Set(interrupted).size).toBe(2)

    open()
    await drain(() => room.gateway.refcount() > 0)

    expect(memberTexts(room, 'Crew')).toEqual([])
    expect(room.chat.$groupChats.get().Crew.turns).toEqual({})
  })
})
