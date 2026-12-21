import { useStore } from '@nanostores/react'
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useI18n } from '@/i18n'
import { getRuntimeI18nLocale, subscribeRuntimeI18nLocale } from '@/i18n/runtime'
import { gatewayLabel } from '@/lib/connection-display'
import { displayEntityName } from '@/lib/display-name'
import { X } from '@/lib/icons'
import { evaluateRuntimeReadiness, type RuntimeReadinessResult } from '@/lib/runtime-readiness'
import { applyAppearance, THEME_MODES } from '@/store/appearance-apply'
import { $connectionsRegistry } from '@/store/connection-registry-state'
import { freeTierSetupFailure } from '@/store/free-tier'
import { readableError } from '@/store/notifications'
import {
  $desktopOnboarding,
  completeDesktopOnboarding,
  type OnboardingContext,
  startManualOnboarding
} from '@/store/onboarding'
import { captureOnboardingScope, requestOnboardingGateway } from '@/store/onboarding-scope'
import { defaultAgentDisplayName, normalizeProfileKey } from '@/store/profile'
import {
  $guideOfferDismissed,
  $guideRecovery,
  $guideScope,
  $guideStep,
  dismissGuideOffer,
  finishOnboarding,
  reconcileOnboarding,
  resumeOnboarding,
  saveGuideStep
} from '@/store/setup-guide'
import { answerSharedMetricsOffer, type SharedMetricsChoice, type SharedMetricsConsent } from '@/store/shared-metrics'
import { $setupGuideOnboarding } from '@/store/shell-policy'
import { useTheme } from '@/themes/context'
import type { FreeTierStatus } from '@/types/hermes'

import { setupFailureCopy } from './free-tier-setup-notice'
import { GatewayAutostartCheckbox, useGatewayAutostartOffer } from './gateway-autostart-offer'

/** Setup failures as the guide shows them, worded by the toast summariser in the UI language (a
 *  gateway refusal's bare reason code never reaches the card); the backend's own text stays under a
 *  sentence that does not already say it. */
function SetupErrors({ className, errors }: SetupErrorsProps) {
  // The summariser words through `translateNow`, a read the React Compiler cannot see. Keyed on the
  // runtime locale, the lines are drawn anew in the language the app moves to (the provider moves it
  // after the render that brings the new `t`).
  const runtimeLocale = useSyncExternalStore(subscribeRuntimeI18nLocale, getRuntimeI18nLocale)

  return errors.length === 0 ? null : <SetupErrorLines className={className} errors={errors} key={runtimeLocale} />
}

interface SetupErrorsProps {
  className: string
  errors: readonly unknown[]
}

function SetupErrorLines({ className, errors }: SetupErrorsProps) {
  const { t } = useI18n()

  const lines = new Set(
    errors.flatMap(error => {
      const { detail, message } = readableError(error, t.firstRun.guide.failed)

      return detail ? [message, detail] : [message]
    })
  )

  return (
    <div className={className} role="alert">
      {[...lines].map(line => (
        <p key={line}>{line}</p>
      ))}
    </div>
  )
}

/** A standing offer, not a modal: settings must stay usable during recovery or handoff. */
export function SetupGuideOffer() {
  const { t } = useI18n()
  const recovery = useStore($guideRecovery)
  const guideScope = useStore($guideScope)
  const dismissed = useStore($guideOfferDismissed)
  const registry = useStore($connectionsRegistry)
  const scope = recovery?.scope ?? guideScope
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<unknown[]>([])

  const retry = async () => {
    setBusy(true)
    setErrors([])

    try {
      await (recovery ? recovery.retry() : resumeOnboarding())
    } catch (err) {
      setErrors([err])
    } finally {
      setBusy(false)
    }
  }

  if (dismissed) {
    return null
  }

  return (
    <section
      aria-label={t.firstRun.guide.title}
      className="fixed bottom-4 end-4 z-(--z-onboarding) grid max-w-sm gap-3 rounded-xl bg-popover p-4 text-popover-foreground shadow-nous"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-medium">{t.firstRun.guide.title}</h2>
        <Button
          aria-label={t.common.close}
          className="-me-1.5 -mt-1"
          onClick={dismissGuideOffer}
          size="icon-xs"
          variant="ghost"
        >
          <X />
        </Button>
      </div>
      {scope && (
        <p className="text-xs text-muted-foreground">
          {[
            scope.connectionId && gatewayLabel(scope.connectionId, registry, t),
            scope.profile && displayEntityName(defaultAgentDisplayName(scope.profile), t)
          ]
            .filter(Boolean)
            .join(' / ')}
        </p>
      )}
      {recovery &&
        (recovery.upgradeRequired ? (
          <p className="text-sm" role="alert">
            {t.firstRun.guide.upgradeRequired}
          </p>
        ) : (
          <SetupErrors className="text-sm" errors={[recovery.error]} />
        ))}
      <SetupErrors className="text-sm text-destructive" errors={errors} />
      <Button disabled={busy} onClick={() => void retry()}>
        {recovery ? t.common.retry : t.firstRun.guide.resume}
      </Button>
    </section>
  )
}

