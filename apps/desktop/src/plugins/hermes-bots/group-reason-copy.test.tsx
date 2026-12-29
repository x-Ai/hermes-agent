import { cleanup, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, expect, it, vi } from 'vitest'

const selection = vi.hoisted(() => ({ locale: 'en' }))
vi.mock('@hermes/plugin-sdk', async () => ({
  ...await (await import('./group-test-utils')).pluginSdkMock({}),
  useI18n: vi.fn().mockReturnValue({ t: (await import('@/i18n/en')).en }),
  Tip: ({ children, label }: { children: ReactNode; label: string }) => <div title={label}>{children}</div>
}))
vi.mock('./canonical-group-labels', async () => {
  const { CANONICAL_GROUP_LOCALES } = await import('./canonical-group-locales')

  return { useCanonicalGroupLabels: () => CANONICAL_GROUP_LOCALES[selection.locale as keyof typeof CANONICAL_GROUP_LOCALES] }
})

import { resolveTranslations } from '@/i18n'
import { setRuntimeI18nLocale } from '@/i18n/runtime'

import { CanonicalGroupHistory } from './canonical-group-history'
import { CANONICAL_GROUP_LOCALES } from './canonical-group-locales'
import { canonicalActivityFromEvent } from './canonical-room-model'
import { groupActivityLabel, groupFailureDetail } from './group-activity'
import { memberOutcomes, memberStatus } from './group-room-status'
import { MemberStatusChip, memberStatusText } from './group-room-ui'
import { translateBotsIn } from './i18n-test-helper'
import { setPluginCtx } from './shared'

afterEach(() => { cleanup(); setPluginCtx(null); setRuntimeI18nLocale('en') })
const binding = { connectionId: 'local', profile: 'team', roomId: 'copy' }

const knownReasons = [
  'runtime_offline', 'queued_expired', 'delivery_timeout', 'agent_blocked', 'cancelled',
  'provider_auth_or_access', 'provider_quota_limit', 'provider_rate_limit', 'provider_server_error',
  'context_overflow', 'missing_config', 'model_unavailable', 'target_scope_unresolved',
  'prepare_failed', 'slot_wait_timeout', 'target_busy', 'rate_limited', 'member gateway restarted'
]

it.each(Object.keys(CANONICAL_GROUP_LOCALES) as (keyof typeof CANONICAL_GROUP_LOCALES)[])('renders known reasons and hides unknown codes in %s', locale => {
  selection.locale = locale
  setPluginCtx({ i18n: { t: translateBotsIn(locale) } } as never)
  const labels = CANONICAL_GROUP_LOCALES[locale as keyof typeof CANONICAL_GROUP_LOCALES]
  const unavailable = labels.reasonMemberUnavailable
  const superseded = labels.reasonSuperseded
  const deadline = labels.reasonDeadline

  const cases = [
    ['member_unavailable', unavailable], ['superseded_by_newer_user_event', superseded], ['turn_deadline_exceeded', deadline],
    ['unknown', ''], ['future_reason', ''], ['future.reason:v2', ''], ['Provider timed out', 'Provider timed out']
  ]

  for (const [reason, text] of cases) {
    const events = [
      { seq: 1, kind: 'turn.deferred', payload: { reason } },
      { seq: 2, kind: 'turn.failed', payload: { error: reason } },
      { seq: 3, kind: 'turn.failed', payload: { reason_code: reason } },
      { seq: 4, kind: 'turn.cancelled', payload: { reason } }
    ]

    const view = render(<CanonicalGroupHistory binding={binding} events={events} />)
    // A member that did not answer in time reads as that in the log; its status chip keeps the reason.
    // Fork: only a turn that names its member reads so (canonical-group-history.tsx); these events
    // name none, so the log keeps the shared reason copy.
    const named = (event: { payload: Record<string, unknown> }) => Boolean(event.payload.member_id)
    const logged = reason === 'member_unavailable' && events.every(named) ? labels.turnNoAnswer : text
    expect([...view.container.querySelectorAll('[data-room-notice] p')].map(node => node.textContent)).toEqual(
      [labels.turnDeferred, labels.turnFailed, labels.turnFailed, labels.turnCancelled].map(word => word + (logged ? ': ' + logged : '')))
    view.unmount()

    const activity = groupActivityLabel({ at: 1, epoch: 0, kind: 'failed', member: 'Helper', reason })
    expect(activity).toBe('Helper ' + translateBotsIn(locale)('group.activityFailed') + (text ? ' — ' + text : ''))
  }

  // Exercise the durable outcome -> status -> chip path, including unknown classification with useful error text.
  for (const [reason, error, expected] of [
    ['member_unavailable', '', unavailable], ['unknown', '', ''], ['unknown', 'Provider timed out', 'Provider timed out'],
    ['future_reason', 'unknown', '']
  ]) {
    const events = [
      { seq: 1, event_id: 'discussion', kind: 'message.user', payload: {} },
      { seq: 2, kind: 'turn.failed', payload: { member_id: 'helper', discussion_event_id: 'discussion', reason_code: reason, error } }
    ]

    const status = memberStatus('helper', [], memberOutcomes(events))
    const text = labels.statusFailed + (expected ? ' · ' + expected : '')
    expect(memberStatusText(status, labels)).toBe(text)
    const view = render(<MemberStatusChip avatar={null} labels={labels} name="Helper" status={status} />)
    expect(view.container.textContent).toBe('Helper·' + text)
    expect(view.container.querySelector('[title]')?.getAttribute('title')).not.toMatch(/unknown|future_reason|member_unavailable/)
    view.unmount()
  }

  for (const reason of knownReasons) {
    const text = memberStatusText({ kind: 'failed', reason }, labels)
    expect(text).toContain(labels.statusFailed + ' · ')
    expect(text).not.toBe(labels.statusFailed + ' · ' + reason)

    if (locale !== 'en') {
      expect(text.slice(labels.statusFailed.length)).not.toBe(
        memberStatusText({ kind: 'failed', reason }, CANONICAL_GROUP_LOCALES.en).slice(CANONICAL_GROUP_LOCALES.en.statusFailed.length))
    }
  }
})

