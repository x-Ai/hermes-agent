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
    randomArtwork: '随机图案'
  },
  sidebar: {
    activityNotifications: '活动通知',
    removeFromProject: '从项目中移除',
    removedFromProject: '已从项目中移除',
    movedToProject: name => `已移动到 ${name}`,
    newProject: '新建项目…',
    releaseToCollapse: '松开以收起'
  },
  background: {
    none: '无背景',
    scrollLeft: '向左滚动背景',
    scrollRight: '向右滚动背景'
  },
  overview: {
    label: '概览',
    review: '查看',
    filesEmpty: '此对话中的文件会显示在这里'
  },
  tabs: {
    moreTabs: count => `还有 ${count} 个标签页`,
    openInThisPanel: '在此面板中打开',
    morePanelActions: '更多面板操作',
    closeToolTabs: '关闭工具标签页',
    scrollLeft: '向左滚动标签页',
    scrollRight: '向右滚动标签页'
  }
}
