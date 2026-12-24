import type { Translations } from './types'
import type { BackgroundProcessOutcome } from './types_runtime'

const EN_PROCESS_OUTCOMES: Record<BackgroundProcessOutcome, string> = {
  finished: 'Finished',
  failed: 'Failed',
  terminated: 'Terminated',
  lost: 'Lost'
}

// Timeline labels, the renderer's own runtime errors and the shared-provider rows. Split out of
// en.ts: the monolith sits over the FILE_LINES ratchet, so new copy lands in topical siblings that
// en.ts spreads in.
export const enRuntime = {
  timelineEvents: {
    modelChanged: 'model changed',
    resumedInterruptedTurn: 'resumed interrupted turn',
    personalityChanged: 'personality changed',
    backgroundAgentWorkFinished: 'background agent work finished',
    backgroundAgentsFinished: (count: number) => `${count} background agent${count === 1 ? '' : 's'} finished`,
    backgroundProcessFinished: 'background process finished',
    backgroundProcessTitle: (outcome: BackgroundProcessOutcome, command: string, exitCode?: string) =>
      `Background Process ${EN_PROCESS_OUTCOMES[outcome]}${exitCode ? ` (exit ${exitCode})` : ''}${command ? `: ${command}` : ''}`,
    backgroundProcessesFinished: (count: number) => `${count} Background Processes Finished`,
    backgroundProcessResults: (count: number) => `${count} background process results`
  },
  runtimeErrors: {
    previewTargetUnavailable: (target: string) => `Could not open preview target: ${target}`,
    desktopBridgeUnavailable: 'Desktop bridge unavailable',
    artifactWriteFailed: 'Could not write artifact file',
    previewBrowserBridgeUnavailable: 'Desktop preview browser bridge is unavailable',
    remotePreviewLoadFailed: 'Remote HTML preview could not be loaded',
    previewBufferBridgeUnavailable: 'Desktop preview buffer bridge is unavailable',
    remotePreviewStageFailed: 'Could not stage remote HTML preview',
    hermesDesktopBridgeUnavailable: 'Hermes Desktop bridge is unavailable',
    savingUnavailable: 'Saving is not available',
    renameUnavailable: 'Rename is not available',
    deleteUnavailable: 'Delete is not available',
    gatewayFilePathMissing: 'Missing gateway file path',
    fileDownloadBridgeUnavailable: 'Desktop file download bridge is unavailable',
    attachmentReadFailed: (label: string) => `Could not read ${label}`,
    noActiveSessionToRestore: 'No active session to restore.',
    restoreMessageNotFound: 'Could not find the message to restore.',
    restoreEmptyMessage: 'Cannot restore an empty message.',
    restoreUnavailableForMessage: 'Restore is unavailable for this message.',
    newSessionMissingId: 'The new session did not return a stored id.',
    quickEntryDestinationChanged: (drift: string) => `Quick Entry destination changed mid-create: ${drift}`,
    noActiveSessionForRestart: 'No active session for background restart',
    backgroundRestartNoTaskId: 'Background restart did not return a task id',
    gatewayNotConnected: 'Hermes gateway is not connected',
    gatewayUnavailable: 'Hermes gateway unavailable',
    gatewayNotConnectedShort: 'Gateway not connected',
    gatewayDisconnected: 'Gateway disconnected',
    backendReconnecting: (profile: string) => `Backend for "${profile}" is reconnecting; retry after it settles.`,
    gatewayRestarting: 'Hermes is restarting or still starting up. Try again in a moment.',
    gatewayUnavailableForProfile: (profile: string) => `Hermes gateway unavailable for profile "${profile}"`,
    registryDialUnsupported: 'This Desktop build cannot dial registry connections. Update Hermes Desktop.',
    sessionControlGatewayUnavailable: 'Session control gateway is unavailable',
    profileChangedWhileConnecting: 'Active Hermes profile changed while connecting',
    connectionNotActive: (label: string) => `Connection "${label}" did not become active.`,
    connectionTimedOut: (label: string) => `Timed out connecting to "${label}".`,
    profileConnectTimedOut: (profile: string) => `Timed out connecting to profile "${profile}"`,
    profileWsUrlTimedOut: (profile: string) =>
      `Timed out re-minting the gateway WebSocket URL for profile "${profile}"`,
    gatewayWsUrlTimedOut: 'Timed out minting the gateway WebSocket URL',
    gatewayWsUrlRemintTimedOut: 'Timed out re-minting the gateway WebSocket URL',
    unexpectedGatewayWsPath: (path: string) => `Unexpected gateway WebSocket path: ${path}`,
    defaultProfileUnsupported: 'This Desktop version cannot save a default profile.',
    clipboardUnavailable: 'Clipboard API is unavailable',
    pluginFolderUnavailable: 'The desktop plugin folder is unavailable. Retry before starting the first build.',
    manifestMinContextInvalid: 'Minimum context window must be a number or blank',
    manifestToolsNotList: 'Tools must be a list',
    manifestToolAutoInstall: (index: number) => `Tool ${index} cannot request automatic installation`,
    manifestPluginsNotList: 'Plugins must be a list',
    manifestSchemaUnsupported: 'Only manifest schema version 1 is supported',
    mcpDocNotObject: 'Expected a JSON object',
    mcpDocNeedsName: 'Wrap the server in {"mcpServers": {"name": …}} so it has a name',
    transcriptionInvalid: 'Invalid transcription response',
    transcriptionProviderError: 'Transcription provider returned an error response',
    speechSynthesisTimedOut: (seconds: number, provider: string) =>
      `Speech synthesis timed out after ${seconds}s (${provider} did not answer)`,
    transcriptionTimedOut: (seconds: number, provider: string) =>
      `Transcription timed out after ${seconds}s (${provider} did not answer)`,
    sttHttpError: (provider: string, status: number, detail: string) =>
      `${provider} STT error (HTTP ${status}): ${detail}`,
    ttsHttpError: (provider: string, status: number, detail: string) =>
      `${provider} TTS error (HTTP ${status}): ${detail}`,
    pluginIdentifierRequired: 'Plugin identifier is required.',
    pluginIdentifierInvalid: 'Invalid plugin identifier.',
    mcpOauthCallbackUnsupported: 'Update Hermes Desktop to support MCP OAuth callbacks.',
    mcpOauthTimedOut: 'Timed out waiting for MCP OAuth authorization',
    mcpOauthBrowserUnsupported:
      'MCP sign-in from a browser on another device is not supported yet. Open Hermes on the computer that runs it, or use the desktop app.',
    agentConfigLoading: 'The agent config is still loading.',
    agentAppearanceSaveFailed: 'The agent appearance could not be saved.',
    agentTransferRemoteConfig:
      'This cloud agent keeps its settings in remote configuration, so it cannot receive a transfer.',
    projectMoveConnectionChanged: 'Active Hermes connection changed during the move',
    projectMoveMembershipFailed: detail => `Moved chat folder, but failed to update project membership: ${detail}`,
    cloudMachineAsleep: name => `The Hermes Cloud machine "${name}" is asleep; open it to wake it.`,
    connectionRemovalUnavailable: 'Connection removal is unavailable.',
    usageUnavailable: 'Usage is unavailable.',
    invalidFileName: 'Invalid name',
    renameConnectionChanged: 'Workspace connection changed while renaming',
    renameUnsupported: 'Rename is not supported by this gateway',
    replayOwnerUnavailable: 'Replay owner unavailable; reopen the session',
    sessionOwnerAmbiguous: 'Session ID belongs to several profiles; select its owner profile before continuing',
    gatewayConnectionChangedReopen: 'Hermes gateway connection changed; reopen the session',
    avatarImageTooLarge: 'Image too large (max 15 MB).',
    avatarImageTypeUnsupported: 'Unsupported image type. Use PNG, JPEG, WebP, or GIF.',
    avatarPhotoReadFailed: 'Could not read the photo.',
    avatarPhotoDimensionsFailed: 'Could not read the photo dimensions.',
    audioContextUnavailable: 'AudioContext unavailable for client wake capture',
    connectionBridgeUnavailable: 'Hermes Desktop connection bridge unavailable',
    builtinProviderId: (id: string, suggestion: string) =>
      `'${id}' is a built-in provider id; choose another id for this endpoint (for example '${suggestion}')`,
    sharedProviderEndpoint: (id: string) =>
      `'${id}' is shared from the default profile; edit it there, or stop sharing providers in this profile first`,
    sharedEndpointPinned: (id: string, profiles: string) =>
      `'${id}' is the model provider of sharing profile(s) ${profiles}; repoint them (or stop sharing providers there) before deleting it`,
    sharedProviderAccount: (id: string) =>
      `'${id}' is signed in from the default profile; sign out there, or sign in on this profile first`,
    backendConnectTimedOut: (seconds: null | number) =>
      seconds === null
        ? "Timed out connecting to Hermes' background service."
        : `Timed out connecting to Hermes' background service after ${seconds} s.`,
    desktopQuitting: 'Hermes Desktop is quitting.',
    sshBootstrapCancelledByQuit: 'SSH bootstrap was cancelled because Desktop is quitting.',
    imageCopyNoDimensions: 'Image has no dimensions to copy',
    imageCopyCanvasUnavailable: 'Canvas 2D context is unavailable',
    imageCopyEncodeFailed: 'Failed to encode image as PNG',
    imageCopyDecodeFailed: 'Failed to decode image for clipboard copy',
    imageCopyFetchFailed: (status: number) => `Image fetch failed (${status})`,
    imageCopyNeedsSecureContext: 'Copying images to the clipboard requires a secure context (HTTPS)',
    transferActionFailed: (name: string) => `${name} failed.`,
    transferBackupNoPath: 'The backup did not say where it was written.',
    transferBackupChanged: 'The backup changed while it was being read. Try again.',
    transferRetryMayRestore:
      'Try again: this run installed memory provider plugins, and the next run may restore these files.',
    transferNoUndoBackup: 'The cloud agent did not keep a backup to undo with.',
    transferNeedsUpdate: 'This cloud agent needs a Hermes update before it can receive a transfer.',
    transferNoUndoPoint: 'The cloud agent did not report its undo point.'
  },
  sharedProviders: {
    badge: 'Shared from the main profile',
    editInMain: 'Edit in the main profile',
    endpointHint: 'This endpoint is shared from the main profile and edited there; this profile can still use it.',
    keyHint: 'This key is shared from the main profile and edited there.',
    accountBadge: 'Signed in from the main profile',
    accountHint:
      'This sign-in belongs to the main profile; sign out there. Signing in here gives this profile its own account, which no longer follows the main profile.'
  },
  providerAuthHealth: {
    signIn: 'Sign in',
    refresh: 'Refresh',
    refreshing: 'Refreshing…',
    refreshFailed: 'Refresh failed. Try again.',
    expiredTitle: (label: string) => `${label} sign-in expired`,
    expiredMessage: (label: string) => `${label} sign-in expired. Sign in again, then click Refresh.`,
    unreachableTitle: (label: string) => `${label} verification unavailable`,
    unreachableMessage: (label: string) => `Could not reach ${label} to verify sign-in. Click Refresh to retry.`,
    restored: (label: string) => `${label} reconnected.`,
    nativeExpiredBody: (label: string) => `${label} OAuth expired. Click to sign in.`
  }
} satisfies Pick<Translations, 'timelineEvents' | 'runtimeErrors' | 'sharedProviders' | 'providerAuthHealth'>
