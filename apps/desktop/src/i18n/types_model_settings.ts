import type { AuxTaskCopyMap } from './types_aux_tasks'
import type { DelegationRoutingTranslations } from './types_delegation_routing'

// Settings → Model; `Translations.settings.model`.
export interface ModelSettingsTranslations {
  setupProviderFallback: string
  setUpProvider: (name: string) => string
  staleAuxBefore: (count: number, names: string) => string
  staleAuxAfter: string
  staleAuxOtherProviders: string
  moaEnabled: string
  moaSetDefault: string
  moaNewPresetPlaceholder: string
  moaAddPreset: string
  customModel: string
  customModelPlaceholder: string
  chooseFromList: string
  moaDefault: string
  moaReferenceToggle: (enabled: boolean, index: number) => string
  moaReferenceTitle: (index: number) => string
  moaAddReference: string
  loading: string
  appliesDesc: string
  provider: string
  model: string
  applying: string
  mainAppliedTitle: string
  mainAppliedMessage: (model: string) => string
  defaultsLabel: string
  reasoning: string
  reasoningOff: string
  reasoningDescription: string
  speed: string
  speedStandard: string
  defaultsFailed: string
  loadFailed: string
  restartRequired: string
  restartBackend: string
  restartingBackend: string
  restartFailed: string
  auxiliaryTitle: string
  resetAllToMain: string
  staleAuxDismiss: string
  auxiliaryDesc: string
  setToMain: string
  change: string
  autoUseMain: string
  inheritMainEffort: string
  inheritsFrom: (task: string) => string
  followTask: (task: string) => string
  providerDefault: string
  fallbackAdd: string
  fallbackEmpty: string
  notInCatalog: string
  moaTitle: string
  moaPreset: string
  moaDescription: string
  moaAggregator: string
  moaAggregatorBilled: string
  moaReferenceHint: string
  moaNotConnected: string
  moaOpenProviders: string
  tasks: AuxTaskCopyMap
  subagents: {
    inherit: string
    modelOnly: string
    providerLabel: string
    modelLabel: string
    direct: string
    customProvider: string
    customProviderLabel: string
    customEndpoints: string
    customEndpointsHidden: string
    parentModel: string
    parentModelWarning: string
    directActive: string
    directClear: string
    catalogFailed: string
    draftHint: string
    /** The Routing section above the subagent model: modes, model routes, profile routes. */
    routing: DelegationRoutingTranslations
  }
  staleAuxPrefix: (count: number, names: string) => string
  staleAuxSuffix: string
  pasteKeyPlaceholder: (keyEnv: string) => string
  activate: string
  activating: string
  needsApiKeyHint: (name: string) => string
  oauthHint: (name: string) => string
  /** The fallback group's count and the profile-scope badge on the Models page. */
  fallbackMoveUp: (position: number) => string
  fallbackMoveDown: (position: number) => string
  fallbackSummary: {
    configured: (count: number) => string
    none: string
    badge: (count: number) => string
    badgeNone: string
  }
  /** The More model settings card: auxiliary, delegation and MoA rows with their summaries. */
  more: {
    title: string
    description: string
    auxiliary: string
    delegation: string
    moa: string
    auto: string
    custom: (count: number) => string
    inheritsMain: string
    off: string
  }
  moa: {
    title: string
    shortTitle: string
    presetsTitle: string
    description: string
    presetPlaceholder: string
    enabled: string
    setDefault: string
    deletePreset: string
    newPresetPlaceholder: string
    addPreset: string
    defaultLabel: string
    referenceTitle: (index: number) => string
    toggleReference: (index: number, enabled: boolean) => string
    removeReference: string
    addReference: string
    aggregatorTitle: string
  }
}
