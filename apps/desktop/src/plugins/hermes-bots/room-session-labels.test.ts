// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'

import { sessionTitle } from '@/lib/chat-runtime'
import { sessionTitleLabel } from '@/store/session-title-labels'
import type { SessionInfo } from '@/types/hermes'

import { $botMeta, $lastRoster } from './data'
import { $groupChats, type GroupChatRoom } from './group-chat'
import { startRoomSessionLabels } from './room-session-labels'
import type { RosterRow } from './types'

// A room member's hidden session is titled by the room's ids. A tab that opens
// one must read as the room and the bot, while the stored title stays the
// identity the room resumes by.

function room(fields: Partial<GroupChatRoom>): GroupChatRoom {
  return { log: [], watermarks: {}, ...fields }
}

function memberRow(title: string, profile = 'analyst'): SessionInfo {
  return {
    cwd: null,
    ended_at: null,
    hidden: true,
    id: 'local-member',
    input_tokens: 0,
    is_active: false,
    last_active: 1,
    message_count: 3,
    model: null,
    output_tokens: 0,
    parent_session_id: null,
    preview: null,
    profile,
    source: 'local',
    started_at: 1,
    title,
    tool_call_count: 0
  }
}

const ANALYST = { name: 'analyst', display_name: 'Analyst' } as RosterRow

let stop = () => {}

afterEach(() => {
  stop()
  $groupChats.set({})
  $lastRoster.set([])
  $botMeta.set({})
})

describe('room member session captions', () => {
  it('names a threaded member session by its room and bot, keeping the stored title', () => {
    $groupChats.set({ 代码审查: room({ members: [ANALYST], roomId: 'rmxg6egpf-f1zh2' }) })
    stop = startRoomSessionLabels()
    const row = memberRow('Group: rmxg6egpf-f1zh2 · tmxg6lwpw-kvjsk')

    expect(sessionTitle(row)).toBe('代码审查 · Analyst')
    expect(row.title).toBe('Group: rmxg6egpf-f1zh2 · tmxg6lwpw-kvjsk')
  })

  it('names a hosted room session by its display name, not its canonical key', () => {
    $groupChats.set({
      'canonical:abc': room({
        canonical: { connectionId: 'local', profile: 'default', roomId: 'r-hosted' },
        displayName: 'Release train',
        members: [ANALYST]
      })
    })
    stop = startRoomSessionLabels()

    expect(sessionTitle(memberRow('Group: r-hosted'))).toBe('Release train · Analyst')
    expect(sessionTitle(memberRow('Group: r-hosted #2'))).toBe('Release train · Analyst')
  })

  it('falls back to the profile for a member the room no longer seats', () => {
    $groupChats.set({ Ops: room({ roomId: 'r-ops' }) })
    stop = startRoomSessionLabels()

    expect(sessionTitle(memberRow('Group: r-ops · t1', 'critic'))).toBe('Ops · critic')
  })

  it('leaves titles no known room owns, and a lookalike key, untouched', () => {
    $groupChats.set({ Ops: room({ members: [ANALYST], roomId: 'r-ops' }) })
    stop = startRoomSessionLabels()

    expect(sessionTitle(memberRow('Group: r-gone · t1'))).toBe('Group: r-gone · t1')
    expect(sessionTitle(memberRow('Group: r-opsx · t1'))).toBe('Group: r-opsx · t1')
    expect(sessionTitle(memberRow('Plan the Ops review'))).toBe('Plan the Ops review')
  })

  it('follows a room rename and withdraws its labels on stop', () => {
    $groupChats.set({
      'canonical:abc': room({
        canonical: { connectionId: 'local', profile: 'default', roomId: 'r-1' },
        displayName: 'Old'
      })
    })
    stop = startRoomSessionLabels()
    const row = memberRow('Group: r-1')

    $groupChats.set({
      'canonical:abc': room({
        canonical: { connectionId: 'local', profile: 'default', roomId: 'r-1' },
        displayName: 'New'
      })
    })
    expect(sessionTitle(row)).toBe('New · analyst')

    stop()
    stop = () => {}
    expect(sessionTitleLabel(row)).toBeNull()
    expect(sessionTitle(row)).toBe('Group: r-1')
  })
})