it.each(Object.keys(CANONICAL_GROUP_LOCALES) as (keyof typeof CANONICAL_GROUP_LOCALES)[])('localizes gateway deadline and typed failure events even with English error prose in %s', locale => {
  selection.locale = locale
  setPluginCtx({ i18n: { t: translateBotsIn(locale) } } as never)
  const labels = CANONICAL_GROUP_LOCALES[locale as keyof typeof CANONICAL_GROUP_LOCALES]
  const deadlineProse = 'This Group Chat turn exceeded its configured time limit and was stopped.'
  const members = [{ name: 'Helper', title: '' }]

  for (const payload of [
    { member_id: 'Helper', discussion_event_id: 'discussion', reason_code: 'turn_deadline_exceeded', error: deadlineProse },
    // Historical / older-gateway events whose turn_deadline_exceeded was dropped to unknown.
    { member_id: 'Helper', discussion_event_id: 'discussion', reason_code: 'unknown', error: deadlineProse }
  ]) {
    const failed = { seq: 2, kind: 'turn.failed', payload }
    const history = render(<CanonicalGroupHistory binding={binding} events={[failed]} />)
    expect(history.container.querySelector('[data-room-notice] p')?.textContent).toBe(
      `${labels.turnFailed}: ${labels.reasonDeadline}`
    )
    history.unmount()

    const activity = canonicalActivityFromEvent(failed, members)
    expect(activity).not.toBeNull()
    expect(groupActivityLabel({ at: 1, epoch: 0, ...activity! })).toBe(
      `Helper ${translateBotsIn(locale)('group.activityFailed')} — ${labels.reasonDeadline}`
    )

    const status = memberStatus('Helper', [], memberOutcomes([
      { seq: 1, event_id: 'discussion', kind: 'message.user', payload: {} },
      failed
    ]))
    expect(memberStatusText(status, labels)).toBe(`${labels.statusFailed} · ${labels.reasonDeadline}`)
    const chip = render(<MemberStatusChip avatar={null} labels={labels} name="Helper" status={status} />)
    expect(chip.container.querySelector('[title]')?.getAttribute('title')).toBe(`Helper · ${labels.reasonDeadline}`)
    chip.unmount()
  }

  // Known reason_code beats English error prose across sibling failures, while unknown keeps useful prose.
  const rateLimited = {
    seq: 2,
    kind: 'turn.failed',
    payload: { member_id: 'Helper', reason_code: 'provider_rate_limit', error: 'HTTP 429 Too Many Requests' }
  }
  const unknown = {
    seq: 3,
    kind: 'turn.failed',
    payload: { member_id: 'Helper', reason_code: 'unknown', error: 'Provider timed out' }
  }
  const siblingHistory = render(<CanonicalGroupHistory binding={binding} events={[rateLimited, unknown]} />)
  expect([...siblingHistory.container.querySelectorAll('[data-room-notice] p')].map(node => node.textContent)).toEqual([
    `${labels.turnFailed}: ${labels.reasonProviderRate}`,
    `${labels.turnFailed}: Provider timed out`
  ])
  siblingHistory.unmount()

  const rateActivity = canonicalActivityFromEvent(rateLimited, members)!
  expect(groupActivityLabel({ at: 1, epoch: 0, ...rateActivity })).toBe(
    `Helper ${translateBotsIn(locale)('group.activityFailed')} — ${labels.reasonProviderRate}`
  )
})

