/**
 * The activity frames of a session no chat surface owns (a Bot Mode room member's hidden session),
 * reduced into the parts the chat renders, through the same part reducers the chat's own stream uses:
 * reasoning deltas and whole blocks, tool start/complete with their args, results, duration and
 * error, and sealed interim commentary. `ActivityTranscript` renders the parts; a plugin owns the
 * frame source and when a turn starts and ends.
 *
 * Reply text (`message.delta`) is not activity: the room shows the reply as its own message.
 */

import {
  appendReasoningPart,
  type ChatMessage,
  type ChatMessagePart,
  completeOpenStreamParts,
  type GatewayEventPayload,
  mergeFinalAssistantText,
  renderMediaTags,
  settleReasoningParts,
  toChatMessages,
  upsertToolPart
} from '@/lib/chat-messages'
import { coerceGatewayText, coerceThinkingText } from '@/lib/chat-runtime'
import {
  clearSessionToolProgress,
  clearToolProgress,
  setToolProgress,
  toolProgressFromPayload
} from '@/store/tool-progress'
import type { SessionMessage } from '@/types/hermes'

import { toTodoPayload } from './utils'

/** One gateway frame of the session: its event type and payload. */
export interface ActivityFrame {
  payload?: unknown
  type: string
}

type FrameReducer = (parts: ChatMessagePart[], payload: GatewayEventPayload, occurredAt: number) => ChatMessagePart[]

const toolPhase =
  (phase: 'complete' | 'running'): FrameReducer =>
  (parts, payload, occurredAt) =>
    upsertToolPart(parts, toTodoPayload(payload) ?? payload, phase, occurredAt)

const FRAME_REDUCERS: Record<string, FrameReducer> = {
  'message.interim': (parts, payload, occurredAt) => {
    const text = renderMediaTags(coerceGatewayText(payload.text)).trim()

    return text ? completeOpenStreamParts(mergeFinalAssistantText(parts, text, occurredAt), occurredAt) : parts
  },
  'reasoning.available': (parts, payload, occurredAt) => {
    const text = coerceThinkingText(payload.text)

    return text ? settleReasoningParts(parts, text, occurredAt) : parts
  },
  'reasoning.delta': (parts, payload, occurredAt) => {
    const text = coerceThinkingText(payload.text)

    return text ? appendReasoningPart(parts, text, occurredAt) : parts
  },
  'tool.complete': toolPhase('complete'),
  'tool.start': toolPhase('running')
}

/** The frame types `applyActivityFrame` reads; any other frame leaves the parts as they are. */
export const ACTIVITY_FRAME_TYPES: readonly string[] = Object.keys(FRAME_REDUCERS)

function framePayload(frame: ActivityFrame): GatewayEventPayload {
  return frame.payload && typeof frame.payload === 'object' && !Array.isArray(frame.payload)
    ? (frame.payload as GatewayEventPayload)
    : {}
}

/** `parts` after one frame. The frame's own timestamp wins over `receivedAt` (epoch seconds). */
export function applyActivityFrame(
  parts: ChatMessagePart[],
  frame: ActivityFrame,
  receivedAt = Date.now() / 1000
): ChatMessagePart[] {
  const reduce = FRAME_REDUCERS[frame.type]

  if (!reduce) {
    return parts
  }

  const payload = framePayload(frame)

  const occurredAt =
    typeof payload.timestamp === 'number' && Number.isFinite(payload.timestamp) ? payload.timestamp : receivedAt

  return reduce(parts, payload, occurredAt)
}

/** The assistant activity of stored transcript rows (`session.resume` rows of one turn), as the
 *  chat hydrates it: reasoning, tool calls and text, in order. */
export function activityPartsFromRows(rows: readonly SessionMessage[]): ChatMessagePart[] {
  return toChatMessages([...rows])
    .filter((message: ChatMessage) => message.role === 'assistant')
    .flatMap(message => message.parts)
}

/** Feed a frame's live tool progress to the rows of `sessionId` (`tool.progress` sets it, the
 *  call's `tool.complete` retires it), as the chat's own stream does. */
export function noteActivityToolProgress(sessionId: string, frame: ActivityFrame): void {
  const payload = framePayload(frame)
  const toolId = typeof payload.tool_id === 'string' ? payload.tool_id : ''

  if (frame.type === 'tool.progress') {
    setToolProgress(sessionId, toolId, toolProgressFromPayload(payload))
  } else if (frame.type === 'tool.complete') {
    clearToolProgress(sessionId, toolId)
  }
}

/** The session's turn ended: drop any tool progress a missed completion left behind. */
export function endActivityToolProgress(sessionId: string): void {
  clearSessionToolProgress(sessionId)
}
