import { useStore } from '@nanostores/react'
import { act, cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { GroupTurnTrace } from './group-trace'
import type { GroupLiveTrace } from './group-trace-live'
import { translateBots } from './i18n-test-helper'
import type { GroupMember } from './types'

// The room hands a member's activity to the chat's own renderer. The shared mock's
// `ActivityTranscript` records what it was handed (id, running, part types); the renderer itself
// is proven against the chat in activity-transcript.test.tsx.
vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock, createGroupGateway } = await import('./group-test-utils')
  const { en } = await import('@/i18n/en')

  return {
    ...(await pluginSdkMock(createGroupGateway().host)),
    useI18n: () => ({ locale: 'en', t: en }),
    usePluginI18n: () => translateBots,
    useValue: useStore
  }
})

const { watchGroupMemberSubagents } = vi.hoisted(() => ({ watchGroupMemberSubagents: vi.fn(() => () => undefined) }))

vi.mock('./group-member-subagents', () => ({ watchGroupMemberSubagents }))

afterEach(async () => {
  cleanup()
  watchGroupMemberSubagents.mockClear()
  const { $groupLiveTraces } = await import('./group-trace-live')

  $groupLiveTraces.set({})
})

const TRACE: GroupTurnTrace = {
  dropped: 2,
  id: 'group-activity:turn-1',
  parts: [
    { text: 'weighing the options', type: 'reasoning' },
    { args: { path: 'src/app.ts' }, toolCallId: 'c1', toolName: 'read_file', type: 'tool-call' }
  ]
}

describe('GroupTurnActivity', () => {
  it('draws a reply’s activity through the chat renderer under the trace’s own id', async () => {
    const { GroupTurnActivity } = await import('./group-trace-view')

    render(<GroupTurnActivity entryKey="entry-7" trace={TRACE} />)

    const transcript = screen.getByTestId('activity-transcript')

    expect(transcript.dataset.activityId).toBe('group-activity:turn-1')
    expect(transcript.dataset.running).toBeUndefined()
    // The room reads as its replies: a reply's activity folds under its summary line.
    expect(transcript.dataset.collapsible).toBe('true')
    expect(transcript.textContent).toBe('reasoning,tool-call')
    // Steps cut to fit the budget are disclosed, not hidden silently.
    expect(screen.getByText('2 earlier steps hidden')).toBeTruthy()
  })

  it('draws a trace stored before traces were chat parts, named by its entry', async () => {
    const { GroupTurnActivity } = await import('./group-trace-view')

    render(
      <GroupTurnActivity
        entryKey="entry-8"
        trace={{
          steps: [
            { kind: 'reasoning', text: 'old' },
            { kind: 'tool', name: 'terminal', context: 'ls' }
          ]
        }}
      />
    )

    const transcript = screen.getByTestId('activity-transcript')

    expect(transcript.dataset.activityId).toBe('group-activity:entry-8')
    expect(transcript.textContent).toBe('reasoning,tool-call')
    expect(screen.queryByText(/earlier step/)).toBeNull()
  })

  it('draws nothing for a reply without activity', async () => {
    const { GroupTurnActivity } = await import('./group-trace-view')

    expect(render(<GroupTurnActivity entryKey="a" />).container.firstChild).toBeNull()
    expect(render(<GroupTurnActivity entryKey="b" trace={{ id: 'x', parts: [] }} />).container.firstChild).toBeNull()
  })
})

describe('GroupReplyActivity', () => {
  // A background delegate_task answers at once; its children outlive the turn and report on the
  // member's session, whose subagent store the reply's delegation card reads.
  const DISPATCH: GroupTurnTrace = {
    id: 'group-activity:turn-2',
    parts: [
      {
        args: { tasks: [{ goal: 'audit' }] },
        result: '{"status": "dispatched", "mode": "background", "count": 1, "delegation_id": "deleg_1"}',
        toolCallId: 'd1',
        toolName: 'delegate_task',
        type: 'tool-call'
      }
    ]
  }

  const MEMBER: GroupMember = { name: 'arbiter', title: '' }

  // Every reply is on screen the moment it is observed.
  beforeEach(() => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        constructor(readonly callback: IntersectionObserverCallback) {}

        observe(target: Element) {
          this.callback([{ isIntersecting: true, target } as IntersectionObserverEntry], this as never)
        }

        unobserve() {}
      }
    )
  })

  async function renderReply(
    props: { hosted?: boolean; member?: GroupMember | null; sessionId?: string; thread?: string; trace?: unknown } = {}
  ) {
    const { GroupReplyActivity } = await import('./group-reply-activity')

    render(
      <GroupReplyActivity
        entryKey="entry-9"
        group="Room"
        hosted={false}
        member={MEMBER}
        remote={false}
        thread="t1"
        trace={DISPATCH}
        {...props}
      />
    )

    return () => screen.getByTestId('activity-transcript').dataset.sessionId
  }

  afterEach(async () => {
    ;(await import('./group-context-usage'))._resetGroupContextUsageForTests()
  })

  it('reads a Desktop room reply’s children from the member’s session for its thread, once this window holds it', async () => {
    const { noteGroupSessionRuntime } = await import('./group-context-usage')
    const session = await renderReply()

    // No session for the thread in this window yet: nothing to list children from.
    expect(session()).toBeUndefined()

    act(() => noteGroupSessionRuntime('Room', 't1', MEMBER, 'rt-arbiter-t1'))
    expect(session()).toBe('rt-arbiter-t1')

    // Another thread's session is another conversation, with its own children.
    act(() => noteGroupSessionRuntime('Room', 't2', MEMBER, 'rt-arbiter-t2'))
    expect(session()).toBe('rt-arbiter-t1')
  })

  it('watches the member’s children once a reply that dispatched them in the background is on screen', async () => {
    await renderReply()
    expect(watchGroupMemberSubagents).toHaveBeenCalledWith('Room', 't1', MEMBER)

    // Nothing outlives a reply without a background dispatch, and a hosted room reads its ledger.
    cleanup()
    watchGroupMemberSubagents.mockClear()
    await renderReply({ trace: TRACE })
    cleanup()
    await renderReply({ hosted: true })
    expect(watchGroupMemberSubagents).not.toHaveBeenCalled()
  })

  it('keeps a hosted member’s room session over any runtime this window holds', async () => {
    const { noteGroupSessionRuntime } = await import('./group-context-usage')

    noteGroupSessionRuntime('Room', 't1', MEMBER, 'rt-arbiter-t1')

    expect((await renderReply({ sessionId: 'sid-hosted' }))()).toBe('sid-hosted')
  })
})

