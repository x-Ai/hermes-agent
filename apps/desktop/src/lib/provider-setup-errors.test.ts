import { describe, expect, it } from 'vitest'

import { type Locale, resolveTranslations, TRANSLATIONS } from '@/i18n'

import {
  isProviderSetupErrorCode,
  isProviderSetupErrorMessage,
  localizeEndpointValidationMessage
} from './provider-setup-errors'

describe('isProviderSetupErrorMessage', () => {
  it('matches generic missing-provider copy', () => {
    expect(isProviderSetupErrorMessage('No inference provider configured. Run `hermes model` to choose one.')).toBe(
      true
    )
    expect(isProviderSetupErrorMessage('No inference provider is configured.')).toBe(true)
    expect(isProviderSetupErrorMessage('No Hermes provider is configured.')).toBe(true)
    expect(isProviderSetupErrorMessage('set an API key (OPENROUTER_API_KEY) in ~/.hermes/.env')).toBe(true)
  })

  it('matches the current auth.no_provider_configured copy in every gateway locale', () => {
    // en / zh / zh-hant / ja leads of locales/*.yaml `auth.no_provider_configured`.
    expect(
      isProviderSetupErrorMessage(
        'Hermes is not connected to any AI provider yet. Run `hermes model` to pick one (the free Nous tier needs no API key).'
      )
    ).toBe(true)
    expect(isProviderSetupErrorMessage('Hermes 尚未连接任何 AI 提供方。运行 `hermes model` 选择一个。')).toBe(true)
    expect(isProviderSetupErrorMessage('Hermes 尚未連接任何 AI 提供方。執行 `hermes model` 選擇一個。')).toBe(true)
    expect(
      isProviderSetupErrorMessage(
        'Hermes はまだどの AI プロバイダーにも接続されていません。`hermes model` を実行して選択してください。'
      )
    ).toBe(true)
  })

  it('matches what agent init actually says on a blank install', () => {
    // tui_gateway/user_messages.py::agent_init_failed_message wrapping agent/agent_init.py's raise.
    expect(
      isProviderSetupErrorMessage(
        'Hermes could not start the assistant for this session. Details: No LLM provider configured. Run `hermes model` to select a provider, or run `hermes setup` for first-time configuration. Check the model and provider with /model, or run `hermes setup` in a terminal to reconfigure.'
      )
    ).toBe(true)
  })

  it('matches an explicit provider that has no credentials', () => {
    // agent/auxiliary_unavailable.py::missing_provider_credentials_message, both shapes.
    expect(
      isProviderSetupErrorMessage(
        "Provider 'openai' is set in config.yaml but no API key was found. Set the OPENAI_API_KEY environment variable, or switch to a different provider with `hermes model`."
      )
    ).toBe(true)
    expect(
      isProviderSetupErrorMessage(
        "Provider 'anthropic' is set in config.yaml but no credentials were found. Run `hermes auth add anthropic` to sign in, or switch to a different provider with `hermes model`."
      )
    ).toBe(true)
  })

  it('reads the gateway code in preference to any sentence', () => {
    expect(isProviderSetupErrorCode('provider_not_configured')).toBe(true)
    expect(isProviderSetupErrorCode('disk_full')).toBe(false)
    expect(isProviderSetupErrorCode(undefined)).toBe(false)
  })

  it('matches the exact empty-key warning emitted in session.info', () => {
    expect(
      isProviderSetupErrorMessage("No API key configured for provider 'openrouter'. First message will fail.")
    ).toBe(true)
  })

  it('does not match bare env var mentions from auxiliary warnings', () => {
    expect(isProviderSetupErrorMessage('OPENROUTER_API_KEY not set')).toBe(false)
    expect(isProviderSetupErrorMessage('Run `hermes setup` or set OPENROUTER_API_KEY.')).toBe(false)
    expect(
      isProviderSetupErrorMessage(
        '⚠ No auxiliary LLM provider configured — context compression will drop middle turns without a summary. Run `hermes setup` or set OPENROUTER_API_KEY.'
      )
    ).toBe(false)
    expect(isProviderSetupErrorMessage('OPENAI_API_KEY missing')).toBe(false)
    expect(isProviderSetupErrorMessage('ANTHROPIC_API_KEY not found')).toBe(false)
  })

  it('does not match non-provider runtime failures', () => {
    expect(
      isProviderSetupErrorMessage('Selected runtime is not available. setup.status reports configured credentials.')
    ).toBe(false)
  })

  it('returns false for empty input', () => {
    expect(isProviderSetupErrorMessage('')).toBe(false)
    expect(isProviderSetupErrorMessage(null)).toBe(false)
    expect(isProviderSetupErrorMessage(undefined)).toBe(false)
  })
})

