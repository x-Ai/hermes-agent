// Split out of types.ts (over the FILE_LINES ratchet): strings the redesigned (portal) shell hard-codes upstream,
// served from the catalog so they follow the app language.

/** The agent directory, avatar picker, portal sidebar menus, backgrounds, chat overview and panel tab strip. */
export interface PortalUiCopy {
  directory: { yourAgents: string; aiAccountsKeys: string; aiAccountsKeysMeta: string; openInSettings: string }
  avatar: {
    artworkTitle: string
    artworkDescription: string
    removePhoto: string
    invert: string
    randomArtwork: string
    chooseArtwork: string
    done: string
    uploadPhoto: string
    uploading: string
    couldNotSavePhoto: string
  }
  sidebar: {
    activityNotifications: string
    removeFromProject: string
    removedFromProject: string
    movedToProject: (name: string) => string
    newProject: string
    releaseToCollapse: string
    resizeHintExpand: string
    resizeHintCollapse: string
    expandSidebar: string
    collapseSidebar: string
    resizeOrCollapseSidebar: string
    sidebarCollapsed: string
    sidebarExpanded: string
    navCollapsed: string
    navExpandedWidth: (width: number) => string
  }
  background: { none: string; scrollLeft: string; scrollRight: string }
  overview: {
    label: string
    review: string
    filesEmpty: string
    /** The status line under the agent's name, one per `OverviewStatus` (Figma M6). */
    status: {
      background: string
      'needs-you': string
      offline: string
      ready: string
      'still-working': string
      thinking: string
      working: string
    }
  }
  tabs: {
    moreTabs: (count: number) => string
    openInThisPanel: string
    /** The in-app browser as a panel tool, and a Browser tab with no page title or host yet. */
    browser: string
    morePanelActions: string
    closeToolTabs: string
    scrollLeft: string
    scrollRight: string
  }
}
