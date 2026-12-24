// The onboarding flow's success toasts, in the user's language.
import { translateNow } from '@/i18n/runtime'
import { notify } from '@/store/notifications'

export function notifyReady(provider: string) {
  notify({
    kind: 'success',
    title: translateNow('notifications.toast.onboardingReadyTitle'),
    message: translateNow('notifications.toast.providerConnected', provider)
  })
}

// Human-friendly labels for tools auto-routed through the Nous Tool Gateway,
// mirroring hermes_cli/nous_subscription._GATEWAY_TOOL_LABELS so the GUI and
// CLI describe the same thing.
const GATEWAY_TOOL_KEYS: Record<string, string> = {
  browser: 'browser',
  image_gen: 'image_gen',
  tts: 'tts',
  video_gen: 'video_gen',
  web: 'web'
}

// When switching to Nous auto-routes unconfigured tools through the Tool
// Gateway, tell the user which ones — same information the CLI prints. Silent
// when nothing changed (subscriber already configured, has own keys, etc.).
export function notifyGatewayTools(tools: string[] | undefined) {
  if (!tools || tools.length === 0) {
    return
  }

  const labels = tools.map(tool => {
    const key = GATEWAY_TOOL_KEYS[tool]

    return key ? translateNow(`notifications.toast.toolGatewayTools.${key}`) : tool
  })

  notify({
    durationMs: 8000,
    kind: 'info',
    message: translateNow('notifications.toast.toolGatewayEnabledMessage', ...labels),
    title: translateNow('notifications.toast.toolGatewayEnabledTitle')
  })
}
