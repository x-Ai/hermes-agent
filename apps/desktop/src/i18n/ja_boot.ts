import type { TranslationOverrides } from './define-locale'

// The boot screen's copy, composed by ja.ts.
export const jaBoot = {
  boot: {
    ready: 'Hermes Desktop の準備ができました',
    loadingDesktopHeadline: 'デスクトップアプリを読み込み中…',
    loadingSubtitle: 'エージェントの準備ができ次第、ここに表示されます。少し時間がかかることがあります。',
    desktopBootFailedWithMessage: message => `デスクトップの起動に失敗しました: ${message}`,
    steps: {
      connectingGateway: 'ライブデスクトップゲートウェイに接続中',
      loadingSettings: 'Hermes の設定を読み込み中',
      loadingSessions: '最近のセッションを読み込み中',
      retryingRemoteBackend: 'リモート Hermes バックエンドに再接続中…',
      startingDesktopConnection: 'デスクトップ接続を開始中',
      startingHermesDesktop: 'Hermes Desktop を起動中…',
      backendReady: 'Hermes バックエンドの準備ができました',
      connectingRemoteBackend: 'リモート Hermes バックエンドに接続中',
      resolvingBackend: 'Hermes バックエンドを解決中',
      resolvingRuntime: 'Hermes ランタイムを解決中',
      restartingAfterUpdate: '更新を完了するため Hermes を再起動中…',
      runtimeReady: 'Hermes ランタイムの準備ができました',
      startingBackend: 'Hermes バックエンドを起動中',
      usingRuntime: 'インストール済みの Hermes ランタイムを使用中',
      waitingBackendLaunch: 'Hermes バックエンドの起動を待機中',
      waitingBackendReady: 'Hermes バックエンドの準備完了を待機中',
      waitingForUpdate: '現在の更新が完了するまで待機中…',
      waitingSetupChoice: '初回セットアップの選択を待っています'
    },
    // Webapp の起動時テキスト：ブラウザータブはデスクトップアプリを名乗らない（lib/boot-copy）。
    webapp: {
      ready: 'Hermes の準備ができました',
      loadingHeadline: 'Web アプリを読み込み中…',
      steps: {
        startingConnection: '接続を開始中',
        startingHermes: 'Hermes を起動中…'
      }
    },
    errors: {
      backgroundExited: 'Hermes バックグラウンドプロセスが終了しました。',
      backgroundExitedDuringStartup: '起動中に Hermes バックグラウンドプロセスが終了しました。',
      backendStopped: 'バックエンドが停止しました',
      desktopBootFailed: 'デスクトップの起動に失敗しました',
      gatewayConnectionLost: 'Hermes の接続が切断されました',
      gatewayConnectionLostDetail:
        '再接続を試みています。閲覧や下書きは引き続き行えます。この状態が続く場合は、今すぐ再接続するか、接続設定を確認してください。',
      gatewaySignInRequired: 'ゲートウェイへのサインインが必要です',
      ipcBridgeUnavailable: 'デスクトップ IPC ブリッジが利用できません。',
      restartHermes: 'Hermes を再起動',
      openLogs: 'ログを開く',
      reconnectNow: '今すぐ再接続',
      connectionSettings: '接続設定',
      gatewaySignInRequiredDetail: '再接続するには、もう一度サインインしてください。チャットと設定は安全です。',
      signInAgain: 'もう一度サインイン'
    },
    failure: {
      title: 'Hermes を起動できませんでした',
      description:
        'バックグラウンドゲートウェイが起動しませんでした。以下の回復手順をお試しください。チャットや設定は削除されません。',
      remoteTitle: 'リモートゲートウェイへのサインインが必要です',
      remoteDescription:
        'リモートゲートウェイのセッションが期限切れです。再接続するにはもう一度サインインしてください。チャットや設定は削除されません。',
      retry: '再試行',
      repairInstall: 'インストールを修復',
      useLocalGateway: 'ローカルゲートウェイを使用',
      gatewaySettings: 'ゲートウェイ設定',
      back: '戻る',
      openLogs: 'ログを開く',
      repairHint: '修復はインストーラーを再実行します。新しいマシンでは数分かかる場合があります。',
      savedStateGuide: '復旧ガイドを開く',
      savedStateHint: '最近 Hermes を古いバージョンに戻した場合は、新しいバージョンを再インストールしてください。それ以外の場合は、ガイドに沿って更新前のチャットを復元してください。',
      remoteSignInHint: signInLabel =>
        `保存済みのリモートブラウザセッションからサインアウトし、${signInLabel}を開きます。代わりにバンドルされたバックエンドに切り替えるには「ローカルゲートウェイを使用」を選択してください。`,
      signOutAndSignIn: 'サインアウトして再サインイン',
      remoteFailureHint:
        '「ゲートウェイ設定」でゲートウェイの URL とサインインを確認するか、ローカルゲートウェイに切り替えてください。',
      cloudDownTitle: 'Nous Cloud エージェントが停止しています',
      cloudDownDescription:
        'このゲートウェイが接続している Nous 管理のクラウドエージェントがサーバーエラーを返しています。ここから再起動することはできません。ステータスを確認するか、ローカルゲートウェイに切り替えるか、サポートに連絡してください。',
      cloudDownHint:
        '下のボタンから Nous Portal（インスタンスの状態と操作）を開くか、Discord でサポートを受けられます。',
      cloudDownCheckPortal: 'Portal のステータスを確認',
      cloudDownDiscord: 'Discord でサポートを受ける',
      hideRecentLogs: '最近のログを非表示',
      showRecentLogs: '最近のログを表示',
      signedInTitle: 'サインインしました',
      signedInMessage: 'リモートゲートウェイに再接続中…',
      signInIncompleteTitle: 'サインインが完了していません',
      signInIncompleteMessage: '認証が完了する前にログインウィンドウが閉じられました。',
      browserSignInIncompleteMessage: 'ブラウザーでのサインインが完了しませんでした。',
      signInFailed: 'サインインに失敗しました',
      signInToRemoteGateway: 'リモートゲートウェイにサインイン',
      signInWithProvider: provider => `${provider} でサインイン`,
      identityProvider: 'ID プロバイダー',
      details: '詳細'
    },
    causes: {
      exitedEarly: 'Hermes のバックグラウンド サービスが起動直後に停止しました。',
      timedOut: 'Hermes のバックグラウンド サービスが時間内に応答しませんでした。',
      permission: 'Hermes はデータ フォルダーに書き込むことができませんでした (権限の問題)。',
      diskFull: 'ディスクがいっぱいのため、Hermes を起動できませんでした。',
      portInUse: '別のプログラムが Hermes が必要とするネットワーク ポートを使用しています。',
      installMissing: 'Hermes のインストールの一部が欠落しています。元に戻すには、修復インストールを選択します。',
      savedState: 'このバージョンの Hermes は保存済みの作業の一部を読み取れないため、起動しませんでした。'
    },
    crashNotice: {
      rendererTitle: 'Hermes がウィンドウを再読み込みしました',
      rendererMessage: reason =>
        `ウィンドウが予期せず停止したため（Chromium の報告: ${reason}）、Hermes が再読み込みしました。それまでに保存されたチャットは保持されています。`,
      killedHint:
        '「killed」はウィンドウ外の何らかの処理によって終了されたことを意味します。多くの場合はシステムによるメモリ回収ですが、別のプログラムによる場合もあります。',
      uncleanTitle: '前回の Hermes 終了が正常ではありませんでした',
      uncleanMessage:
        '前回 Hermes は正常な終了ではなく停止しました（クラッシュ、強制終了、メモリ不足によるシステムからの終了、またはコンピューターのシャットダウンなど）。それまでに保存されたチャットは保持されていますが、生成中だった返信は不完全な場合があります。',
      nextSteps:
        '再び発生する場合は、ログを開くかターミナルで hermes debug share --local を実行してください。サポートへ共有する前にレポートを確認し、個人情報や機密情報を削除してください。この通知からデータが送信されることはありません。',
      openLogs: 'ログを開く',
      getHelp: 'ヘルプを表示'
    }
  }
} satisfies Pick<TranslationOverrides, 'boot'>
