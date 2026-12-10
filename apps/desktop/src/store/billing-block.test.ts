import type { BillingBlock } from '@hermes/shared'
import { beforeEach, expect, test, vi } from 'vitest'

vi.mock('@/lib/external-link', () => ({ openExternalLink: vi.fn() }))

import { resolveTranslations } from '@/i18n'
import { openExternalLink } from '@/lib/external-link'

import {
  $billingBlock,
  $billingSettingsRequest,
  billingMessage,
  billingTitle,
  clearBillingBlock,
  runBillingRecovery,
  setBillingBlock
} from './billing-block'

function makeBlock(overrides: Partial<BillingBlock> = {}): BillingBlock {
  return {
    billing_url: 'https://platform.openai.com/settings/organization/billing',
    is_nous: false,
    message: 'You are out of credits.',
    model: 'gpt-5',
    provider: 'openai',
    provider_label: 'OpenAI',
    ...overrides
  }
}

beforeEach(() => {
  $billingBlock.set(null)
  $billingSettingsRequest.set(0)
  vi.clearAllMocks()
})

test('clearBillingBlock scoped to a session leaves a different session block intact', () => {
  setBillingBlock('s1', makeBlock())
  clearBillingBlock('s2')
  expect($billingBlock.get()).not.toBeNull()

  clearBillingBlock('s1')
  expect($billingBlock.get()).toBeNull()
})

test('clearBillingBlock with no arg clears any active block', () => {
  setBillingBlock('s1', makeBlock())
  clearBillingBlock()
  expect($billingBlock.get()).toBeNull()
})

test('runBillingRecovery routes Nous to in-app Settings, never an external link', () => {
  runBillingRecovery(makeBlock({ is_nous: true, provider: 'nous', provider_label: 'Nous Portal' }))
  expect($billingSettingsRequest.get()).toBe(1)
  expect(openExternalLink).not.toHaveBeenCalled()
})

test('runBillingRecovery deep-links a third-party provider to its billing page', () => {
  const block = makeBlock({ billing_url: 'https://openrouter.ai/settings/credits', provider: 'openrouter' })
  runBillingRecovery(block)
  expect(openExternalLink).toHaveBeenCalledWith('https://openrouter.ai/settings/credits')
  expect($billingSettingsRequest.get()).toBe(0)
})

test('runBillingRecovery falls back to in-app settings when a provider has no URL', () => {
  runBillingRecovery(makeBlock({ billing_url: null, provider: 'custom' }))
  expect(openExternalLink).not.toHaveBeenCalled()
  expect($billingSettingsRequest.get()).toBe(1)
})

// The block the gateway sends for the bare custom route (agent/billing_links.py title-cases the slug).
const CUSTOM_WALL = makeBlock({
  billing_url: null,
  message:
    'Custom reported that billing, credits, or account entitlement is exhausted for agy-tui/gemini-4-neon.\n' +
    'Add credits or update billing with that provider, then retry.',
  model: 'agy-tui/gemini-4-neon',
  provider: 'custom',
  provider_label: 'Custom'
})

test('a zh UI words a custom endpoint wall in Chinese, provider name included', () => {
  const copy = resolveTranslations('zh').billingBlock

  expect(billingTitle(CUSTOM_WALL, copy)).toBe('额度已用尽 — 自定义端点')
  expect(billingMessage(CUSTOM_WALL, copy)).toBe('自定义端点：agy-tui/gemini-4-neon 的账单、额度或账户权益已用尽')
})

test('a named custom endpoint keeps its own name, and an Anthropic wall hedges when unverified', () => {
  const copy = resolveTranslations('zh').billingBlock

  expect(billingTitle(makeBlock({ provider: 'custom:lab', provider_label: 'Custom:Lab' }), copy)).toBe(
    '额度已用尽 — lab'
  )
  expect(
    billingMessage(makeBlock({ model: '', provider: 'anthropic', provider_label: 'Anthropic', unverified: true }), copy)
  ).toMatch(/^Anthropic：你的 Claude 订阅在 所选模型 上的用量可能已用尽/)
})

test('Nous guidance passes through and an empty message falls back to the generic line', () => {
  const copy = resolveTranslations('zh').billingBlock

  expect(billingMessage(makeBlock({ is_nous: true, message: 'Top up at portal\nmore' }), copy)).toBe('Top up at portal')
  expect(billingMessage(makeBlock({ message: '' }), copy)).toBe(copy.fallbackMessage)
})
