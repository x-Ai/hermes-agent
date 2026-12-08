// Custom endpoints: the API payloads (/api/providers/custom-endpoints and its validation probe) and the model rows,
// limits and capability shapes of the fork's limits table. They stay apart from ./hermes so its size ratchet
// never forces an unrelated move.

/** One `/v1/models` row; a gateway may advertise a reasoning alias
 * (`gpt-5.6-sol-high` → `gpt-5.6-sol` @ `high`) that the bare id list flattens. */
export interface CustomEndpointModelDetail {
  canonical_model?: null | string
  id: string
  reasoning_effort?: null | string
  /** Resolved by the backend for the limits table: the value a blank cell resolves to today
   * (`sources[field]` = `endpoint` | `catalog_provider`) or a catalog suggestion the runtime
   * never applies on its own (`catalog`). Absent = unknown. */
  catalog_ref?: null | string
  context_length?: null | number
  max_input_tokens?: null | number
  max_output_tokens?: null | number
  sources?: null | Record<string, CustomEndpointModelDetailSource>
  supported_efforts?: null | string[]
  supports_reasoning?: boolean | null
  supports_vision?: boolean | null
}

export type CustomEndpointModelDetailSource = 'catalog' | 'catalog_provider' | 'endpoint'

export type CustomEndpointMaxTokensField = '' | 'max_completion_tokens' | 'max_tokens'

/** A model's own protocol (`models.<id>.api_mode`); '' = the endpoint's protocol. Gemini generateContent
 *  runs through the Google provider's native client. */
export type CustomEndpointModelApiMode =
  | ''
  | 'anthropic_messages'
  | 'chat_completions'
  | 'codex_responses'
  | 'gemini_generate_content'

export interface CustomEndpointModelCapabilities {
  supports_reasoning?: boolean | null
  supports_vision?: boolean | null
}

export interface CustomEndpointModelTokenLimits {
  context_length?: number
  max_input_tokens?: number
  max_output_tokens?: number
}

/** Transport pinned on a custom endpoint; `''` = let the runtime auto-detect. Same
 * choices as `hermes model`'s custom-provider setup (#93622). */
/** '' = runtime auto-detect. Gemini generateContent runs through the Google provider's native client. */
export type CustomEndpointApiMode =
  | ''
  | 'anthropic_messages'
  | 'chat_completions'
  | 'codex_responses'
  | 'gemini_generate_content'

export interface CustomEndpoint {
  api_key_preview?: null | string
  api_mode?: CustomEndpointApiMode
  /** Anthropic-wire auth pin ('' = auto-detect). */
  auth_scheme?: string
  base_url: string
  context_length?: null | number
  discover_models: boolean
  has_api_key: boolean
  id: string
  is_current?: boolean
  /** Legacy provider-wide output cap returned for migration. */
  max_output_tokens?: null | number
  model: string
  /** Explicit total context windows keyed by exact model id. */
  model_context_lengths?: Record<string, number>
  /** Canonical exact-model total context, input cap and output cap. */
  model_token_limits?: Record<string, CustomEndpointModelTokenLimits>
  /** What each saved model's blank cells resolve to (catalog + the runtime's /models memo); older
   * backends omit it. */
  model_details?: CustomEndpointModelDetail[]
  models: string[]
  name: string
  source?: string
  /** Pinned HTTP User-Agent ('' = SDK default). */
  user_agent?: string
  /** Provider-wide budgets; per-model `model_token_limits` win. */
  default_token_limits?: CustomEndpointModelTokenLimits
  /** Every extra header sent to this endpoint (User-Agent included). */
  extra_headers?: Record<string, string>
  /** Merged into every request body. */
  extra_body?: Record<string, unknown>
  /** '' = endpoint decides; else the Chat Completions output-cap field. */
  max_tokens_field?: CustomEndpointMaxTokensField
  catalog_provider?: string
  /** Per-model capability pins from the `models` rows. */
  model_capabilities?: Record<string, CustomEndpointModelCapabilities>
  /** Per-model protocol pins from the `models` rows (unpinned models are absent). */
  model_api_modes?: Record<string, CustomEndpointModelApiMode>
}

export interface CustomEndpointsResponse {
  current: {
    base_url: string
    model: string
    provider: string
  }
  endpoints: CustomEndpoint[]
  id?: string
  ok?: boolean
}

export interface CustomEndpointUpdate {
  api_key?: string
  api_mode?: CustomEndpointApiMode
  /** '' clears the Anthropic auth-header pin. */
  auth_scheme?: string
  base_url: string
  context_length?: null | number
  discover_models?: boolean
  id?: string
  make_default?: boolean
  max_output_tokens?: null | number
  model: string
  model_details?: CustomEndpointModelDetail[]
  model_context_lengths?: Record<string, null | number>
  model_token_limits?: Record<
    string,
    {
      context_length: null | number
      max_input_tokens: null | number
      max_output_tokens: null | number
    }
  >
  models?: string[]
  name: string
  /** '' clears the User-Agent override. */
  user_agent?: string
  /** Provider-wide budgets; a `null` field clears it. Omit to leave them alone. */
  default_token_limits?: {
    context_length: null | number
    max_input_tokens: null | number
    max_output_tokens: null | number
  }
  /** Full header map (replaces the stored one; {} clears). */
  extra_headers?: Record<string, string>
  /** Full extra body (replaces the stored one; {} clears). */
  extra_body?: Record<string, unknown>
  max_tokens_field?: CustomEndpointMaxTokensField
  catalog_provider?: string
  /** `null` on a field clears that pin. */
  model_capabilities?: Record<string, { supports_reasoning: boolean | null; supports_vision: boolean | null }>
  /** '' clears a model back to the endpoint's protocol. */
  model_api_modes?: Record<string, CustomEndpointModelApiMode>
}

export interface CustomEndpointValidationResponse {
  message: string
  /** Older backends send only `models`. */
  model_details?: CustomEndpointModelDetail[]
  models: string[]
  ok: boolean
  reachable: boolean
  // Base URL that actually served /models (the entered URL or its /v1 variant); persist this one.
  resolved_base_url?: string
  /** The transport whose route the backend probed (pinned api_mode, or the runtime's URL auto-detect). */
  transport_checked?: CustomEndpointApiMode
}
