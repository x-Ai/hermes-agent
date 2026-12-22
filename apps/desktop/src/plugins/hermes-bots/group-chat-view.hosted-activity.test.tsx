import type * as HermesSdk from '@hermes/plugin-sdk'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { $canonicalGroupBindings } from './canonical-group-registry'
import { _resetCanonicalRoomLiveForTests } from './canonical-room-live'
import { _resetCanonicalRoomSyncForTests } from './canonical-room-sync'
import { $botMeta } from './data'
import { $groupChats, $groupChatWorkspace } from './group-chat'
import type * as GroupChatParts from './group-chat-parts'
import { GroupChatWorkspace } from './group-chat-view'
import { translateBots } from './i18n-test-helper'
import type { RosterRow } from './types'

const { listeners, reconcile, request } = vi.hoisted(() => ({
  listeners: new Map<string, Set<(event: { payload?: unknown; type?: string }) => void>>(),
  reconcile: vi.fn(),
  request: vi.fn()
}))

vi.mock('@hermes/plugin-sdk', async importOriginal => {
  const sdk = await importOriginal<typeof HermesSdk>()
  const { en } = await import('@/i18n/en')

  return {
    ...sdk,
    // The chat renderer draws parts in its own test (activity-transcript.test.tsx); here, which
    // parts reach it, and where.
    ActivityTranscript: ({ parts, sessionId }: { parts: { type: string }[]; sessionId?: string }) => (
      <div data-session-id={sessionId} data-testid="activity-transcript">
        {parts.map(part => part.type).join(',')}
      </div>
    ),
    host: {
      ...sdk.host,
      onEvent: (type: string, listener: (event: { payload?: unknown; type?: string }) => void) => {
        const set = listeners.get(type) ?? new Set()
        set.add(listener)
        listeners.set(type, set)

        return () => {
          set.delete(listener)
        }
      },
      requestProfile: request,
      notify: vi.fn(),
      openWorkspace: vi.fn(() => () => undefined),
      request: (method: string, params?: Record<string, unknown>) => request(null, method, params),
      connections: vi.fn(async () => []),
      state: {
        ...sdk.host.state,
        connectionId: sdk.atom<string | null>('local'),
        profile: sdk.atom('default'),
        gateway: sdk.atom('open')
      }
    },
    // What the room hands the store its delegation cards read; the card's join is proven in
    // delegate.ledger-snapshot.test.tsx.
    reconcileSubagentSnapshot: reconcile,
    useI18n: () => ({ locale: 'en', t: en }),
    usePluginI18n: () => translateBots
  }
})
vi.mock('./group-chat-parts', async importOriginal => ({
  ...(await importOriginal<typeof GroupChatParts>()),
  GroupImageControls: () => null
}))

const KEY = 'canonical:local:default:r1'
const BINDING = { connectionId: 'local', profile: 'default', roomId: 'r1' }
const ROSTER: RosterRow[] = [{ name: 'alpha', connectionId: 'local', title: 'Alpha' }]

const ROOM = {
  room_id: 'r1',
  name: 'Release room',
  members: [{ member_id: 'alpha', profile: 'alpha', handle: 'alpha', display_name: 'Alpha' }]
}

const EVENTS = [
  {
    seq: 1,
    event_id: 'u1',
    kind: 'message.user',
    created_at: 100,
    payload: { text: 'Check the plan', thread_id: 't1' }
  },
  {
    seq: 2,
    event_id: 'm1',
    kind: 'message.member',
    actor: { kind: 'member', id: 'alpha' },
    created_at: 110,
    payload: { text: 'The plan holds.', thread_id: 't1', member_id: 'alpha', turn_id: 'turn-1' }
  }
]

const ROWS = [
  { role: 'user', text: '[Discussion: "Release room"] You are @alpha.\n\nCheck the plan', timestamp: 101 },
  { role: 'assistant', reasoning: 'The plan is in plan.md.', content: '', timestamp: 102 },
  { role: 'tool', name: 'read_file', context: 'read plan.md', args: { path: 'plan.md' }, timestamp: 103 },
  { role: 'assistant', content: 'The plan holds.', timestamp: 109 }
]

// A background delegation the member's session dispatched, as its profile's ledger reports it.
let DELEGATIONS: unknown[] = []

function emit(type: string, payload: unknown) {
  for (const listener of listeners.get(type) ?? []) {
    listener({ payload, type })
  }
}

let WORKING = false
let LIVE_TURN: unknown = null

function gateway() {
  request.mockImplementation(async (_route: unknown, method: string, params: Record<string, unknown> = {}) => {
    switch (method) {
      case 'groups.capabilities':
        return {
          driver: true,
          features: ['room_identity', 'room_settings', 'member_sessions', 'room_live', 'activity_watch'],
          methods: []
        }

      case 'groups.state':
        return { room: ROOM, driver_status: { working: WORKING } }

      case 'groups.log':
        return { events: EVENTS.filter(event => event.seq > Number(params.since_seq || 0)), has_more: false }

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
        return {
          room_id: 'r1',
          sessions: [
            {
              member_id: 'alpha',
              profile: 'alpha',
              local: true,
              session_id: 'sid-alpha',
              root_id: 'sid-alpha',
              delegations: DELEGATIONS
            }
          ]
        }

      case 'groups.live':
        return { room_id: 'r1', current: LIVE_TURN, watching: true }

      case 'groups.watch':
        return { room_id: 'r1', watching: params.on !== false }

      case 'session.transcript':
        return { session_id: params.session_id, rows: ROWS, next_cursor: null, reset: true }

      default:
        throw new Error(`Unexpected RPC: ${method}`)
    }
  })
}

const reads = () => request.mock.calls.filter(([, method]) => method === 'session.transcript')

