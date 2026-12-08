import type { PortalUiCopy } from './types_portal_ui'

export const jaPortalUi: PortalUiCopy = {
  directory: {
    yourAgents: 'あなたのエージェント',
    aiAccountsKeys: 'AI アカウントとキー',
    aiAccountsKeysMeta: 'すべてのエージェントで共有されます。設定で管理します。',
    openInSettings: '設定で開く'
  },
  avatar: {
    artworkTitle: 'アートワーク',
    artworkDescription: 'このエージェントに使う 256 点のサイアノタイプ作品から 1 つと、マスクモードを選びます。',
    removePhoto: '写真を削除',
    invert: '反転',
    randomArtwork: 'ランダムなアートワーク'
  },
  sidebar: {
    activityNotifications: 'アクティビティ通知',
    removeFromProject: 'プロジェクトから削除',
    removedFromProject: 'プロジェクトから削除しました',
    movedToProject: name => `${name} に移動しました`,
    newProject: '新規プロジェクト…',
    releaseToCollapse: '離すと折りたたみます'
  },
  background: {
    none: '背景なし',
    scrollLeft: '背景を左にスクロール',
    scrollRight: '背景を右にスクロール'
  },
  overview: {
    label: '概要',
    review: '確認',
    filesEmpty: 'このチャットのファイルがここに表示されます'
  },
  tabs: {
    moreTabs: count => `ほか ${count} 個のタブ`,
    openInThisPanel: 'このパネルで開く',
    morePanelActions: 'パネルのその他の操作',
    closeToolTabs: 'ツールタブを閉じる',
    scrollLeft: 'タブを左にスクロール',
    scrollRight: 'タブを右にスクロール'
  }
}