it.each(Object.keys(CANONICAL_GROUP_LOCALES) as (keyof typeof CANONICAL_GROUP_LOCALES)[])('localizes exhausted custom endpoint API error copy across group activity, history, and chips in %s', locale => {
  selection.locale = locale
  setRuntimeI18nLocale(locale)
  setPluginCtx({ i18n: { t: translateBotsIn(locale) } } as never)
  const labels = CANONICAL_GROUP_LOCALES[locale as keyof typeof CANONICAL_GROUP_LOCALES]
  const core = resolveTranslations(locale)
  const summary = 'could not connect to stream: Bad Request {"error":{"message":"bad"}}'
  const rawError =
    "Custom endpoint didn't answer after 3 attempts — it looks temporarily unavailable. " +
    'Wait a minute and send /retry, or switch models with /model. ' +
    `To avoid this in future, add a backup provider with \`hermes fallback add\`.\n\nProvider said: ${summary}`
  const expectedHead = core.notifications.errors.providerRetriesExhausted(
    'unknown',
    core.billingBlock.customProvider,
    '3',
    null
  )
  const expectedFull = `${expectedHead}\n\n${core.notifications.errors.providerSaid(summary)}`
  const members = [{ name: 'Helper', title: '' }]
  const failed = {
    seq: 2,
    kind: 'turn.failed',
    payload: { member_id: 'Helper', discussion_event_id: 'discussion', reason_code: 'unknown', error: rawError }
  }

  const activity = canonicalActivityFromEvent(failed, members)!
  const activityLine = groupActivityLabel({ at: 1, epoch: 0, ...activity }, undefined, locale)
  expect(activityLine).toBe(`Helper ${translateBotsIn(locale)('group.activityFailed')} — ${expectedFull}`)

  const history = render(<CanonicalGroupHistory binding={binding} events={[failed]} />)
  expect(history.container.querySelector('[data-room-notice] p')?.textContent).toBe(
    `${labels.turnFailed}: ${expectedFull}`
  )
  history.unmount()

  const status = memberStatus('Helper', [], memberOutcomes([
    { seq: 1, event_id: 'discussion', kind: 'message.user', payload: {} },
    failed
  ]))
  expect(memberStatusText(status, labels)).toBe(`${labels.statusFailed} · ${expectedHead}`)
  const chip = render(<MemberStatusChip avatar={null} labels={labels} name="Helper" status={status} />)
  expect(chip.container.querySelector('[title]')?.getAttribute('title')).toBe(`Helper · ${expectedFull}`)
  chip.unmount()

  if (locale !== 'en') {
    expect(activityLine).not.toContain('Custom endpoint')
    expect(activityLine).not.toContain('temporarily unavailable')
    expect(activityLine).not.toContain('Provider said:')
  }
})

it.each(Object.keys(CANONICAL_GROUP_LOCALES) as (keyof typeof CANONICAL_GROUP_LOCALES)[])('localizes truncated and full safety-filter refusal copy across group activity in %s', locale => {
  selection.locale = locale
  setRuntimeI18nLocale(locale)
  setPluginCtx({ i18n: { t: translateBotsIn(locale) } } as never)
  const core = resolveTranslations(locale)
  const rawError =
    "⚠️ Custom endpoint's safety filter refused this request, so the model didn't answer. " +
    "That message has been left out of this conversation, so you're not stuck — just ask something else and you can keep going. " +
    'Rewording it, removing any sensitive attachments, or switching models with /model can also help. ' +
    'If a later message is refused too, start a new chat with /new (in a Bot Chat, Archive it from its tab menu).\n\n' +
    'Provider said: Content Exists Risk'
  const expectedHead = `⚠️ ${core.notifications.errors.providerContentPolicyRefused(core.billingBlock.customProvider)}`
  const truncatedReason = groupFailureDetail(rawError)
  const activityLine = groupActivityLabel(
    { at: 1, epoch: 0, kind: 'failed', member: 'Helper', reason: truncatedReason },
    undefined,
    locale
  )

  expect(activityLine).toBe(`Helper ${translateBotsIn(locale)('group.activityFailed')} — ${expectedHead}`)

  if (locale !== 'en') {
    expect(activityLine).not.toContain('Custom endpoint')
    expect(activityLine).not.toContain('safety filter refused')
  }
})

