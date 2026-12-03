import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { atom } from 'nanostores'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ConfirmHost } from '@/components/confirm-host'
import { I18nProvider, TRANSLATIONS } from '@/i18n'
import { queryClient } from '@/lib/query-client'
import { $confirmRequest } from '@/store/confirm'
import type { EnvVarInfo, OAuthProvider } from '@/types/hermes'

const listOAuthProviders = vi.fn()
const disconnectOAuthProvider = vi.fn()
const getEnvVars = vi.fn()
const revealEnvVar = vi.fn()
const setEnvVar = vi.fn()
const startManualProviderOAuth = vi.fn()
const startManualLocalEndpoint = vi.fn()
const onboarding = atom({ manual: false })

vi.mock('@/store/profile', () => ({
  $activeGatewayProfile: atom('alpha'),
  $profiles: atom([]),
  refreshProfiles: async () => {},
  normalizeProfileKey: (p: string | null) => p || 'default',
  profileLabel: (p: { display_name?: string; name: string }) => p.display_name || p.name
}))

vi.mock('@/hermes', () => ({
  setApiRequestProfile: vi.fn(),
  getProfiles: async () => ({ profiles: (await import('@/store/profile')).$profiles.get() }),
  disconnectOAuthProvider: (...args: unknown[]) => disconnectOAuthProvider(...args),
  getEnvVars: (...args: unknown[]) => getEnvVars(...args),
  listOAuthProviders: (...args: unknown[]) => listOAuthProviders(...args),
  revealEnvVar: (key: string, profile?: string) => revealEnvVar(key, profile),
  setEnvVar: (key: string, value: string, profile?: string) => setEnvVar(key, value, profile)
}))

vi.mock('@/store/onboarding', () => ({
  $desktopOnboarding: onboarding,
  startManualProviderOAuth: (...args: unknown[]) => startManualProviderOAuth(...args),
  startManualLocalEndpoint: (reason: null | string) => startManualLocalEndpoint(reason)
}))

// Load once at module scope so no test's 15s budget pays the heavy transform
// + import (the first-test timeout flake under CI load).
const { ProvidersSettings } = await import('./providers-settings')
const { $settingsScopeOverride } = await import('@/store/settings-scope')
const { $activeGatewayProfile, $profiles } = await import('@/store/profile')

function provider(id: string, loggedIn: boolean, patch: Partial<OAuthProvider> = {}): OAuthProvider {
  return {
    cli_command: `hermes auth add ${id}`,
    disconnectable: true,
    docs_url: '',
    flow: 'device_code',
    id,
    name: id === 'nous' ? 'Nous Portal' : 'MiniMax',
    status: {
      logged_in: loggedIn
    },
    ...patch
  }
}

// One `/api/env` row (an EnvVarInfo) for the API-keys view. Mirrors the
// `provider()` factory above: a valid base + per-test overrides, typed against
// the real response shape so it can't drift from EnvVarInfo.
function keyVar(patch: Partial<EnvVarInfo> = {}): EnvVarInfo {
  return {
    advanced: false,
    category: 'provider',
    description: '',
    is_password: true,
    is_set: false,
    provider: '',
    provider_label: '',
    redacted_value: null,
    tools: [],
    url: '',
    ...patch
  }
}

beforeEach(() => {
  onboarding.set({ manual: false })
  getEnvVars.mockResolvedValue({})
  disconnectOAuthProvider.mockResolvedValue({ ok: true, provider: 'nous' })
  revealEnvVar.mockResolvedValue({ value: 'old-secret' })
  setEnvVar.mockResolvedValue({ ok: true })
  listOAuthProviders.mockResolvedValue({
    providers: [provider('nous', true), provider('minimax-oauth', false)]
  })
})

afterEach(() => {
  cleanup()
  $confirmRequest.set(null)
  vi.restoreAllMocks()
  vi.clearAllMocks()
})

// Removal goes through confirm() from @/store/confirm, so the host has to be
// mounted for the prompt to render — same as in the real app shell.
async function renderProvidersSettings() {
  let result: ReturnType<typeof render>
  await act(async () => {
    result = render(
      <>
        <ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="accounts" />
        <ConfirmHost />
      </>
    )
  })

  return result!
}

