import { beforeEach, describe, expect, it, vi } from 'vitest'

import type * as groupChat from './group-chat'
import type * as groupChatView from './group-chat-view'
import type * as groupNeedsYou from './group-needs-you'
import type * as groupRounds from './group-rounds'
import { createGroupGateway, drain, runTimersInline, scriptedStorage } from './group-test-utils'
import type { GatewayOptions, ScriptedGateway } from './group-test-utils'
import type { GroupMember } from './types'

// Whether a Desktop room waits on the user once its drive rests. Members mention @user both to ask and
// to hand a finished result over, so the room asks a stateless judge (`llm.oneshot`) about the user's
// request and the replies from the mention on. These contracts drive the real engine with a scripted
// judge: what it is shown, when it is asked, and when its verdict may land.

const { host } = vi.hoisted(() => ({ host: {} as Record<string, unknown> }))

vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

interface Room {
  chat: typeof groupChat
  gateway: ScriptedGateway
  needsYou: typeof groupNeedsYou
  rounds: typeof groupRounds
  view: typeof groupChatView
}

async function loadRoom(options: GatewayOptions = {}): Promise<Room> {
  vi.resetModules()
  const gateway = createGroupGateway(options)

  for (const key of Object.keys(host)) {
    delete host[key]
  }

  Object.assign(host, gateway.host)

  const [chat, needsYou, rounds, view, shared] = await Promise.all([
    import('./group-chat'),
    import('./group-needs-you'),
    import('./group-rounds'),
    import('./group-chat-view'),
    import('./shared')
  ])

  shared.setPluginCtx(scriptedStorage(gateway.storage))

  return { chat, gateway, needsYou, rounds, view }
}

const MEMBERS: GroupMember[] = [
  { name: 'research', title: '' },
  { name: 'builder', title: '' }
]

/** Let a few macrotasks pass: the judge's request resolves on its own schedule after the drive. */
async function flush() {
  for (let i = 0; i < 5; i++) {
    await new Promise(resolve => setImmediate(resolve))
  }
}

/** Run the room's drive to completion, then let its needs-you check land. */
async function rest(room: Room, group: string) {
  await drain(() => Boolean(room.chat.$groupChats.get()[group]?.running))
  await flush()
}

const waiting = (room: Room, group: string) => Boolean(room.chat.$groupNeedsYou.get()[group])
const judgeInputs = (room: Room) => room.gateway.rpcFor('llm.oneshot').map(call => String(call.params.input))

/** A judge whose verdict the test releases by hand. */
function heldJudge() {
  const verdicts: Array<(text: string) => void> = []

  return {
    oneshot: () => new Promise<string>(resolve => verdicts.push(resolve)),
    release: (text: string) => verdicts.shift()?.(text)
  }
}

/** research asks @user a question, builder replies after it; the judge finds the question open
 *  unless the reply it is shown answers it. */
async function askedThenReplied(builderReply: string) {
  let asked = false

  const room = await loadRoom({
    oneshot: ({ input }) => (String(input).includes('using it') ? 'no' : 'yes'),
    turn: ({ profile, prompt }) => {
      if (profile === 'research' && !asked) {
        asked = true

        return 'Two rollout plans fit — @user blue-green or rolling?'
      }

      return profile === 'builder' && prompt.includes('rolling?') ? builderReply : '(pass)'
    }
  })

  room.rounds.sendToGroupChat('Plan', MEMBERS, 'pick a rollout plan')
  await rest(room, 'Plan')

  return room
}

beforeEach(() => {
  runTimersInline()
})

