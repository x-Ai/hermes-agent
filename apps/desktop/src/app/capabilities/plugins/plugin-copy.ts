import type { PluginRecord } from '@/contrib/plugins-store'
import type { AgentPluginRow } from '@/store/agent-plugins'

/** The curated copy (`skills.plugins`) for agent plugins whose manifests ship in English, keyed by
 *  registry key. */
export interface CuratedPluginCopy {
  bundledDescriptions: Record<string, string>
  bundledNames: Record<string, string>
}

// A bundled or catalog (git) install takes the curated title; a plugin dropped into the plugins
// directory by hand keeps its own name even when it reuses one of these keys.
const CURATED_TITLE_SOURCES = new Set(['bundled', 'git'])

const agentKey = (row: AgentPluginRow) => row.key ?? row.name

/** An agent plugin's curated title in this locale, when it has one. */
export function curatedAgentPluginName(row: AgentPluginRow | null, copy: CuratedPluginCopy): string | undefined {
  return row && CURATED_TITLE_SOURCES.has(row.source) ? copy.bundledNames[agentKey(row)] : undefined
}

/** An agent plugin's curated description in this locale, when it has one (every source). */
export function curatedAgentPluginDescription(row: AgentPluginRow | null, copy: CuratedPluginCopy): string | undefined {
  return row ? copy.bundledDescriptions[agentKey(row)] : undefined
}

/** The name and description an agent plugin row reads as: the curated copy, else the backend's own. */
export function agentPluginCopy(row: AgentPluginRow, copy: CuratedPluginCopy) {
  return {
    name: curatedAgentPluginName(row, copy) ?? row.name,
    description: curatedAgentPluginDescription(row, copy) ?? row.description
  }
}

/** The name and description a desktop plugin reads as: its manifest's copy for `locale`, else its own. */
export function desktopPluginCopy(record: PluginRecord, locale: string) {
  return {
    name: record.localizedName?.[locale] ?? record.name,
    description: record.localizedDescription?.[locale] ?? record.description
  }
}
