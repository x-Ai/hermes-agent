import type { ChatMessagePart } from '@hermes/plugin-sdk'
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

// The shared mock carries the chat's real row hydration (`activityPartsFromRows`).
vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock } = await import('./group-test-utils')

  return pluginSdkMock(host)
})

import { declaredGroupMethod } from './canonical-group-contract-test-utils'
import { _resetCanonicalRoomLiveForTests, handleRoomActivity } from './canonical-room-live'
import {
  _resetCanonicalRoomSyncForTests,
  requestCanonicalReplyActivity,
  syncCanonicalRoom
} from './canonical-room-sync'
import { $groupChats } from './group-chat'
import { readGroupTurnTrace } from './group-trace'

const BINDING = { connectionId: 'local', profile: 'default', roomId: 'r1' }
const KEY = 'canonical:local:default:r1'
const FEATURES = ['room_identity', 'room_settings', 'member_sessions', 'room_live', 'activity_watch']

const ROOM = {
  room_id: 'r1',
  name: 'Release room',
  members: [
    { member_id: 'alpha', profile: 'alpha', handle: 'alpha', display_name: 'Alpha' },
    { member_id: 'beta', profile: 'beta', handle: 'beta' }
  ]
}

const SESSIONS = [
  { member_id: 'alpha', profile: 'alpha', local: true, session_id: 'sid-alpha', root_id: 'sid-alpha' },
  { member_id: 'beta', profile: 'beta', local: true, session_id: null, root_id: null }
]

type Row = Record<string, unknown>

const userMessage = (seq: number, id: string, at: number, text: string): Row => ({
  seq,
  event_id: id,
  kind: 'message.user',
  created_at: at,
  payload: { text, thread_id: 't1' }
})

const alphaReply = (seq: number, id: string, at: number, turn: string, text = 'Done.'): Row => ({
  seq,
  event_id: id,
  kind: 'message.member',
  created_at: at,
  payload: { text, thread_id: 't1', member_id: 'alpha', turn_id: turn }
})

/** How the room's driver opens each turn in a member's session (gateway/hosted_room_discussion.py). */
const prompt = (at: number, text: string): Row => ({
  role: 'user',
  text: `[Discussion: "Release room"] You are @alpha, one participant with @beta and the user.\n\n${text}`,
  timestamp: at
})

// Two of Alpha's replies with the same words: only the time tells their turns apart.
const EVENTS = [
  userMessage(1, 'u1', 100, 'Check the plan'),
  alphaReply(2, 'm1', 110, 'turn-1'),
  userMessage(3, 'u2', 200, 'And the notes?'),
  alphaReply(4, 'm2', 210, 'turn-2')
]

const TURN_1 = [
  prompt(101, 'Check the plan'),
  { role: 'assistant', reasoning: 'The plan is in plan.md.', content: '', timestamp: 102 },
  { role: 'tool', name: 'read_file', context: 'read plan.md', args: { path: 'plan.md' }, timestamp: 103 },
  { role: 'assistant', content: 'Done.', timestamp: 109 }
]

const TURN_2 = [
  prompt(201, 'And the notes?'),
  { role: 'assistant', reasoning: 'Search the notes first.', content: '', timestamp: 202 },
  { role: 'tool', name: 'search_files', context: 'search notes', args: { pattern: 'notes' }, timestamp: 203 },
  { role: 'assistant', content: 'Done.', timestamp: 209 }
]

const TURN_1_ACTIVITY = ['reasoning:The plan is in plan.md.', 'tool:read_file']
const TURN_2_ACTIVITY = ['reasoning:Search the notes first.', 'tool:search_files']

interface Page {
  next_cursor: null | string
  rows: Row[]
}

interface Script {
  events?: Row[]
  features?: string[]
  sessions?: Row[]
  /** One `session.transcript` page by cursor ('' for the newest); throw to refuse. */
  page?: (cursor: string) => Page
}