describe('a room at rest', () => {
  it('is not waiting when a member hands a finished result to @user and the judge says so', async () => {
    const room = await loadRoom({
      oneshot: () => 'no',
      turn: ({ profile }) =>
        profile === 'research'
          ? '@user Merged into master and pushed ee78c709. Deploy the new image when you are ready.'
          : '(pass)'
    })

    room.rounds.sendToGroupChat('Fix', MEMBERS, 'merge it into master and push')
    await rest(room, 'Fix')

    expect(waiting(room, 'Fix')).toBe(false)
    expect(judgeInputs(room)).toHaveLength(1)
    expect(judgeInputs(room)[0]).toContain('merge it into master and push')
    expect(judgeInputs(room)[0]).toContain('pushed ee78c709')
  })

  it('waits once its drive ends, not while the drive runs, and stops waiting on the next send', async () => {
    const seenMidDrive: boolean[] = []
    let room: Room | undefined
    let asked = false

    room = await loadRoom({
      oneshot: () => 'yes',
      turn: ({ profile }) => {
        if (profile === 'builder' && room) {
          seenMidDrive.push(waiting(room, 'Fix'))
        }

        if (profile === 'research' && !asked) {
          asked = true

          return 'Blocked on billing access — @user which account should I use?'
        }

        return '(pass)'
      }
    })

    room.rounds.sendToGroupChat('Fix', MEMBERS, 'sort out the invoices')
    await rest(room, 'Fix')

    expect(seenMidDrive[0]).toBe(false)
    expect(waiting(room, 'Fix')).toBe(true)

    room.rounds.sendToGroupChat('Fix', MEMBERS, 'use the ops account')

    expect(waiting(room, 'Fix')).toBe(false)
    await rest(room, 'Fix')
  })

  it('shows the judge the @user question with the replies after it, so an aside keeps the room waiting', async () => {
    const room = await askedThenReplied('Preparing both plans meanwhile.')

    expect(judgeInputs(room)[0]).toContain('blue-green or rolling?')
    expect(judgeInputs(room)[0]).toContain('Preparing both plans meanwhile.')
    expect(waiting(room, 'Plan')).toBe(true)
  })

  it('is not waiting once a teammate answered the @user question', async () => {
    const room = await askedThenReplied('Policy says rolling; using it.')

    expect(waiting(room, 'Plan')).toBe(false)
  })

  it('asks no judge and waits on nothing when no member mentioned @user since the user last wrote', async () => {
    let round = 0

    const room = await loadRoom({
      oneshot: () => 'yes',
      turn: ({ profile }) => {
        if (profile !== 'research') {
          return '(pass)'
        }

        round += 1

        return round === 1 ? '@user which account should I use?' : 'Done with the ops account: invoices reconciled.'
      }
    })

    room.rounds.sendToGroupChat('Fix', MEMBERS.slice(0, 1), 'sort out the invoices')
    await rest(room, 'Fix')
    room.rounds.sendToGroupChat('Fix', MEMBERS.slice(0, 1), 'use the ops account')
    await rest(room, 'Fix')

    expect(judgeInputs(room)).toHaveLength(1)
    expect(waiting(room, 'Fix')).toBe(false)
  })

  it('falls back to the mention in the latest member message when the judge fails', async () => {
    const room = await loadRoom({
      oneshot: () => {
        throw new Error('no auxiliary model configured')
      },
      turn: ({ profile }) => (profile === 'research' ? '@user which account should I use?' : '(pass)')
    })

    room.rounds.sendToGroupChat('Fix', MEMBERS.slice(0, 1), 'sort out the invoices')
    await rest(room, 'Fix')

    expect(waiting(room, 'Fix')).toBe(true)
  })
})

describe('a verdict in flight', () => {
  it('is dropped when the user sends again before it lands', async () => {
    const judge = heldJudge()
    let asked = false

    const room = await loadRoom({
      oneshot: judge.oneshot,
      turn: ({ profile }) => {
        if (profile === 'research' && !asked) {
          asked = true

          return '@user which account should I use?'
        }

        return '(pass)'
      }
    })

    room.rounds.sendToGroupChat('Fix', MEMBERS.slice(0, 1), 'sort out the invoices')
    await rest(room, 'Fix')
    room.rounds.sendToGroupChat('Fix', MEMBERS.slice(0, 1), 'use the ops account')
    await rest(room, 'Fix')
    judge.release('yes')
    await flush()

    expect(waiting(room, 'Fix')).toBe(false)
  })

  it('is dropped when the user opens the room first, and that resting point is never judged again', async () => {
    const judge = heldJudge()

    const room = await loadRoom({
      oneshot: judge.oneshot,
      turn: ({ profile }) => (profile === 'research' ? '@user which account should I use?' : '(pass)')
    })

    room.rounds.sendToGroupChat('Fix', MEMBERS.slice(0, 1), 'sort out the invoices')
    await rest(room, 'Fix')
    room.view.openGroupChat('Fix', 'name')
    judge.release('yes')
    await flush()

    expect(waiting(room, 'Fix')).toBe(false)

    // A stranded-reply harvest that ends with nothing new settles the same point again.
    await room.needsYou.settleGroupNeedsYou('Fix')

    expect(room.gateway.rpcFor('llm.oneshot')).toHaveLength(1)
    expect(waiting(room, 'Fix')).toBe(false)
  })
})
