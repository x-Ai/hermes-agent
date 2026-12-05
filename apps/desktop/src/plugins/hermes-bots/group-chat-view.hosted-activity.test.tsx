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

const { request } = vi.hoisted(() => ({ request: vi.fn() }))

vi.mock('@hermes/plugin-sdk', async importOriginal => {
  const sdk = await importOriginal<typeof HermesSdk>()
  const { en } = await import('@/i18n/en')

  return {
    ...sdk,
    // The chat renderer draws parts in its own test (activity-transcript.test.tsx); here, which
    // parts reach it, and where.
    ActivityTranscript: ({ parts }: { parts: { type: string }[] }) => (
      <div data-testid="activity-transcript">{parts.map(part => part.type).join(',')}</div>
    ),
    host: {
      ...sdk.host,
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

function gateway() {
  request.mockImplementation(async (_route: unknown, method: string, params: Record<string, unknown> = {}) => {
    switch (method) {
      case 'groups.capabilities':
        return { driver: true, features: ['room_identity', 'room_settings', 'member_sessions'], methods: [] }

      case 'groups.state':
        return { room: ROOM, driver_status: { working: false } }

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
            { member_id: 'alpha', profile: 'alpha', local: true, session_id: 'sid-alpha', root_id: 'sid-alpha' }
          ]
        }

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
