import type { BackupTransferTranslations } from './types_backup_transfer'

// 設定 ▸ バックアップと移行。ja.ts が `settings.backup` として組み込む。
export const jaBackupTransfer: BackupTransferTranslations = {
  intro: 'このエージェントをファイルに保存するか、Hermes Cloud のエージェントに移行します。',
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
  transferHelp: 'Hermes Cloud のエージェントをこのエージェントで置き換えます。このコンピューター上は何も変わりません。',
  signInTitle: 'Hermes Cloud にサインイン',
  signInHelp: 'クラウドエージェントが属する Nous アカウントを使ってください。',
  signIn: 'サインイン',
  signInWebappHelp: '「設定 ▸ プロバイダー」で Nous Portal にサインインしてから、ここに戻ってください。',
  openProviders: 'プロバイダーを開く',
  pickOrg: 'チームを選択',
  chooseAgent: '置き換えるクラウドエージェントを選択',
  provisioning: 'セットアップしています…',
  down: 'オフライン',
  noAgentsTitle: 'クラウドエージェントはまだありません',
  noAgentsHelp: 'Nous Portal で作成してから、ここに戻ってください。',
  openPortal: 'ポータルを開く',
  newAgentTitle: '新しいクラウドエージェント',
  newAgentHelp: 'Nous Portal で作成してから、ここに戻ってください。',
  confirmTitle: agent => `${agent} をこのエージェントで置き換えますか？`,
  replacesTitle: 'クラウドエージェントで置き換わるもの',
  replaces: ['メモリ', 'ペルソナ', 'スキル', '会話', 'スケジュール済みジョブ', '設定', 'API キーとログイン情報'],
  keepsTitle: 'クラウドエージェントに残るもの',
  keeps: ['Nous Portal のサインイン', 'モデルとプロバイダー', 'Hermes Cloud のツール', 'スケジューラーの設定'],
  botNote: agent =>
    `メッセージングボット（Telegram、Discord など）は ${agent} 上でオフの状態で移行されるため、引き続きこのコンピューターが応答します。準備ができたら、メッセージングページで切り替えてください。`,
  undoNote: agent => `先に ${agent} のバックアップを取るので、元に戻せます。`,
  acknowledge: agent => `${agent} が置き換えられることを理解しました`,
  replace: agent => `${agent} を置き換える`,
  cancel: 'キャンセル',
  stepBackup: 'このエージェントをバックアップしています',
  stepUpload: 'アップロードしています',
  stepRestore: agent => `${agent} で復元しています`,
  doneTitle: '移行しました',
  doneHelp: agent => `${agent} はこのエージェントになりました。`,
  botsOff: (bots, agent) =>
    `${bots} は ${agent} 上でオフの状態で移行されました。準備ができたら、メッセージングページで切り替えてください：こちらはオフ、あちらはオン。`,
  routinesPaused: (count, agent) =>
    `${count} 件のスケジュール済みジョブは ${agent} 上で一時停止の状態で移行されたため、それぞれ引き続きこちらでのみ実行されます。準備ができたら、スケジュール済みジョブページで移してください：こちらで一時停止、あちらで再開。`,
  gatewayDown: agent =>
    `ファイルは届きましたが、${agent} が再起動しなかったため、ボットとスケジュール済みジョブは動いていません。Hermes Cloud ポータルから再起動するか、そのエージェント上で \`hermes gateway start\` を実行してください。`,
  undo: '元に戻す',
  undoing: '元に戻しています…',
  openAgent: 'エージェントを開く',
  undoneTitle: '元に戻しました',
  undoneHelp: agent => `${agent} は元の状態に戻りました。`,
  startAgain: 'もう一度始める',
  errorTitle: '移行が中断されました',
  partialHelp: agent => `${agent} は一部だけ置き換えられている可能性があります。元に戻すと、移行前の状態に戻ります。`,
  retry: '再試行',
  restoreUnknown:
    '復元が完了したか確認できませんでした。エージェントは引き続き予約されています。「再確認」では復元を再開せず、状態のみを確認します。',
  sourceChanged: '転送元のアドレスが変更されたか、確認できませんでした。最初からやり直して、転送前に転送元を確認してください。'
}
