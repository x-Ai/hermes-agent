/**
 * The discussion-caps fields New group chat and Group settings share
 * (`group-limits.ts`): round cap, message cap, and per-turn timeout (minutes,
 * 0 = unlimited), each a number field held as text. The draft starts from the
 * caps in force and reports only the ones the person changed
 * (`changedGroupLimits`), clamped into range, so a field left alone never pins
 * a room to a value it only displayed. A room whose gateway cannot keep its own
 * caps offers no fields (and an older gateway without `room_turn_timeout` omits
 * the timeout field).
 */

import { Input } from '@hermes/plugin-sdk'
import { useEffect, useState } from 'react'

import {
  changedGroupLimits,
  GROUP_LIMIT_DEFAULTS,
  GROUP_LIMIT_KEYS,
  GROUP_LIMIT_MINS,
  type GroupLimitKey,
  type GroupLimits
} from './group-limits'
import { useBots } from './i18n'

type GroupLimitsText = Record<GroupLimitKey, string>

const asText = (limits: Readonly<GroupLimits>): GroupLimitsText => ({
  maxMessages: String(limits.maxMessages),
  maxRounds: String(limits.maxRounds),
  turnTimeoutMinutes: limits.turnTimeoutMinutes === undefined ? '' : String(limits.turnTimeoutMinutes)
})

export interface GroupLimitsDraft {
  /** The caps the person changed, clamped into range; empty when none (or when none are offered). */
  changed: () => Partial<GroupLimits>
  /** Which cap fields are offered for editing. */
  keys: readonly GroupLimitKey[]
  /** Whether the room offers its caps for editing at all. */
  offered: boolean
  set: (key: GroupLimitKey, value: string) => void
  text: Readonly<GroupLimitsText>
}

/** A dialog's caps draft from `offered` (the caps in force; undefined: nothing to edit), reset each
 *  time the dialog opens. While it is open, a field the person has not touched follows the room
 *  (another window's edit, a hosted room's first driver answer). */
export function useGroupLimitsDraft(offered: Readonly<GroupLimits> | undefined, open: boolean): GroupLimitsDraft {
  const initial = offered ?? GROUP_LIMIT_DEFAULTS
  const [start, setStart] = useState<Readonly<GroupLimits>>(initial)
  const [text, setText] = useState(() => asText(initial))

  useEffect(() => {
    if (open) {
      setStart(initial)
      setText(asText(initial))
    }
    // Reset per open only; the values below follow the room while it stays open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    if (!open) {
      return
    }

    setText(previous => {
      const next = { ...previous }

      for (const key of GROUP_LIMIT_KEYS) {
        const previousStart = start[key] === undefined ? '' : String(start[key])
        const nextInitial = initial[key] === undefined ? '' : String(initial[key])

        if (previous[key] === previousStart) {
          next[key] = nextInitial
        }
      }

      return next
    })
    setStart(initial)
    // Keyed on the values: the caps object is rebuilt on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial.maxMessages, initial.maxRounds, initial.turnTimeoutMinutes])

  const keys = offered ? GROUP_LIMIT_KEYS.filter(key => offered[key] !== undefined) : []

  return {
    changed: () => (offered ? changedGroupLimits(start, text) : {}),
    keys,
    offered: Boolean(offered),
    set: (key, value) => setText(previous => ({ ...previous, [key]: value })),
    text
  }
}

interface GroupLimitsFieldsProps {
  draft: GroupLimitsDraft
}

export function GroupLimitsFields({ draft }: GroupLimitsFieldsProps) {
  const b = useBots()

  if (!draft.offered) {
    return null
  }

  const labels: Record<GroupLimitKey, string> = {
    maxMessages: b.group.limitsMessages,
    maxRounds: b.group.limitsRounds,
    turnTimeoutMinutes: b.group.limitsTurnTimeout
  }
  const hasTurnTimeout = draft.keys.includes('turnTimeoutMinutes')

  return (
    <div className="grid gap-1" data-testid="group-limits-field">
      <div className="text-xs font-medium text-(--ui-text-secondary)">{b.group.limitsLabel}</div>
      <div className="grid grid-cols-2 gap-2">
        {draft.keys.map(key => (
          <label
            className={`grid gap-0.5 text-[0.6875rem] text-(--ui-text-tertiary)${key === 'turnTimeoutMinutes' ? ' col-span-2' : ''}`}
            key={key}
          >
            {labels[key]}
            <Input
              aria-label={labels[key]}
              inputMode="numeric"
              min={GROUP_LIMIT_MINS[key]}
              onChange={event => draft.set(key, event.target.value)}
              step={1}
              type="number"
              value={draft.text[key]}
            />
          </label>
        ))}
      </div>
      <div className="text-[0.625rem] text-(--ui-text-quaternary)">{b.group.limitsHint}</div>
      {hasTurnTimeout ? (
        <div className="text-[0.625rem] text-(--ui-text-quaternary)">{b.group.limitsTurnTimeoutHint}</div>
      ) : null}
    </div>
  )
}
