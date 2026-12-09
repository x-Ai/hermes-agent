/**
 * Presentation-only names for sessions whose STORED title is an identity.
 *
 * Some sessions are found by their exact title: a Bot Mode room member's
 * hidden session is `Group: <roomId> · <threadId>`, which the backend parses
 * (room id, plumbing detection) and Bot Mode resumes by name. That title must
 * never change, but it reads as an id dump when such a session lands in a tab.
 * The plugin that owns the convention publishes a labeler here; `sessionTitle`
 * shows its label and the stored row keeps its title. A labelled session is
 * not renameable: a rename would overwrite the identity the owner resolves.
 */
import { atom } from 'nanostores'

/** The fields a labeler reads off a session row. */
export interface SessionTitleLabelRow {
  profile?: null | string
  title?: null | string
}

/** Returns the label for a row it owns, or null to leave the stored title. */
export type SessionTitleLabeler = (row: { profile: string; title: string }) => null | string

/** One labeler per owner (a plugin id). Republishing swaps the entry, so every
 *  surface subscribed to this atom re-renders when the owner's names change. */
export const $sessionTitleLabelers = atom<Readonly<Record<string, SessionTitleLabeler>>>({})

export function setSessionTitleLabeler(owner: string, labeler: null | SessionTitleLabeler): void {
  const { [owner]: current, ...rest } = $sessionTitleLabelers.get()

  if (current === labeler || (!labeler && !current)) {
    return
  }

  $sessionTitleLabelers.set(labeler ? { ...rest, [owner]: labeler } : rest)
}

/** The published label for a row, or null when no owner claims its title. */
export function sessionTitleLabel(row: SessionTitleLabelRow | null | undefined): null | string {
  const title = row?.title?.trim()

  if (!title) {
    return null
  }

  const profile = row?.profile?.trim() || 'default'

  for (const labeler of Object.values($sessionTitleLabelers.get())) {
    const label = labeler({ profile, title })?.trim()

    if (label) {
      return label
    }
  }

  return null
}
