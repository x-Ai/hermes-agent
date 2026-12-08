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
  }
  sidebar: {
    activityNotifications: string
    removeFromProject: string
    removedFromProject: string
    movedToProject: (name: string) => string
    newProject: string
    releaseToCollapse: string
  }
  background: { none: string; scrollLeft: string; scrollRight: string }
  overview: { label: string; review: string; filesEmpty: string }
  tabs: {
    moreTabs: (count: number) => string
    openInThisPanel: string
    morePanelActions: string
    closeToolTabs: string
    scrollLeft: string
    scrollRight: string
  }
}
