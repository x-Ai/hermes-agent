/**
 * A member turn's activity from the transcript the turn poll already read, for a turn the live
 * recorder heard no frames of (`display.tool_progress` off, or a window that opened mid-turn).
 *
 * A member's hidden room session is an ordinary Hermes session, so `session.resume` reports the same
 * rows the 1:1 chat hydrates, and they are hydrated the same way (`activityPartsFromRows`): reasoning
 * sidecars, tool calls with their arguments and stored display metadata, interim text. As in the
 * chat's own history, a stored tool row carries no output. We take the rows this turn appended
 * (after the submit baseline) and leave out the final response's words: the reply is the room
 * entry's own text. A hosted room's replies are rebuilt through the same step
 * (`turnActivityParts`, from `canonical-reply-activity.ts`).
 */

import { activityPartsFromRows, type ChatMessagePart } from '@hermes/plugin-sdk'

import { failedTurnBoundaryRow, groupTranscriptRowText, syntheticGroupUserRow } from './group-external-writes'
import type { GroupTranscriptRow } from './group-external-writes'
import { GROUP_PROMPT_HEADER_PREFIX } from './group-round-prompt'

/** The assistant/tool fields the chat hydrates, on top of the plain transcript row. */
export interface GroupTraceSourceRow extends GroupTranscriptRow {
  name?: string
  tool_name?: string
  tool_call_id?: string
  tool_calls?: unknown
  context?: unknown
  args?: unknown
  display_metadata?: unknown
  display_reasoning?: unknown
  reasoning?: unknown
  reasoning_content?: unknown
  reasoning_details?: unknown
}

type HydratedRows = Parameters<typeof activityPartsFromRows>[0]

const PASS_RE = /^\(?\s*pass\s*\)?\.?$/i

/** "(pass)" and its spellings — the member stayed silent, not a thing it said. */
export function tracePassText(text: string): boolean {
  return PASS_RE.test(text)
}

/** The assistant and tool rows of the turn whose submit left the transcript at `before`: from its own
 *  prompt on, to a real outside user row or a failed turn's boundary. Synthetic scaffolding
 *  (auto-continue, steer markers) neither opens nor ends it. */
function turnRows(rows: GroupTraceSourceRow[], before: number): GroupTraceSourceRow[] {
  const kept: GroupTraceSourceRow[] = []
  let started = false

  for (let i = Math.max(0, before); i < rows.length; i++) {
    const row = rows[i]

    if (row?.role === 'user') {
      const text = groupTranscriptRowText(row)

      if (text.startsWith(GROUP_PROMPT_HEADER_PREFIX)) {
        started = true
      } else if (!syntheticGroupUserRow(row, text) && (started || kept.length)) {
        break
      }

      continue
    }

    if (row?.role === 'assistant' && failedTurnBoundaryRow(row)) {
      break
    }

    if (row?.role === 'assistant' || row?.role === 'tool') {
      kept.push(row)
    }
  }

  return kept
}

/**
 * The activity of the turn whose submit left the transcript at `before`, hydrated as the chat
 * hydrates it. The words after its last reasoning or tool call are its final response, the room
 * entry's own text, so they are left out (`reply` is not needed to tell them).
 */
export function captureGroupTurnParts(
  messages: GroupTraceSourceRow[] | null | undefined,
  before: number
): ChatMessagePart[] {
  return turnActivityParts(turnRows(Array.isArray(messages) ? messages : [], before))
}

/** One turn's assistant and tool rows hydrated as the chat hydrates them, without the final
 *  response: the words after the last reasoning or tool call are the reply itself. */
export function turnActivityParts(rows: readonly GroupTraceSourceRow[]): ChatMessagePart[] {
  if (!rows.length) {
    return []
  }

  const parts = activityPartsFromRows(rows as unknown as HydratedRows)
  const lastActivity = parts.findLastIndex(part => part.type !== 'text')

  return parts.slice(0, lastActivity + 1)
}