const HELPER: GroupMember = { name: 'helper', title: '' }
const SCOUT: GroupMember = { name: 'scout', title: '' }

const live = (member: GroupMember, startedAt: number, group = 'Room'): GroupLiveTrace => ({
  group,
  id: `group-activity:${member.name}`,
  memberKey: member.name,
  parts: [{ args: { command: 'go test' }, toolCallId: `${member.name}-1`, toolName: 'terminal', type: 'tool-call' }],
  sessionId: `rt-${member.name}`,
  startedAt,
  thread: 't1'
})

async function renderWorkingLine(
  room: { running?: boolean; turn?: GroupMember | null; turns?: Record<string, GroupMember> },
  waiting = false
) {
  const { GroupWorkingLine } = await import('./group-working-line')

  return render(
    <GroupWorkingLine
      activity={[]}
      allMeta={{}}
      avatar={member => <span data-avatar={member.name} />}
      group="Room"
      members={[HELPER, SCOUT]}
      room={room}
      waiting={waiting}
    />
  )
}

describe('GroupWorkingLine', () => {
  it('gives each working member its own typing row with its live activity, oldest turn first', async () => {
    const { $groupLiveTraces } = await import('./group-trace-live')

    $groupLiveTraces.set({
      'Room::helper': live(HELPER, 20),
      'Room::scout': live(SCOUT, 10),
      'Other::helper': live(HELPER, 5, 'Other')
    })

    const { container } = await renderWorkingLine({ running: true, turn: HELPER })
    const rows = [...container.querySelectorAll('[data-room-typing]')] as HTMLElement[]

    expect(rows.map(row => row.querySelector('[data-avatar]')?.getAttribute('data-avatar'))).toEqual([
      'scout',
      'helper'
    ])
    expect(rows.map(row => within(row).getByTestId('activity-transcript').dataset.activityId)).toEqual([
      'group-activity:scout',
      'group-activity:helper'
    ])
    expect(rows.every(row => within(row).getByTestId('activity-transcript').dataset.running === 'true')).toBe(true)
    expect(rows.every(row => within(row).getByTestId('activity-transcript').dataset.collapsible === 'true')).toBe(true)
  })

  it('settles a member’s activity while it writes its reply', async () => {
    const { $groupLiveTraces } = await import('./group-trace-live')

    $groupLiveTraces.set({ 'Room::helper': { ...live(HELPER, 10), replying: true } })

    await renderWorkingLine({ running: true, turn: HELPER })

    expect(screen.getByTestId('activity-transcript').dataset.running).toBeUndefined()
  })

  it('keeps the plain typing row for the member on turn until its activity arrives', async () => {
    const { $groupLiveTraces } = await import('./group-trace-live')

    $groupLiveTraces.set({ 'Room::scout': live(SCOUT, 10) })

    const { container } = await renderWorkingLine({ running: true, turn: HELPER })
    const rows = [...container.querySelectorAll('[data-room-typing]')] as HTMLElement[]

    expect(rows).toHaveLength(2)
    expect(rows[1].querySelector('[data-avatar]')?.getAttribute('data-avatar')).toBe('helper')
    expect(within(rows[1]).queryByTestId('activity-transcript')).toBeNull()
  })

  it('gives every member on turn its own typing row while several work at once', async () => {
    const { $groupLiveTraces } = await import('./group-trace-live')

    $groupLiveTraces.set({})

    const { container } = await renderWorkingLine({
      running: true,
      turn: SCOUT,
      turns: { helper: HELPER, scout: SCOUT }
    })

    const rows = [...container.querySelectorAll('[data-room-typing]')] as HTMLElement[]

    expect(rows.map(row => row.querySelector('[data-avatar]')?.getAttribute('data-avatar'))).toEqual([
      'helper',
      'scout'
    ])
    expect(screen.queryByText(translateBots('group.roomWorking'))).toBeNull()
  })

  it('keeps the waiting line beside the live activity while a member waits on the user', async () => {
    const { $groupLiveTraces } = await import('./group-trace-live')

    $groupLiveTraces.set({ 'Room::helper': live(HELPER, 10) })

    await renderWorkingLine({ running: true, turn: HELPER }, true)

    expect(screen.getByTestId('activity-transcript')).toBeTruthy()
    expect(screen.getByText(translateBots('group.waitingForAnswer'))).toBeTruthy()
  })

  it('shows nothing once the room is idle', async () => {
    const { $groupLiveTraces } = await import('./group-trace-live')

    $groupLiveTraces.set({ 'Room::helper': live(HELPER, 10) })

    expect((await renderWorkingLine({ running: false, turn: null })).container.firstChild).toBeNull()
  })
})
