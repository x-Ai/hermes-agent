import { translateNow } from '@/i18n'
import type { BackgroundProcessOutcome } from '@/i18n/types_runtime'

// The backend mints a process completion's title in English
// (`agent/completion_notices/rendering.py::process_completion_display_text`) and stores it on the
// row; this re-renders that one fixed shape in the UI language. The command stays verbatim, and a
// title in any other wording (an upstream rewording, a remote backend) stays as it came.
const SINGLE = /^Background Process (Finished|Failed|Terminated|Lost)(?: \(exit ([^)]+)\))?(?:: ([\s\S]+))?$/
const BATCH = /^(\d+) Background Processes Finished$/

export function localizedProcessTitle(text: string): string {
  const single = SINGLE.exec(text)

  if (single) {
    const [, outcome, exitCode, command] = single

    return translateNow(
      'timelineEvents.backgroundProcessTitle',
      outcome.toLowerCase() as BackgroundProcessOutcome,
      command ?? '',
      exitCode
    )
  }

  const batch = BATCH.exec(text)

  return batch ? translateNow('timelineEvents.backgroundProcessesFinished', Number(batch[1])) : text
}