export function SetupGuide({ ctx }: { ctx: OnboardingContext }) {
  const { t } = useI18n()
  const { mode: selectedMode } = useTheme()
  const copy = t.firstRun.guide
  const step = useStore($guideStep)
  const manual = useStore($desktopOnboarding).manual
  const [scope] = useState(() => $guideScope.get() ?? captureOnboardingScope(ctx.scope ?? ctx.profile))

  const request = useMemo(
    () =>
      <T,>(method: string, params?: Record<string, unknown>) =>
        requestOnboardingGateway<T>(scope, method, params),
    [scope]
  )

  const [runtime, setRuntime] = useState<RuntimeReadinessResult | null>(null)
  const [free, setFree] = useState<FreeTierStatus | null>(null)
  const [consent, setConsent] = useState<SharedMetricsConsent | null>(null)
  const [busy, setBusy] = useState(false)
  const [checking, setChecking] = useState(false)
  const [errors, setErrors] = useState<unknown[]>([])
  const autostart = useGatewayAutostartOffer(scope.connectionId)
  const sawPreferences = useSawPreferences(step, autostart.offered)

  const check = useCallback(async () => {
    setChecking(true)

    try {
      const [readiness, status] = await Promise.allSettled([
        evaluateRuntimeReadiness(request, { defaultReason: copy.providerNeeded }),
        request<FreeTierStatus>('free_tier.status')
      ])

      setRuntime(readiness.status === 'fulfilled' ? readiness.value : null)
      setFree(status.status === 'fulfilled' ? status.value : null)

      setErrors([readiness, status].flatMap(result => (result.status === 'rejected' ? [result.reason] : [])))
    } catch (err) {
      setErrors([err])
    } finally {
      setChecking(false)
    }
  }, [copy.providerNeeded, request])

  const act = async (action: () => Promise<unknown>) => {
    setBusy(true)
    setErrors([])

    try {
      await action()
    } catch (err) {
      setErrors([err])
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void request<SharedMetricsConsent>('shared_metrics.status')
      .then(setConsent)
      .catch(err => setErrors([err]))
  }, [request])
  useEffect(() => {
    if (step === 'model' && !manual) {
      void check()
    }
  }, [step, manual, check])
  useEffect(() => {
    const reconcile = () => {
      void reconcileOnboarding().catch(err => setErrors([err]))
    }

    window.addEventListener('focus', reconcile)
    const timer = window.setInterval(reconcile, 5000)

    return () => {
      window.removeEventListener('focus', reconcile)
      window.clearInterval(timer)
    }
  }, [])

  const chooseConsent = (choice: SharedMetricsChoice) =>
    act(async () => {
      // Pinned to the guide's owner: an answer that lands after a switch saves but opens no gate.
      await answerSharedMetricsOffer(request, choice, `${scope.connectionId ?? ''}|${normalizeProfileKey(scope.profile)}`)
      setConsent(await request<SharedMetricsConsent>('shared_metrics.status'))
    })

  const ready = runtime?.ready === true && runtime.source === 'runtime_check'
  const failure = freeTierSetupFailure(free)

  const provision = () =>
    act(async () => {
      // Never provision over an already working provider, including a rerun.
      const current = await evaluateRuntimeReadiness(request)

      if (!$setupGuideOnboarding.get()) {
        return
      }

      if (!current.ready) {
        await request('free_tier.provision')
      }

      await check()
    })

  const finish = () =>
    act(async () => {
      const current = await evaluateRuntimeReadiness(request, { defaultReason: copy.providerNeeded })

      if (!$setupGuideOnboarding.get()) {
        return
      }

      setRuntime(current)

      if (!current.ready || current.source !== 'runtime_check') {
        return
      }

      if (free?.notice_pending) {
        const ack = await request<{ acked: boolean }>('free_tier.ack_notice')

        if (!ack.acked) {
          throw new Error(t.freeTier.setupFailed.generic)
        }
      }

      const active = captureOnboardingScope()

      if (active.connectionId === scope.connectionId && active.profile === scope.profile) {
        completeDesktopOnboarding()
      }

      // Best-effort and not awaited: the login service never holds anyone out of chat.
      void autostart.apply()

      // Setup configures its captured owner; it never replaces the foreground
      // draft or navigation, including after a settings handoff or an agent swap.
      await finishOnboarding('done')
    })

  return (
    <Dialog open={!manual}>
      <DialogContent
        aria-describedby="setup-guide-description"
        bodyClassName="gap-6 p-6"
        className="z-(--z-onboarding) w-[calc(100vw_-_2rem)] max-w-[40rem]"
        onEscapeKeyDown={event => event.preventDefault()}
        onPointerDownOutside={event => event.preventDefault()}
        overlayClassName="z-[calc(var(--z-onboarding)-1)]"
        showCloseButton={false}
      >
        <div className="grid gap-2">
          <DialogTitle>{copy.title}</DialogTitle>
          <DialogDescription id="setup-guide-description">{copy.intro}</DialogDescription>
        </div>
        {step === 'preferences' ? (
          <div className="grid gap-5">
            <div className="grid gap-2">
              <h2 className="font-medium">{copy.appearance}</h2>
              <div className="flex flex-wrap gap-2">
                {THEME_MODES.map(mode => (
                  <Button
                    aria-pressed={mode === selectedMode}
                    key={mode}
                    onClick={() => applyAppearance({ mode })}
                    variant={mode === selectedMode ? 'default' : 'outline'}
                  >
                    {t.settings.modeOptions[mode].label}
                  </Button>
                ))}
              </div>
            </div>
            <StartupPreferenceSection autostart={autostart} disabled={busy} />
            <p className="text-sm text-muted-foreground">{copy.privacy}</p>
            {consent?.decided === false && (
              <div className="grid gap-3">
                <h2 className="font-medium">{t.sharedMetrics.consentTitle}</h2>
                <p className="text-sm text-muted-foreground">{t.sharedMetrics.stripBody}</p>
                <div className="flex flex-wrap gap-2">
                  {(['share', 'off'] as const).map(choice => (
                    <Button disabled={busy} key={choice} onClick={() => void chooseConsent(choice)} variant="outline">
                      {t.sharedMetrics.stripChoices[choice]}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid gap-4">
            <h2 className="font-medium">{copy.model}</h2>
            <ModelReadiness checking={checking} ready={ready} runtime={runtime} />
            {failure && (
              <p className="text-sm" role="alert">
                {setupFailureCopy(failure, t.freeTier.setupFailed)}
              </p>
            )}
            {!ready && free?.enabled === false && (
              <p className="text-sm text-muted-foreground">{copy.freeUnavailable}</p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button className="me-auto" disabled={busy || checking} onClick={() => void check()} variant="ghost">
                {copy.check}
              </Button>
              <Button disabled={busy} onClick={() => startManualOnboarding(null, scope)} variant="outline">
                {copy.providers}
              </Button>
              {!ready && free?.enabled && (
                <Button
                  disabled={busy || checking || (failure !== null && !failure.retryable)}
                  onClick={() => void provision()}
                >
                  {copy.freeModel}
                </Button>
              )}
            </div>
            <StartupPreferenceSection autostart={autostart} className="mt-1" disabled={busy} hidden={sawPreferences} />
          </div>
        )}
        <SetupErrors className="text-sm text-destructive" errors={errors} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Button
            className="-ms-3"
            disabled={busy}
            onClick={() => void act(() => finishOnboarding('skipped'))}
            variant="ghost"
          >
            {copy.skip}
          </Button>
          <div className="flex flex-wrap gap-2">
            {step === 'model' && (
              <Button disabled={busy} onClick={() => void act(() => saveGuideStep('preferences'))} variant="outline">
                {copy.back}
              </Button>
            )}
            {step === 'preferences' ? (
              <Button disabled={busy} onClick={() => void act(() => saveGuideStep('model'))}>
                {t.common.continue}
              </Button>
            ) : (
              <Button disabled={busy || checking || !ready} onClick={() => void finish()}>
                {copy.finish}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function useSawPreferences(step: string, offered: boolean): boolean {
  const [seen, setSeen] = useState(step === 'preferences' && offered)

  useEffect(() => {
    if (step === 'preferences' && offered) {
      setSeen(true)
    }
  }, [offered, step])

  return seen
}

// One row, read like the Appearance heading beside it: the label is the section; ⓘ carries the why.
function StartupPreferenceSection({
  autostart,
  className,
  disabled,
  hidden
}: {
  autostart: ReturnType<typeof useGatewayAutostartOffer>
  className?: string
  disabled: boolean
  hidden?: boolean
}) {
  if (hidden || !autostart.offered) {
    return null
  }

  return (
    <GatewayAutostartCheckbox
      align="start"
      checked={autostart.keepRunning}
      className={className}
      disabled={disabled}
      onChange={autostart.setKeepRunning}
    />
  )
}

interface ModelReadinessProps {
  checking: boolean
  ready: boolean
  runtime: RuntimeReadinessResult | null
}

function ModelReadiness({ checking, ready, runtime }: ModelReadinessProps) {
  const { t } = useI18n()
  const copy = t.firstRun.guide

  return (
    <>
      <p role="status">{checking ? copy.checking : ready ? copy.ready : runtime?.reason || copy.providerNeeded}</p>
      {ready && runtime?.model && <p className="text-sm text-muted-foreground">{runtime.model}</p>}
    </>
  )
}
