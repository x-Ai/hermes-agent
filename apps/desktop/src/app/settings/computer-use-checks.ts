import type { Translations } from '@/i18n'

type ComputerUseCopy = Translations['settings']['toolsets']['computerUse']

// cua-driver's `doctor --json` probe messages are English sentences from a third-party binary
// (tools/computer_use/permissions.py passes them through). The ones the panel can translate, by
// template id; the named groups fill the locale's `checkMessages` template.
const CHECK_MESSAGES: Readonly<Record<string, RegExp>> = {
  duplicateCopies:
    /^(?<count>\d+) other cop(?:y|ies) of (?<app>.+?) known to macOS; it can open or label permissions with one of them instead of (?<path>.+)$/
}

export function localizedCheckLabel(label: string, copy: ComputerUseCopy): string {
  return Object.hasOwn(copy.checkLabels, label) ? copy.checkLabels[label] : label
}

/** A message from a newer driver, or one no template covers, stays as the driver wrote it. */
export function localizedCheckMessage(message: string, copy: ComputerUseCopy): string {
  for (const [id, pattern] of Object.entries(CHECK_MESSAGES)) {
    const groups = pattern.exec(message)?.groups

    if (groups && Object.hasOwn(copy.checkMessages, id)) {
      return copy.checkMessages[id].replace(/\{(\w+)\}/g, (slot, name: string) => groups[name] ?? slot)
    }
  }

  return message
}
