// Fork-only catalog keys that upstream's redesign terminology guard (terminology-guard.test.ts) would flag: upstream's
// guard covers upstream's catalog, and these keys exist only in the fork's. Grouped by why; the DEAD and fork-only
// groups are debt to work down, not keeps to grow. Spread into the guard's REDESIGN_KEEPS / CLASSIC_KEEPS.

const keep = (reason: string, ...keys: string[]) => Object.fromEntries(keys.map(key => [key, reason]))

/** Fork keys whose redesign English still carries a classic noun. */
export const FORK_REDESIGN_KEEPS: Record<string, string> = {
  ...keep('sign-in session', 'billingPage.refusal.sessionTitle', 'billingPage.refusal.sessionMessage'),
  ...keep('an API gateway token', 'settings.customEndpoints.extraHeadersHint'),
  ...keep('Python standard library / gateway session in plugin text', 'skills.toolsetDescriptions.a2a'),
  ...keep(
    'a Raft profile (third party)',
    'messaging.fieldCopy.RAFT_PROFILE.label',
    'messaging.fieldCopy.RAFT_PROFILE.help',
    'messaging.fieldCopy.RAFT_PROFILE.placeholder'
  ),
  ...keep('a Home Assistant user profile', 'messaging.platformIntro.homeassistant'),
  ...keep('literal command `hermes gateway setup`', 'messaging.platformIntro.weixin'),
  ...keep(
    'memory user profile (USER.md)',
    'assistant.thread.reviewSummary.userProfileUpdated',
    'assistant.thread.reviewSummary.userProfileLabel'
  ),
  ...keep('HTTP 504 Gateway Timeout', 'assistant.thread.operationInterruptedRetryReasons.upstreamGatewayTimedOut'),
  ...keep('a Jupyter kernel session', 'assistant.tool.sessionKernelTimedOut'),
  ...keep(
    'upstream hard-codes this English in both shells; the fork serves it from the catalog',
    'notifications.toast.artifactPartialLoad',
    'notifications.toast.gatewayConnectFailed',
    'notifications.toast.runtimeNotReadyMessage',
    'notifications.toast.toolGatewayEnabledTitle',
    'goalStatus.waitTargets.session',
    'paletteCommands.exportProfile',
    'paletteCommands.importProfile',
    'runtimeErrors.artifactWriteFailed',
    'runtimeErrors.gatewayFilePathMissing',
    'runtimeErrors.noActiveSessionToRestore',
    'runtimeErrors.newSessionMissingId',
    'runtimeErrors.noActiveSessionForRestart',
    'runtimeErrors.gatewayNotConnected',
    'runtimeErrors.gatewayUnavailable',
    'runtimeErrors.gatewayNotConnectedShort',
    'runtimeErrors.gatewayDisconnected',
    'runtimeErrors.gatewayUnavailableForProfile',
    'runtimeErrors.sessionControlGatewayUnavailable',
    'runtimeErrors.profileChangedWhileConnecting',
    'runtimeErrors.profileConnectTimedOut',
    'runtimeErrors.profileWsUrlTimedOut',
    'runtimeErrors.gatewayWsUrlTimedOut',
    'runtimeErrors.gatewayWsUrlRemintTimedOut',
    'runtimeErrors.unexpectedGatewayWsPath',
    'runtimeErrors.defaultProfileUnsupported',
    'runtimeErrors.renameUnsupported',
    'runtimeErrors.replayOwnerUnavailable',
    'runtimeErrors.sessionOwnerAmbiguous',
    'runtimeErrors.gatewayConnectionChangedReopen',
    'quickEntry.targetSession',
    'quickEntry.newSession',
    'settings.plugins.installModal.restartNow',
    'messaging.fieldCopy.A2A_HOME_CHANNEL.help',
    'messaging.fieldCopy.BUZZ_HOME_CHANNEL.help',
    'profiles.openFailed',
    'profiles.switchFailed',
    'sidebar.projects.unavailableAllProfiles',
    'sidebar.filterMenu.profile',
    'sidebar.filterMenu.options.profile',
    'composer.commandDescs./autoprune',
    'composer.slashGroups.Session',
    'composer.slashGroups.Sessions',
    'shell.statusbar.session',
    'assistant.media.gatewayFetchFailed',
    'assistant.thread.openSessionFailed'
  ),
  ...keep(
    'a fork key no code reads any more (delete it in a catalog cleanup)',
    'billingPage.refusal.revokedReconnect',
    'billingPage.refusal.transportMessage',
    'settings.mcp.serverDisabled',
    'settings.mcp.catalogInstallStarted',
    'commandCenter.maintenance.memoryDataDesc',
    'desktop.sessionTitleSet',
    'desktop.sessionTitleCleared'
  ),
  ...keep(
    'fork-only copy with no redesign wording yet (word it in the redesign overlay)',
    'notifications.errors.restoreTargetMissing',
    'notifications.errors.restoreTargetUnsafe',
    'notifications.errors.sessionStoppedBeforeAgentReady',
    'runtimeErrors.sharedProviderEndpoint',
    'runtimeErrors.sharedEndpointPinned',
    'runtimeErrors.sharedProviderAccount',
    'sharedProviders.badge',
    'sharedProviders.editInMain',
    'sharedProviders.endpointHint',
    'sharedProviders.keyHint',
    'sharedProviders.accountBadge',
    'sharedProviders.accountHint',
    'settings.plugins.installModal.restartToApply',
    'settings.fieldLabels.terminal.dockerWorkspacePerSession',
    'settings.fieldLabels.terminal.singularityWorkspacePerSession',
    'settings.fieldDescriptions.agent.environmentProbe',
    'settings.fieldDescriptions.terminal.containerPersistent',
    'settings.fieldDescriptions.terminal.dockerWorkspacePerSession',
    'settings.fieldDescriptions.terminal.singularityWorkspacePerSession',
    'settings.fieldDescriptions.voice.clientDirect',
    'settings.mcp.serverEnabled',
    'settings.uninstall.options.full.description',
    'skills.toolsetDescriptions.stt',
    'cron.modelImpact.title',
    'cron.modelImpact.message',
    'cron.modelImpact.review',
    'install.stageNames.gateway',
    'assistant.thread.failedTurnRestartNotice',
    'assistant.thread.failedTurnShutdownNotice',
    'desktop.compressLockHeld',
    'desktop.sessionBusyQueuedCommand',
    'desktop.sessionBusyInterruptCommand'
  )
}

/** Fork keys whose classic English carries a redesign-only word. */
export const FORK_CLASSIC_KEEPS: Record<string, string> = {
  ...keep('a Hermes Cloud machine, the product noun', 'runtimeErrors.cloudMachineAsleep'),
  ...keep(
    "a computer, in main's wording",
    'settings.localModels.compactBuild',
    'settings.localModels.fitNeedsMemory',
    'settings.toolsets.computerUse.installHint'
  ),
  ...keep('Python standard library / gateway session in plugin text', 'skills.toolsetDescriptions.a2a'),
  ...keep('upstream hard-codes this English in both shells; the fork serves it from the catalog', 'cron.tabTitle')
}
