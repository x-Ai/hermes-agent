// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'

import { $unlistedSessionOwnerRows } from '@/store/session'
import { setSessionTitleLabeler } from '@/store/session-title-labels'
import type { SessionInfo } from '@/types/hermes'

import { tileRenameable, tileTitle } from './session-tile'

// A session whose stored title is an identity (a Bot Mode room member's
// `Group: <room> · <thread>`) reaches a tab through Inbox, Library or a
// notification. The tab reads the owner's label, and offers no Rename that
// would overwrite the title the owner resolves the session by.

const STORED = 'local-member'
const IDENTITY = 'Group: r-1 · t-1'

function hiddenRow(title = IDENTITY): SessionInfo {
  return {
    cwd: null,
    ended_at: null,
    hidden: true,
    id: STORED,
    input_tokens: 0,
    is_active: false,
    last_active: 1,
    message_count: 3,
    model: null,
    output_tokens: 0,
    parent_session_id: null,
    preview: null,
    profile: 'analyst',
    source: 'local',
    started_at: 1,
    title,
    tool_call_count: 0
  }
}

const roomLabeler = ({ profile, title }: { profile: string; title: string }) =>
  title === IDENTITY ? `Code review · ${profile}` : null

afterEach(() => {
  setSessionTitleLabeler('test-owner', null)
  $unlistedSessionOwnerRows.set([])
})

describe('a labelled session tab', () => {
  it('captions the tab with the owner label and withholds Rename', () => {
    $unlistedSessionOwnerRows.set([hiddenRow()])
    setSessionTitleLabeler('test-owner', roomLabeler)

    expect(tileTitle(STORED)).toBe('Code review · analyst')
    expect(tileRenameable(STORED)).toBe(false)
  })

  it('keeps the stored title and Rename when no owner claims it', () => {
    $unlistedSessionOwnerRows.set([hiddenRow('Plan the review')])
    setSessionTitleLabeler('test-owner', roomLabeler)

    expect(tileTitle(STORED)).toBe('Plan the review')
    expect(tileRenameable(STORED)).toBe(true)
  })

  it('falls back to the stored title once the owner withdraws its labeler', () => {
    $unlistedSessionOwnerRows.set([hiddenRow()])
    setSessionTitleLabeler('test-owner', roomLabeler)
    setSessionTitleLabeler('test-owner', null)

    expect(tileTitle(STORED)).toBe(IDENTITY)
  })
})
