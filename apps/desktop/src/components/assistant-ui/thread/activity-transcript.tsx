/**
 * One turn's activity drawn the way the chat draws its own replies: thinking disclosures, one row per
 * tool call, command cards with the exit badge, read and search rows, durations,
 * running and failed states. It is for a session no chat surface shows, such as a Bot Mode room
 * member's hidden session. The parts come from `applyActivityFrame` (live frames) or
 * `activityPartsFromRows` (stored rows) and go through the chat's own runtime conversion and
 * `MESSAGE_PARTS_COMPONENTS`, so a change to how the chat renders a turn lands here as well.
 *
 * The surface is detached. It has no composer, footer or turn status line, and its session view holds
 * no messages, so a row records no preview artifact. Fenced code stays code, since no session owns
 * artifact versions here, and `previewOnly` keeps another machine's files inert.
 *
 * `collapsible` folds the whole turn under one scaffold line that says how long it worked and what it
 * did, for a surface where the activity sits between other speakers' words (a room reply). It rests
 * open while the turn runs and folded once it settles, as the chat's own runs do; the reader's toggle
 * is a tool disclosure remembered by `id`, so it carries from the live render to the finished one.
 */

import { AssistantRuntimeProvider, MessagePrimitive, type ThreadMessage, ThreadPrimitive } from '@assistant-ui/react'
import { useStore } from '@nanostores/react'
import { atom } from 'nanostores'
import { type ReactNode, useMemo, useSyncExternalStore } from 'react'

import { useRuntimeMessageRepository } from '@/app/chat/runtime-repository'
import { type SessionView, SessionViewProvider } from '@/app/chat/session-view'
import {
  ASSISTANT_MESSAGE_CONTENT_CLASS,
  ASSISTANT_MESSAGE_ROOT_CLASS
} from '@/components/assistant-ui/thread/assistant-message'
import { MESSAGE_PARTS_COMPONENTS } from '@/components/assistant-ui/thread/message-parts'
import { TimelineTimestamp } from '@/components/assistant-ui/thread/timeline-timestamp'
import { type TranscriptSurface, TranscriptSurfaceProvider } from '@/components/assistant-ui/thread/transcript-surface'
import { isToolCallPart, summarizeToolRun } from '@/components/assistant-ui/tool/run-summary'
import { formatElapsed } from '@/components/chat/activity-timer'
import { SCAFFOLD_LABEL_CLASS, ScaffoldRow } from '@/components/chat/scaffold-row'
import { FadeText } from '@/components/ui/fade-text'
import { useI18n } from '@/i18n'
import { getRuntimeI18nLocale, subscribeRuntimeI18nLocale } from '@/i18n/runtime'
import type { ChatMessage, ChatMessagePart } from '@/lib/chat-messages'
import { useIncrementalExternalStoreRuntime } from '@/lib/incremental-external-store-runtime'
import { isSilentTool } from '@/lib/tool-render-class'
import { cn } from '@/lib/utils'
import { $toolDisclosureOpen, setToolDisclosureOpen } from '@/store/tool-view'

export interface ActivityTranscriptProps {
  /** Fold the whole turn under one line ("Worked for 2:05 · Explored 9 files, ran 19 commands"): open
   *  while `running`, folded once it settles, and the reader's own toggle is remembered by `id`. */
  collapsible?: boolean
  /** The turn's stable id. Tool disclosures and measured thinking times are remembered by it, so the
   *  live and the finished render of one turn must share it. */
  id: string
  /** A line about the activity itself (how much of it was kept), drawn above it, inside the fold. */
  notice?: ReactNode
  parts: readonly ChatMessagePart[]
  /** Another machine's session: its images, file links and rich fences stay inert. */
  previewOnly?: boolean
  /** The turn is still running: open rows tick and the newest thinking streams. Set it false once the
   *  reply's text starts, as the chat's activity settles once text follows it: the last thinking block
   *  then keeps its measured time. */
  running?: boolean
  /** The runtime session the turn ran in. Its live tool progress and pending requests show on its rows. */
  sessionId?: null | string
}

const ACTIVITY_PARTS = <MessagePrimitive.Parts components={MESSAGE_PARTS_COMPONENTS} />

function ActivityMessage() {
  return (
    <MessagePrimitive.Root
      className={ASSISTANT_MESSAGE_ROOT_CLASS}
      data-role="assistant"
      data-slot="aui_assistant-message-root"
    >
      <div className={ASSISTANT_MESSAGE_CONTENT_CLASS} data-slot="aui_assistant-message-content">
        {ACTIVITY_PARTS}
      </div>
    </MessagePrimitive.Root>
  )
}

const ACTIVITY_MESSAGE_COMPONENTS = { Message: ActivityMessage }

const ignoreSubmit = async () => {}

