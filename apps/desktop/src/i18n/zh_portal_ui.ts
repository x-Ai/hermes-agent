import type { PortalUiCopy } from './types_portal_ui'

export const zhPortalUi: PortalUiCopy = {
  directory: {
    yourAgents: '你的智能体',
    aiAccountsKeys: 'AI 账号与密钥',
    aiAccountsKeysMeta: '由你的所有智能体共享，在设置中管理',
    openInSettings: '在设置中打开'
  },
  avatar: {
    artworkTitle: '艺术图案',
    artworkDescription: '为此智能体从 256 幅蓝晒艺术图中选择一幅，并选择遮罩模式',
    removePhoto: '移除照片',
    invert: '反转',
    randomArtwork: '随机图案',
    chooseArtwork: '选择艺术图案',
    done: '完成',
    uploadPhoto: '上传照片',
    uploading: '正在上传…',
    couldNotSavePhoto: '无法保存这张照片'
  },
  sidebar: {
    activityNotifications: '活动通知',
    removeFromProject: '从项目中移除',
    removedFromProject: '已从项目中移除',
    movedToProject: name => `已移动到 ${name}`,
    newProject: '新建项目…',
    releaseToCollapse: '松开以收起',
    resizeHintExpand: '拖动调整宽度 · 点击展开',
    resizeHintCollapse: '拖动调整宽度 · 点击收起',
    expandSidebar: '展开侧边栏',
    collapseSidebar: '收起侧边栏',
    resizeOrCollapseSidebar: '调整宽度或收起侧边栏',
    sidebarCollapsed: '侧边栏已收起',
    sidebarExpanded: '侧边栏已展开',
    navCollapsed: '已收起',
    navExpandedWidth: width => `已展开，宽 ${width} 像素`
  },
  background: {
    none: '无背景',
    scrollLeft: '向左滚动背景',
    scrollRight: '向右滚动背景'
  },
  overview: {
    label: '概览',
    review: '查看',
    filesEmpty: '此对话中的文件会显示在这里',
    status: {
      background: '后台运行中',
      'needs-you': '需要你处理',
      offline: '离线',
      ready: '就绪',
      'still-working': '仍在处理',
      thinking: '思考中',
      working: '处理中'
    }
  },
  tabs: {
    moreTabs: count => `还有 ${count} 个标签页`,
    openInThisPanel: '在此面板中打开',
    browser: '浏览器',
    morePanelActions: '更多面板操作',
    closeToolTabs: '关闭工具标签页',
    scrollLeft: '向左滚动标签页',
    scrollRight: '向右滚动标签页'
  }
}