describe('ProvidersSettings', () => {
  it('reads and saves API keys for the shared Settings target and reloads when it changes', async () => {
    $activeGatewayProfile.set('profile-a')
    $settingsScopeOverride.set('profile-b')
    $profiles.set(
      ['profile-a', 'profile-b'].map(name => ({
        name,
        has_env: false,
        is_default: false,
        model: null,
        path: '',
        provider: null,
        skill_count: 0
      }))
    )
    getEnvVars.mockResolvedValue({ WIDGET_API_KEY: keyVar({ provider: 'widget', provider_label: 'Widget' }) })

    try {
      const { container } = render(<ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />)
      await screen.findByText('Widget')
      expect(getEnvVars).toHaveBeenLastCalledWith('profile-b')
      expect(screen.getByText('Applies to')).toBeTruthy()
      const input = container.querySelector('input[type="password"]')!
      fireEvent.focus(input)
      fireEvent.change(input, { target: { value: 'fixture-key' } })
      fireEvent.click(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() => expect(setEnvVar).toHaveBeenCalledWith('WIDGET_API_KEY', 'fixture-key', 'profile-b'))
      fireEvent.click(screen.getByRole('button', { name: 'profile-a' }))
      // Back onto the app's active profile: no override is stored, but the
      // request must still name it (#118432).
      await waitFor(() => expect(getEnvVars).toHaveBeenLastCalledWith('profile-a'))
    } finally {
      cleanup()
      $settingsScopeOverride.set(null)
      $activeGatewayProfile.set('default')
      $profiles.set([])
    }
  })

  it('uses the settings target for account reads, removal and sign-in', async () => {
    $settingsScopeOverride.set('beta')

    try {
      await renderProvidersSettings()
      expect(getEnvVars).toHaveBeenCalledWith('beta')
      expect(listOAuthProviders).toHaveBeenCalledWith('beta')
      fireEvent.click(await screen.findByText('Nous Portal'))
      expect(startManualProviderOAuth).toHaveBeenCalledWith('nous', 'beta')
      fireEvent.click(await screen.findByRole('button', { name: 'Remove Nous Portal' }))
      fireEvent.click(await screen.findByRole('button', { name: 'Disconnect' }))
      await waitFor(() => expect(disconnectOAuthProvider).toHaveBeenCalledWith('nous', 'beta'))
    } finally {
      $settingsScopeOverride.set(null)
    }
  })

  it('disconnects a connected provider account and refreshes the accounts list', async () => {
    await renderProvidersSettings()

    const remove = await screen.findByRole('button', { name: 'Remove Nous Portal' })
    await act(async () => {
      fireEvent.click(remove)
    })

    // Removal is confirmed first — nothing has been disconnected yet.
    expect(await screen.findByRole('dialog')).toBeTruthy()
    expect(disconnectOAuthProvider).not.toHaveBeenCalled()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Disconnect' }))
    })

    await waitFor(() => expect(disconnectOAuthProvider).toHaveBeenCalledWith('nous', 'default'))
    expect(listOAuthProviders).toHaveBeenCalledTimes(2)
  })

  it('marks a sign-in borrowed from the main profile and offers no removal for it', async () => {
    listOAuthProviders.mockResolvedValue({
      providers: [provider('nous', true, { status: { borrowed_from_root: true, logged_in: true } })]
    })

    await renderProvidersSettings()

    expect(await screen.findByText(TRANSLATIONS.en.sharedProviders.accountBadge)).toBeTruthy()
    expect(screen.getByText(TRANSLATIONS.en.sharedProviders.accountHint)).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove Nous Portal' })).toBeNull()
  })

  it('refreshes the model-options caches once an account is disconnected', async () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries').mockResolvedValue(undefined)
    await renderProvidersSettings()

    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Remove Nous Portal' }))
    })
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Disconnect' }))
    })

    await waitFor(() => expect(disconnectOAuthProvider).toHaveBeenCalledWith('nous', 'default'))
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ['model-options'] })
  })

  it('leaves the account connected when the removal prompt is dismissed', async () => {
    await renderProvidersSettings()

    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Remove Nous Portal' }))
    })

    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Cancel' }))
    })

    expect(disconnectOAuthProvider).not.toHaveBeenCalled()
  })

  it('does not offer removal for externally managed providers', async () => {
    listOAuthProviders.mockResolvedValue({
      providers: [
        provider('qwen-oauth', true, {
          cli_command: 'hermes model',
          disconnect_hint: "Managed by that provider's CLI; remove it there.",
          disconnectable: false,
          flow: 'external',
          name: 'Qwen (via Qwen CLI)'
        })
      ]
    })

    await renderProvidersSettings()

    expect(await screen.findByText('Qwen Code')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove Qwen Code' })).toBeNull()
  })

  it('renders a Keys card for a backend-tagged provider with no PROVIDER_GROUPS prefix', async () => {
    // A provider the backend catalog tags (provider/provider_label) but that has
    // no desktop PROVIDER_GROUPS prefix row must still render its own card —
    // this is the GUI/CLI drift fix: membership comes from the backend, not
    // from the hand-maintained prefix list.
    getEnvVars.mockResolvedValue({
      WIDGETAI_API_KEY: keyVar({
        provider: 'widgetai',
        provider_label: 'WidgetAI',
        url: 'https://widgetai.example/keys'
      })
    })
    listOAuthProviders.mockResolvedValue({ providers: [] })

    await act(async () => {
      render(<ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />)
    })

    expect(await screen.findByText('WidgetAI')).toBeTruthy()
  })

  it('localizes provider cards from stable ids and credential keys', async () => {
    const cases = [
      ['router', 'Ramp Router', 'RAMP_ROUTER_API_KEY', 'RAMP_ROUTER_BASE_URL', 'Ramp Router'],
      ['nebius-token-factory', 'Nebius Token Factory', 'NEBIUS_API_KEY', 'NEBIUS_BASE_URL', 'Nebius Token Factory'],
      [
        'alibaba-token-plan',
        'Alibaba Cloud (Token Plan)',
        'ALIBABA_TOKEN_PLAN_API_KEY',
        'ALIBABA_TOKEN_PLAN_BASE_URL',
        '阿里云（Token Plan）'
      ],
      [
        'alibaba-token-plan-cn',
        'Alibaba Cloud (Token Plan, China)',
        'ALIBABA_TOKEN_PLAN_CN_API_KEY',
        'ALIBABA_TOKEN_PLAN_CN_BASE_URL',
        '阿里云（Token Plan，中国大陆）'
      ],
      [
        'alibaba-coding-plan-cn',
        'Alibaba Cloud (Coding Plan, China)',
        'ALIBABA_CODING_PLAN_CN_API_KEY',
        'ALIBABA_CODING_PLAN_CN_BASE_URL',
        '阿里云（Coding Plan，中国大陆）'
      ],
      ['tencent-tokenplan', 'Tencent TokenPlan', 'TOKENPLAN_API_KEY', 'TOKENPLAN_BASE_URL', '腾讯 TokenPlan']
    ] as const

    const vars: Record<string, EnvVarInfo> = {}

    for (const [providerId, sourceName, key, baseUrl] of cases) {
      vars[key] = keyVar({
        description: `${sourceName} API key`,
        provider: providerId,
        provider_label: sourceName,
        url: `https://${providerId}.example/keys`
      })
      vars[baseUrl] = keyVar({
        advanced: true,
        description: `${sourceName} base URL override`,
        is_password: false,
        provider: providerId,
        provider_label: sourceName
      })
    }

    getEnvVars.mockResolvedValue(vars)
    listOAuthProviders.mockResolvedValue({ providers: [] })

    const { ProvidersSettings } = await import('./providers-settings')
    render(
      <I18nProvider configClient={null} initialLocale="zh">
        <ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />
      </I18nProvider>
    )

    for (const [providerId, sourceName, key, baseUrl] of cases) {
      const localizedName = TRANSLATIONS.zh.settings.providers.providerLabels[providerId] ?? sourceName
      const title = await screen.findByText(localizedName)

      fireEvent.click(title)

      const description =
        TRANSLATIONS.zh.settings.providers.providerDescriptions[sourceName] ??
        TRANSLATIONS.zh.settings.envKeys[key]?.description ??
        ''

      expect(screen.getByText(description)).toBeTruthy()
      expect(screen.getByText(TRANSLATIONS.zh.settings.envKeys[baseUrl]?.description ?? '')).toBeTruthy()

      if (sourceName !== localizedName) {
        expect(screen.queryByText(sourceName)).toBeNull()
      }
    }
  })

  it('renders separate provider cards that share one credential env var', async () => {
    getEnvVars.mockResolvedValue({
      DASHSCOPE_API_KEY: keyVar({
        provider: 'alibaba',
        provider_label: 'Qwen Cloud',
        provider_profiles: [
          {
            description: 'International DashScope route',
            primary: true,
            provider: 'alibaba',
            provider_label: 'Qwen Cloud',
            url: 'https://modelstudio.console.alibabacloud.com/'
          },
          {
            description: 'Mainland-China DashScope route',
            primary: true,
            provider: 'alibaba-cn',
            provider_label: 'Alibaba Cloud DashScope (China)',
            url: 'https://bailian.console.aliyun.com/'
          }
        ]
      })
    })
    listOAuthProviders.mockResolvedValue({ providers: [] })

    const { ProvidersSettings } = await import('./providers-settings')
    render(<ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />)

    expect(await screen.findByText('Qwen Cloud')).toBeTruthy()
    expect(screen.getByText('Alibaba Cloud DashScope (China)')).toBeTruthy()
    const inputs = screen.getAllByPlaceholderText(/Paste .* key/)
    expect(inputs).toHaveLength(2)

    fireEvent.focus(inputs[0])
    fireEvent.change(inputs[0], { target: { value: 'shared-secret' } })

    expect(screen.getAllByDisplayValue('shared-secret')).toHaveLength(1)
    expect((inputs[1] as HTMLInputElement).value).toBe('')
  })

  it('localizes both cards of a provider pair that shares one credential', async () => {
    // /api/env as the backend builds it for CommandCode: one key var carrying two
    // provider profiles, each profile with its own base-URL override var. The
    // shared row skips the envKeys localization step, so the card copy has to
    // come from the provider-catalog maps — or the backend's English prose shows.
    const shared = {
      description: 'CommandCode API key (GOAT/Pro/Max/Provider plans — 30+ models)',
      provider: 'commandcode',
      provider_label: 'CommandCode',
      provider_primary: true,
      provider_profiles: [
        {
          description: 'CommandCode — 20+ models via OpenAI-compatible API',
          primary: true,
          provider: 'commandcode',
          provider_label: 'CommandCode',
          url: 'https://commandcode.ai/'
        },
        {
          description: 'CommandCode — Claude models via Anthropic Messages API',
          primary: true,
          provider: 'commandcode-anthropic',
          provider_label: 'CommandCode (Anthropic)',
          url: 'https://commandcode.ai/'
        }
      ],
      url: 'https://commandcode.ai/'
    }

    for (const locale of ['zh', 'zh-hant'] as const) {
      getEnvVars.mockResolvedValue({
        COMMANDCODE_API_KEY: keyVar(shared),
        COMMANDCODE_BASE_URL: keyVar({
          advanced: true,
          description: 'CommandCode base URL override',
          is_password: false,
          provider: 'commandcode',
          provider_label: 'CommandCode'
        }),
        COMMANDCODE_ANTHROPIC_BASE_URL: keyVar({
          advanced: true,
          description: 'CommandCode (Anthropic) base URL override',
          is_password: false,
          provider: 'commandcode-anthropic',
          provider_label: 'CommandCode (Anthropic)'
        })
      })
      listOAuthProviders.mockResolvedValue({ providers: [] })

      const copy = TRANSLATIONS[locale].settings

      const { unmount } = render(
        <I18nProvider configClient={null} initialLocale={locale}>
          <ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />
        </I18nProvider>
      )

      // A card shows its blurb and advanced rows only while expanded.
      fireEvent.click(await screen.findByText('CommandCode'))
      expect(screen.getByText(copy.providers.providerDescriptions.CommandCode)).toBeTruthy()

      fireEvent.click(screen.getByText(copy.providers.providerLabels['commandcode-anthropic']))
      expect(screen.getByText(copy.providers.providerDescriptions['CommandCode (Anthropic)'])).toBeTruthy()
      expect(screen.getByText(copy.envKeys.COMMANDCODE_ANTHROPIC_BASE_URL.description!)).toBeTruthy()
      expect(screen.queryByText('CommandCode (Anthropic)')).toBeNull()
      expect(screen.queryByText('CommandCode — Claude models via Anthropic Messages API')).toBeNull()
      expect(screen.queryByText('CommandCode (Anthropic) base URL override')).toBeNull()

      unmount()
    }
  })

  it('localizes the mainland-China DashScope card that rides on the shared credential', async () => {
    // Four providers share DASHSCOPE_API_KEY; the China route's own card gets
    // its blurb from the catalog maps (the shared row never consults envKeys)
    // and its base-URL override row from the env key copy.
    const profile = (provider: string, label: string, description: string, primary: boolean) => ({
      description,
      primary,
      provider,
      provider_label: label,
      url: 'https://bailian.console.aliyun.com/'
    })

    for (const locale of ['zh', 'zh-hant'] as const) {
      getEnvVars.mockResolvedValue({
        DASHSCOPE_API_KEY: keyVar({
          description: 'Alibaba Cloud DashScope API key (Qwen + multi-provider models)',
          provider: 'alibaba',
          provider_label: 'Qwen Cloud',
          provider_primary: true,
          provider_profiles: [
            profile('alibaba', 'Qwen Cloud', 'Qwen Cloud / DashScope (Qwen + multi-provider)', true),
            profile(
              'alibaba-cn',
              'Alibaba Cloud DashScope (China)',
              'Alibaba Cloud DashScope, mainland-China endpoint',
              true
            ),
            profile(
              'alibaba-coding-plan',
              'Alibaba Cloud (Coding Plan)',
              'Alibaba Cloud Coding Plan (Dedicated coding tier)',
              false
            )
          ]
        }),
        DASHSCOPE_CN_BASE_URL: keyVar({
          advanced: true,
          description: 'Alibaba Cloud DashScope (China) base URL override',
          is_password: false,
          provider: 'alibaba-cn',
          provider_label: 'Alibaba Cloud DashScope (China)'
        })
      })
      listOAuthProviders.mockResolvedValue({ providers: [] })

      const copy = TRANSLATIONS[locale].settings

      const { unmount } = render(
        <I18nProvider configClient={null} initialLocale={locale}>
          <ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />
        </I18nProvider>
      )

      fireEvent.click(await screen.findByText(copy.providers.providerLabels['alibaba-cn']))

      expect(screen.getByText(copy.providers.providerDescriptions['Alibaba Cloud DashScope (China)'])).toBeTruthy()
      expect(screen.getByText(copy.envKeys.DASHSCOPE_CN_BASE_URL.description!)).toBeTruthy()
      expect(screen.queryByText('Alibaba Cloud DashScope, mainland-China endpoint')).toBeNull()
      expect(screen.queryByText('Alibaba Cloud DashScope (China) base URL override')).toBeNull()

      unmount()
    }
  })

  it('keeps a card on its own key when a shared credential arrives with primary: false', async () => {
    // The CN Coding Plan card's own credential (its index-0 var) plus the
    // shared DASHSCOPE_API_KEY, which the catalog contributes as a FALLBACK
    // alias (primary: false) because it is index >= 1 for that provider. The
    // card's "Paste key" must edit the provider's own key, not the shared one.
    getEnvVars.mockResolvedValue({
      ALIBABA_CODING_PLAN_CN_API_KEY: keyVar({
        provider: 'alibaba-coding-plan-cn',
        provider_label: 'Alibaba Cloud (Coding Plan, China)',
        provider_primary: true
      }),
      ALIBABA_CODING_PLAN_API_KEY: keyVar({
        provider: 'alibaba-coding-plan-cn',
        provider_label: 'Alibaba Cloud (Coding Plan, China)',
        provider_primary: false
      }),
      DASHSCOPE_API_KEY: keyVar({
        provider: 'alibaba',
        provider_label: 'Qwen Cloud',
        provider_profiles: [
          {
            description: 'International DashScope route',
            primary: true,
            provider: 'alibaba',
            provider_label: 'Qwen Cloud',
            url: 'https://modelstudio.console.alibabacloud.com/'
          },
          {
            description: 'Coding Plan fallback alias',
            primary: false,
            provider: 'alibaba-coding-plan-cn',
            provider_label: 'Alibaba Cloud (Coding Plan, China)',
            url: 'https://help.aliyun.com/zh/model-studio/'
          }
        ]
      })
    })
    listOAuthProviders.mockResolvedValue({ providers: [] })

    const { ProvidersSettings } = await import('./providers-settings')
    const { container } = render(<ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />)

    expect(await screen.findByText('Alibaba Cloud (Coding Plan, China)')).toBeTruthy()

    // Exactly one primary "Paste … key" input per card; the CN card's must edit
    // ALIBABA_CODING_PLAN_CN_API_KEY, never the shared DASHSCOPE_API_KEY.
    const inputs = container.querySelectorAll('input[type="password"]')
    const pasteInputs = await screen.findAllByPlaceholderText(/Paste .* key/)
    expect(pasteInputs).toHaveLength(2) // Qwen Cloud card + the CN Coding Plan card

    const cnCard = screen
      .getAllByText('Alibaba Cloud (Coding Plan, China)')
      .map(el => el.closest('[role="button"]') ?? el.closest('div[class*="group/card"]'))
      .find(Boolean)!

    const cnInput = cnCard.querySelector('input[type="password"]')!
    expect(inputs.length).toBeGreaterThanOrEqual(1)

    fireEvent.focus(cnInput)
    fireEvent.change(cnInput, { target: { value: 'cn-tier-secret' } })
    fireEvent.click(within(cnCard as HTMLElement).getByRole('button', { name: 'Save' }))

    // The write names the CN-specific var — never the shared DASHSCOPE_API_KEY.
    await waitFor(() => {
      const [key, value] = setEnvVar.mock.calls.at(-1) ?? []
      expect(key).toBe('ALIBABA_CODING_PLAN_CN_API_KEY')
      expect(value).toBe('cn-tier-secret')
      expect(setEnvVar).not.toHaveBeenCalledWith('DASHSCOPE_API_KEY', expect.anything(), expect.anything())
    })
  })

  it('clears the shared reveal when a namespaced provider-card draft is saved', async () => {
    const varKey = 'DASHSCOPE_API_KEY'
    const editKey = `Qwen Cloud:${varKey}`
    getEnvVars.mockResolvedValue({
      [varKey]: keyVar({ is_set: true, redacted_value: '••••••••' })
    })

    const { useEnvCredentials } = await import('./env-credentials')
    const state = { current: null as null | ReturnType<typeof useEnvCredentials> }

    function Harness() {
      state.current = useEnvCredentials()

      return null
    }

    render(<Harness />)
    await waitFor(() => expect(state.current?.vars).not.toBeNull())

    await act(async () => {
      await Promise.resolve(state.current!.rowProps.onReveal(varKey))
    })
    expect(state.current!.rowProps.revealed[varKey]).toBe('old-secret')

    act(() => {
      state.current!.rowProps.setEdits(current => ({ ...current, [editKey]: 'new-secret' }))
    })
    await waitFor(() => expect(state.current!.rowProps.edits[editKey]).toBe('new-secret'))

    await act(async () => {
      await Promise.resolve(state.current!.rowProps.onSave(varKey, editKey))
    })

    expect(setEnvVar).toHaveBeenCalledWith(varKey, 'new-secret', undefined)
    expect(state.current!.rowProps.edits[editKey]).toBeUndefined()
    expect(state.current!.rowProps.revealed[varKey]).toBeUndefined()
  })

  it('orders API-key providers by priority then name, and filters them via search', async () => {
    // These three providers have no curated PROVIDER_GROUPS priority, so they
    // share the default priority and fall back to alphabetical among themselves
    // (Acme, Middle, Zebra) — exercising the name tiebreak of the priority sort.
    getEnvVars.mockResolvedValue({
      ZEBRA_API_KEY: keyVar({ provider: 'zebra', provider_label: 'Zebra' }),
      ACME_API_KEY: keyVar({ provider: 'acme', provider_label: 'Acme' }),
      MIDDLE_API_KEY: keyVar({ provider: 'middle', provider_label: 'Middle' })
    })
    listOAuthProviders.mockResolvedValue({ providers: [] })

    render(<ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />)

    // Equal priority → alphabetical tiebreak: Acme, Middle, Zebra.
    await screen.findByText('Acme')
    const labels = screen.getAllByText(/Acme|Middle|Zebra/).map(el => el.textContent)
    expect(labels).toEqual(['Acme', 'Middle', 'Zebra'])

    // Typing narrows the list to matching providers only.
    const search = screen.getByPlaceholderText('Search providers…')
    await act(async () => {
      fireEvent.change(search, { target: { value: 'mid' } })
    })

    await waitFor(() => expect(screen.queryByText('Acme')).toBeNull())
    expect(screen.getByText('Middle')).toBeTruthy()
    expect(screen.queryByText('Zebra')).toBeNull()

    // A non-matching query shows the empty-state copy.
    await act(async () => {
      fireEvent.change(search, { target: { value: 'nonesuch-xyz' } })
    })
    expect(await screen.findByText('No providers match your search.')).toBeTruthy()
  })

  it('expands and scrolls to the provider named by a ?key= deep link', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    getEnvVars.mockResolvedValue({
      ACME_API_KEY: keyVar({ description: 'Acme blurb', provider: 'acme', provider_label: 'Acme' }),
      ZEBRA_API_KEY: keyVar({ description: 'Zebra blurb', provider: 'zebra', provider_label: 'Zebra' })
    })
    listOAuthProviders.mockResolvedValue({ providers: [] })

    render(
      <MemoryRouter initialEntries={['/settings?tab=providers&pview=keys&key=ZEBRA_API_KEY']}>
        <ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />
      </MemoryRouter>
    )

    expect(await screen.findByText('Zebra blurb')).toBeTruthy()
    expect(screen.queryByText('Acme blurb')).toBeNull()
    await waitFor(() => expect(Element.prototype.scrollIntoView).toHaveBeenCalled())
  })

  it('offers a Local / custom endpoint entry in the API-keys tab that opens the custom-endpoint flow', async () => {
    // Regression: the composer pill and the providers "have an API key"
    // affordance both dead-end on the env-var-driven key catalog, which never
    // lists a custom endpoint — so without this row there is no reachable
    // Desktop GUI path to add one. See issue #62817.
    getEnvVars.mockResolvedValue({})
    listOAuthProviders.mockResolvedValue({ providers: [] })

    render(<ProvidersSettings onClose={vi.fn()} onViewChange={vi.fn()} view="keys" />)

    const row = await screen.findByText('Local / custom endpoint')

    fireEvent.click(row)

    await waitFor(() => expect(startManualLocalEndpoint).toHaveBeenCalledWith(null))
  })

  function splitAccount(patch: Partial<OAuthProvider> = {}): OAuthProvider {
    return provider('example-account', true, {
      connections_label: 'Example connected apps',
      connections_url: 'https://accounts.example/connections',
      disconnect_label: 'Disconnect Example account',
      flow: 'pkce',
      links: [
        { label: 'Example plans', url: 'https://accounts.example/plans' },
        { label: 'Learn more', url: 'https://docs.example/guide' }
      ],
      name: 'Example Account',
      sign_out_label: 'Sign out here',
      split_sign_out: true,
      status: { email: 'user@example.com', has_refresh_token: true, logged_in: true },
      subtitle: 'Using your Example plan',
      ...patch
    })
  }

  it('drives split sign-out vs disconnect controls and footer links from provider metadata', async () => {
    getEnvVars.mockResolvedValue({})
    listOAuthProviders.mockResolvedValue({ providers: [splitAccount()] })

    await renderProvidersSettings()

    expect(await screen.findByText('user@example.com')).toBeTruthy()
    expect(screen.getByText('Using your Example plan')).toBeTruthy()
    expect((screen.getByRole('link', { name: 'Example plans' }) as HTMLAnchorElement).href).toBe(
      'https://accounts.example/plans'
    )
    expect((screen.getByRole('link', { name: 'Learn more' }) as HTMLAnchorElement).href).toBe(
      'https://docs.example/guide'
    )
    // Split providers replace the single trash button with the two labelled actions.
    expect(screen.queryByRole('button', { name: 'Remove Example Account' })).toBeNull()

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Sign out here' }))
    })
    await act(async () => {
      fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Sign out here' }))
    })
    await waitFor(() =>
      expect(disconnectOAuthProvider).toHaveBeenCalledWith('example-account', 'default', { mode: 'sign_out' })
    )

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Disconnect Example account' }))
    })
    await act(async () => {
      fireEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', { name: 'Disconnect Example account' })
      )
    })
    await waitFor(() =>
      expect(disconnectOAuthProvider).toHaveBeenCalledWith('example-account', 'default', { mode: 'disconnect' })
    )
  })

  it('falls back to generic localized split labels when the provider declares none', async () => {
    getEnvVars.mockResolvedValue({})
    listOAuthProviders.mockResolvedValue({
      providers: [splitAccount({ disconnect_label: undefined, links: undefined, sign_out_label: undefined })]
    })

    await renderProvidersSettings()

    expect(await screen.findByRole('button', { name: 'Sign out on this device' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Disconnect account' })).toBeTruthy()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
  })

  it('uses the provider connections URL and label when remote revocation fails', async () => {
    const { $notifications } = await import('@/store/notifications')
    $notifications.set([])
    $activeGatewayProfile.set('default')
    $settingsScopeOverride.set(null)
    disconnectOAuthProvider.mockResolvedValue({
      mode: 'disconnect',
      ok: true,
      provider: 'example-account',
      revoke_error: 'temporarily unavailable',
      revoked: false
    })
    listOAuthProviders.mockResolvedValue({ providers: [splitAccount()] })

    await renderProvidersSettings()

    fireEvent.click(await screen.findByRole('button', { name: 'Disconnect Example account' }))
    fireEvent.click(
      within(await screen.findByRole('dialog')).getByRole('button', { name: 'Disconnect Example account' })
    )

    await waitFor(() => expect($notifications.get().length).toBeGreaterThan(0))
    const note = $notifications.get()[0]
    expect(note.kind).toBe('warning')
    expect(note.detail).toBe('temporarily unavailable')
    expect(note.message).toContain('https://accounts.example/connections')
    expect(note.action?.label).toBe('Example connected apps')
    expect(note.title).toBe('Local credentials removed — remote revocation failed')
  })

  async function disconnectMiniMax(result: Record<string, unknown>) {
    const { $notifications } = await import('@/store/notifications')
    $notifications.set([])
    $activeGatewayProfile.set('default')
    $settingsScopeOverride.set(null)
    disconnectOAuthProvider.mockResolvedValue({ ok: true, provider: 'minimax-oauth', ...result })
    listOAuthProviders.mockResolvedValue({ providers: [provider('minimax-oauth', true, { flow: 'pkce' })] })

    await renderProvidersSettings()
    await act(async () => {
      fireEvent.click(await screen.findByRole('button', { name: 'Remove MiniMax' }))
    })
    await act(async () => {
      fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Disconnect' }))
    })

    await waitFor(() => expect($notifications.get().length).toBeGreaterThan(0))

    return $notifications.get()[0]
  }

  it('surfaces the revocation-failure warning with a recovery link for a single-button PKCE provider', async () => {
    const open = vi.spyOn(window, 'open').mockImplementation(() => null)

    const note = await disconnectMiniMax({
      connections_url: 'https://example.com/connected-apps',
      mode: 'disconnect',
      revoke_error: 'revocation endpoint unavailable',
      revoked: false
    })

    expect(disconnectOAuthProvider).toHaveBeenCalledWith('minimax-oauth', 'default')
    expect(note.kind).toBe('warning')
    expect(note.title).toBe('Local credentials removed — remote revocation failed')
    expect(note.detail).toBe('revocation endpoint unavailable')
    expect(note.message).toContain('MiniMax')
    expect(note.message).toContain('https://example.com/connected-apps')
    expect(note.action?.label).toBe('Manage connected apps')
    note.action?.onClick()
    expect(open).toHaveBeenCalledWith('https://example.com/connected-apps', '_blank', 'noopener,noreferrer')
  })

  it('omits the recovery action for a provider that returns no connections URL', async () => {
    const note = await disconnectMiniMax({ mode: 'disconnect', revoked: false })

    expect(note.kind).toBe('warning')
    expect(note.message).toBe('Local sign-in for MiniMax was removed, but remote revocation failed.')
    expect(note.action).toBeUndefined()
  })

  it('keeps the normal success notice when a sign-out result reports revoked: false', async () => {
    const note = await disconnectMiniMax({ mode: 'sign_out', revoked: false })

    expect(note.kind).toBe('success')
    expect(note.title).toBe('Account removed')
  })

  it('lets the shared inline button size own the split account footer button layout', async () => {
    listOAuthProviders.mockResolvedValue({ providers: [splitAccount()] })

    await renderProvidersSettings()

    for (const name of ['Sign out here', 'Disconnect Example account']) {
      const button = await screen.findByRole('button', { name })
      const classes = button.className.split(/\s+/)
      // size="inline" already contributes h-auto/p-0; no local copies on top.
      expect(classes.filter(c => c === 'h-auto')).toHaveLength(1)
      expect(classes).not.toContain('px-0')
      expect(classes).not.toContain('py-0')
    }
  })
})