/** A session view of `sessionId` that holds nothing else: no messages, no turn, no composer state. */
function detachedSessionView(sessionId: null | string): SessionView {
  const idle = atom(false)

  return {
    kind: 'tile',
    $awaitingResponse: idle,
    $busy: idle,
    $cwd: atom(''),
    $fast: idle,
    $lastVisibleIsUser: idle,
    $messages: atom<ChatMessage[]>([]),
    $messagesEmpty: atom(true),
    $model: atom(''),
    $provider: atom(''),
    $reasoningEffort: atom(''),
    $reasoningEffortPending: idle,
    $reasoningEffortWire: atom(''),
    $reasoningEfforts: atom<null | string[]>(null),
    $runtimeId: atom(sessionId),
    $storedId: atom<null | string>(null),
    $transcriptStoredId: atom<null | string>(null),
    $turnStartedAt: atom<null | number>(null)
  }
}

interface ActivitySpan {
  completedAt?: number
  startedAt?: number
}

/** First start to last finish over the parts' own timeline stamps (epoch seconds), where they have them. */
function activitySpan(parts: readonly ChatMessagePart[]): ActivitySpan {
  return parts.reduce<ActivitySpan>(
    (span, part) => ({
      completedAt:
        typeof part.completedAt === 'number'
          ? Math.max(span.completedAt ?? part.completedAt, part.completedAt)
          : span.completedAt,
      startedAt:
        typeof part.timestamp === 'number' ? Math.min(span.startedAt ?? part.timestamp, part.timestamp) : span.startedAt
    }),
    {}
  )
}

/** The fold's one line: how long the turn worked, then what its tools did, as the chat's run summary
 *  says it (the calls that render nothing, such as `todo`, are left out as they are on screen). */
function ActivityFoldRow({
  onToggle,
  open,
  parts,
  running
}: {
  onToggle: () => void
  open: boolean
  parts: readonly ChatMessagePart[]
  running: boolean
}) {
  const { t } = useI18n()
  const span = activitySpan(parts)
  const tools = parts.filter(isToolCallPart).filter(part => !isSilentTool(part.toolName))

  const seconds =
    span.startedAt === undefined || span.completedAt === undefined ? 0 : Math.round(span.completedAt - span.startedAt)

  const worked = running
    ? t.assistant.thread.activityWorking
    : seconds >= 1
      ? t.assistant.thread.activityWorkedFor(formatElapsed(seconds))
      : t.assistant.thread.activityWorked

  const summary = tools.length ? summarizeToolRun(tools, running) : ''
  const line = summary ? `${worked} · ${summary}` : worked

  return (
    <div data-conversation-scaffold="" data-slot="aui_activity-fold">
      <ScaffoldRow
        onToggle={onToggle}
        open={open}
        trailing={running ? undefined : <TimelineTimestamp completedAt={span.completedAt} timestamp={span.startedAt} />}
      >
        <FadeText className={cn(SCAFFOLD_LABEL_CLASS, 'truncate')}>
          {running ? <span className="shimmer">{line}</span> : line}
        </FadeText>
      </ScaffoldRow>
    </div>
  )
}

export function ActivityTranscript({
  collapsible = false,
  id,
  notice,
  parts,
  previewOnly = false,
  running = false,
  sessionId = null
}: ActivityTranscriptProps) {
  const messages = useMemo<ChatMessage[]>(
    () => [{ id, parts: [...parts], pending: running, role: 'assistant' }],
    [id, parts, running]
  )

  const messageRepository = useRuntimeMessageRepository(messages)

  const store = useMemo(
    () => ({ isDisabled: true, isRunning: running, messageRepository, onNew: ignoreSubmit }),
    [messageRepository, running]
  )

  const runtime = useIncrementalExternalStoreRuntime<ThreadMessage>(store)
  const view = useMemo(() => detachedSessionView(sessionId), [sessionId])
  const surface = useMemo<TranscriptSurface>(() => ({ disableArtifacts: true, previewOnly }), [previewOnly])
  const foldId = `activity-fold:${id}`
  const toggled = useStore($toolDisclosureOpen(foldId))
  // The fold's run summary translates through `translateNow`, a read the React Compiler cannot see, so
  // it caches the line on its parts alone. Keyed on the runtime locale, the line is drawn anew in the
  // language the app moves to (the provider moves it after the render that brings the new `t`).
  const runtimeLocale = useSyncExternalStore(subscribeRuntimeI18nLocale, getRuntimeI18nLocale)
  const open = !collapsible || (toggled ?? running)

  if (!parts.length) {
    return null
  }

  return (
    <SessionViewProvider value={view}>
      <TranscriptSurfaceProvider value={surface}>
        <AssistantRuntimeProvider runtime={runtime}>
          <div className="min-w-0" data-selectable-text="true" data-slot="aui_activity-transcript">
            {collapsible ? (
              <ActivityFoldRow
                key={runtimeLocale}
                onToggle={() => setToolDisclosureOpen(foldId, !open)}
                open={open}
                parts={parts}
                running={running}
              />
            ) : null}
            {/* A running turn stays mounted while folded: its thinking times are measured by watching. */}
            {open || running ? (
              <div
                className={cn(collapsible && 'mt-1 border-l border-(--ui-stroke-tertiary) pl-3')}
                data-slot="aui_activity-body"
                hidden={!open}
              >
                {notice}
                <ThreadPrimitive.Messages components={ACTIVITY_MESSAGE_COMPONENTS} />
              </div>
            ) : null}
          </div>
        </AssistantRuntimeProvider>
      </TranscriptSurfaceProvider>
    </SessionViewProvider>
  )
}
