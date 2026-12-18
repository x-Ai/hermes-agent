import type { PortalUiCopy } from './types_portal_ui'

export const zhHantPortalUi: PortalUiCopy = {
  directory: {
    yourAgents: '你的智慧體',
    aiAccountsKeys: 'AI 帳號與金鑰',
    aiAccountsKeysMeta: '由你的所有智慧體共用，在設定中管理。',
    openInSettings: '在設定中開啟'
  },
  avatar: {
    artworkTitle: '藝術圖案',
    artworkDescription: '為此智慧體從 256 幅藍曬藝術圖中選擇一幅，並選擇遮罩模式。',
    removePhoto: '移除照片',
    invert: '反轉',
    randomArtwork: '隨機圖案',
    chooseArtwork: '選擇藝術圖案',
    done: '完成',
    uploadPhoto: '上傳照片',
    uploading: '正在上傳…',
    couldNotSavePhoto: '無法儲存這張照片。'
  },
  sidebar: {
    activityNotifications: '活動通知',
    removeFromProject: '從專案中移除',
    removedFromProject: '已從專案中移除。',
    movedToProject: name => `已移至 ${name}。`,
    newProject: '新增專案…',
    releaseToCollapse: '放開以收合',
    resizeHintExpand: '拖曳調整寬度 · 點擊展開',
    resizeHintCollapse: '拖曳調整寬度 · 點擊收合',
    expandSidebar: '展開側邊欄',
    collapseSidebar: '收合側邊欄',
    resizeOrCollapseSidebar: '調整寬度或收合側邊欄',
    sidebarCollapsed: '側邊欄已收合',
    sidebarExpanded: '側邊欄已展開',
    navCollapsed: '已收合',
    navExpandedWidth: width => `已展開，寬 ${width} 像素`
  },
  background: {
    none: '無背景',
    scrollLeft: '向左捲動背景',
    scrollRight: '向右捲動背景'
  },
  overview: {
    label: '概覽',
    review: '檢視',
    filesEmpty: '此對話中的檔案會顯示在這裡',
    status: {
      background: '在背景執行中',
      'needs-you': '需要你處理',
      offline: '離線',
      ready: '就緒',
      'still-working': '仍在處理',
      thinking: '思考中',
      working: '處理中'
    }
  },
  tabs: {
    moreTabs: count => `還有 ${count} 個分頁`,
    openInThisPanel: '在此面板中開啟',
    browser: '瀏覽器',
    morePanelActions: '更多面板動作',
    closeToolTabs: '關閉工具分頁',
    scrollLeft: '向左捲動分頁',
    scrollRight: '向右捲動分頁'
  }
}