/** The room's gateway; returns the `session.transcript` reads it answered. */
function gateway({
  events = EVENTS,
  features = FEATURES,
  sessions = SESSIONS,
  page = () => ({ rows: [...TURN_1, ...TURN_2], next_cursor: null })
}: Script = {}) {
  const reads: Array<{ params: Record<string, unknown>; route: unknown }> = []

  host.requestProfile.mockImplementation(async (route: unknown, method: string, params: Record<string, unknown>) => {
    switch (method) {
      case 'groups.capabilities':
        return { driver: true, features, methods: [] }

      case 'groups.state':
        return { room: ROOM, driver_status: { working: false } }

      case 'groups.log':
        return { events: events.filter(event => Number(event.seq) > Number(params.since_seq || 0)), has_more: false }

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
        return { room_id: 'r1', sessions }

      case 'groups.live':
        return { current: null, watching: false }
      case 'session.transcript': {
        reads.push({ params, route })
        const cursor = typeof params.cursor === 'string' ? params.cursor : ''

        // A latest-order read without a cursor starts over (gateway/session_stored_reads.py).
        return { session_id: params.session_id, ...page(cursor), reset: !cursor }
      }

      default:
        throw new Error(`unexpected ${method}`)
    }
  })

  return reads
}

const shape = (parts: readonly ChatMessagePart[]) =>
  parts.map(part =>
    part.type === 'tool-call' ? `tool:${part.toolName}` : `${part.type}:${'text' in part ? part.text : ''}`
  )

/** What the reply `entryId` draws above its words. */
function activity(entryId: string): string[] {
  const entry = $groupChats.get()[KEY]?.log.find(item => item.id === entryId)
  const trace = readGroupTurnTrace(entry?.trace, entryId)

  return trace ? shape(trace.parts) : []
}

/** Let a read that was asked for run to its end. */
const settled = () => new Promise(resolve => setTimeout(resolve, 0))

beforeEach(() => {
  host.state = { connectionId: atom('local'), gateway: atom('open'), profile: atom('default') }
  _resetCanonicalRoomSyncForTests()
  _resetCanonicalRoomLiveForTests()
  $groupChats.set({})
  host.requestProfile.mockReset()
})

afterEach(() => {
  _resetCanonicalRoomSyncForTests()
  _resetCanonicalRoomLiveForTests()
})

