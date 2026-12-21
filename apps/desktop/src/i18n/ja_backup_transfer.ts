import type { BackupTransferTranslations } from './types_backup_transfer'

// 設定 ▸ バックアップと移行。ja.ts が `settings.backup` として組み込む。
export const jaBackupTransfer: BackupTransferTranslations = {
  intro: 'このエージェントをファイルに保存するか、Hermes Cloud マシンにエージェントをコピーします。',
  backupCommand: 'このエージェントをバックアップ',
  transferCommand: 'Hermes Cloud に移行',
  backupTitle: 'このエージェントをバックアップ',
  backupHelp:
    'すべてを 1 つのファイルにまとめます：すべてのプロファイル、設定、メモリ、スキル、スケジュール、チャット履歴、キー。外部に公開しないでください。',
  unavailableHere:
    'このエージェントでは使用できません。設定はマシン上の設定ファイルではなくリモート構成に保存されており、バックアップと転送はそのファイルをコピーするためです。',
  backup: 'バックアップ',
  backupRunning: 'バックアップしています…',
  backupSaved: '保存しました。',
  backupKept: path => `エージェント上の ${path} に保存しました`,
  backupFailed: 'バックアップが完了しませんでした',
  transferTitle: 'Hermes Cloud に移行',
  transferHelp:
    'エージェントを Hermes Cloud マシンにコピーします。既存のエージェントと並んで追加され、上書きもこのコンピューター上の変更も行われません。',
  signInTitle: 'Hermes Cloud にサインイン',
  signInHelp: 'クラウドエージェントが属する Nous アカウントを使ってください。',
  signIn: 'サインイン',
  allowAccessTitle: 'Hermes Cloud マシンへのアクセスを許可',
  allowAccessHelp:
    'Nous Portal にはサインイン済みです。この Hermes が Hermes Cloud マシンを開くことを一度許可すると、ここに表示されます。',
  allowAccess: 'Hermes Cloud マシンへのアクセスを許可',
  signInWebappHelp: '「設定 ▸ プロバイダー」で Nous Portal にサインインしてから、ここに戻ってください。',
  openProviders: 'プロバイダーを開く',
  pickOrg: 'チームを選択',
  chooseAgent: 'クラウドマシンを選択',
  provisioning: 'セットアップしています…',
  down: 'オフライン',
  noAgentsTitle: 'クラウドマシンはまだありません',
  noAgentsHelp: 'Nous Portal で作成してから、ここに戻ってください。',
  openPortal: 'ポータルを開く',
  newAgentTitle: '新しいクラウドマシン',
  machinesNotListed: 'クラウドマシンの一覧をまだ取得できません。',
  newAgentHelp: 'Nous Portal で作成してから、ここに戻ってください。',
  pitchTitle: 'Hermes Cloud に移す理由',
  pitchPoints: [
    '常に稼働：このコンピューターがスリープ中や電源オフでも、エージェントは作業し、返信し、ルーチンを実行し続けます。',
    'モバイルアプリでもシームレス：スマホから、履歴も含めて同じエージェントとチャットできます。',
    'どこでも同じエージェント：デスクトップ、Web、モバイルがすべて同じ場所につながります。',
    'このコンピューターはそのまま：エージェントをコピーするだけで、ここから移動はしません。'
  ],
  agentsTitle: 'コピーするエージェント',
  collision: (cloud, name) =>
    `${cloud} にはすでに ${name} という名前のエージェントがあります。このエージェントの新しい名前を選んでください。`,
  invalidName: '小文字、数字、- と _ を使ってください（「default」は不可）。',
  duplicateName: 'ここにある別のエージェントがすでにこの名前になっています。',
  renameLabel: agent => `${agent} の新しい名前`,
  copyAgents: (count, cloud) => `${count} 件のエージェントを ${cloud} にコピー`,
  botNote: agent =>
    `メッセージングボット（Telegram、Discord など）は ${agent} 上でオフ、スケジュール済みジョブは一時停止の状態で届くため、引き続きこのコンピューターが応答します。サインイン情報はここに残るため、あちらで再度サインインしてください。`,
  cancel: 'キャンセル',
  stepBackup: 'エージェントをパックしています',
  stepUpload: 'アップロードしています',
  stepRestore: agent => `${agent} に追加しています`,
  doneTitle: 'コピーしました',
  doneAgents: (count, cloud) => `${count} 件のエージェントが、既存のエージェントと並んで ${cloud} に追加されました。`,
  signInsAgain: (providers, cloud) =>
    `${cloud} で ${providers} に再度サインインしてください。サインイン情報はこのコンピューターから出ません。`,
  notAdded: (name, error) => `追加されませんでした：${name}。${error}`,
  botsOff: (bots, agent) =>
    `${bots} は ${agent} 上でオフの状態で移行されました。準備ができたら、メッセージングページで切り替えてください：こちらはオフ、あちらはオン。`,
  routinesPaused: (count, agent) =>
    `${count} 件のスケジュール済みジョブは ${agent} 上で一時停止の状態で届いたため、それぞれ引き続きこちらでのみ実行されます。準備ができたら、スケジュール済みジョブページで移してください：こちらで一時停止、あちらで再開。`,
  undo: '元に戻す',
  undoing: '元に戻しています…',
  openAgent: 'エージェントを開く',
  undoneTitle: '元に戻しました',
  undoneHelp: agent => `この転送で ${agent} に追加されたエージェントを削除しました。その他は変更されていません。`,
  startAgain: 'もう一度始める',
  errorTitle: '移行が中断されました',
  sourceChanged: '転送元のアドレスが変更されたか、確認できませんでした。最初からやり直して、転送前に転送元を確認してください。',
  partialHelp: agent => `一部のエージェントはすでに ${agent} に追加されている可能性があります。元に戻すと、この転送で追加された分を削除します。`,
  retry: '再試行'
}