// What is on screen is up to the viewport: the test scrolls replies into view itself.
const observers = new Set<Viewport>()

class Viewport {
  readonly watched = new Set<Element>()

  constructor(readonly callback: IntersectionObserverCallback) {
    observers.add(this)
  }

  observe(node: Element) {
    this.watched.add(node)
  }

  unobserve(node: Element) {
    this.watched.delete(node)
  }

  disconnect() {
    this.watched.clear()
  }
}

/** The reply markers `observer` waits to see on screen. */
const probesOf = (observer: Viewport) =>
  [...observer.watched].filter(node => node.matches('[data-slot="group-activity-probe"]'))

const waitingProbes = () => [...observers].flatMap(probesOf)

function scrollProbesIntoView() {
  for (const observer of observers) {
    const seen = probesOf(observer).map(target => ({ isIntersecting: true, target }) as IntersectionObserverEntry)

    if (seen.length) {
      observer.callback(seen, observer as unknown as IntersectionObserver)
    }
  }
}

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', Viewport)
  _resetCanonicalRoomSyncForTests()
  _resetCanonicalRoomLiveForTests()
  $canonicalGroupBindings.set({ [KEY]: BINDING })
  $groupChats.set({})
  $groupChatWorkspace.set(null)
  $botMeta.set({})
  request.mockReset()
  listeners.clear()
  DELEGATIONS = []
  WORKING = false
  LIVE_TURN = null
  reconcile.mockReset()
  Element.prototype.scrollIntoView = vi.fn()
})
afterEach(() => {
  cleanup()
  _resetCanonicalRoomSyncForTests()
  $groupChats.set({})
  localStorage.clear()
  vi.unstubAllGlobals()
})

it('draws a hosted reply’s activity above its words once the reply is on screen, after one read', async () => {
  gateway()
  render(<GroupChatWorkspace group={KEY} members={ROSTER} origin="key" />)
  const reply = await screen.findByText('The plan holds.')

  // Opened after a restart: nothing in memory, and nothing read before the reply is seen.
  expect(screen.queryByTestId('activity-transcript')).toBeNull()
  expect(reads()).toEqual([])
  expect(waitingProbes()).toHaveLength(1)

  act(scrollProbesIntoView)

  const drawn = await screen.findByTestId('activity-transcript')
  expect(drawn.textContent).toBe('reasoning,tool-call')
  expect(drawn.compareDocumentPosition(reply)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  await waitFor(() => expect(waitingProbes()).toEqual([]))
  expect(reads()).toHaveLength(1)
})

it('hands a hosted reply’s background children to the store under the member’s room session, each poll', async () => {
  const task = (index: number, status: string) => ({
    delegation_id: 'deleg_1',
    goal: `goal ${index}`,
    status,
    task_index: index
  })

  const row = (index: number, status: string, extra: Record<string, unknown> = {}) =>
    expect.objectContaining({
      delegation_id: 'deleg_1',
      goal: `goal ${index}`,
      status,
      subagent_id: `delegation:deleg_1:${index}`,
      task_index: index,
      ...extra
    })

  DELEGATIONS = [{ ...task(0, 'running'), last_tool: 'read_file' }, task(1, 'completed')]
  gateway()
  render(<GroupChatWorkspace group={KEY} members={ROSTER} origin="key" />)
  await screen.findByText('The plan holds.')
  act(scrollProbesIntoView)

  // The reply's activity runs under the session whose children its delegation cards list.
  expect((await screen.findByTestId('activity-transcript')).dataset.sessionId).toBe('sid-alpha')
  expect(reconcile).toHaveBeenCalledWith('sid-alpha', [
    row(0, 'running', { tool_name: 'read_file' }),
    row(1, 'completed')
  ])

  DELEGATIONS = [task(0, 'failed'), task(1, 'completed')]
  await waitFor(
    () => expect(reconcile).toHaveBeenLastCalledWith('sid-alpha', [row(0, 'failed'), row(1, 'completed')]),
    {
      timeout: 5000
    }
  )
})

it('keeps live thinking and tool execution visible after switching to another tab and back', async () => {
  WORKING = true
  LIVE_TURN = { member_id: 'alpha', status: 'running', task_id: 'task-2', thread_id: 't1', turn_id: 'turn-2' }
  gateway()

  const view = render(<GroupChatWorkspace group={KEY} members={ROSTER} origin="key" visible />)
  await screen.findByText('The plan holds.')

  act(() => {
    emit('room.activity', {
      kind: 'tool.started',
      member_id: 'alpha',
      payload: { name: 'read_file', tool_id: 'c1' },
      room_id: 'r1',
      seq: 1,
      session_id: 'sid-alpha',
      thread_id: 't1',
      turn_id: 'turn-2'
    })
  })

  expect((await screen.findByTestId('activity-transcript')).textContent).toBe('tool-call')

  // Switch away to another tab (pane stays mounted with visible=false) and receive another step.
  view.rerender(<GroupChatWorkspace group={KEY} members={ROSTER} origin="key" visible={false} />)
  act(() => {
    emit('room.activity', {
      kind: 'reasoning.available',
      member_id: 'alpha',
      payload: { text: 'Checking tests' },
      room_id: 'r1',
      seq: 2,
      session_id: 'sid-alpha',
      thread_id: 't1',
      turn_id: 'turn-2'
    })
  })

  // Switch back to the group chat tab: both earlier and hidden-window activity remain shown.
  view.rerender(<GroupChatWorkspace group={KEY} members={ROSTER} origin="key" visible />)
  await waitFor(() => {
    expect(screen.getByTestId('activity-transcript').textContent).toBe('tool-call,reasoning')
  })
})
