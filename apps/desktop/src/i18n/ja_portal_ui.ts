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
    randomArtwork: 'ランダムなアートワーク',
    chooseArtwork: 'アートワークを選ぶ',
    done: '完了',
    uploadPhoto: '写真をアップロード',
    uploading: 'アップロード中…',
    couldNotSavePhoto: 'この写真を保存できませんでした。'
  },
  sidebar: {
    activityNotifications: 'アクティビティ通知',
    removeFromProject: 'プロジェクトから削除',
    removedFromProject: 'プロジェクトから削除しました',
    movedToProject: name => `${name} に移動しました`,
    newProject: '新規プロジェクト…',
    releaseToCollapse: '離すと折りたたみます',
    resizeHintExpand: 'ドラッグで幅を変更 · クリックで展開',
    resizeHintCollapse: 'ドラッグで幅を変更 · クリックで折りたたむ',
    expandSidebar: 'サイドバーを展開',
    collapseSidebar: 'サイドバーを折りたたむ',
    resizeOrCollapseSidebar: 'サイドバーの幅を変更または折りたたむ',
    sidebarCollapsed: 'サイドバーを折りたたみました',
    sidebarExpanded: 'サイドバーを展開しました',
    navCollapsed: '折りたたみ済み',
    navExpandedWidth: width => `展開中、幅 ${width} ピクセル`
  },
  background: {
    none: '背景なし',
    scrollLeft: '背景を左にスクロール',
    scrollRight: '背景を右にスクロール'
  },
  overview: {
    label: '概要',
    review: '確認',
    filesEmpty: 'このチャットのファイルがここに表示されます',
    status: {
      background: 'バックグラウンドで実行中',
      'needs-you': '対応が必要です',
      offline: 'オフライン',
      ready: '準備完了',
      'still-working': 'まだ作業中',
      thinking: '考え中',
      working: '作業中'
    }
  },
  tabs: {
    moreTabs: count => `ほか ${count} 個のタブ`,
    openInThisPanel: 'このパネルで開く',
    browser: 'ブラウザ',
    morePanelActions: 'パネルのその他の操作',
    closeToolTabs: 'ツールタブを閉じる',
    scrollLeft: 'タブを左にスクロール',
    scrollRight: 'タブを右にスクロール'
  }
}