describe("a hosted reply's activity after a restart", () => {
  it("draws each reply's own turn, telling same-worded replies apart by time, from one read", async () => {
    const reads = gateway()
    await syncCanonicalRoom(KEY, BINDING)
    expect(activity('m2')).toEqual([])

    requestCanonicalReplyActivity(KEY, 'm2')

    await vi.waitFor(() => expect(activity('m2')).toEqual(TURN_2_ACTIVITY))
    // The same read rebuilt Alpha's earlier reply, which asks nothing more when it comes on screen.
    expect(activity('m1')).toEqual(TURN_1_ACTIVITY)
    requestCanonicalReplyActivity(KEY, 'm1')
    await settled()
    expect(reads).toHaveLength(1)
  })

  it("reads the member's own session on the room's connection, sending only declared keys", async () => {
    const reads = gateway()
    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm2')
    await vi.waitFor(() => expect(reads).toHaveLength(1))

    const [{ params, route }] = reads
    expect(route).toEqual({ connectionId: 'local', mode: 'local', profile: 'alpha', targetProfile: 'alpha' })
    expect(params).toMatchObject({ order: 'latest', profile: 'alpha', session_id: 'sid-alpha' })

    const declared = declaredGroupMethod('session.transcript')!.params
    const sent = Object.keys(params).filter(key => params[key] !== undefined)
    expect(sent.filter(key => !declared.fields.includes(key))).toEqual([])
    expect(declared.required.filter(key => !sent.includes(key))).toEqual([])
  })

  it("pages back only until the oldest waiting reply's turn is in hand", async () => {
    const pages: Record<string, Page> = {
      '': { rows: TURN_2, next_cursor: 'older' },
      older: { rows: TURN_1, next_cursor: 'oldest' },
      oldest: { rows: [prompt(50, 'Hello'), { role: 'assistant', content: 'Hi.', timestamp: 51 }], next_cursor: null }
    }

    const reads = gateway({ page: cursor => pages[cursor] })
    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm2')

    await vi.waitFor(() => expect(activity('m1')).toEqual(TURN_1_ACTIVITY))
    expect(activity('m2')).toEqual(TURN_2_ACTIVITY)
    expect(reads.map(({ params }) => params.cursor)).toEqual([undefined, 'older'])
  })

  it("gives a reply no activity, never an older turn's, when its own turn is not in the session", async () => {
    gateway({ page: () => ({ rows: TURN_1, next_cursor: null }) })
    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm2')

    await vi.waitFor(() => expect(activity('m1')).toEqual(TURN_1_ACTIVITY))
    expect(activity('m2')).toEqual([])
  })

  it('keeps a steer note inside its turn and leaves out the turn the member started after the reply', async () => {
    const events = [...EVENTS, userMessage(5, 'u3', 300, 'Ship it'), alphaReply(6, 'm3', 310, 'turn-3', 'Shipped.')]

    const rows = [
      ...TURN_1,
      ...TURN_2,
      prompt(301, 'Ship it'),
      { role: 'tool', name: 'terminal', context: 'deploy', args: { command: 'deploy' }, timestamp: 302 },
      // Plumbing, not a new turn: the turn goes on after it.
      { role: 'user', display_kind: 'steer', text: 'Use the staging target.', timestamp: 303 },
      { role: 'assistant', reasoning: 'Switch to staging.', content: '', timestamp: 304 },
      { role: 'assistant', content: 'Shipped.', timestamp: 309 },
      // Written after the reply landed: a turn the room has not posted yet.
      prompt(320, 'Later'),
      { role: 'tool', name: 'read_file', context: 'later', timestamp: 321 }
    ]

    gateway({ events, page: () => ({ rows, next_cursor: null }) })
    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm3')

    await vi.waitFor(() => expect(activity('m3')).toEqual(['tool:terminal', 'reasoning:Switch to staging.']))
    expect(activity('m2')).toEqual(TURN_2_ACTIVITY)
  })

  it('never reads for a turn this window heard end live', async () => {
    const reads = gateway()
    await syncCanonicalRoom(KEY, BINDING)

    // A plain answer heard live: its turn ended with no activity, so it has none to rebuild.
    handleRoomActivity(KEY, $groupChats.get()[KEY].members!, {
      kind: 'turn.complete',
      member_id: 'alpha',
      room_id: 'r1',
      session_id: 'sid-alpha',
      turn_id: 'turn-2'
    })
    requestCanonicalReplyActivity(KEY, 'm2')
    await settled()

    expect(reads).toEqual([])
    expect(activity('m2')).toEqual([])
  })

  it("reads a member's session once however often its replies ask, and once more for a reply that lands unheard", async () => {
    const events = [...EVENTS]
    // m1 is a plain answer: nothing to draw, and nothing to read again for.
    const rows = [prompt(101, 'Check the plan'), { role: 'assistant', content: 'Done.', timestamp: 109 }, ...TURN_2]
    const reads = gateway({ events, page: () => ({ rows, next_cursor: null }) })
    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm1')
    requestCanonicalReplyActivity(KEY, 'm2')
    requestCanonicalReplyActivity(KEY, 'm2')
    await vi.waitFor(() => expect(activity('m2')).toEqual(TURN_2_ACTIVITY))
    requestCanonicalReplyActivity(KEY, 'm1')
    requestCanonicalReplyActivity(KEY, 'm2')
    await settled()

    expect(reads).toHaveLength(1)
    expect(activity('m1')).toEqual([])

    // A reply that landed while the room was closed, so this window heard none of it.
    events.push(userMessage(5, 'u3', 300, 'Ship it'), alphaReply(6, 'm3', 310, 'turn-3', 'Shipped.'))
    rows.push(
      prompt(301, 'Ship it'),
      { role: 'tool', name: 'terminal', context: 'deploy', args: { command: 'deploy' }, timestamp: 302 },
      { role: 'assistant', content: 'Shipped.', timestamp: 309 }
    )
    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm3')

    await vi.waitFor(() => expect(activity('m3')).toEqual(['tool:terminal']))
    expect(reads).toHaveLength(2)
    expect(activity('m2')).toEqual(TURN_2_ACTIVITY)
  })

  it('reads nothing on a gateway without groups.member_sessions: the reply shows no activity, as before', async () => {
    const reads = gateway({ features: FEATURES.filter(feature => feature !== 'member_sessions') })
    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm2')
    await settled()

    expect(reads).toEqual([])
    expect(activity('m2')).toEqual([])
  })

  it('never reads for a member that runs on another gateway', async () => {
    const reads = gateway({
      sessions: [{ member_id: 'alpha', profile: 'alpha', local: false, session_id: null, root_id: null }]
    })

    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm2')
    await settled()

    expect(reads).toEqual([])
    expect(activity('m2')).toEqual([])
  })

  it('leaves the reply without activity when the gateway refuses the read, and does not ask again', async () => {
    const reads = gateway({
      page: () => {
        throw new Error('Unknown method: session.transcript')
      }
    })

    await syncCanonicalRoom(KEY, BINDING)

    requestCanonicalReplyActivity(KEY, 'm2')
    await settled()
    requestCanonicalReplyActivity(KEY, 'm2')
    await settled()

    expect(reads).toHaveLength(1)
    expect(activity('m2')).toEqual([])
  })
})
