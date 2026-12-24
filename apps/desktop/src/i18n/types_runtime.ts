// Split out of types.ts: the monolith sits over the FILE_LINES ratchet, so newer copy
// surfaces get their own interface module and are referenced from `Translations`.

/** How a background process ended, as the backend's process-completion title names it. */
export type BackgroundProcessOutcome = 'failed' | 'finished' | 'lost' | 'terminated'

/** Labels for the backend-authored timeline rows (`display_kind` notices). */
export interface TimelineEventsCopy {
  modelChanged: string
  resumedInterruptedTurn: string
  personalityChanged: string
  backgroundAgentWorkFinished: string
  backgroundAgentsFinished: (count: number) => string
  backgroundProcessFinished: string
  /** One completion's title; `command` may be empty, `exitCode` is set only for a nonzero exit. */
  backgroundProcessTitle: (outcome: BackgroundProcessOutcome, command: string, exitCode?: string) => string
  backgroundProcessesFinished: (count: number) => string
  /** A notice folding several process results that arrived while the chat was busy. */
  backgroundProcessResults: (count: number) => string
}

/** Messages the renderer throws from its own actions, plus backend details the toast summariser
 *  re-renders; they surface as `notifyError` toast bodies. */
export interface RuntimeErrorsCopy {
  /** Backup & Transfer (agent-transfer.ts), shown under the page's "The transfer stopped". */
  transferActionFailed: (name: string) => string
  transferBackupNoPath: string
  transferBackupChanged: string
  /** Appended when the import's closing line says its second run may restore the missing files. */
  transferRetryMayRestore: string
  transferNoUndoBackup: string
  transferNeedsUpdate: string
  transferNoUndoPoint: string
  previewTargetUnavailable: (target: string) => string
  desktopBridgeUnavailable: string
  artifactWriteFailed: string
  previewBrowserBridgeUnavailable: string
  remotePreviewLoadFailed: string
  previewBufferBridgeUnavailable: string
  remotePreviewStageFailed: string
  hermesDesktopBridgeUnavailable: string
  savingUnavailable: string
  renameUnavailable: string
  deleteUnavailable: string
  gatewayFilePathMissing: string
  fileDownloadBridgeUnavailable: string
  attachmentReadFailed: (label: string) => string
  noActiveSessionToRestore: string
  restoreMessageNotFound: string
  restoreEmptyMessage: string
  restoreUnavailableForMessage: string
  newSessionMissingId: string
  quickEntryDestinationChanged: (drift: string) => string
  noActiveSessionForRestart: string
  backgroundRestartNoTaskId: string
  gatewayNotConnected: string
  gatewayUnavailable: string
  gatewayNotConnectedShort: string
  gatewayDisconnected: string
  backendReconnecting: (profile: string) => string
  /** The gateway refused with `runtime_draining` / `runtime_retired`: it is restarting, or hot-serve
   *  is still starting the profile. Retryable. */
  gatewayRestarting: string
  gatewayUnavailableForProfile: (profile: string) => string
  registryDialUnsupported: string
  sessionControlGatewayUnavailable: string
  profileChangedWhileConnecting: string
  connectionNotActive: (label: string) => string
  connectionTimedOut: (label: string) => string
  profileConnectTimedOut: (profile: string) => string
  profileWsUrlTimedOut: (profile: string) => string
  gatewayWsUrlTimedOut: string
  gatewayWsUrlRemintTimedOut: string
  unexpectedGatewayWsPath: (path: string) => string
  defaultProfileUnsupported: string
  clipboardUnavailable: string
  pluginFolderUnavailable: string
  manifestMinContextInvalid: string
  manifestToolsNotList: string
  manifestToolAutoInstall: (index: number) => string
  manifestPluginsNotList: string
  manifestSchemaUnsupported: string
  mcpDocNotObject: string
  mcpDocNeedsName: string
  transcriptionTimedOut: (seconds: number, provider: string) => string
  transcriptionInvalid: string
  transcriptionProviderError: string
  speechSynthesisTimedOut: (seconds: number, provider: string) => string
  sttHttpError: (provider: string, status: number, detail: string) => string
  ttsHttpError: (provider: string, status: number, detail: string) => string
  pluginIdentifierRequired: string
  pluginIdentifierInvalid: string
  mcpOauthCallbackUnsupported: string
  mcpOauthTimedOut: string
  mcpOauthBrowserUnsupported: string
  agentConfigLoading: string
  agentAppearanceSaveFailed: string
  agentTransferRemoteConfig: string
  projectMoveConnectionChanged: string
  projectMoveMembershipFailed: (detail: string) => string
  cloudMachineAsleep: (name: string) => string
  connectionRemovalUnavailable: string
  usageUnavailable: string
  invalidFileName: string
  renameConnectionChanged: string
  renameUnsupported: string
  replayOwnerUnavailable: string
  sessionOwnerAmbiguous: string
  gatewayConnectionChangedReopen: string
  avatarImageTooLarge: string
  avatarImageTypeUnsupported: string
  avatarPhotoReadFailed: string
  avatarPhotoDimensionsFailed: string
  audioContextUnavailable: string
  connectionBridgeUnavailable: string
  /** The custom-endpoint route's 422 for an id that names a built-in provider (its English detail is the marker). */
  builtinProviderId: (id: string, suggestion: string) => string
  /** The same route's 422 for an endpoint a sharing profile reads through from the default profile. */
  sharedProviderEndpoint: (id: string) => string
  /** The delete route's 422 while sharing profiles still run on the endpoint (their names are read out of it). */
  sharedEndpointPinned: (id: string, profiles: string) => string
  /** The OAuth disconnect route's 422 for a sign-in the profile only reads through the global-root fallback. */
  sharedProviderAccount: (id: string) => string
  /** A backend connection timeout as the user reads it (lib/backend-timeout.ts: the boot overlay's
   *  Details, error toasts, inline load errors); `seconds` when the report named the wait. */
  backendConnectTimedOut: (seconds: null | number) => string
  /** Main's abort of every backend start once quit begins, as the user reads it (lib/desktop-quitting.ts:
   *  error toasts, the boot overlay's headline and Details). */
  desktopQuitting: string
  /** Main's refusal of each new SSH bootstrap once quit begins (electron/ssh-bootstrap-coordinator.ts),
   *  read the same way. */
  sshBootstrapCancelledByQuit: string
  /** Browser-hosted Copy Image (lib/browser-image-copy.ts): why the PNG never reached the clipboard. */
  imageCopyNoDimensions: string
  imageCopyCanvasUnavailable: string
  imageCopyEncodeFailed: string
  imageCopyDecodeFailed: string
  imageCopyFetchFailed: (status: number) => string
  imageCopyNeedsSecureContext: string
}

/** Rows a bot profile reads through from the main profile (`profile.yaml` `share_providers`; the
 *  global-root sign-in fallback): the pill, the hint under the row and the jump to the owning profile. */
export interface SharedProvidersCopy {
  badge: string
  editInMain: string
  endpointHint: string
  keyHint: string
  accountBadge: string
  accountHint: string
}

/** The stale-OAuth toast and native notification (store/provider-auth-health.ts); `label` is the
 *  provider's display name. */
export interface ProviderAuthHealthCopy {
  signIn: string
  refresh: string
  refreshing: string
  refreshFailed: string
  expiredTitle: (label: string) => string
  expiredMessage: (label: string) => string
  unreachableTitle: (label: string) => string
  unreachableMessage: (label: string) => string
  restored: (label: string) => string
  nativeExpiredBody: (label: string) => string
}
