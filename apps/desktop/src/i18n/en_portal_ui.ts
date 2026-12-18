import type { PortalUiCopy } from './types_portal_ui'

export const enPortalUi: PortalUiCopy = {
  directory: {
    yourAgents: 'Your agents',
    aiAccountsKeys: 'AI accounts & keys',
    aiAccountsKeysMeta: 'Shared by all your agents. Managed in Settings.',
    openInSettings: 'Open in Settings'
  },
  avatar: {
    artworkTitle: 'Artwork',
    artworkDescription: 'Pick one of 256 cyanotype artworks and mask mode for this agent.',
    removePhoto: 'Remove photo',
    invert: 'Invert',
    randomArtwork: 'Random artwork',
    chooseArtwork: 'Choose artwork',
    done: 'Done',
    uploadPhoto: 'Upload photo',
    uploading: 'Uploading…',
    couldNotSavePhoto: 'Could not save that photo.'
  },
  sidebar: {
    activityNotifications: 'Activity notifications',
    removeFromProject: 'Remove from project',
    removedFromProject: 'Removed from project.',
    movedToProject: name => `Moved to ${name}.`,
    newProject: 'New project…',
    releaseToCollapse: 'Release to collapse',
    resizeHintExpand: 'Drag to resize · click to expand',
    resizeHintCollapse: 'Drag to resize · click to collapse',
    expandSidebar: 'Expand sidebar',
    collapseSidebar: 'Collapse sidebar',
    resizeOrCollapseSidebar: 'Resize or collapse sidebar',
    sidebarCollapsed: 'Sidebar collapsed',
    sidebarExpanded: 'Sidebar expanded',
    navCollapsed: 'Collapsed',
    navExpandedWidth: width => `Expanded, ${width} pixels wide`
  },
  background: {
    none: 'No background',
    scrollLeft: 'Scroll backgrounds left',
    scrollRight: 'Scroll backgrounds right'
  },
  overview: {
    label: 'Overview',
    review: 'Review',
    filesEmpty: 'Files from this chat show up here',
    status: {
      background: 'Running in background',
      'needs-you': 'Needs you',
      offline: 'Offline',
      ready: 'Ready',
      'still-working': 'Still working',
      thinking: 'Thinking',
      working: 'Working'
    }
  },
  tabs: {
    moreTabs: count => `${count} more tabs`,
    openInThisPanel: 'Open in this panel',
    browser: 'Browser',
    morePanelActions: 'More panel actions',
    closeToolTabs: 'Close tool tabs',
    scrollLeft: 'Scroll tabs left',
    scrollRight: 'Scroll tabs right'
  }
}
