import { useStore } from '@nanostores/react'
import { type ReactNode, useEffect, useRef, useState } from 'react'

import { useSessionView } from '@/app/chat/session-view'
import { DirectiveIcon, refAttrs } from '@/components/assistant-ui/directive-text'
import { Tip } from '@/components/ui/tooltip'
import { useTranscriptOrigin } from '@/hooks/use-local-file'
import { useI18n } from '@/i18n'
import { openExternalLink } from '@/lib/external-link'
import { ArrowUpRight, Check, Download, Eye, EyeOff, FileText, FolderOpen, Loader2 } from '@/lib/icons'
import { fileBelongsHere, type FileOrigin, findLocalFile, isUserDeviceFile } from '@/lib/local-file'
import { normalizeOrLocalPreviewTarget } from '@/lib/local-preview'
import { deferNetworkPreview, downloadGatewayMediaFile } from '@/lib/media'
import { previewName } from '@/lib/preview-targets'
import { notifyError } from '@/store/notifications'
import { $previewTabSources, closePreviewForSource, openPreview } from '@/store/preview'

/** What the Electron main process said about this target's LOCAL filesystem
 * state (#101683). `null` keeps the stock card — remote-backend targets keep
 * Download, and a bridge-less dev server can't classify. */
type LocalTargetState =
  /** `reached`: an agent on another machine put it here, so its gateway cannot preview or download it. */
  { path: string; reached?: boolean; type: 'directory' | 'file' } | { type: 'missing' } | null

async function classifyLocalTarget(rawTarget: string, origin: FileOrigin): Promise<LocalTargetState> {
  const bridge = window.hermesDesktop

  // Only files on this computer are knowable here; another machine's paths keep
  // the gateway-backed actions, unless its agent put the file here itself.
  // As with inline media, defer network shares to an explicit action.
  if (!bridge?.normalizePreviewTarget || !fileBelongsHere(rawTarget, origin) || deferNetworkPreview(rawTarget)) {
    return null
  }

  if (isUserDeviceFile(rawTarget, origin)) {
    const file = await findLocalFile(rawTarget, origin)

    return file && { path: file.path, reached: true, type: file.directory ? 'directory' : 'file' }
  }

  try {
    const resolved = await bridge.normalizePreviewTarget(rawTarget, origin.cwd || undefined, 'automatic')

    // A deferred automatic probe has no classification. Only a confirmed
    // miss should disable the explicit preview action.
    if (!resolved) {
      return null
    }

    if (resolved.previewKind === 'missing') {
      return { type: 'missing' }
    }

    if (resolved.previewKind === 'directory' && resolved.path) {
      return { path: resolved.path, type: 'directory' }
    }

    if (resolved.kind === 'file' && resolved.path) {
      return { path: resolved.path, type: 'file' }
    }
  } catch {
    // An old Electron build without the normalizer keeps the stock card.
  }

  return null
}

/** Opens `target` from one click, as the card's own actions would: a local directory in the file
 *  manager, a path missing from this computer reported instead of a broken tab, a user-device file
 *  in its native app, anything else through the view-time preview pipeline. Resolved against the
 *  session whose transcript holds the link. */
export function useOpenFileTarget(): (target: string) => Promise<void> {
  const { t } = useI18n()
  const view = useSessionView()
  const origin = useTranscriptOrigin()
  const cwd = useStore(view.$cwd)
  const storedId = useStore(view.$storedId)
  const runtimeId = useStore(view.$runtimeId)
  const sessionId = storedId || runtimeId || ''

  return async target => {
    try {
      const local = await classifyLocalTarget(target, origin)

      if (local?.type === 'missing') {
        throw new Error(`${target} — ${t.preview.missingTarget}`)
      }

      if (local?.type === 'directory') {
        const result = await window.hermesDesktop?.openDir?.(local.path)

        if (!result?.ok) {
          throw new Error(result?.error || `Could not open directory: ${local.path}`)
        }

        return
      }

      if (local?.type === 'file' && local.reached) {
        openExternalLink(local.path)

        return
      }

      const preview = await normalizeOrLocalPreviewTarget(target, cwd || undefined, { sessionId })

      if (!preview) {
        throw new Error(t.runtimeErrors.previewTargetUnavailable(target))
      }

      openPreview(preview)
    } catch (error) {
      notifyError(error, t.preview.unavailable)
    }
  }
}

/** A file the agent linked inside its prose (`… in [projector.go:1915](/repo/projector.go) …`): the
 *  agent's own words, line number and all, as an inline file reference (`.ref`, text and a glyph,
 *  never a card mid-sentence); a click opens the file as the card would. A link that is its
 *  paragraph's or list item's whole content keeps the card; one in a table cell never does
 *  (`MarkdownLink`). */
