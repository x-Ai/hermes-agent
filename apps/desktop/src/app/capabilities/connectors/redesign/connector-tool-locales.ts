import { useEffect, useState } from 'react'

import type { BundledLocale } from '@/i18n/types'

import { categoryLabel, toolDisplayName, UNCATEGORISED } from '../derive-tools'
import type { ToolRowModel } from '../types'

import { bundledLocaleOf } from './connections-copy'

export type NonEnglishBundledLocale = Exclude<BundledLocale, 'en'>

/**
 * Per-locale catalog of hosted connector tool areas, display names, and descriptions.
 *
 * The portal serves `/api/v1/connectors/<slug>/tools` in English only. Each non-English bundled
 * locale lives in sharded lazy JSON chunks (`./tool-locales/<locale>/*.json`) so nothing enters
 * the startup bundle and only the active locale loads when a user opens a connector's Tools view.
 */
export interface ConnectorToolsLocalePack {
  readonly areas: Readonly<Record<string, string>>
  readonly tools: Readonly<Record<string, readonly [name: string, description: string]>>
}

interface ConnectorToolsLocaleShard {
  readonly areas?: Readonly<Record<string, string>>
  readonly tools?: Readonly<Record<string, readonly [name: string, description: string]>>
}

const SHARD_LOADERS = import.meta.glob<ConnectorToolsLocaleShard>('./tool-locales/*/*.json', {
  import: 'default'
})

const loadedPacks = new Map<NonEnglishBundledLocale, ConnectorToolsLocalePack>()
const pendingPacks = new Map<NonEnglishBundledLocale, Promise<ConnectorToolsLocalePack | null>>()

function loadersForLocale(locale: NonEnglishBundledLocale): (() => Promise<ConnectorToolsLocaleShard>)[] {
  const prefix = `./tool-locales/${locale}/`

  return Object.entries(SHARD_LOADERS)
    .filter(([key]) => key.startsWith(prefix))
    .map(([, load]) => load)
}

function mergeShards(shards: readonly ConnectorToolsLocaleShard[]): ConnectorToolsLocalePack {
  const areas: Record<string, string> = {}
  const tools: Record<string, readonly [name: string, description: string]> = {}

  for (const shard of shards) {
    if (shard.areas) {
      Object.assign(areas, shard.areas)
    }

    if (shard.tools) {
      Object.assign(tools, shard.tools)
    }
  }

  return { areas, tools }
}

export function cachedConnectorToolsLocalePack(locale: string): ConnectorToolsLocalePack | null {
  const bundled = bundledLocaleOf(locale)

  if (bundled === 'en') {
    return null
  }

  return loadedPacks.get(bundled) ?? null
}

export function loadConnectorToolsLocalePack(locale: string): Promise<ConnectorToolsLocalePack | null> {
  const bundled = bundledLocaleOf(locale)

  if (bundled === 'en') {
    return Promise.resolve(null)
  }

  const cached = loadedPacks.get(bundled)

  if (cached) {
    return Promise.resolve(cached)
  }

  const inflight = pendingPacks.get(bundled)

  if (inflight) {
    return inflight
  }

  const loaders = loadersForLocale(bundled)

  if (loaders.length === 0) {
    return Promise.resolve(null)
  }

  const promise = Promise.all(loaders.map(load => load()))
    .then(shards => {
      const pack = mergeShards(shards)
      loadedPacks.set(bundled, pack)
      pendingPacks.delete(bundled)

      return pack
    })
    .catch(() => {
      pendingPacks.delete(bundled)

      return null
    })

  pendingPacks.set(bundled, promise)

  return promise
}

export function useConnectorToolsLocalePack(locale: string): ConnectorToolsLocalePack | null {
  const bundled = bundledLocaleOf(locale)
  const [pack, setPack] = useState<ConnectorToolsLocalePack | null>(() => cachedConnectorToolsLocalePack(bundled))

  useEffect(() => {
    if (bundled === 'en') {
      setPack(null)

      return
    }

    const cached = loadedPacks.get(bundled)

    if (cached) {
      setPack(cached)

      return
    }

    let cancelled = false

    setPack(null)

    void loadConnectorToolsLocalePack(bundled).then(loaded => {
      if (!cancelled) {
        setPack(loaded)
      }
    })

    return () => {
      cancelled = true
    }
  }, [bundled])

  return bundled === 'en' ? null : (loadedPacks.get(bundled) ?? pack)
}

export function localizeToolArea(
  area: string,
  pack: ConnectorToolsLocalePack | null,
  uncategorisedLabel: string
): string {
  if (area === UNCATEGORISED) {
    return uncategorisedLabel
  }

  if (pack) {
    const exact = pack.areas[area]

    if (exact) {
      return exact
    }

    const lower = area.toLowerCase()
    const byLower = pack.areas[lower]

    if (byLower) {
      return byLower
    }

    const normalized = lower.replace(/[_-]+/g, ' ').trim()
    const byNormalized = pack.areas[normalized]

    if (byNormalized) {
      return byNormalized
    }
  }

  return categoryLabel(area)
}

export function localizeToolName(
  tool: Pick<ToolRowModel, 'name' | 'slug'>,
  pack: ConnectorToolsLocalePack | null,
  fallback?: string
): string {
  const localized = pack?.tools[tool.slug]?.[0]?.trim()

  if (localized) {
    return localized
  }

  return fallback ?? toolDisplayName(tool.name || tool.slug)
}

export function localizeToolDescription(
  tool: Pick<ToolRowModel, 'description' | 'slug'>,
  pack: ConnectorToolsLocalePack | null
): string {
  const localized = pack?.tools[tool.slug]?.[1]?.trim()

  return localized || tool.description
}

/** Raw and localized searchable text for one tool row so users can search in either language or by slug. */
export function toolSearchParts(
  tool: Pick<ToolRowModel, 'categories' | 'description' | 'name' | 'slug'>,
  pack: ConnectorToolsLocalePack | null
): string[] {
  const parts: string[] = [tool.name, tool.slug, tool.description, ...tool.categories]

  if (!pack) {
    return parts
  }

  const entry = pack.tools[tool.slug]

  if (entry) {
    parts.push(entry[0], entry[1])
  }

  for (const area of tool.categories) {
    const localized = localizeToolArea(area, pack, '')

    if (localized) {
      parts.push(localized)
    }
  }

  return parts
}
