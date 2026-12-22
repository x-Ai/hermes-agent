/**
 * The room view's collapsible Activity disclosure: quiet and collapsed by default, its row shows the
 * latest event (or, once the room settles, a member that failed to answer); expanding lists the
 * current run's events newest-first, with Stop while the room runs. Split out of
 * `LegacyGroupChatWorkspace` (`group-chat-view.tsx`) to hold that function under its code-health caps.
 */

import { Button, cn, Codicon, relativeTime, RowButton, Tip, useI18n } from '@hermes/plugin-sdk'
import { useState } from 'react'

import { GROUP_ACTIVITY_GLYPHS, type GroupActivityEntry, groupActivityLabel, groupActivityTone } from './group-activity'
import { useBots } from './i18n'

/** The latest member failure no later success cleared: a later "settled" must not hide a member that
 *  failed to answer, and that member's own successful completion clears it. */
function unresolvedFailure(events: readonly GroupActivityEntry[]): GroupActivityEntry | undefined {
  const failures = new Map<string, GroupActivityEntry>()

  for (const event of events) {
    const key = event.member || ''

    if (event.kind === 'failed' || event.kind === 'timed-out') {
      failures.delete(key)
      failures.set(key, event)
    } else if (event.kind === 'replied' || event.kind === 'passed' || event.kind === 'delivered') {
      failures.delete(key)
    }
  }

  return [...failures.values()].at(-1)
}

const MAX_VISIBLE_ACTIVITY_ROWS = 5

export function GroupActivityPanel({
  activity,
  group,
  onStop,
  running
}: {
  /** The current run's events, oldest first (epoch-tagged: a superseded run's history is gone). */
  activity: GroupActivityEntry[]
  group: string
  onStop: () => void
  running: boolean
}) {
  const b = useBots()
  const { locale } = useI18n()
  // Opening it is always an explicit user action: it never steals focus and never auto-scrolls.
  const [open, setOpen] = useState(false)
  const latest = activity.length ? activity[activity.length - 1] : null
  const summary = (!running && unresolvedFailure(activity)) || latest
  const scrollable = activity.length > MAX_VISIBLE_ACTIVITY_ROWS

  return (
    <div className="shrink-0 border-b border-(--ui-stroke-tertiary) px-4" data-room-activity-panel="">
      <div
        className="mx-auto flex w-full max-w-[var(--portal-conversation-column,48rem)] items-center gap-1"
        data-room-activity-inner=""
      >
        <RowButton
          aria-controls={`group-activity:${group}`}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-center gap-1.5 px-1 py-1.5 text-left text-xs text-(--ui-text-tertiary) transition-colors hover:text-foreground"
          onClick={() => setOpen(prev => !prev)}
        >
          <Codicon className="shrink-0 text-[0.65rem]" name={open ? 'chevron-down' : 'chevron-right'} />
          <span className="shrink-0 font-medium">{b.group.activity}</span>
          {summary ? (
            <span
              className={cn('min-w-0 flex-1 truncate', groupActivityTone(summary.kind))}
            >{`${groupActivityLabel(summary, group, locale)} · ${relativeTime(summary.at, undefined, locale)}`}</span>
          ) : null}
        </RowButton>
        {running ? (
          <Tip label={b.group.stopHint}>
            <Button className="shrink-0 text-(--ui-accent)" onClick={onStop} size="xs" variant="ghost">
              <Codicon name="debug-stop" />
              {b.group.stop}
            </Button>
          </Tip>
        ) : null}
      </div>
      {open ? (
        <div
          className="mx-auto w-full max-w-[var(--portal-conversation-column,48rem)] px-2.5 pb-1.5"
          data-room-activity-inner=""
          id={`group-activity:${group}`}
        >
          {activity.length ? (
            <div
              className={cn(
                'grid grid-cols-[minmax(0,1fr)] gap-0.5',
                scrollable &&
                  'max-h-[calc(5*1.25rem+4*0.125rem)] overflow-x-hidden overflow-y-auto overscroll-contain pr-1'
              )}
              data-room-activity-list=""
              data-scrollable={scrollable ? '' : undefined}
            >
              {[...activity].reverse().map((event, i) => (
                <div className="flex h-5 min-w-0 items-center gap-1.5 text-[0.7rem] leading-5" key={`${event.at}:${i}`}>
                  <Codicon
                    className={cn('shrink-0 text-[0.65rem]', groupActivityTone(event.kind))}
                    name={GROUP_ACTIVITY_GLYPHS[event.kind] || 'circle-outline'}
                  />
                  <span className={cn('min-w-0 flex-1 truncate', groupActivityTone(event.kind))}>
                    {groupActivityLabel(event, group, locale)}
                  </span>
                  <span className="shrink-0 text-[0.625rem] text-(--ui-text-quaternary)">
                    {relativeTime(event.at, undefined, locale)}
                  </span>
                  {running && event.kind === 'working' ? (
                    <Tip label={b.group.stopHint}>
                      <Button className="shrink-0 text-(--ui-accent)" onClick={onStop} size="micro" variant="ghost">
                        <Codicon name="debug-stop" />
                        {b.group.stop}
                      </Button>
                    </Tip>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <div className="px-0.5 pb-0.5 text-[0.625rem] text-(--ui-text-quaternary)">{b.group.noActivityYet}</div>
          )}
        </div>
      ) : null}
    </div>
  )
}