export function FileRefLink({ children, target }: { children: ReactNode; target: string }) {
  const openFileTarget = useOpenFileTarget()

  return (
    <a
      {...refAttrs('file', 'wrap-anywhere whitespace-nowrap')}
      data-file-ref-link=""
      href="#"
      onClick={event => {
        event.preventDefault()
        event.stopPropagation()
        void openFileTarget(target)
      }}
      title={target}
    >
      <DirectiveIcon type="file" />
      {/* The glyph is a line-break opportunity, so a narrow table column left it alone on its line. A
          break between two pieces follows the `white-space` of their nearest common ancestor: the
          anchor's `nowrap` holds the glyph to the label, and the label itself wraps as prose. */}
      <span className="whitespace-normal">{children}</span>
    </a>
  )
}

/** The preview pane reads through the chat's gateway, which does not have a file its agent put on
 *  this computer: that one opens in its own app. */
const reachedPath = (target: LocalTargetState) =>
  target?.type === 'file' && target.reached ? target.path : null

export function PreviewAttachment({ target }: { target: string }) {
  const { t } = useI18n()
  // This link lives in one session's transcript; resolve it against THAT
  // session's cwd, not the primary chat's.
  const view = useSessionView()
  const origin = useTranscriptOrigin()
  const busy = useStore(view.$busy)
  const cwd = useStore(view.$cwd)
  const storedId = useStore(view.$storedId)
  const runtimeId = useStore(view.$runtimeId)
  const sessionId = storedId || runtimeId || ''
  const openSources = useStore($previewTabSources)
  const [opening, setOpening] = useState(false)
  const [downloading, setDownloading] = useState(false)
  const [downloaded, setDownloaded] = useState(false)
  const [localTarget, setLocalTarget] = useState<LocalTargetState>(null)
  const cwdRef = useRef(cwd)
  const mountedRef = useRef(false)
  const requestTokenRef = useRef(0)
  const targetRef = useRef(target)
  const name = previewName(target)
  const isActive = openSources.includes(target)
  const reached = reachedPath(localTarget)

  cwdRef.current = cwd
  targetRef.current = target

  // eslint-disable-next-line hermes-desktop/no-atom-mirrored-ref -- legitimate non-atom ref write (see eslint rule comment)
  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
      requestTokenRef.current += 1
    }
  }, [])

  // eslint-disable-next-line hermes-desktop/no-atom-mirrored-ref -- legitimate non-atom ref write (see eslint rule comment)
  useEffect(() => {
    requestTokenRef.current += 1
    setOpening(false)
    setLocalTarget(null)
  }, [cwd, target])

  // Classify the target against the local filesystem so the card offers the
  // native action instead of a Download this machine already has (#101683).
  useEffect(() => {
    let current = true

    void classifyLocalTarget(target, origin).then(state => {
      if (current) {
        setLocalTarget(state)
      }
    })

    return () => {
      current = false
    }
  }, [busy, origin, target])

  async function openInFileManager(path: string, directory: boolean) {
    if (opening) {
      return
    }

    setOpening(true)

    try {
      if (directory) {
        const result = await window.hermesDesktop?.openDir?.(path)

        if (!result?.ok) {
          throw new Error(result?.error || `Could not open directory: ${path}`)
        }
      } else {
        const revealed = await window.hermesDesktop?.revealPath?.(path)

        if (revealed === false) {
          throw new Error(`${path} — ${t.fileMenu.revealMissing}`)
        }
      }
    } catch (error) {
      if (mountedRef.current) {
        notifyError(error, t.preview.unavailable)
      }
    } finally {
      if (mountedRef.current) {
        setOpening(false)
      }
    }
  }

  async function togglePreview() {
    if (opening) {
      return
    }

    if (isActive) {
      closePreviewForSource(target)

      return
    }

    // The classifier already knows this path is not on this computer: report
    // instead of running a pipeline that would fabricate a broken tab.
    if (localTarget?.type === 'missing') {
      notifyError(new Error(`${target} — ${t.preview.missingTarget}`), t.preview.unavailable)

      return
    }

    const requestToken = ++requestTokenRef.current
    const requestTarget = target
    const requestCwd = cwd

    setOpening(true)

    try {
      const preview = await normalizeOrLocalPreviewTarget(
        requestTarget,
        requestCwd || undefined,
        { sessionId },
        { includeLocalDirectory: true }
      )

      if (
        !mountedRef.current ||
        requestTokenRef.current !== requestToken ||
        targetRef.current !== requestTarget ||
        cwdRef.current !== requestCwd
      ) {
        return
      }

      if (!preview) {
        throw new Error(t.runtimeErrors.previewTargetUnavailable(requestTarget))
      }

      if (preview.previewKind === 'directory' && preview.path) {
        await openInFileManager(preview.path, true)

        return
      }

      openPreview(preview)
    } catch (error) {
      if (
        !mountedRef.current ||
        requestTokenRef.current !== requestToken ||
        targetRef.current !== requestTarget ||
        cwdRef.current !== requestCwd
      ) {
        return
      }

      notifyError(error, t.preview.unavailable)
    } finally {
      if (mountedRef.current && requestTokenRef.current === requestToken) {
        setOpening(false)
      }
    }
  }

  async function downloadFile() {
    if (downloading) {
      return
    }

    setDownloading(true)

    try {
      // Works in both modes: the Electron main process fetches the bytes
      // through the session's backend connection (local gateway or remote)
      // and prompts for a save location.
      const result = await downloadGatewayMediaFile(target, sessionId ? { sessionId } : undefined)

      if (mountedRef.current && result.saved) {
        setDownloaded(true)
        setTimeout(() => mountedRef.current && setDownloaded(false), 2000)
      }
    } catch (error) {
      if (mountedRef.current) {
        notifyError(error, t.fileMenu.downloadFailed)
      }
    } finally {
      if (mountedRef.current) {
        setDownloading(false)
      }
    }
  }

  // A local directory is not previewable: one native folder action — no
  // Download, no preview button that used to open a broken text tab (#101683).
  if (localTarget?.type === 'directory') {
    return (
      <FileCard glyph={<FolderOpen />} name={name} target={target}>
        <CardAction
          disabled={opening}
          label={t.fileMenu.revealFileManager}
          onClick={() => void openInFileManager(localTarget.path, true)}
        >
          <ArrowUpRight />
        </CardAction>
      </FileCard>
    )
  }

  const previewLabel = opening
    ? t.preview.opening
    : localTarget?.type === 'missing'
      ? t.preview.unavailable
      : isActive
        ? t.preview.hide
        : t.preview.openPreview

  return (
    <FileCard glyph={<FileText />} name={name} target={target}>
      {localTarget?.type === 'file' ? (
        // The file already exists on this machine: reveal it in the OS file
        // manager instead of offering to download it again (#101683).
        <CardAction
          disabled={opening}
          label={t.fileMenu.revealFileManager}
          onClick={() => void openInFileManager(localTarget.path, false)}
        >
          <FolderOpen />
        </CardAction>
      ) : (
        <CardAction
          disabled={downloading}
          label={downloaded ? t.fileMenu.downloadSaved : t.fileMenu.download}
          onClick={() => void downloadFile()}
        >
          {downloaded ? <Check /> : <Download />}
        </CardAction>
      )}
      {reached ? (
        <CardAction disabled={opening} label={t.artifactCard.open} onClick={() => openExternalLink(reached)}>
          <ArrowUpRight />
        </CardAction>
      ) : (
        <CardAction disabled={opening} label={previewLabel} onClick={() => void togglePreview()}>
          {opening ? <Loader2 className="animate-spin" /> : isActive ? <EyeOff /> : <Eye />}
        </CardAction>
      )}
    </FileCard>
  )
}

