import { useStore } from '@nanostores/react'
import { type Dispatch, type ReactNode, type SetStateAction, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { SegmentedControl } from '@/components/ui/segmented-control'
import {
  activateCustomEndpoint,
  deleteCustomEndpoint,
  getCustomEndpoints,
  saveCustomEndpoint,
  validateCustomEndpoint
} from '@/hermes'
import { useI18n } from '@/i18n'
import type { Translations } from '@/i18n/types'
import { triggerHaptic } from '@/lib/haptics'
import { Check, Globe, Loader2, Plus, Save, Trash2, Zap } from '@/lib/icons'
import { localizeEndpointValidationMessage } from '@/lib/provider-setup-errors'
import { cn } from '@/lib/utils'
import { confirm } from '@/store/confirm'
import { notify, notifyError } from '@/store/notifications'
import { $profiles } from '@/store/profile'
import { $settingsRequestProfile, setSettingsScope } from '@/store/settings-scope'
import { usePortalShell } from '@/store/shell-variant'
import type { CustomEndpoint, CustomEndpointApiMode, CustomEndpointUpdate } from '@/types/hermes_custom_endpoint'
import type {
  CustomEndpointMaxTokensField,
  CustomEndpointModelApiMode,
  CustomEndpointModelDetail,
  CustomEndpointModelDetailSource
} from '@/types/hermes_custom_endpoint'

import { ComboboxInput } from './combobox-input'
import { EmptyState, Pill, SectionHeading, SettingsContent, SettingsSkeleton } from './primitives'
import { SettingsProfileScope, useSettingsRequestScope } from './profile-scope'
import { SettingsCard, SettingsGroup, SettingsOverview } from './settings-card'

interface CustomEndpointsSettingsProps {
  /** The standalone Providers page's sub-view switcher (Portal only). */
  header?: ReactNode
  onConfigSaved?: () => void
  onMainModelChanged?: (provider: string, model: string) => void
}

/** A row the scoped profile reads through from the main profile (`profile.yaml` `share_providers`):
 *  the backend lists it with `source: default-profile`, refuses to write it here, and still lets
 *  this profile use it. */
const isSharedEndpoint = (endpoint: Pick<CustomEndpoint, 'source'>) => endpoint.source === 'default-profile'

type CustomEndpointsCopy = Translations['settings']['customEndpoints']

/** The editor's copy-driven field tables: the three token budgets, the two capability pins and the
 *  pin's tri-state options. */
function editorFields(ce: CustomEndpointsCopy) {
  const tokenLimitFields = [
    { key: 'contextLength', label: ce.contextWindowLabel },
    { key: 'maxInputTokens', label: ce.maxInputLabel },
    { key: 'maxOutputTokens', label: ce.maxOutputLabel }
  ] as const

  const capabilityFields = [
    { key: 'supportsVision', label: ce.visionLabel },
    { key: 'supportsReasoning', label: ce.reasoningLabel }
  ] as const

  const capabilityOptions: readonly { id: CapabilityPin; label: string }[] = [
    { id: '', label: ce.capabilityAuto },
    { id: 'yes', label: ce.capabilityYes },
    { id: 'no', label: ce.capabilityNo }
  ]

  const apiModeLabels: Record<Exclude<CustomEndpointModelApiMode, ''>, string> = {
    anthropic_messages: ce.apiModeMessages,
    chat_completions: ce.apiModeChat,
    codex_responses: ce.apiModeResponses,
    gemini_generate_content: ce.apiModeGemini
  }

  return { apiModeLabels, capabilityFields, capabilityOptions, tokenLimitFields }
}

/** The Chat Completions output-cap field matters while the endpoint or any one model speaks that wire. */
function speaksChatCompletions(form: EndpointForm) {
  return (
    form.apiMode === '' ||
    form.apiMode === 'chat_completions' ||
    Object.values(form.modelApiModes).includes('chat_completions')
  )
}

interface ModelApiModeSelectProps {
  form: EndpointForm
  model: string
  setForm: Dispatch<SetStateAction<EndpointForm>>
}

/** A model's own protocol. Unpinned (Auto), it speaks the endpoint's, which the tooltip names once the endpoint pins one:
 *  spelled out in the option, the column would have to fit "Auto (Gemini generateContent)". */
function ModelApiModeSelect({ form, model, setForm }: ModelApiModeSelectProps) {
  const { t } = useI18n()
  const ce = t.settings.customEndpoints
  const { apiModeLabels } = editorFields(ce)

  const onChange = (value: CustomEndpointModelApiMode) =>
    setForm(current => ({ ...current, modelApiModes: { ...current.modelApiModes, [model]: value } }))

  return (
    <label className="grid gap-1 text-[0.66rem] sm:block">
      <span className="sm:sr-only">{ce.modelApiModeLabel}</span>
      <select
        aria-label={`${ce.modelApiModeLabel}: ${model}`}
        className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
        onChange={event => onChange(event.target.value as CustomEndpointModelApiMode)}
        title={form.apiMode ? ce.capabilityAutoResolved(apiModeLabels[form.apiMode]) : undefined}
        value={form.modelApiModes[model] ?? ''}
      >
        <option value="">{ce.apiModeAuto}</option>
        {MODEL_API_MODE_IDS.map(id => (
          <option key={id} value={id}>
            {apiModeLabels[id]}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Save needs a named, routable, parsable form that this profile may write: a shared endpoint is
 *  edited in the main profile. */
function canSaveEndpoint(form: EndpointForm, invalidTokenLimit: boolean, invalidExtraBody: boolean, shared: boolean) {
  return Boolean(
    form.name.trim() && form.baseUrl.trim() && form.model.trim() && !invalidTokenLimit && !invalidExtraBody && !shared
  )
}

/** The row the editor opens with after a load: the endpoint a main-profile jump asked for, else the
 *  active one, else the first. */
function endpointToEdit(endpoints: CustomEndpoint[], wanted: null | string): CustomEndpoint | undefined {
  return (
    (wanted ? endpoints.find(endpoint => endpoint.id === wanted) : undefined) ??
    endpoints.find(endpoint => endpoint.is_current) ??
    endpoints[0]
  )
}

interface EndpointRowProps {
  activating: null | string
  deleting: null | string
  endpoint: CustomEndpoint
  onActivate: (endpoint: CustomEndpoint) => void
  onDelete: (endpoint: CustomEndpoint) => void
  onSelect: (endpoint: CustomEndpoint) => void
  selected: boolean
}

function EndpointRow({ activating, deleting, endpoint, onActivate, onDelete, onSelect, selected }: EndpointRowProps) {
  const { t } = useI18n()
  const redesign = usePortalShell()
  const ce = t.settings.customEndpoints
  const shared = isSharedEndpoint(endpoint)

  return (
    <div
      className={cn(
        'grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center',
        redesign ? 'portal-row-bleed-hover global-settings-card-body py-4' : 'p-3',
        !redesign && selected && 'bg-accent/40'
      )}
      data-selected={selected ? 'true' : undefined}
    >
      <button
        aria-current={selected ? 'true' : undefined}
        className="min-w-0 text-left"
        onClick={() => onSelect(endpoint)}
        type="button"
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium">{endpoint.name}</span>
          {endpoint.is_current && (
            <Pill tone="primary">
              <Check className="size-3" />
              {ce.active}
            </Pill>
          )}
          {endpoint.source === 'direct-config' && <Pill>config.yaml</Pill>}
          {shared && <Pill>{t.sharedProviders.badge}</Pill>}
        </div>
        <div className="mt-1 truncate font-mono text-[0.7rem] text-muted-foreground">{endpoint.base_url}</div>
        <div className="mt-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
          <span>{endpoint.model}</span>
          {endpoint.has_api_key && <span>{endpoint.api_key_preview ?? ce.apiKeySet}</span>}
        </div>
      </button>
      <div className="flex items-center gap-2 sm:justify-end">
        <Button
          disabled={endpoint.is_current || activating === endpoint.id}
          onClick={() => onActivate(endpoint)}
          size="sm"
          variant="outline"
        >
          {activating === endpoint.id ? <Loader2 className="animate-spin" /> : <Zap />}
          {ce.use}
        </Button>
        {endpoint.source !== 'direct-config' && !shared && (
          <Button
            aria-label={ce.deleteEndpoint}
            className="hover:text-destructive"
            disabled={deleting === endpoint.id}
            onClick={() => onDelete(endpoint)}
            size="icon-sm"
            variant="ghost"
          >
            {deleting === endpoint.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
          </Button>
        )}
      </div>
    </div>
  )
}

/** The User-Agent the endpoint sees, with a browser preset for relays and WAFs that only accept browser-like agents. */
function UserAgentField({ form, setForm }: Omit<ModelApiModeSelectProps, 'model'>) {
  const ce = useI18n().t.settings.customEndpoints

  return (
    <div className="grid gap-1.5 text-xs text-muted-foreground">
      <label className="grid gap-1.5">
        {ce.userAgentLabel}
        <Input
          onChange={event => setForm(current => ({ ...current, userAgent: event.target.value }))}
          placeholder={BROWSER_USER_AGENT_PRESET}
          value={form.userAgent}
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={() => setForm(current => ({ ...current, userAgent: BROWSER_USER_AGENT_PRESET }))}
          size="sm"
          type="button"
          variant="outline"
        >
          {ce.useBrowserUserAgent}
        </Button>
        <span className="text-[0.66rem] leading-4 text-muted-foreground/80">{ce.userAgentHint}</span>
      </div>
    </div>
  )
}

/** Extra request headers sent with every call to the endpoint: name/value rows, added and removed in place. */
function ExtraHeadersField({ form, setForm }: Omit<ModelApiModeSelectProps, 'model'>) {
  const { t } = useI18n()
  const ce = t.settings.customEndpoints

  function updateHeaderRow(index: number, patch: Partial<HeaderRow>) {
    setForm(current => ({
      ...current,
      extraHeaders: current.extraHeaders.map((row, i) => (i === index ? { ...row, ...patch } : row))
    }))
  }

  return (
    <div className="grid gap-1.5 text-xs text-muted-foreground">
      <span>{ce.extraHeadersLabel}</span>
      <span className="text-[0.66rem] leading-4 text-muted-foreground/80">{ce.extraHeadersHint}</span>
      {form.extraHeaders.map((row, index) => (
        <div className="grid gap-2 sm:grid-cols-[minmax(8rem,1fr)_minmax(0,2fr)_auto]" key={index}>
          <Input
            aria-label={`${ce.headerNamePlaceholder} ${index + 1}`}
            onChange={event => updateHeaderRow(index, { name: event.target.value })}
            placeholder={ce.headerNamePlaceholder}
            value={row.name}
          />
          <Input
            aria-label={`${ce.headerValuePlaceholder} ${index + 1}`}
            onChange={event => updateHeaderRow(index, { value: event.target.value })}
            placeholder={ce.headerValuePlaceholder}
            value={row.value}
          />
          <Button
            aria-label={ce.removeHeader}
            onClick={() =>
              setForm(current => ({
                ...current,
                extraHeaders: current.extraHeaders.filter((_, i) => i !== index)
              }))
            }
            size="icon-sm"
            type="button"
            variant="ghost"
          >
            <Trash2 />
          </Button>
        </div>
      ))}
      <div>
        <Button
          onClick={() =>
            setForm(current => ({
              ...current,
              extraHeaders: [...current.extraHeaders, { name: '', value: '' }]
            }))
          }
          size="sm"
          type="button"
          variant="outline"
        >
          <Plus />
          {ce.addHeader}
        </Button>
      </div>
    </div>
  )
}

/** The editor opened on a shared endpoint: it is edited in the main profile, and this profile still uses it. */
function SharedEndpointNotice({ onEditInMain }: { onEditInMain: () => void }) {
  const { t } = useI18n()

  return (
    <div
      className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/50 px-3 py-2 text-xs text-muted-foreground"
      role="status"
    >
      <span>{t.sharedProviders.endpointHint}</span>
      <Button onClick={onEditInMain} size="sm" type="button" variant="outline">
        {t.sharedProviders.editInMain}
      </Button>
    </div>
  )
}

interface ModelTokenLimitForm {
  contextLength: string
  maxInputTokens: string
  maxOutputTokens: string
}

type CapabilityPin = '' | 'no' | 'yes'

interface ModelCapabilityForm {
  supportsReasoning: CapabilityPin
  supportsVision: CapabilityPin
}

interface HeaderRow {
  name: string
  value: string
}

interface EndpointForm {
  apiKey: string
  apiMode: CustomEndpointApiMode
  authScheme: string
  baseUrl: string
  catalogProvider: string
  defaultTokenLimits: ModelTokenLimitForm
  discoverModels: boolean
  extraBody: string
  extraHeaders: HeaderRow[]
  id: string
  makeDefault: boolean
  maxTokensField: CustomEndpointMaxTokensField
  model: string
  modelApiModes: Record<string, CustomEndpointModelApiMode>
  modelCapabilities: Record<string, ModelCapabilityForm>
  modelTokenLimits: Record<string, ModelTokenLimitForm>
  name: string
  userAgent: string
}

/** Opt-in preset for relays/WAFs that only accept browser-like agents. Never a default: the SDK
 * identity is the truthful one, and some endpoints key features on it (e.g. coding relays). */
export const BROWSER_USER_AGENT_PRESET =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Safari/537.36'

// A model's own protocol: '' = the endpoint's. The endpoint's own adds '' = runtime auto-detect.
const MODEL_API_MODE_IDS: readonly Exclude<CustomEndpointModelApiMode, ''>[] = [
  'chat_completions',
  'codex_responses',
  'anthropic_messages',
  'gemini_generate_content'
]

const API_MODE_IDS: readonly CustomEndpointApiMode[] = ['', ...MODEL_API_MODE_IDS]

const MAX_TOKENS_FIELD_IDS: readonly CustomEndpointMaxTokensField[] = ['', 'max_tokens', 'max_completion_tokens']

// Model, three budgets, two capability pins, protocol. Each cell is capped at what its widest value
// needs ("建议 · 1,048,576", "自动（支持）", "Gemini generateContent" at 12px); the model id gets the rest.
const TABLE_GRID =
  'sm:grid-cols-[minmax(12rem,1fr)_repeat(3,minmax(6rem,7.25rem))_repeat(2,minmax(5.5rem,6.25rem))_minmax(8rem,11.25rem)]'

const DETAIL_LIMIT_KEYS = {
  contextLength: 'context_length',
  maxInputTokens: 'max_input_tokens',
  maxOutputTokens: 'max_output_tokens'
} as const

const DETAIL_CAPABILITY_KEYS = { supportsReasoning: 'supports_reasoning', supportsVision: 'supports_vision' } as const

const EMPTY_LIMITS: ModelTokenLimitForm = { contextLength: '', maxInputTokens: '', maxOutputTokens: '' }
const EMPTY_CAPABILITIES: ModelCapabilityForm = { supportsReasoning: '', supportsVision: '' }

const EMPTY_FORM: EndpointForm = {
  apiKey: '',
  apiMode: '',
  authScheme: '',
  baseUrl: '',
  catalogProvider: '',
  defaultTokenLimits: EMPTY_LIMITS,
  discoverModels: true,
  extraBody: '',
  extraHeaders: [],
  id: '',
  makeDefault: true,
  maxTokensField: '',
  model: '',
  modelApiModes: {},
  modelCapabilities: {},
  modelTokenLimits: {},
  name: '',
  userAgent: ''
}

const limitsToForm = (limits?: {
  context_length?: null | number
  max_input_tokens?: null | number
  max_output_tokens?: null | number
}): ModelTokenLimitForm => ({
  contextLength: String(limits?.context_length ?? ''),
  maxInputTokens: String(limits?.max_input_tokens ?? ''),
  maxOutputTokens: String(limits?.max_output_tokens ?? '')
})

const pinToForm = (value?: boolean | null): CapabilityPin => (value === true ? 'yes' : value === false ? 'no' : '')

const positiveOrNull = (value: string | undefined): number | null => {
  const parsed = Number(value)

  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null
}

const isInvalidLimit = (value: string) => {
  if (!value.trim()) {
    return false
  }

  const parsed = Number(value)

  return !Number.isSafeInteger(parsed) || parsed <= 0
}

/** `{ value }` for '' or a JSON object, `{ error: true }` for anything else. */
export function parseExtraBody(text: string): { error?: boolean; value: Record<string, unknown> } {
  if (!text.trim()) {
    return { value: {} }
  }

  try {
    const parsed: unknown = JSON.parse(text)

    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return { value: parsed as Record<string, unknown> }
    }
  } catch {
    // fall through
  }

  return { error: true, value: {} }
}

function formFromEndpoint(endpoint: CustomEndpoint): EndpointForm {
  const modelIds = new Set([
    endpoint.model,
    ...endpoint.models,
    ...Object.keys(endpoint.model_token_limits ?? {}),
    ...Object.keys(endpoint.model_context_lengths ?? {}),
    ...Object.keys(endpoint.model_capabilities ?? {}),
    ...Object.keys(endpoint.model_api_modes ?? {})
  ])

  const extraBody = endpoint.extra_body ?? {}

  return {
    apiKey: '',
    apiMode: endpoint.api_mode ?? '',
    authScheme: endpoint.auth_scheme ?? '',
    baseUrl: endpoint.base_url,
    catalogProvider: endpoint.catalog_provider ?? '',
    defaultTokenLimits: limitsToForm(endpoint.default_token_limits),
    discoverModels: endpoint.discover_models,
    extraBody: Object.keys(extraBody).length ? JSON.stringify(extraBody, null, 2) : '',
    extraHeaders: Object.entries(endpoint.extra_headers ?? {})
      .filter(([name]) => name.toLowerCase() !== 'user-agent')
      .map(([name, value]) => ({ name, value })),
    id: endpoint.id,
    makeDefault: Boolean(endpoint.is_current),
    maxTokensField: endpoint.max_tokens_field ?? '',
    model: endpoint.model,
    modelApiModes: { ...endpoint.model_api_modes },
    modelCapabilities: Object.fromEntries(
      Array.from(modelIds).map(model => {
        const pins = endpoint.model_capabilities?.[model]

        return [
          model,
          { supportsReasoning: pinToForm(pins?.supports_reasoning), supportsVision: pinToForm(pins?.supports_vision) }
        ]
      })
    ),
    modelTokenLimits: Object.fromEntries(
      Array.from(modelIds).map(model => {
        const limits = endpoint.model_token_limits?.[model]

        return [
          model,
          {
            ...limitsToForm(limits),
            contextLength: String(limits?.context_length ?? endpoint.model_context_lengths?.[model] ?? '')
          }
        ]
      })
    ),
    name: endpoint.name,
    userAgent: endpoint.user_agent ?? ''
  }
}

export function toPayload(
  form: EndpointForm,
  models?: string[],
  modelDetails?: CustomEndpointModelDetail[]
): CustomEndpointUpdate {
  const modelIds = Array.from(new Set([...(models ?? []), form.model].map(model => model.trim()).filter(Boolean)))

  const limitsPayload = (values?: ModelTokenLimitForm) => ({
    context_length: positiveOrNull(values?.contextLength),
    max_input_tokens: positiveOrNull(values?.maxInputTokens),
    max_output_tokens: positiveOrNull(values?.maxOutputTokens)
  })

  const pinPayload = (pin?: CapabilityPin) => (pin === 'yes' ? true : pin === 'no' ? false : null)

  const extraHeaders: Record<string, string> = Object.fromEntries(
    form.extraHeaders
      .map(row => [row.name.trim(), row.value] as const)
      .filter(([name]) => name && name.toLowerCase() !== 'user-agent')
  )

  if (form.userAgent.trim()) {
    extraHeaders['User-Agent'] = form.userAgent.trim()
  }

  return {
    id: form.id.trim() || undefined,
    name: form.name.trim(),
    base_url: form.baseUrl.trim(),
    model: form.model.trim(),
    api_key: form.apiKey.trim() || undefined,
    api_mode: form.apiMode,
    auth_scheme: form.authScheme,
    catalog_provider: form.catalogProvider.trim(),
    default_token_limits: limitsPayload(form.defaultTokenLimits),
    discover_models: form.discoverModels,
    extra_body: parseExtraBody(form.extraBody).value,
    extra_headers: extraHeaders,
    make_default: form.makeDefault,
    max_tokens_field: form.maxTokensField,
    model_capabilities: Object.fromEntries(
      modelIds.map(model => [
        model,
        {
          supports_reasoning: pinPayload(form.modelCapabilities[model]?.supportsReasoning),
          supports_vision: pinPayload(form.modelCapabilities[model]?.supportsVision)
        }
      ])
    ),
    model_token_limits: Object.fromEntries(modelIds.map(model => [model, limitsPayload(form.modelTokenLimits[model])])),
    model_api_modes: Object.fromEntries(modelIds.map(model => [model, form.modelApiModes[model] ?? ''])),
    models: models?.length ? models : undefined,
    model_details: modelDetails?.length ? modelDetails : undefined
  }
}

function detectedLimitFrom(
  detailsById: Record<string, CustomEndpointModelDetail>,
  model: null | string,
  key: keyof ModelTokenLimitForm
): { source: CustomEndpointModelDetailSource; value: number } | null {
  const detail = model ? detailsById[model] : undefined
  const field = DETAIL_LIMIT_KEYS[key]
  const value = detail?.[field]

  if (!detail || typeof value !== 'number' || value <= 0) {
    return null
  }

  return { source: detail.sources?.[field] ?? 'catalog', value }
}

function detectedCapabilityFrom(
  detailsById: Record<string, CustomEndpointModelDetail>,
  model: string,
  key: keyof ModelCapabilityForm
): boolean | null {
  const value = detailsById[model]?.[DETAIL_CAPABILITY_KEYS[key]]

  return typeof value === 'boolean' ? value : null
}

function sourceLabelFor(
  ce: CustomEndpointsCopy,
  detail: CustomEndpointModelDetail,
  source: CustomEndpointModelDetailSource
): string {
  return source === 'endpoint'
    ? ce.sourceEndpoint
    : source === 'catalog_provider'
      ? ce.sourceCatalogProvider
      : ce.sourceCatalog(detail.catalog_ref ?? '')
}

function applyDetectedValues(
  current: EndpointForm,
  allModelOptions: readonly string[],
  detailsById: Record<string, CustomEndpointModelDetail>,
  tokenLimitFields: readonly { key: keyof ModelTokenLimitForm }[],
  capabilityFields: readonly { key: keyof ModelCapabilityForm }[]
): EndpointForm {
  const modelTokenLimits = { ...current.modelTokenLimits }
  const modelCapabilities = { ...current.modelCapabilities }

  for (const model of allModelOptions) {
    const limits = { ...(modelTokenLimits[model] ?? EMPTY_LIMITS) }

    for (const field of tokenLimitFields) {
      const detected = detectedLimitFrom(detailsById, model, field.key)

      if (!limits[field.key] && detected) {
        limits[field.key] = String(detected.value)
      }
    }

    modelTokenLimits[model] = limits
    const capabilities = { ...(modelCapabilities[model] ?? EMPTY_CAPABILITIES) }

    for (const field of capabilityFields) {
      const detected = detectedCapabilityFrom(detailsById, model, field.key)

      if (!capabilities[field.key] && detected !== null) {
        capabilities[field.key] = detected ? 'yes' : 'no'
      }
    }

    modelCapabilities[model] = capabilities
  }

  return { ...current, modelCapabilities, modelTokenLimits }
}

function patchModelTokenLimit(
  current: EndpointForm,
  model: null | string,
  key: keyof ModelTokenLimitForm,
  value: string
): EndpointForm {
  if (model === null) {
    return { ...current, defaultTokenLimits: { ...current.defaultTokenLimits, [key]: value } }
  }

  const previous = current.modelTokenLimits[model] ?? EMPTY_LIMITS

  return { ...current, modelTokenLimits: { ...current.modelTokenLimits, [model]: { ...previous, [key]: value } } }
}

function patchModelCapability(
  current: EndpointForm,
  model: string,
  key: keyof ModelCapabilityForm,
  value: CapabilityPin
): EndpointForm {
  const previous = current.modelCapabilities[model] ?? EMPTY_CAPABILITIES

  return { ...current, modelCapabilities: { ...current.modelCapabilities, [model]: { ...previous, [key]: value } } }
}

interface RedesignCustomEndpointsProps {
  count: number
  editor: ReactNode
  editorTitle: string
  header?: ReactNode
  list: ReactNode
  notice?: ReactNode
  onNew: () => void
}

/** Custom endpoints in the redesign: the saved list and the editor, each on one card. The editor is
 *  the same full one classic shows (per-model limits, capability and protocol pins, headers). */
function RedesignCustomEndpoints({ count, editor, editorTitle, header, list, notice, onNew }: RedesignCustomEndpointsProps) {
  const { t } = useI18n()

  return (
    <SettingsContent>
      {header}
      <SettingsProfileScope className="mb-5" />
      <SettingsOverview>
        <SettingsGroup
          action={
            count > 0 ? (
              <Button onClick={onNew} size="sm" type="button" variant="outline">
                <Plus />
                {t.settings.customEndpoints.newEndpoint}
              </Button>
            ) : undefined
          }
          meta={`${count}`}
          title={t.settings.customEndpoints.title}
        >
          <SettingsCard>{list}</SettingsCard>
        </SettingsGroup>

        <SettingsGroup title={editorTitle}>
          {notice}
          <SettingsCard>
            <div className="grid gap-3 global-settings-card-body py-4">{editor}</div>
          </SettingsCard>
        </SettingsGroup>
      </SettingsOverview>
    </SettingsContent>
  )
}

export function CustomEndpointsSettings({ header, onConfigSaved, onMainModelChanged }: CustomEndpointsSettingsProps) {
  const { locale, t } = useI18n()
  const redesign = usePortalShell()
  const ce = t.settings.customEndpoints
  const copyRef = useRef(ce)
  copyRef.current = ce

  const { apiModeLabels, capabilityFields, capabilityOptions, tokenLimitFields } = editorFields(ce)

  const apiModeOptions: readonly { id: CustomEndpointApiMode; label: string }[] = API_MODE_IDS.map(id => ({
    id,
    label: id === '' ? ce.apiModeAuto : apiModeLabels[id]
  }))

  // Shared settings "Applies to" scope: read/write this profile's endpoints,
  // not whichever Bot is active in the left rail. Undefined follows the
  // active profile (request-shaped — never pass null, which retargets primary).
  const requestedProfile = useStore($settingsRequestProfile)
  const scopeProfile = useSettingsRequestScope(requestedProfile)
  const profiles = useStore($profiles)
  const mounted = useRef(false)
  // A shared endpoint is edited in the main profile: the jump moves the "Applies to" scope there and
  // re-selects the same endpoint once that profile's list has loaded.
  const pendingEditRef = useRef<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [activating, setActivating] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [endpoints, setEndpoints] = useState<CustomEndpoint[]>([])
  const [form, setForm] = useState<EndpointForm>(EMPTY_FORM)
  // The saved endpoint the editor is bound to; null means a new endpoint is being added. Kept
  // separate from `form.id`, which the user may also type for a new endpoint's provider id.
  const [editingId, setEditingId] = useState<string | null>(null)
  const nameInputRef = useRef<HTMLInputElement>(null)
  const [discoveredModels, setDiscoveredModels] = useState<string[]>([])
  // Alias metadata from the last Test; the backend resolves a picked alias to its
  // canonical model + reasoning effort on Save (#93622).
  const [discoveredDetails, setDiscoveredDetails] = useState<CustomEndpointModelDetail[]>([])

  async function refresh() {
    const data = await getCustomEndpoints(scopeProfile)

    if (mounted.current) {
      setEndpoints(data.endpoints)
    }
  }

  /** Switch the editor from a saved endpoint to a draft. Only the first endpoint becomes the chat
   *  default by itself; adding another never silently takes over the active model. */
  function startAdding() {
    setEditingId(null)
    setForm({ ...EMPTY_FORM, makeDefault: endpoints.length === 0 })
    setDiscoveredModels([])
    setDiscoveredDetails([])
    requestAnimationFrame(() => nameInputRef.current?.focus())
  }

  // eslint-disable-next-line hermes-desktop/no-atom-mirrored-ref -- lifecycle guard drops stale async completions; it does not mirror an atom
  useEffect(() => {
    let cancelled = false
    mounted.current = true
    setLoading(true)
    setForm(EMPTY_FORM)
    setEditingId(null)
    setDiscoveredModels([])
    setDiscoveredDetails([])
    setEndpoints([])

    async function load() {
      try {
        const data = await getCustomEndpoints(scopeProfile)

        if (cancelled) {
          return
        }

        setEndpoints(data.endpoints)
        const current = endpointToEdit(data.endpoints, pendingEditRef.current)
        pendingEditRef.current = null

        if (current) {
          setEditingId(current.id)
          setForm(formFromEndpoint(current))
          setDiscoveredModels(current.models)
          setDiscoveredDetails(current.model_details ?? [])
        } else {
          setEditingId(null)
        }
      } catch (err) {
        notifyError(err, copyRef.current.couldNotLoad)
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    void load()

    return () => {
      cancelled = true
      mounted.current = false
    }
  }, [scopeProfile])

  function editInMainProfile() {
    pendingEditRef.current = editingId
    setSettingsScope(profiles.find(profile => profile.is_default)?.name ?? 'default')
  }

  function selectEndpoint(endpoint: CustomEndpoint) {
    setEditingId(endpoint.id)
    setForm(formFromEndpoint(endpoint))
    setDiscoveredModels(endpoint.models)
    setDiscoveredDetails(endpoint.model_details ?? [])
  }

  async function handleSave() {
    try {
      setSaving(true)
      const saveForm = editingId && !form.id.trim() ? { ...form, id: editingId } : form
      const response = await saveCustomEndpoint(toPayload(saveForm, discoveredModels, discoveredDetails), scopeProfile)

      if (!mounted.current) {
        return
      }

      setEndpoints(response.endpoints)
      const saved = response.endpoints.find(endpoint => endpoint.id === response.id)

      if (saved) {
        setEditingId(saved.id)
        setForm(formFromEndpoint(saved))
        setDiscoveredModels(saved.models)
        setDiscoveredDetails(saved.model_details ?? [])
      }

      if (saved && saved.is_current) {
        onMainModelChanged?.(saved.id, saved.model)
      }

      triggerHaptic('success')
      onConfigSaved?.()
      notify({ kind: 'success', message: ce.endpointSaved })
    } catch (err) {
      if (mounted.current) {
        notifyError(err, ce.saveFailed)
      }
    } finally {
      if (mounted.current) {
        setSaving(false)
      }
    }
  }

  async function handleValidate() {
    try {
      setTesting(true)
      const response = await validateCustomEndpoint(toPayload(form), scopeProfile)

      if (!mounted.current) {
        return
      }

      // A fresh /models list replaces the shown one, so models the upstream retired drop out on
      // Save; a probe that listed nothing (failure, or no list exposed) keeps what is shown.
      if (response.models.length) {
        setDiscoveredModels(response.models)
        setDiscoveredDetails(response.model_details ?? [])
      }

      if (response.ok) {
        // Persist the URL that actually served /models (e.g. "<root>/v1" when the user typed the
        // bare root): chat POSTs {base_url}/chat/completions verbatim, so saving the typed root
        // would 404 every request even though the test looked green (#65488).
        const resolvedBaseUrl = response.resolved_base_url?.trim()

        if (!form.model && response.models[0]) {
          setForm(current => ({ ...current, model: response.models[0] }))
        }

        if (resolvedBaseUrl && resolvedBaseUrl !== form.baseUrl.trim().replace(/\/+$/, '')) {
          setForm(current => ({ ...current, baseUrl: resolvedBaseUrl }))
        }

        // The backend also POSTed the transport the runtime will use; name it so an
        // auto-detected mode is visible before Save (#93622).
        const transport = apiModeOptions.find(option => option.id === response.transport_checked)?.label
        const reachable = transport ? ce.endpointReachableTransport(transport) : ce.endpointReachable
        notify({
          kind: 'success',
          message: response.models.length ? ce.endpointReachableModels(reachable, response.models.length) : reachable
        })
      } else {
        notify({
          kind: response.reachable ? 'warning' : 'error',
          message: response.message
            ? localizeEndpointValidationMessage(response.message, locale)
            : ce.endpointValidationFailed
        })
      }
    } catch (err) {
      if (mounted.current) {
        notifyError(err, ce.validationFailed)
      }
    } finally {
      if (mounted.current) {
        setTesting(false)
      }
    }
  }

  async function handleActivate(endpoint: CustomEndpoint) {
    try {
      setActivating(endpoint.id)
      const response = await activateCustomEndpoint(endpoint.id, scopeProfile)

      if (!mounted.current) {
        return
      }

      await refresh()

      if (!mounted.current) {
        return
      }

      onConfigSaved?.()
      onMainModelChanged?.(response.provider, response.model)
      triggerHaptic('success')
    } catch (err) {
      if (mounted.current) {
        notifyError(err, ce.activationFailed)
      }
    } finally {
      if (mounted.current) {
        setActivating(null)
      }
    }
  }

  async function handleDelete(endpoint: CustomEndpoint) {
    if (!(await confirm({ destructive: true, title: ce.deleteConfirm(endpoint.name) }))) {
      return
    }

    try {
      setDeleting(endpoint.id)
      const response = await deleteCustomEndpoint(endpoint.id, scopeProfile)

      if (!mounted.current) {
        return
      }

      setEndpoints(response.endpoints)

      if (editingId === endpoint.id) {
        setEditingId(null)
        setForm({ ...EMPTY_FORM, makeDefault: response.endpoints.length === 0 })
        setDiscoveredModels([])
        setDiscoveredDetails([])
      }

      onConfigSaved?.()
      triggerHaptic('success')
    } catch (err) {
      if (mounted.current) {
        notifyError(err, ce.deleteFailed)
      }
    } finally {
      if (mounted.current) {
        setDeleting(null)
      }
    }
  }

  if (loading) {
    return (
      <SettingsContent>
        {header}
        <SettingsProfileScope className="mb-5" />
        <SettingsSkeleton inline sections={[{ heading: true, rows: 3 }]} />
      </SettingsContent>
    )
  }

  const allModelOptions = Array.from(new Set([...discoveredModels, form.model].filter(Boolean)))

  const hasInvalidTokenLimit = [form.defaultTokenLimits, ...Object.values(form.modelTokenLimits)].some(limits =>
    Object.values(limits).some(isInvalidLimit)
  )

  const extraBodyInvalid = Boolean(parseExtraBody(form.extraBody).error)

  const editingShared = endpoints.some(endpoint => endpoint.id === editingId && isSharedEndpoint(endpoint))
  const canSave = canSaveEndpoint(form, hasInvalidTokenLimit, extraBodyInvalid, editingShared)

  const showMaxTokensField = speaksChatCompletions(form)

  // What each blank cell resolves to today, from the last Test (or the saved endpoint's
  // details). `endpoint` / `catalog_provider` values are what the runtime uses on its own;
  // a `catalog` value is a models.dev suggestion that only applies once filled in.
  const detailsById: Record<string, CustomEndpointModelDetail> = Object.fromEntries(
    discoveredDetails.map(detail => [detail.id, detail])
  )

  const detectedLimit = (model: null | string, key: keyof ModelTokenLimitForm) =>
    detectedLimitFrom(detailsById, model, key)
  const detectedCapability = (model: string, key: keyof ModelCapabilityForm) =>
    detectedCapabilityFrom(detailsById, model, key)
  const sourceLabel = (detail: CustomEndpointModelDetail, source: CustomEndpointModelDetailSource) =>
    sourceLabelFor(ce, detail, source)

  function capabilityAutoLabel(model: string, key: keyof ModelCapabilityForm): string {
    const detected = detectedCapability(model, key)

    return detected === null
      ? ce.capabilityAuto
      : ce.capabilityAutoResolved(detected ? ce.capabilityYes : ce.capabilityNo)
  }

  const fillable = allModelOptions.some(
    model =>
      tokenLimitFields.some(field => !form.modelTokenLimits[model]?.[field.key] && detectedLimit(model, field.key)) ||
      capabilityFields.some(
        field => !form.modelCapabilities[model]?.[field.key] && detectedCapability(model, field.key) !== null
      )
  )

  // Materialize the detected values as editable pins — only into empty cells, so a value the
  // user already typed is never overwritten. Blank cells keep resolving automatically.
  const fillDetectedValues = () =>
    setForm(current => applyDetectedValues(current, allModelOptions, detailsById, tokenLimitFields, capabilityFields))

  const updateModelTokenLimit = (model: null | string, key: keyof ModelTokenLimitForm, value: string) =>
    setForm(current => patchModelTokenLimit(current, model, key, value))
  const updateModelCapability = (model: string, key: keyof ModelCapabilityForm, value: CapabilityPin) =>
    setForm(current => patchModelCapability(current, model, key, value))

  function renderLimitInputs(model: null | string, values: ModelTokenLimitForm) {
    const scope = model ?? ce.defaultRowLabel

    return tokenLimitFields.map(field => {
      const detected = detectedLimit(model, field.key)
      const detail = model ? detailsById[model] : undefined
      // Fixed en-US grouping: the placeholder is a number to read, not prose to localize.
      const formatted = detected ? detected.value.toLocaleString('en-US') : ''

      const placeholder = !detected
        ? ce.contextAuto
        : detected.source === 'catalog'
          ? ce.suggestedValuePlaceholder(formatted)
          : ce.autoValuePlaceholder(formatted)

      return (
        <label className="grid gap-1 text-[0.66rem] sm:block" key={field.key}>
          <span className="sm:sr-only">{field.label}</span>
          <Input
            aria-label={`${field.label}: ${scope}`}
            inputMode="numeric"
            min={1}
            onChange={event => updateModelTokenLimit(model, field.key, event.target.value)}
            placeholder={placeholder}
            step={1}
            title={detected && detail ? ce.valueSource(sourceLabel(detail, detected.source)) : undefined}
            type="number"
            value={values[field.key]}
          />
        </label>
      )
    })
  }

  const endpointList = endpoints.length ? (
    endpoints.map(endpoint => (
      <EndpointRow
        activating={activating}
        deleting={deleting}
        endpoint={endpoint}
        key={endpoint.id}
        onActivate={target => void handleActivate(target)}
        onDelete={target => void handleDelete(target)}
        onSelect={selectEndpoint}
        selected={editingId === endpoint.id}
      />
    ))
  ) : (
    <EmptyState
      description={t.settings.customEndpoints.emptyDescription}
      title={t.settings.customEndpoints.emptyTitle}
    />
  )

  const editorTitle = editingId ? ce.editTitle : ce.addTitle
  const sharedNotice = editingShared && <SharedEndpointNotice onEditInMain={editInMainProfile} />

  const editorBody = (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid content-start gap-1.5 text-xs text-muted-foreground">
          {ce.fields.name}
          <Input
            onChange={event => setForm(current => ({ ...current, name: event.target.value }))}
            placeholder={t.settings.customEndpoints.namePlaceholder}
            ref={nameInputRef}
            value={form.name}
          />
        </label>
        <label className="grid content-start gap-1.5 text-xs text-muted-foreground">
          {ce.fields.providerId}
          <Input
            disabled={Boolean(editingId)}
            onChange={event => setForm(current => ({ ...current, id: event.target.value }))}
            placeholder="axet-proxy"
            value={form.id}
          />
          <span className="text-[0.66rem] leading-4 text-muted-foreground/80">{ce.providerIdHint}</span>
        </label>
      </div>
      <label className="grid gap-1.5 text-xs text-muted-foreground">
        {ce.fields.endpointUrl}
        <Input
          onChange={event => setForm(current => ({ ...current, baseUrl: event.target.value }))}
          placeholder="http://127.0.0.1:8081/v1"
          value={form.baseUrl}
        />
      </label>
      <fieldset className="grid min-w-0 gap-1.5 text-xs text-muted-foreground">
        <legend className="mb-1.5">{ce.apiModeLabel}</legend>
        <SegmentedControl
          className="w-full max-w-full"
          onChange={apiMode => setForm(current => ({ ...current, apiMode }))}
          options={apiModeOptions}
          value={form.apiMode}
        />
      </fieldset>
      <div className="grid gap-1.5 text-xs text-muted-foreground">
        {ce.authSchemeLabel}
        <SegmentedControl
          onChange={value => setForm(current => ({ ...current, authScheme: value === 'auto' ? '' : value }))}
          options={[
            { id: 'auto', label: ce.authSchemeAuto },
            { id: 'bearer', label: 'Authorization: Bearer' },
            { id: 'x-api-key', label: 'x-api-key' }
          ]}
          value={form.authScheme || 'auto'}
        />
        <p className="text-[0.66rem] leading-4">{ce.authSchemeHint}</p>
      </div>
      {showMaxTokensField && (
        <div className="grid gap-1.5 text-xs text-muted-foreground">
          {ce.maxTokensFieldLabel}
          <SegmentedControl
            onChange={maxTokensField => setForm(current => ({ ...current, maxTokensField }))}
            options={MAX_TOKENS_FIELD_IDS.map(id => ({ id, label: id || ce.maxTokensFieldAuto }))}
            value={form.maxTokensField}
          />
          <p className="text-[0.66rem] leading-4">{ce.maxTokensFieldHint}</p>
        </div>
      )}
      <label className="grid gap-1.5 text-xs text-muted-foreground">
        {ce.defaultModelLabel}
        <ComboboxInput
          onChange={model => setForm(current => ({ ...current, model }))}
          options={allModelOptions}
          placeholder="gpt-5.4"
          value={form.model}
        />
      </label>
      <div className="grid gap-1.5 text-xs text-muted-foreground">
        <span>{ce.contextLabel}</span>
        <span className="text-[0.66rem] leading-4 text-muted-foreground/80">{ce.contextHint}</span>
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={!fillable} onClick={fillDetectedValues} size="sm" type="button" variant="outline">
            {ce.fillDetected}
          </Button>
          <span className="text-[0.66rem] leading-4 text-muted-foreground/80">{ce.fillDetectedHint}</span>
        </div>
        <div className="max-h-72 divide-y divide-border/40 overflow-y-auto rounded-md border border-border/50">
          {/* Frozen header: an opaque wrapper carries the tint so rows never show through while scrolling. */}
          <div className="sticky top-0 z-10 hidden bg-card sm:block">
            <div className={cn('grid gap-2 bg-muted/20 px-2 py-1.5 text-[0.66rem]', TABLE_GRID)}>
              <span>{ce.modelLabel}</span>
              {tokenLimitFields.map(field => (
                <span key={field.key}>{field.label}</span>
              ))}
              {capabilityFields.map(field => (
                <span key={field.key}>{field.label}</span>
              ))}
              <span>{ce.modelApiModeLabel}</span>
            </div>
          </div>
          <div className={cn('grid items-center gap-2 bg-muted/10 p-2', TABLE_GRID)}>
            <span className="truncate text-[0.72rem] font-medium text-foreground">{ce.defaultRowLabel}</span>
            {renderLimitInputs(null, form.defaultTokenLimits)}
            <span className="hidden sm:block" />
            <span className="hidden sm:block" />
            <span className="hidden sm:block" />
          </div>
          {allModelOptions.map(model => (
            <div className={cn('grid items-center gap-2 p-2', TABLE_GRID)} key={model}>
              <span className="truncate font-mono text-[0.72rem] text-foreground" title={model}>
                {model}
              </span>
              {renderLimitInputs(model, form.modelTokenLimits[model] ?? EMPTY_LIMITS)}
              {capabilityFields.map(field => (
                <label className="grid gap-1 text-[0.66rem] sm:block" key={field.key}>
                  <span className="sm:sr-only">{field.label}</span>
                  <select
                    aria-label={`${field.label}: ${model}`}
                    className="h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                    onChange={event => updateModelCapability(model, field.key, event.target.value as CapabilityPin)}
                    value={form.modelCapabilities[model]?.[field.key] ?? ''}
                  >
                    {capabilityOptions.map(option => (
                      <option key={option.id} value={option.id}>
                        {option.id === '' ? capabilityAutoLabel(model, field.key) : option.label}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
              <ModelApiModeSelect form={form} model={model} setForm={setForm} />
            </div>
          ))}
        </div>
      </div>
      <label className="grid gap-1.5 text-xs text-muted-foreground">
        {ce.fields.apiKey}
        <Input
          onChange={event => setForm(current => ({ ...current, apiKey: event.target.value }))}
          placeholder={editingId ? ce.keyKeepPlaceholder : ce.keyOptionalPlaceholder}
          type="password"
          value={form.apiKey}
        />
      </label>
      <UserAgentField form={form} setForm={setForm} />
      <ExtraHeadersField form={form} setForm={setForm} />
      <label className="grid gap-1.5 text-xs text-muted-foreground">
        {ce.extraBodyLabel}
        <textarea
          aria-invalid={extraBodyInvalid || undefined}
          className={cn(
            'min-h-20 w-full rounded-md border border-input bg-background px-2 py-1.5 font-mono text-xs',
            extraBodyInvalid && 'border-destructive'
          )}
          onChange={event => setForm(current => ({ ...current, extraBody: event.target.value }))}
          placeholder='{"chat_template_kwargs": {"enable_thinking": false}}'
          spellCheck={false}
          value={form.extraBody}
        />
        <span
          className={cn('text-[0.66rem] leading-4', extraBodyInvalid ? 'text-destructive' : 'text-muted-foreground/80')}
        >
          {extraBodyInvalid ? ce.extraBodyInvalid : ce.extraBodyHint}
        </span>
      </label>
      <label className="grid gap-1.5 text-xs text-muted-foreground">
        {ce.catalogProviderLabel}
        <Input
          onChange={event => setForm(current => ({ ...current, catalogProvider: event.target.value }))}
          placeholder="deepseek"
          value={form.catalogProvider}
        />
        <span className="text-[0.66rem] leading-4 text-muted-foreground/80">{ce.catalogProviderHint}</span>
      </label>
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <label className="flex items-center gap-2">
          <Checkbox
            checked={form.makeDefault}
            onCheckedChange={checked => setForm(current => ({ ...current, makeDefault: checked === true }))}
          />
          {ce.fields.useNewChats}
        </label>
        <label className="flex items-center gap-2">
          <Checkbox
            checked={form.discoverModels}
            onCheckedChange={checked => setForm(current => ({ ...current, discoverModels: checked === true }))}
          />
          {ce.fields.discoverModels}
        </label>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        {editingId !== null && (
          <Button className="me-auto" onClick={startAdding} type="button" variant="ghost">
            <Plus />
            {ce.newEndpoint}
          </Button>
        )}
        <Button disabled={testing || !form.baseUrl.trim()} onClick={() => void handleValidate()} variant="outline">
          {testing ? <Loader2 className="animate-spin" /> : <Zap />}
          {ce.test}
        </Button>
        <Button disabled={saving || !canSave} onClick={() => void handleSave()}>
          {saving ? <Loader2 className="animate-spin" /> : <Save />}
          {ce.save}
        </Button>
      </div>
    </>
  )

  if (redesign) {
    return (
      <RedesignCustomEndpoints
        count={endpoints.length}
        editor={editorBody}
        editorTitle={editorTitle}
        header={header}
        list={endpointList}
        notice={sharedNotice}
        onNew={startAdding}
      />
    )
  }

  return (
    <SettingsContent>
      <SettingsProfileScope className="mb-5" />
      <div className="space-y-6">
        <section>
          <SectionHeading
            aside={
              endpoints.length > 0 ? (
                <Button onClick={startAdding} size="sm" type="button" variant="outline">
                  <Plus />
                  {ce.newEndpoint}
                </Button>
              ) : undefined
            }
            icon={Globe}
            meta={`${endpoints.length}`}
            page
            title={t.settings.customEndpoints.title}
          />
          <div className="divide-y divide-border/40 overflow-hidden rounded-md border border-border/50">
            {endpointList}
          </div>
        </section>

        <section>
          <SectionHeading icon={Plus} title={editorTitle} />
          {sharedNotice}
          <div className="grid gap-3 rounded-md border border-border/50 p-3">{editorBody}</div>
        </section>
      </div>
    </SettingsContent>
  )
}
