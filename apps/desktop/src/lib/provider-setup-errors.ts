import { type Locale, translateForLocale, translateNow } from '@/i18n'

// Fallback for gateways that send no `code` on the error event. Every alternative here is a
// sentence the backend actually produces today: `agent_init` raises "No LLM provider configured"
// on a blank install and `missing_provider_credentials_message()` the "is set in config.yaml
// but …" form, and both arrive wrapped in `agent_init_failed_message()`. Matching is by the
// noun phrase, never the surrounding wording, and deliberately NOT by "provider configured"
// alone: the auxiliary-model warning says "No auxiliary LLM provider configured" and is not a
// provider-setup failure. The tail mirrors the backend's `auth.no_provider_configured` copy
// (locales/*.yaml) in every locale the gateway may already have localized it to.
const PROVIDER_SETUP_ERROR_RE =
  /No (?:inference|Hermes|LLM) provider(?: is)? configured|Hermes is not connected to any AI provider|no_provider_configured|set an API key|is set in config\.yaml but no (?:API key|credentials)|尚未连接任何 AI 提供方|尚未連接任何 AI 提供方|AI プロバイダーにも接続されていません/i

const SESSION_INFO_CREDENTIAL_WARNING_RE = /^No API key configured for provider '[^']*'\. First message will fail\.$/

export function localizeProviderErrorMessage(message: string): string {
  const unknownProvider =
    /^(agent init failed:\s*)?Unknown provider '([^']+)'\.\s+Check 'hermes\s+model' for available providers,\s+or run 'hermes\s+doctor' to diagnose config issues\.$/i.exec(
      message.trim()
    )

  if (!unknownProvider) {
    return message
  }

  return translateNow(
    unknownProvider[1] ? 'notifications.errors.agentInitUnknownProvider' : 'notifications.errors.unknownProvider',
    unknownProvider[2]
  )
}

const EXACT_ENDPOINT_VALIDATION_KEYS: Readonly<Record<string, string>> = {
  'Enter an endpoint URL first.': 'settings.customEndpoints.enterUrlFirst',
  'The endpoint rejected the API key.': 'settings.customEndpoints.authRejected',
  'Enter a value first.': 'settings.customEndpoints.enterValueFirst',
  'Could not reach the provider to verify the key.': 'settings.customEndpoints.providerVerifyUnreachable',
  'That API key was rejected. Double-check it and try again.': 'settings.customEndpoints.providerKeyRejected'
}

/** Localize backend endpoint/key validation messages from `hermes_cli/web_routers/config_env.py`
 *  (`/api/providers/custom-endpoints/validate` and `/api/providers/validate`). Unknown or already
 *  localized messages pass through verbatim. */
export function localizeEndpointValidationMessage(message: string, locale?: Locale): string {
  const text = message.trim()

  if (!text) {
    return message
  }

  const translate = (key: string, ...args: unknown[]) =>
    locale ? translateForLocale(locale, key, ...args) : translateNow(key, ...args)

  const exactKey = EXACT_ENDPOINT_VALIDATION_KEYS[text]

  if (exactKey) {
    return translate(exactKey)
  }

  const unreachable = /^Could not reach (.+)\.$/.exec(text)

  if (unreachable) {
    return translate('settings.customEndpoints.unreachable', unreachable[1])
  }

  const httpError = /^Endpoint returned HTTP (\d+)\.$/.exec(text)

  if (httpError) {
    return translate('settings.customEndpoints.httpError', httpError[1])
  }

  const nonJson =
    /^Connected to (.+), but it returned (.+) instead of a JSON model list — the URL may be an SPA catch-all or a wrong base URL, not an OpenAI-compatible API\.$/.exec(
      text
    )

  if (nonJson) {
    const kind = nonJson[2] === 'a non-JSON body' ? translate('settings.customEndpoints.nonJsonBody') : nonJson[2]

    return translate('settings.customEndpoints.nonJsonModelsResponse', nonJson[1], kind)
  }

  const invalidModels = /^Connected to (.+), but its response is not an OpenAI-compatible model list\.$/.exec(text)

  if (invalidModels) {
    return translate('settings.customEndpoints.invalidModelsResponse', invalidModels[1])
  }

  const noModels = /^Connected to (.+), but it advertised no models\. Start a model on that endpoint and try again\.$/.exec(
    text
  )

  if (noModels) {
    return translate('settings.customEndpoints.connectedNoModelsRetry', noModels[1])
  }

  const unsupportedRoute =
    /^(.+)\/models answered, but POST (\/\S+) returned HTTP (\d+): this host does not serve the (.+) API\. Pick the API mode it does serve\.$/.exec(
      text
    )

  if (unsupportedRoute) {
    return translate(
      'settings.customEndpoints.transportRouteUnsupported',
      unsupportedRoute[1],
      unsupportedRoute[2],
      unsupportedRoute[3],
      unsupportedRoute[4]
    )
  }

  const answeredHttp = /^(.+) answered HTTP (\d+)\.$/.exec(text)

  if (answeredHttp) {
    return translate('settings.customEndpoints.endpointAnsweredHttp', answeredHttp[1], answeredHttp[2])
  }

  const providerKeyHttp = /^Provider returned HTTP (\d+) for this key\.$/.exec(text)

  if (providerKeyHttp) {
    return translate('settings.customEndpoints.providerKeyHttpError', providerKeyHttp[1])
  }

  return message
}

/** True when the gateway named this failure itself: preferred over reading the sentence. */
export function isProviderSetupErrorCode(code: null | string | undefined): boolean {
  return code === 'provider_not_configured'
}

export function isProviderSetupErrorMessage(message: null | string | undefined): boolean {
  const text = message?.trim()

  if (!text) {
    return false
  }

  return PROVIDER_SETUP_ERROR_RE.test(text) || SESSION_INFO_CREDENTIAL_WARNING_RE.test(text)
}
