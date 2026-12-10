import { tailBoundedRemend } from '@assistant-ui/react-streamdown'
import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'

import { translateBotsIn } from './i18n-test-helper'

// The room log stores a long message cut to a marked excerpt. The 1:1 renderer repairs incomplete
// markdown before it paints (Streamdown's remend pass), and a cut inside a link destination repairs
// into a bare link label with everything after it dropped, the mark included, so the message read as
// if it simply ended there. The stand-in renderer below runs that same repair.
vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock, createGroupGateway } = await import('./group-test-utils')
  const { TRANSLATIONS } = await import('@/i18n')
  const base = await pluginSdkMock(createGroupGateway().host)

  const Button = ({ children, onClick }: { children?: ReactNode; onClick?: () => void }) => (
    <button onClick={onClick}>{children}</button>
  )

  return {
    ...base,
    Button,
    RowButton: Button,
    cn: (...values: unknown[]) => values.filter(Boolean).join(' '),
    Codicon: () => null,
    CopyButton: () => null,
    ConfirmDialog: () => null,
    Dialog: () => null,
    DialogContent: () => null,
    DialogDescription: () => null,
    DialogFooter: () => null,
    DialogHeader: () => null,
    DialogTitle: () => null,
    Input: () => null,
    MessageTextContent: ({ text }: { text: string }) => <span>{tailBoundedRemend(text)}</span>,
    ToggleRow: () => null,
    Tip: ({ children }: { children: ReactNode }) => children,
    relativeTime: () => 'now',
    useI18n: () => ({ locale: 'zh', t: TRANSLATIONS.zh }),
    usePluginI18n: () => translateBotsIn('zh')
  }
})
vi.mock('./avatar', () => ({
  avatarColor: () => '#888',
  BotBadge: () => null,
  botAppearance: () => ({}),
  BotFace: () => null
}))
vi.mock('./group-chat-parts', () => ({
  GroupClarifyCard: () => null,
  GroupImageControls: () => null,
  GroupMentionInput: () => null
}))
afterEach(cleanup)

it('shows that a stored message was cut even when the cut lands inside a link', async () => {
  Element.prototype.scrollIntoView = vi.fn()
  const { $groupChats, compactGroupChatSyncText, GROUP_CHAT_HISTORY_LINE_CHARS } = await import('./group-chat')
  const { GroupChatWorkspace } = await import('./group-chat-view')
  const notice = translateBotsIn('zh')('group.messageTruncated')

  const link = '[runtime.go:405-442](file:///Users/me/Code/%E4%BB%A3%E7%A0%81/runtime.go#L405-L442)'
  // The cut keeps LINE_CHARS minus the mark; land it 32 characters into the link.
  const lead = '审'.repeat(GROUP_CHAT_HISTORY_LINE_CHARS - '… [truncated]'.length - 32)
  const reply = `${lead}${link}，结论之后还有很长的测试结果`
  const stored = compactGroupChatSyncText(reply, GROUP_CHAT_HISTORY_LINE_CHARS).text
  // Precondition: the cut falls inside the link destination, the case the repair drops.
  expect(stored).toMatch(/\]\(file:\/\/\/[^)]*$/)

  const quoting = 'The tool output ended in … [truncated]'
  // A log persisted under the old 8,000-character line cap still reads as cut.
  const legacy = compactGroupChatSyncText(reply, 8000).text

  const log = [
    { id: 'm1', thread: 'a', from: { kind: 'member' as const, name: 'analyst' }, text: stored, at: 1 },
    { id: 'm2', thread: 'a', from: { kind: 'member' as const, name: 'analyst' }, text: quoting, at: 2 },
    { id: 'm3', thread: 'a', from: { kind: 'member' as const, name: 'analyst' }, text: legacy, at: 3 }
  ]

  $groupChats.set({ Room: { log, watermarks: {}, sessions: {} } })
  const { container } = render(<GroupChatWorkspace group="Room" members={[{ name: 'analyst' }] as never} />)

  const messages = [...container.querySelectorAll('[data-room-message="member"]')]
  expect(messages).toHaveLength(3)
  expect(messages[0].textContent).toContain(notice)
  // A reply that only quotes the mark is not a cut: its words stay and no notice is drawn.
  expect(messages[1].textContent).toContain(quoting)
  expect(messages[1].textContent).not.toContain(notice)
  expect(messages[2].textContent).toContain(notice)
})
