/**
 * New Agent's Advanced tab before the profile exists: the clone source's capability catalog (skills,
 * toolsets, MCP servers, installable catalog plugins), staged in memory, turned into the
 * `profiles.configure` picks and plugin installs that Create applies to the profile it made.
 */

import { Checkbox, GlyphSpinner, Input } from '@hermes/plugin-sdk'

import { useBots } from './i18n'
import { localizedProfileName } from './labels'
import type { CapabilityEntry, ProfileConfigurePayload } from './profile-config'
import { CheckList } from './profile-config'

/** The clone source's capability catalog, staged before the profile exists. */
export interface CapabilityCatalog {
  /** The machine + clone source this catalog was read for (`capsKey`). */
  key: string
  mcp: CapabilityEntry[]
  /** Catalog plugins (and the connectors they ship) to install once Create made the profile. */
  plugins: CapabilityEntry[]
  skills: CapabilityEntry[]
  source: string
  toolsets: CapabilityEntry[]
}

type CapabilityPicks = Pick<ProfileConfigurePayload, 'disabled_skills' | 'enabled_mcp_servers' | 'enabled_toolsets'>

/** The `profiles.configure` fields for the Advanced-tab picks the user changed. */
export function capabilityPayload(
  caps: CapabilityCatalog | null,
  dirty: { mcp: boolean; skills: boolean; toolsets: boolean }
): CapabilityPicks {
  const payload: CapabilityPicks = {}

  if (!caps) {
    return payload
  }

  if (dirty.skills) {
    payload.disabled_skills = caps.skills.filter(s => !s.enabled).map(s => s.name)
  }

  if (dirty.toolsets) {
    const en = caps.toolsets.filter(t => t.enabled)
    payload.enabled_toolsets = en.length === caps.toolsets.length || en.length === 0 ? [] : en.map(t => t.name)
  }

  if (dirty.mcp) {
    payload.enabled_mcp_servers = caps.mcp.filter(m => m.enabled).map(m => m.name)
  }

  return payload
}

export type CreatedAgentRequest = <T>(
  method: string,
  params?: Record<string, unknown>,
  timeoutMs?: number
) => Promise<T>

export type CapabilityKind = 'mcp' | 'plugins' | 'skills' | 'toolsets'

/** A catalog install can clone a repository and resolve dependencies: the
 *  ordinary 30 s RPC deadline can expire on an install that succeeds. */
const PLUGIN_INSTALL_TIMEOUT_MS = 120_000

/** The installable catalog plugins the target machine runs (`plugins.manage
 *  onboarding`), as unticked rows; an older backend offers none. */
export function loadStagedPlugins(request: CreatedAgentRequest): Promise<CapabilityEntry[]> {
  return request<{ onboarding?: { description?: string; name: string; title?: string }[] }>('plugins.manage', {
    action: 'onboarding'
  })
    .then(res =>
      (res?.onboarding || []).map(row => ({
        name: row.name,
        description: [row.title, row.description].filter(Boolean).join(' — '),
        enabled: false
      }))
    )
    .catch(() => [])
}

/** Install the staged plugin picks into the profile Create just made, one at a
 *  time on its own machine. Returns a line per failure: the agent exists either
 *  way, so a failed install is a warning on it, never a failed Create. */
export async function installStagedPlugins(
  request: CreatedAgentRequest,
  profile: string,
  picks: string[],
  failed: (name: string) => string
): Promise<string[]> {
  const problems: string[] = []

  for (const name of picks) {
    try {
      const res = await request<{ error?: string; ok?: boolean }>(
        'plugins.manage',
        { action: 'install', catalog_name: name, enable: true, profile },
        PLUGIN_INSTALL_TIMEOUT_MS
      )

      if (res && res.ok === false) {
        problems.push(`${failed(name)}: ${res.error || ''}`.trim())
      }
    } catch (err) {
      problems.push(`${failed(name)}: ${err instanceof Error ? err.message : String(err)}`)
    }
  }

  return problems
}

/** The Advanced tab's staged Skills / Tools / MCP checklists: the clone
 *  source's catalog, toggled in memory and applied when Create runs. Nothing
 *  here touches a profile, so backing out leaves nothing behind. */
