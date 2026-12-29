import * as sdk from '@hermes/plugin-sdk'

import type { GroupReasonMessages } from './group-reason-locales'

const localizeApiErrorMessage =
  typeof sdk === 'undefined' || !('localizeApiErrorMessage' in sdk) ? undefined : sdk.localizeApiErrorMessage

// The gateway's shared bot failure vocabulary plus group scheduling reasons.
const REASON_LABELS = new Map<string, keyof GroupReasonMessages>([
  ['member_unavailable', 'reasonMemberUnavailable'],
  ['member_not_reached', 'reasonMemberUnavailable'],
  ['runtime_offline', 'reasonRuntimeOffline'],
  ['queued_expired', 'reasonQueuedExpired'],
  ['delivery_timeout', 'reasonDeliveryTimeout'],
  ['agent_blocked', 'reasonAgentBlocked'],
  ['cancelled', 'reasonCancelled'],
  ['provider_auth_or_access', 'reasonProviderAuth'],
  ['provider_quota_limit', 'reasonProviderQuota'],
  ['provider_rate_limit', 'reasonProviderRate'],
  ['rate_limited', 'reasonProviderRate'],
  ['provider_server_error', 'reasonProviderServer'],
  ['context_overflow', 'reasonContextOverflow'],
  ['missing_config', 'reasonMissingConfig'],
  ['model_unavailable', 'reasonModelUnavailable'],
  ['target_scope_unresolved', 'reasonTargetScope'],
  ['superseded_by_newer_user_event', 'reasonSuperseded'],
  ['turn_deadline_exceeded', 'reasonDeadline'],
  ['This Group Chat turn exceeded its configured time limit and was stopped.', 'reasonDeadline'],
  ['prepare_failed', 'reasonPrepareFailed'],
  ['slot_wait_timeout', 'reasonSlotWait'],
  ['target_busy', 'reasonTargetBusy'],
  ['member gateway restarted', 'reasonGatewayRestarted']
])

export function isKnownGroupReason(reason: string | undefined): boolean {
  return Boolean(reason && REASON_LABELS.has(reason.trim()))
}

/** Codes never reach the screen. Unknown codes add no detail; free text survives
 *  with Hermes-owned API failure framing localized for the reader. */
export function groupReasonText(reason: string | undefined, labels: GroupReasonMessages, locale?: string): string {
  const text = reason?.trim() ?? ''
  const key = REASON_LABELS.get(text)

  if (key) {return labels[key]}

  if (/^[a-z][\w.:-]*$/i.test(text) || text === 'member turn cancelled') {
    return ''
  }

  return typeof localizeApiErrorMessage === 'function' ? localizeApiErrorMessage(text, locale as never) : text
}
