import { createContext, useContext } from 'react'

/** How the message parts render on the surface around them. The chat's own thread is the default; a
 *  transcript drawn where no session owns it (`ActivityTranscript`) narrows it. */
export interface TranscriptSurface {
  /** Fenced html/svg/code stays a code block: no session here owns artifact versions. */
  disableArtifacts: boolean
  /** Another machine's session: Markdown images, file links, rich fences and tool image previews stay
   *  inert, since their paths name files on that machine (`MessageTextContent`'s `previewOnly`). */
  previewOnly: boolean
}

const CHAT_SURFACE: TranscriptSurface = { disableArtifacts: false, previewOnly: false }

const TranscriptSurfaceContext = createContext<TranscriptSurface>(CHAT_SURFACE)

export const TranscriptSurfaceProvider = TranscriptSurfaceContext.Provider

export const useTranscriptSurface = (): TranscriptSurface => useContext(TranscriptSurfaceContext)