export function StagedCapabilities({
  caps,
  failed,
  filter,
  kind,
  noSkills,
  onFilter,
  onToggle
}: {
  caps: CapabilityCatalog | null
  failed: boolean
  filter: string
  kind: string
  noSkills: boolean
  onFilter: (value: string) => void
  onToggle: (kind: CapabilityKind, name: string, enabled: boolean) => void
}) {
  const b = useBots()

  return failed ? (
    <div className="px-2 py-3 text-center text-xs text-(--ui-text-tertiary)">{b.editor.newerGateway}</div>
  ) : !caps ? (
    <div className="flex justify-center py-4">
      <GlyphSpinner className="text-(--ui-text-tertiary)" spinner="breathe" />
    </div>
  ) : kind === 'skills' ? (
    noSkills ? (
      <div className="px-2 py-3 text-center text-xs text-(--ui-text-tertiary)">{b.editor.emptySkillsHint}</div>
    ) : (
      <div className="grid gap-1.5">
        <Input
          className="h-7 text-xs"
          onChange={event => onFilter(event.target.value)}
          placeholder={b.tools.filterSkills}
          value={filter}
        />
        <div
          className="overflow-y-auto overscroll-contain"
          style={{
            maxHeight: 200
          }}
        >
          <CheckList
            columns={2}
            items={
              filter.trim()
                ? caps.skills.filter(s => s.name.toLowerCase().includes(filter.trim().toLowerCase()))
                : caps.skills
            }
            onToggle={(name, enabled) => onToggle('skills', name, enabled)}
          />
        </div>
        <div className="text-[0.65rem] leading-4 text-(--ui-text-quaternary)">
          {b.editor.catalogHint(localizedProfileName(caps.source, b.bot.defaultProfileName))}
        </div>
      </div>
    )
  ) : kind === 'toolsets' ? (
    <div className="grid gap-1.5">
      <div
        className="overflow-y-auto overscroll-contain"
        style={{
          maxHeight: 200
        }}
      >
        <CheckList
          columns={2}
          items={caps.toolsets}
          onToggle={(name, enabled) => onToggle('toolsets', name, enabled)}
        />
      </div>
      <div className="text-[0.65rem] leading-4 text-(--ui-text-quaternary)">{b.editor.defaultToolsHint}</div>
    </div>
  ) : kind === 'plugins' ? (
    caps.plugins.length === 0 ? (
      <div className="px-2 py-3 text-center text-xs text-(--ui-text-tertiary)">{b.editor.noPlugins}</div>
    ) : (
      <div className="grid gap-1.5">
        <div className="overflow-y-auto overscroll-contain" style={{ maxHeight: 200 }}>
          <CheckList
            columns={2}
            items={caps.plugins}
            onToggle={(name, enabled) => onToggle('plugins', name, enabled)}
          />
        </div>
        <div className="text-[0.65rem] leading-4 text-(--ui-text-quaternary)">{b.editor.pluginsHint}</div>
      </div>
    )
  ) : caps.mcp.length === 0 ? (
    <div className="px-2 py-3 text-center text-xs text-(--ui-text-tertiary)">{b.tools.noMcpServers}</div>
  ) : (
    <div className="grid gap-1.5">
      <div
        className="overflow-y-auto overscroll-contain"
        style={{
          maxHeight: 200
        }}
      >
        <div className="grid gap-1">
          {caps.mcp.map(m => (
            <label className="flex items-start gap-2 text-xs text-(--ui-text-secondary)" key={m.name}>
              <Checkbox checked={!!m.enabled} onCheckedChange={value => onToggle('mcp', m.name, Boolean(value))} />
              <span className="min-w-0">
                <span>{m.name}</span>
                {m.description ? (
                  <div className="truncate text-[0.65rem] leading-4 text-(--ui-text-quaternary)">{m.description}</div>
                ) : null}
              </span>
            </label>
          ))}
        </div>
      </div>
      <div className="text-sm leading-5 text-(--ui-text-tertiary)">{b.editor.mcpHint}</div>
    </div>
  )
}
