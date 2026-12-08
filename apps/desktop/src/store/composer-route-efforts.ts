import { atom } from 'nanostores'

/** Levels the live route accepts for `$currentModel` (`session.info.reasoning_efforts`):
 *  null when unknown, so the picker keeps the whole ladder. Describes the route,
 *  never a preference — not persisted, and withdrawn on a model change (store/session.ts)
 *  until the next `session.info` re-stamps it. */
export const $currentReasoningEfforts = atom<null | string[]>(null)

export const setCurrentReasoningEfforts = (next: null | string[]) => {
  $currentReasoningEfforts.set(next)
}
