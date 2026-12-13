import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ComponentProps, ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'

import { translateBots } from './i18n-test-helper'

// The room's Stop is the round primitive; recorded here instead of run.
const stops = vi.hoisted(() => [] as unknown[][])

// The room's dictation runs the composer's recorder; the mic and the transcription are faked.
const mic = vi.hoisted(() => ({ recording: false, transcript: 'hello from the mic' }))

vi.mock('@/app/chat/composer/hooks/use-mic-recorder', () => ({
  useMicRecorder: () => ({
    handle: {
      cancel: () => {
        mic.recording = false
      },
      start: async () => {
        mic.recording = true
      },
      stop: async () => {
        mic.recording = false

        return { audio: new Blob(['x'], { type: 'audio/webm' }) }
      }
    },
    levelStore: { get: () => 0, listen: () => () => {}, subscribe: () => () => {} },
    recording: mic.recording
  })
}))
vi.mock('@/app/chat/composer/transcribe-voice-clip', () => ({ transcribeVoiceClip: async () => mic.transcript }))
vi.mock('@/lib/stt-lease', () => ({ VOICE_INPUT_LEASE: 'voice', syncSttLease: async () => true }))
vi.mock('./group-rounds', async importOriginal => ({
  ...(await importOriginal<Record<string, unknown>>()),
  stopGroupThread: async (...args: unknown[]) => {
    stops.push(args)
  }
}))
vi.mock('@hermes/plugin-sdk', async () => {
  const { pluginSdkMock, createGroupGateway } = await import('./group-test-utils')
  const { en } = await import('@/i18n/en')

  return {
    ...(await pluginSdkMock(createGroupGateway().host)),
    Button: (p: ComponentProps<'button'>) => <button {...p} />,
    RowButton: (p: ComponentProps<'button'>) => <button {...p} />,
    Tip: ({ children }: { children: ReactNode }) => children,
    CopyButton: () => null,
    ConfirmDialog: () => null,
    Dialog: () => null,
    DialogContent: () => null,
    DialogDescription: () => null,
    DialogFooter: () => null,
    DialogHeader: () => null,
    DialogTitle: () => null,
    Input: (p: ComponentProps<'input'>) => <input {...p} />,
    ToggleRow: () => null,
    MessageTextContent: ({ text }: { text: string }) => <span>{text}</span>,
    useI18n: () => ({ t: en }),
    usePluginI18n: () => translateBots
  }
})
vi.mock('./avatar', () => ({ avatarColor: () => '#888', botAppearance: () => ({}), BotBadge: () => null }))
afterEach(() => {
  cleanup()
  stops.length = 0
})

// A running room beside a busy normal chat in a split: the chat the user last typed in holds the
// active-composer key and owns the floating composer.
async function splitWithBusyChat() {
  Element.prototype.scrollIntoView = vi.fn()
  const focus = await import('@/app/chat/composer/focus')
  const { useComposerEscCancel } = await import('@/app/chat/composer/hooks/use-composer-esc-cancel')
  const { $floatingComposerOwner } = await import('@/app/chat/composer/floating-state')
  const { $groupChats } = await import('./group-chat')
  const { GroupChatWorkspace } = await import('./group-chat-view')
  const chatCancel = vi.fn()

  function BusyChat() {
    useComposerEscCancel({ awaitingInput: false, busy: true, onCancel: chatCancel, target: 'main' })

    return <div data-testid="busy-chat" />
  }

  $groupChats.set({
    Review: {
      log: [{ id: 'a', thread: 'a', from: { kind: 'member', name: 'builder' }, text: 'thread A', at: 1 }],
      running: true,
      watermarks: {},
      sessions: {}
    }
  })
  focus.markActiveComposer('main')
  $floatingComposerOwner.set({ groupId: 'chat-group', id: 'chat-surface', target: 'main' })
  render(
    <>
      <BusyChat />
      <GroupChatWorkspace group="Review" members={[{ name: 'builder' }]} />
    </>
  )
  await screen.findByText('thread A')
  const composer = screen.getByRole('textbox') as HTMLTextAreaElement
  // The room's draft outlives a render (it is kept per room for the session).
  fireEvent.change(composer, { target: { value: '' } })

  return {
    chatCancel,
    composer,
    focus,
    restore: () => $floatingComposerOwner.set(null)
  }
}

it('takes the active-composer key when the room is clicked, so Escape stops the room and not a busy chat beside it', async () => {
  const { chatCancel, composer, focus, restore } = await splitWithBusyChat()

  try {
    fireEvent.pointerDown(screen.getByText('thread A'))
    fireEvent.keyDown(window.document.body, { key: 'Escape' })

    await waitFor(() => expect(stops).toHaveLength(1))
    expect(stops[0]?.[0]).toBe('Review')
    expect(chatCancel).not.toHaveBeenCalled()

    // Type-to-focus follows the key into the room's composer, the character included.
    act(() => focus.requestComposerFocus('active', { typeChar: 'h' }))
    await waitFor(() => expect(composer.value).toBe('h'))

    // Clicking the chat hands the key back, and its Escape is the chat's again.
    fireEvent.pointerDown(screen.getByTestId('busy-chat'))
    expect(focus.getActiveComposer('focus')).toBe('main')
    act(() => composer.blur())
    fireEvent.keyDown(window.document.body, { key: 'Escape' })
    expect(chatCancel).toHaveBeenCalledTimes(1)
    expect(stops).toHaveLength(1)
  } finally {
    restore()
  }
})

it('stops the running room on Escape from its own composer', async () => {
  const { chatCancel, composer, restore } = await splitWithBusyChat()

  try {
    fireEvent.pointerDown(composer)
    act(() => composer.focus())
    fireEvent.keyDown(composer, { key: 'Escape' })

    await waitFor(() => expect(stops).toHaveLength(1))
    expect(chatCancel).not.toHaveBeenCalled()
  } finally {
    restore()
  }
})

it('lets a plugin insert into the room composer while the room holds the active composer', async () => {
  const { composer, focus, restore } = await splitWithBusyChat()

  try {
    fireEvent.change(composer, { target: { value: 'draft' } })
    fireEvent.pointerDown(screen.getByText('thread A'))
    act(() => focus.requestComposerInsert('more', { mode: 'inline' }))

    await waitFor(() => expect(composer.value).toBe('draft more'))
  } finally {
    restore()
  }
})

it("puts the dictation key's transcript in the room composer, not the busy chat's", async () => {
  const { composer, focus, restore } = await splitWithBusyChat()
  const chatDictation = vi.fn()
  const off = focus.onComposerDictationRequest(target => target === 'main' && chatDictation())

  try {
    fireEvent.pointerDown(screen.getByText('thread A'))
    act(() => focus.requestComposerDictation())
    await screen.findByRole('button', { name: 'Cancel dictation' })
    act(() => focus.requestComposerDictation())

    await waitFor(() => expect(composer.value).toBe('hello from the mic'))
    expect(chatDictation).not.toHaveBeenCalled()
  } finally {
    off()
    restore()
  }
})
