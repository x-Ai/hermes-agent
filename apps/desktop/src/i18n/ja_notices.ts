import type { TranslationOverrides } from './define-locale'
import { jaDesktopCommands } from './ja_desktop_commands'
import { jaSessionCommands } from './ja_session_commands'

// Shell notices (remote-display toast, butterbar, keep-awake offer), spread into ja.ts.
export const jaNotices = {
  remoteDisplayBanner: {
    message: reason =>
      `ソフトウェアレンダリングが有効です — リモートディスプレイを検出しました（${reason}）。ちらつきを防ぐため GPU アクセラレーションは無効化されています。`
  },
  butterbar: {
    goTo: (index, total) => `お知らせ ${index} / ${total} を表示`,
    legal: {
      before: 'Hermes Agent のご利用には',
      terms: '利用規約',
      between: 'および',
      privacy: 'プライバシーポリシー',
      after: 'が適用されます。'
    }
  },
  promptNotices: {
    legacySendUnconfirmed:
      'このサーバーはこのメッセージの前回の送信を確認できなかったため、すでに実行された可能性があります。再送信する前に会話を確認してください。',
    restoredDraftAttachmentsDropped:
      '未送信のメッセージの添付ファイルは復元されませんでした。送信する前にもう一度添付してください。',
    mcpReloadDeferred:
      'このチャットは処理中です。MCP の変更は現在のターンが終わって MCP を再読み込みしたとき、またはチャットを開き直したときに反映されます',
    mcpReloadUnavailable: servers => `接続できませんでした: ${servers}`,
    compactedTurnUnavailable: 'このメッセージはチャットの圧縮時に要約されたため、復元や編集はできなくなりました。',
    staleTurnUnavailable: 'このメッセージはこのチャットの履歴にはもうありません。',
    sessionCommands: jaSessionCommands,
    desktopCommands: jaDesktopCommands
  },
  keepAwakeOffer: {
    title: 'Hermes の作業中にコンピューターがスリープしました',
    message:
      'タスクの実行中は、Hermes がコンピューターのスリープを防げます。画面はいつもどおりオフになり、バッテリー駆動中はスリープすることがあります。',
    action: '実行中はスリープしない'
  },
  freePlanLimit: {
    title: '無料枠を使い切りました',
    body: time =>
      (time ? `無料枠は${time}にリセットされます。` : '') +
      '月額20米ドルからのプランには、どのモデルでも使える利用枠と、クラウドで動く Hermes が含まれます。パソコンの電源を切っても Hermes は作業を続けます。',
    status: time => (time ? `無料枠の上限に到達 · ${time}にリセット` : '無料枠の上限に到達'),
    viewPlans: 'プランを見る',
    sendWhenResets: 'リセット時に送信',
    sendsAt: time => `${time}に送信予定`,
    welcomeBack: 'おかえりなさい。先ほどのメッセージを送信しますか？',
    sendPrompt: '先ほどのメッセージを送信'
  },
  billingBlock: {
    titleNous: 'Nous クレジットが不足しています',
    titleProvider: provider => `クレジット不足 — ${provider}`,
    fallbackMessage: 'アカウントのクレジットが不足しています。続行するにはクレジットを追加してください。',
    customProvider: 'カスタムエンドポイント',
    selectedModel: '選択中のモデル',
    providerExhausted: (provider, model) =>
      `${provider}：${model} の請求、クレジット、またはアカウントの利用権が上限に達しました。`,
    subscriptionExhausted: (provider, model) =>
      `${provider}：${model} で Claude サブスクリプションの使用量（付属枠と追加使用量クレジット）が上限に達しました。`,
    subscriptionMaybeExhausted: (provider, model) =>
      `${provider}：${model} で Claude サブスクリプションの使用量（付属枠と追加使用量クレジット）が上限に達した可能性がありますが、このエラーだけでは請求の問題とは断定できません。`,
    openBilling: '請求を開く',
    addCredits: 'クレジットを追加',
    dismiss: '閉じる'
  }
} satisfies Pick<
  TranslationOverrides,
  'remoteDisplayBanner' | 'butterbar' | 'promptNotices' | 'keepAwakeOffer' | 'billingBlock' | 'freePlanLimit'
>