/** A delivered file as a compact card the width of its name: the file's glyph, its name, then its
 *  actions as small icon buttons named by their tooltip. Inline elements throughout, so a card that is
 *  a paragraph's whole content stays valid inside its `<p>`. */
function FileCard({
  children,
  glyph,
  name,
  target
}: {
  children: ReactNode
  glyph: ReactNode
  name: string
  target: string
}) {
  return (
    <span
      className="inline-flex max-w-full items-center gap-1.5 rounded-[0.375rem] border border-(--ui-stroke-tertiary) bg-card/55 py-0.5 pr-0.5 pl-2 align-middle text-sm"
      data-preview-attachment=""
    >
      <span aria-hidden="true" className="shrink-0 text-muted-foreground/85 [&>svg]:size-3.5">
        {glyph}
      </span>
      <span className="min-w-0 truncate pr-1 text-[0.78rem] font-medium text-foreground/90" title={target}>
        {name}
      </span>
      {children}
    </span>
  )
}

function CardAction({
  children,
  disabled,
  label,
  onClick
}: {
  children: ReactNode
  disabled: boolean
  label: string
  onClick: () => void
}) {
  return (
    <Tip label={label}>
      <button
        aria-label={label}
        className="grid size-6 shrink-0 place-items-center rounded-[0.25rem] text-muted-foreground transition-colors hover:bg-accent/55 hover:text-foreground disabled:opacity-50 [&>svg]:size-3.5"
        disabled={disabled}
        onClick={onClick}
        type="button"
      >
        {children}
      </button>
    </Tip>
  )
}
