import type { BillingBlock } from '@hermes/shared'
import { atom } from 'nanostores'

import type { Translations } from '@/i18n'
import { openExternalLink } from '@/lib/external-link'

/**
 * The active inference billing wall, if any. Set from the gateway
 * `message.complete` / `error` event when a turn fails with
 * `FailoverReason.billing` (see `agent/billing_links.py`). One global slot: a
 * credit wall on the active session's provider is the whole app's problem, and
 * the newest block wins. Cleared when a new turn starts or the user dismisses.
 */
export interface ActiveBillingBlock {
  block: BillingBlock
  sessionId: string
  at: number
}

export const $billingBlock = atom<ActiveBillingBlock | null>(null)

/**
 * Navigation intent counter. A toast fired outside React (or any surface
 * without router context) bumps this to ask the shell — which owns
 * `useNavigate` — to open Settings → Billing in-app. See `contrib/wiring.tsx`.
 */
export const $billingSettingsRequest = atom(0)

export function setBillingBlock(sessionId: string, block: BillingBlock): void {
  $billingBlock.set({ at: Date.now(), block, sessionId })
}

export function clearBillingBlock(sessionId?: string): void {
  const current = $billingBlock.get()

  if (!current) {
    return
  }

  // A scoped clear (new turn on session X) must not wipe a block raised by a
  // different session's provider.
  if (sessionId && current.sessionId !== sessionId) {
    return
  }

  $billingBlock.set(null)
}

export function requestBillingSettings(): void {
  $billingSettingsRequest.set($billingSettingsRequest.get() + 1)
}

/**
 * The single recovery action for a billing wall, shared by the toast and the
 * in-chat banner so both behave identically: Nous routes to the in-app
 * Settings → Billing surface; a third-party provider deep-links to its own
 * billing page (falling back to the in-app surface only if we have no URL).
 */
export function runBillingRecovery(block: BillingBlock): void {
  if (block.is_nous) {
    requestBillingSettings()

    return
  }

  if (block.billing_url) {
    openExternalLink(block.billing_url)

    return
  }

  requestBillingSettings()
}

export function billingCtaLabel(block: BillingBlock, copy: { addCredits: string; openBilling: string }): string {
  return block.is_nous ? copy.openBilling : copy.addCredits
}

type BillingCopy = Translations['billingBlock']

/** The provider as the wall names it. agent/billing_links.py title-cases an uncatalogued slug, so the bare
 *  `custom` route arrives as "Custom" and a named endpoint as "Custom:Lab": the first is a localized label,
 *  the second its endpoint name. */
export function billingProviderLabel(block: BillingBlock, copy: BillingCopy): string {
  const raw = block.provider.trim()
  const slug = raw.toLowerCase()

  if (slug === 'custom') {
    return copy.customProvider
  }

  if (slug.startsWith('custom:')) {
    return raw.slice('custom:'.length) || copy.customProvider
  }

  return block.provider_label.trim() || raw
}

export function billingTitle(block: BillingBlock, copy: BillingCopy): string {
  return block.is_nous ? copy.titleNous : copy.titleProvider(billingProviderLabel(block, copy))
}

/** One line under the title. A third-party wall's `message` is agent/conversation_loop.py's English
 *  guidance, whose first line only restates the block's own fields, so it is re-worded from them; Nous's
 *  comes from the live portal account and passes through. */
export function billingMessage(block: BillingBlock, copy: BillingCopy): string {
  const firstLine = (block.message || '').split('\n')[0]?.trim() ?? ''

  if (!firstLine) {
    return copy.fallbackMessage
  }

  if (block.is_nous) {
    return firstLine
  }

  const provider = billingProviderLabel(block, copy)
  const model = block.model.trim() || copy.selectedModel

  if (block.provider.trim().toLowerCase() === 'anthropic') {
    return block.unverified
      ? copy.subscriptionMaybeExhausted(provider, model)
      : copy.subscriptionExhausted(provider, model)
  }

  return copy.providerExhausted(provider, model)
}
