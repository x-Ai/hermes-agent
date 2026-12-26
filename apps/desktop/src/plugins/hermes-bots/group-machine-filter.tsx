import { SearchField, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@hermes/plugin-sdk'
import type { RefObject } from 'react'

import { botOnConnection } from './canonical-group-capabilities'
import { GROUP_CHAT_MAX_MEMBERS } from './group-chat'
import { useBots } from './i18n'
import { botGatewayLabel } from './labels'
import type { RosterRow } from './types'

export interface GroupMachineEntry {
  count: number
  label: string
  named: boolean
}

export function groupMachineFilter(
  selectableRoster: readonly RosterRow[],
  connectionId: string | null,
  machine: string,
  thisDevice: string
) {
  const machineId = (bot: RosterRow) => `machine:${bot.connectionId || bot.route?.connectionId || connectionId || ''}`
  const fallback = (bot: RosterRow) =>
    botOnConnection(bot, connectionId) ? thisDevice : bot.connectionId || bot.route?.connectionId || thisDevice
  const explicitLabel = (bot: RosterRow) => {
    const raw = bot.connectionLabel?.trim()

    if (!raw) {
      return ''
    }

    if ((bot.connectionKind === 'local' || bot.connectionId === 'local') && raw === 'This device') {
      return ''
    }

    return raw
  }

  const machines = new Map<string, GroupMachineEntry>()

  for (const bot of selectableRoster) {
    const id = machineId(bot)
    const existing = machines.get(id)
    const explicit = explicitLabel(bot)
    const named = Boolean(explicit) || Boolean(existing?.named)
    const label = explicit || (existing?.named ? existing.label : '') || botGatewayLabel(bot, thisDevice, fallback(bot))

    machines.set(id, { count: (existing?.count ?? 0) + 1, label, named })
  }

  const machineName = (bot: RosterRow) =>
    machines.get(machineId(bot))?.label ?? botGatewayLabel(bot, thisDevice, fallback(bot))
  const scope = machines.size > 1 && machines.has(machine) ? machine : 'all'
  const inScope = (bot: RosterRow) => scope === 'all' || machineId(bot) === scope

  return { inScope, machineName, machines, scope }
}

interface GroupMachineFilterBarProps {
  machines: Map<string, GroupMachineEntry>
  onMachineChange: (value: string) => void
  onQueryChange: (value: string) => void
  query: string
  scope: string
  searchRef: RefObject<HTMLInputElement | null>
  selectedCount: number
}

export function GroupMachineFilterBar({
  machines,
  onMachineChange,
  onQueryChange,
  query,
  scope,
  searchRef,
  selectedCount
}: GroupMachineFilterBarProps) {
  const b = useBots()

  return (
    <div className="flex items-center gap-2">
      <SearchField
        aria-label={b.group.searchToAdd}
        containerClassName="min-w-0 flex-1"
        inputClassName="w-full"
        inputRef={searchRef}
        onChange={onQueryChange}
        placeholder={b.group.searchToAddPlaceholder}
        value={query}
      />
      {machines.size > 1 && (
        <Select onValueChange={onMachineChange} value={scope}>
          <SelectTrigger aria-label={b.roster.allGateways} className="h-8 max-w-[45%] rounded-md">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{b.roster.allGateways}</SelectItem>
            {Array.from(machines, ([id, { label, count }]) => (
              <SelectItem key={id} value={id}>
                {label} ({count})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
      <span aria-live="polite" className="shrink-0 text-xs text-(--ui-text-secondary) tabular-nums">
        {selectedCount} / {GROUP_CHAT_MAX_MEMBERS}
      </span>
    </div>
  )
}
