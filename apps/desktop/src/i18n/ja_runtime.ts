import type { TranslationOverrides } from './define-locale'

export const jaRuntime = {
  timelineEvents: {
    modelChanged: 'モデルを変更',
    resumedInterruptedTurn: '中断されたターンを再開',
    personalityChanged: 'パーソナリティを変更',
    backgroundAgentWorkFinished: 'バックグラウンドエージェントの作業が完了',
    backgroundAgentsFinished: (count: number) => `${count} 件のバックグラウンドエージェントが完了`,
    backgroundProcessFinished: 'バックグラウンドプロセスが完了',
    backgroundProcessTitle: (outcome, command, exitCode) =>
      `バックグラウンドプロセスが${{ finished: '完了', failed: '失敗', terminated: '強制終了', lost: '消失' }[outcome]}${exitCode ? `（終了コード ${exitCode}）` : ''}${command ? `: ${command}` : ''}`,
    backgroundProcessesFinished: (count: number) => `${count} 件のバックグラウンドプロセスが終了`,
    backgroundProcessResults: (count: number) => `${count} 件のバックグラウンドプロセスの結果`
  },
  runtimeErrors: {
    previewTargetUnavailable: (target: string) => `プレビュー対象を開けませんでした: ${target}`,
    desktopBridgeUnavailable: 'デスクトップブリッジを利用できません',
    artifactWriteFailed: '成果物ファイルを書き込めませんでした',
    previewBrowserBridgeUnavailable: 'デスクトップのプレビューブラウザーブリッジを利用できません',
    remotePreviewLoadFailed: 'リモートの HTML プレビューを読み込めませんでした',
    previewBufferBridgeUnavailable: 'デスクトップのプレビューバッファーブリッジを利用できません',
    remotePreviewStageFailed: 'リモートの HTML プレビューを準備できませんでした',
    hermesDesktopBridgeUnavailable: 'Hermes Desktop ブリッジを利用できません',
    savingUnavailable: '保存は利用できません',
    renameUnavailable: '名前の変更は利用できません',
    deleteUnavailable: '削除は利用できません',
    gatewayFilePathMissing: 'ゲートウェイのファイルパスがありません',
    fileDownloadBridgeUnavailable: 'デスクトップのファイルダウンロードブリッジを利用できません',
    attachmentReadFailed: (label: string) => `${label}を読み取れませんでした`,
    noActiveSessionToRestore: '復元できるアクティブなセッションがありません',
    restoreMessageNotFound: '復元するメッセージが見つかりませんでした',
    restoreEmptyMessage: '空のメッセージは復元できません',
    restoreUnavailableForMessage: 'このメッセージは復元できません',
    newSessionMissingId: '新しいセッションが保存済みの id を返しませんでした',
    quickEntryDestinationChanged: (drift: string) => `作成中にクイック入力の送信先が変わりました: ${drift}`,
    noActiveSessionForRestart: 'バックグラウンド再起動に使えるアクティブなセッションがありません',
    backgroundRestartNoTaskId: 'バックグラウンド再起動がタスク id を返しませんでした',
    gatewayNotConnected: 'Hermes ゲートウェイが接続されていません',
    gatewayUnavailable: 'Hermes ゲートウェイを利用できません',
    gatewayNotConnectedShort: 'ゲートウェイが接続されていません',
    gatewayDisconnected: 'ゲートウェイが切断されました',
    backendReconnecting: (profile: string) =>
      `「${profile}」のバックエンドは再接続中です。落ち着いてから再試行してください`,
    gatewayRestarting: 'Hermes は再起動中、またはまだ起動中です。しばらくしてから再試行してください',
    gatewayUnavailableForProfile: (profile: string) =>
      `プロファイル「${profile}」の Hermes ゲートウェイを利用できません`,
    registryDialUnsupported:
      'この Desktop ビルドはレジストリ接続にダイヤルできません。Hermes Desktop を更新してください',
    sessionControlGatewayUnavailable: 'セッション制御ゲートウェイを利用できません',
    profileChangedWhileConnecting: '接続中にアクティブな Hermes プロファイルが変わりました',
    connectionNotActive: (label: string) => `接続「${label}」がアクティブになりませんでした`,
    connectionTimedOut: (label: string) => `「${label}」への接続がタイムアウトしました`,
    profileConnectTimedOut: (profile: string) => `プロファイル「${profile}」への接続がタイムアウトしました`,
    profileWsUrlTimedOut: (profile: string) =>
      `プロファイル「${profile}」のゲートウェイ WebSocket URL の再取得がタイムアウトしました`,
    gatewayWsUrlTimedOut: 'ゲートウェイ WebSocket URL の取得がタイムアウトしました',
    gatewayWsUrlRemintTimedOut: 'ゲートウェイ WebSocket URL の再取得がタイムアウトしました',
    unexpectedGatewayWsPath: (path: string) => `ゲートウェイ WebSocket のパスが想定外です：${path}`,
    defaultProfileUnsupported: 'この Desktop バージョンでは既定のプロファイルを保存できません',
    clipboardUnavailable: 'クリップボード API を利用できません',
    pluginFolderUnavailable:
      'デスクトッププラグインのフォルダーを利用できません。最初のビルドを始める前に再試行してください',
    manifestMinContextInvalid: '最小コンテキストウィンドウは数値か空欄でなければなりません',
    manifestToolsNotList: 'tools はリストでなければなりません',
    manifestToolAutoInstall: (index: number) => `ツール ${index} は自動インストールを要求できません`,
    manifestPluginsNotList: 'plugins はリストでなければなりません',
    manifestSchemaUnsupported: 'マニフェストスキーマはバージョン 1 のみ対応しています',
    mcpDocNotObject: 'JSON オブジェクトが必要です',
    mcpDocNeedsName: 'サーバーを {"mcpServers": {"name": …}} で包んで名前を付けてください',
    transcriptionInvalid: '文字起こしの応答が無効です',
    transcriptionProviderError: '文字起こしプロバイダーがエラー応答を返しました',
    speechSynthesisTimedOut: (seconds: number, provider: string) =>
      `音声合成が ${seconds} 秒でタイムアウトしました（${provider} が応答しませんでした）`,
    transcriptionTimedOut: (seconds: number, provider: string) =>
      `文字起こしが ${seconds} 秒後にタイムアウトしました（${provider} が応答しませんでした）`,
    sttHttpError: (provider: string, status: number, detail: string) =>
      `${provider} STT エラー（HTTP ${status}）: ${detail}`,
    ttsHttpError: (provider: string, status: number, detail: string) =>
      `${provider} TTS エラー（HTTP ${status}）: ${detail}`,
    pluginIdentifierRequired: 'プラグイン識別子が必要です',
    pluginIdentifierInvalid: 'プラグイン識別子が無効です',
    mcpOauthCallbackUnsupported: 'MCP OAuth コールバックに対応するには Hermes Desktop を更新してください',
    mcpOauthTimedOut: 'MCP OAuth の認可待ちがタイムアウトしました',
    mcpOauthBrowserUnsupported:
      '別のデバイスのブラウザからの MCP サインインはまだサポートされていません。Hermes を実行しているコンピューターで開くか、デスクトップアプリを使用してください。',
    agentConfigLoading: 'エージェントの設定はまだ読み込み中です。',
    agentAppearanceSaveFailed: 'エージェントの外観を保存できませんでした。',
    agentTransferRemoteConfig: 'このクラウドエージェントは設定をリモート構成に保存しているため、転送を受け取れません。',
    projectMoveConnectionChanged: '移動中にアクティブな Hermes 接続が変わりました',
    projectMoveMembershipFailed: detail =>
      `チャットフォルダーは移動しましたが、プロジェクトのメンバーシップを更新できませんでした: ${detail}`,
    cloudMachineAsleep: name => `Hermes Cloud マシン「${name}」はスリープ中です。開くと起動します。`,
    connectionRemovalUnavailable: '接続を削除できません。',
    usageUnavailable: '使用量を取得できません。',
    invalidFileName: '無効な名前です',
    renameConnectionChanged: '名前の変更中にワークスペースの接続が変わりました',
    renameUnsupported: 'このゲートウェイは名前の変更に対応していません',
    replayOwnerUnavailable: 'リプレイの所有者を利用できません。セッションを開き直してください',
    sessionOwnerAmbiguous:
      'このセッション ID は複数のプロファイルに属しています。続行する前に所有するプロファイルを選択してください',
    gatewayConnectionChangedReopen: 'Hermes ゲートウェイの接続が変わりました。セッションを開き直してください',
    avatarImageTooLarge: '画像が大きすぎます（最大 15 MB）。',
    avatarImageTypeUnsupported: 'サポートされていない画像形式です。PNG、JPEG、WebP、GIF を使用してください。',
    avatarPhotoReadFailed: '写真を読み込めませんでした。',
    avatarPhotoDimensionsFailed: '写真のサイズを読み取れませんでした。',
    audioContextUnavailable: 'クライアント側のウェイク取り込みに必要な AudioContext を利用できません',
    connectionBridgeUnavailable: 'Hermes Desktop の接続ブリッジを利用できません',
    builtinProviderId: (id: string, suggestion: string) =>
      `「${id}」は組み込みプロバイダーの ID です。このエンドポイントには別の ID を指定してください（例：「${suggestion}」）`,
    sharedProviderEndpoint: (id: string) =>
      `「${id}」はメインプロファイルから共有されています。メインプロファイルで編集するか、先にこのプロファイルのプロバイダー共有を解除してください。`,
    sharedEndpointPinned: (id: string, profiles: string) =>
      `「${id}」はプロファイル ${profiles} のモデルプロバイダーです。削除する前に、それらのモデルの指定先を変更するか、プロバイダー共有を解除してください。`,
    sharedProviderAccount: (id: string) =>
      `「${id}」はメインプロファイルのサインインを使用しています。メインプロファイルでサインアウトするか、先にこのプロファイルでサインインしてください。`,
    backendConnectTimedOut: (seconds: null | number) =>
      seconds === null
        ? 'Hermes のバックグラウンドサービスへの接続がタイムアウトしました。'
        : `Hermes のバックグラウンドサービスへの接続がタイムアウトしました（${seconds} 秒待機）。`,
    desktopQuitting: 'Hermes Desktop を終了しています',
    sshBootstrapCancelledByQuit: 'Hermes Desktop を終了しているため、SSH 接続の確立をキャンセルしました',
    imageCopyNoDimensions: '画像のサイズを取得できないため、コピーできません',
    imageCopyCanvasUnavailable: 'Canvas 2D コンテキストを利用できません',
    imageCopyEncodeFailed: '画像を PNG にエンコードできませんでした',
    imageCopyDecodeFailed: 'クリップボードにコピーする画像をデコードできませんでした',
    imageCopyFetchFailed: (status: number) => `画像の取得に失敗しました（${status}）`,
    imageCopyNeedsSecureContext: '画像をクリップボードにコピーするには、安全なコンテキスト（HTTPS）が必要です',
    transferActionFailed: name => `${name} に失敗しました。`,
    transferBackupNoPath: 'バックアップの書き込み先が報告されませんでした。',
    transferBackupChanged: '読み取り中にバックアップが変更されました。もう一度お試しください。',
    transferRetryMayRestore:
      'もう一度お試しください。今回の実行でメモリプロバイダーのプラグインがインストールされたため、次回の実行でこれらのファイルが復元される可能性があります。',
    transferNoUndoBackup: 'クラウドエージェントが元に戻すためのバックアップを保持していませんでした。',
    transferNeedsUpdate: 'このクラウドエージェントは、移行を受け取る前に Hermes の更新が必要です。',
    transferNoUndoPoint: 'クラウドエージェントが復元ポイントを報告しませんでした。'
  },
  sharedProviders: {
    badge: 'メインプロファイルから共有',
    editInMain: 'メインプロファイルで編集',
    endpointHint:
      'このエンドポイントはメインプロファイルから共有されています。編集はメインプロファイルで行ってください。このプロファイルでも引き続き使用できます',
    keyHint: 'このキーはメインプロファイルから共有されています。編集はメインプロファイルで行ってください',
    accountBadge: 'メインプロファイルのサインインを使用中',
    accountHint:
      'このサインインはメインプロファイルのものです。サインアウトはメインプロファイルで行ってください。ここでサインインすると、このプロファイル独自のアカウントになり、メインプロファイルに追従しなくなります'
  },
  providerAuthHealth: {
    signIn: 'サインイン',
    refresh: '更新',
    refreshing: '更新中…',
    refreshFailed: '更新に失敗しました。もう一度お試しください。',
    expiredTitle: (label: string) => `${label} のサインインの有効期限が切れました`,
    expiredMessage: (label: string) =>
      `${label} のサインインの有効期限が切れました。もう一度サインインしてから「更新」をクリックしてください。`,
    unreachableTitle: (label: string) => `${label} を確認できません`,
    unreachableMessage: (label: string) =>
      `サインインを確認するために ${label} に接続できませんでした。「更新」をクリックして再試行してください。`,
    restored: (label: string) => `${label} に再接続しました。`,
    nativeExpiredBody: (label: string) =>
      `${label} の OAuth の有効期限が切れました。クリックしてサインインしてください。`
  }
} satisfies Pick<TranslationOverrides, 'timelineEvents' | 'runtimeErrors' | 'sharedProviders' | 'providerAuthHealth'>