describe('localizeEndpointValidationMessage', () => {
  const LOCALES = Object.keys(TRANSLATIONS) as Locale[]

  it.each(LOCALES)('localizes custom endpoint and provider probe messages in %s', locale => {
    const ce = resolveTranslations(locale).settings.customEndpoints

    const cases: Array<[string, string]> = [
      ['Enter an endpoint URL first.', ce.enterUrlFirst],
      ['The endpoint rejected the API key.', ce.authRejected],
      ['Could not reach https://relay.example/v1/models.', ce.unreachable('https://relay.example/v1/models')],
      ['Endpoint returned HTTP 502.', ce.httpError('502')],
      [
        'Connected to https://relay.example/v1/models, but it returned text/html instead of a JSON model list — the URL may be an SPA catch-all or a wrong base URL, not an OpenAI-compatible API.',
        ce.nonJsonModelsResponse('https://relay.example/v1/models', 'text/html')
      ],
      [
        'Connected to https://relay.example/v1/models, but it returned a non-JSON body instead of a JSON model list — the URL may be an SPA catch-all or a wrong base URL, not an OpenAI-compatible API.',
        ce.nonJsonModelsResponse('https://relay.example/v1/models', ce.nonJsonBody)
      ],
      [
        'Connected to https://relay.example/v1/models, but its response is not an OpenAI-compatible model list.',
        ce.invalidModelsResponse('https://relay.example/v1/models')
      ],
      [
        'Connected to https://relay.example/v1/models, but it advertised no models. Start a model on that endpoint and try again.',
        ce.connectedNoModelsRetry('https://relay.example/v1/models')
      ],
      [
        'https://relay.example/v1/models answered, but POST /chat/completions returned HTTP 404: this host does not serve the Chat Completions API. Pick the API mode it does serve.',
        ce.transportRouteUnsupported('https://relay.example/v1', '/chat/completions', '404', 'Chat Completions')
      ],
      ['Enter a value first.', ce.enterValueFirst],
      [
        'https://relay.example/v1/models answered HTTP 503.',
        ce.endpointAnsweredHttp('https://relay.example/v1/models', '503')
      ],
      ['Could not reach the provider to verify the key.', ce.providerVerifyUnreachable],
      ['That API key was rejected. Double-check it and try again.', ce.providerKeyRejected],
      ['Provider returned HTTP 500 for this key.', ce.providerKeyHttpError('500')]
    ]

    for (const [raw, expected] of cases) {
      const actual = localizeEndpointValidationMessage(raw, locale)
      expect(actual).toBe(expected)

      if (locale !== 'en') {
        expect(actual).not.toBe(raw)
      }
    }
  })

  it('passes unknown and already-localized messages through untouched', () => {
    expect(localizeEndpointValidationMessage('端点拒绝了该 API 密钥', 'zh')).toBe('端点拒绝了该 API 密钥')
    expect(localizeEndpointValidationMessage('custom backend message', 'zh')).toBe('custom backend message')
    expect(localizeEndpointValidationMessage('', 'zh')).toBe('')
  })
})
