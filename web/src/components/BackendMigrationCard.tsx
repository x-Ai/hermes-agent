import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowRightLeft } from "lucide-react";
import { Button } from "@nous-research/ui/ui/components/button";
import { Card, CardContent } from "@nous-research/ui/ui/components/card";
import { ConfirmDialog } from "@nous-research/ui/ui/components/confirm-dialog";
import { Spinner } from "@nous-research/ui/ui/components/spinner";
import { useI18n } from "@/i18n";
import { localizeMigrationEngineText } from "@/i18n/backend-migration-metadata";
import { getDashboardCopy } from "@/i18n/dashboard";
import {
  accessAfterMove,
  applyOutcome,
  backendMigrationApi,
  blockerAdvice,
  consentClears,
  cardVisible,
  fillCopy,
  findingSentence,
  foundBackend,
  impactLines,
  isInFlight,
  isProseStep,
  proseText,
  isThisRun,
  isUnresolved,
  migrateCommand,
  qualifyCommands,
  readPoll,
  replacesConfigFile,
  SAVE_BOTH_WARNING,
  stepWords,
  viewOf,
  webappCommand,
  type BackendMigrationPlan,
  type BackendMigrationPlanResponse,
  type BackendMigrationWords,
  type MigrateCommands,
  type PollRef,
  type PollView,
  type Refusal,
} from "@/lib/backend-migration";
import { HERMES_BASE_PATH, getManagementProfile } from "@/lib/api";

const POLL_MS = 1500;

/** An engine sentence (a refusal, a blocker, a reason) as the reader's language shows it. */
type EngineText = (text: string) => string;

/** The card's copy, and the engine's sentences, in the reader's language. */
function useMigrationWords(): { words: BackendMigrationWords; engine: EngineText; cancel: string } {
  const { t, locale } = useI18n();
  return {
    words: getDashboardCopy(t).backendMigration,
    engine: (text) => localizeMigrationEngineText(text, locale),
    cancel: t.common.cancel,
  };
}

/** Sentences as one paragraph, joined the way the reader's language joins them (`sentenceSeparator`); one
 *  that already ends in a full stop (the engine's English inside a Chinese paragraph) is followed by a space. */
function paragraph(sentences: (string | false)[], separator: string): string {
  return sentences.filter((s): s is string => !!s).reduce(
    (text, s) => (!text ? s : separator.trim() && /[.。]$/.test(text) ? `${text} ${s}` : `${text}${separator}${s}`),
    "",
  );
}

/** A copy template with its `{name}` slots filled with text or elements (a command as copyable code). */
function fill(template: string, slots: Record<string, ReactNode>): ReactNode {
  return template.split(/(\{\w+\})/).map((part, index) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    return <Fragment key={index}>{name !== undefined && Object.hasOwn(slots, name) ? slots[name] : part}</Fragment>;
  });
}

/** The view a freshly read plan shows by itself: the last run when nothing is left to move, or a run
 *  still going (followed, never offered again). */
function initialView(r: BackendMigrationPlanResponse | null | undefined): PollView | null {
  if (!r) return null;
  if (r.run.state === "running") return viewOf(r.run);
  return r.run.state !== "none" && !foundBackend(r.plan) ? viewOf(r.run) : null;
}

/**
 * System page card for `hermes gateway migrate --backends`: shown only when an older Hermes server
 * (hermes dashboard / serve) serves the managed profile's home, or the last move needs reporting.
 * Hidden otherwise. One plan read per page load (the server answers repeated loads from one scan).
 */
export function BackendMigrationCard({ initial }: { initial?: BackendMigrationPlanResponse | null }) {
  const { words, engine, cancel } = useMigrationWords();
  const [plan, setPlan] = useState<BackendMigrationPlanResponse | null>(initial ?? null);
  const [confirm, setConfirm] = useState<null | { force: boolean }>(null);
  const [view, setView] = useState<PollView | null>(() => initialView(initial));
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  const alive = useRef(true);
  // Set synchronously on the first click, so a second click (or a second confirm) never sends a second apply.
  const applying = useRef(false);
  // The run the card follows (kept for "Check again"), and the poll loop that follows it.
  const [followed, setFollowed] = useState<PollRef | null>(null);
  const loop = useRef(0);

  /** Poll the same URL across the swap until the run `ref` names ends or its outcome cannot be known. */
  const follow = useCallback(async (pollRef: PollRef) => {
    setFollowed(pollRef);
    const id = ++loop.current;
    const startedAt = Date.now();
    let heardAt = startedAt;
    for (;;) {
      await new Promise((r) => setTimeout(r, POLL_MS));
      if (!alive.current || loop.current !== id) return;
      const read = await backendMigrationApi.status();
      if (!alive.current || loop.current !== id) return;
      const now = Date.now();
      // Only an answer about this run is news; the previous run's record read again is not.
      if (read.kind === "status" && isThisRun(read.status, pollRef)) heardAt = now;
      const next = readPoll(read, pollRef, { quietSeconds: (now - heardAt) / 1000, sinceSeconds: (now - startedAt) / 1000 });
      setView(next);
      if (!isInFlight(next)) return;
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  /** Follow a run the plan says is still going (a page opened, or Try again read, while a move runs). */
  const follows = useCallback((r: BackendMigrationPlanResponse) => {
    if (r.run.state === "running" && isInFlight(viewOf(r.run))) {
      void follow({ previousStartedAt: r.run.started_at - 1, requestedAt: r.run.started_at });
    }
  }, [follow]);

  // Each plan read is numbered: only the newest one's answer is shown (an older one may arrive later).
  const planReads = useRef(0);
  const adopt = useCallback((r: { status: number; body: BackendMigrationPlanResponse | null }, n: number) => {
    if (!alive.current || n !== planReads.current || r.status !== 200 || !r.body) return;
    setPlan(r.body);
    setRefusal(null);
    setView(initialView(r.body));
    follows(r.body);
  }, [follows]);
  const readPlan = useCallback(() => {
    const n = ++planReads.current;
    void backendMigrationApi.plan().then((r) => adopt(r, n));
  }, [adopt]);

  useEffect(() => {
    const followsInitial = (r: BackendMigrationPlanResponse) => follows(r);
    if (initial !== undefined) {
      if (initial) followsInitial(initial);
      return;
    }
    const n = ++planReads.current;
    void backendMigrationApi.plan().then((r) => adopt(r, n));
  }, [initial, follows, adopt]);

  const profile = plan?.profile ?? plan?.run.profile ?? (getManagementProfile() || null);
  const commands = plan?.commands ?? plan?.run.commands ?? null;

  const move = async (force: boolean) => {
    setConfirm(null);
    if (applying.current || isInFlight(view) || isUnresolved(view)) return;
    applying.current = true;
    setRefusal(null);
    setView({ kind: "starting" });
    // A record newer than the last one seen before asking is this move's.
    const previousStartedAt = plan?.run.started_at ?? 0;
    try {
      // The backend and address the user confirmed: the route refuses (`plan_changed`) when its fresh plan
      // would move anything else, and the card then shows that plan to be confirmed again.
      const shown = plan?.plan;
      const outcome = applyOutcome(await backendMigrationApi.apply({
        ...(force ? { force_interrupt: true } : {}),
        ...(shown?.old_address ? { address: shown.old_address } : {}),
        ...(shown?.expect_token ? { expect: shown.expect_token } : {}),
      }));
      if (outcome.kind === "refused") {
        // The route refused before starting anything: Move may be offered again.
        const fresh = outcome.refusal.plan;
        if (outcome.refusal.error === "plan_changed" && fresh) {
          setPlan((prev) => (prev ? { ...prev, plan: fresh } : prev));
        }
        setView(null);
        setRefusal(outcome.refusal);
        return;
      }
      if (outcome.kind === "started") {
        if (!outcome.confirmed) setView({ kind: "checking" });
        void follow({ previousStartedAt, requestedAt: outcome.requestedAt, confirmed: outcome.confirmed });
        return;
      }
      // Already starting or running (a second click, another window), or the answer was lost: whether a
      // run started is not known, so the status decides. Never "did not start".
      setView({ kind: "checking" });
      void follow({ previousStartedAt, requestedAt: null });
    } finally {
      applying.current = false;
    }
  };

  // A by-hand plan held by chat activity: the forced read-only plan lists its steps (no move is asked for).
  const showStepsAnyway = async () => {
    const r = await backendMigrationApi.plan({ force_interrupt: true });
    if (!alive.current || r.status !== 200 || !r.body) return;
    setPlan(r.body);
  };

  // After a rolled-back run (everything was put back): read the plan again, as a page load does, and show
  // the move as it stands now (or follow a run that started meanwhile).
  const tryAgain = readPlan;

  const checkAgain = () => {
    if (!followed) return;
    setView({ kind: followed.requestedAt !== null && followed.confirmed !== false ? "starting" : "checking" });
    void follow(followed);
  };

  if (!cardVisible(plan) && view === null) return null;
  const p = plan?.plan;
  const busy = isInFlight(view);
  const finished = view !== null && !busy;

  return (
    <Card data-testid="backend-migration-card">
      <CardContent className="flex flex-col gap-3 py-4 text-sm">
        <div className="flex items-start gap-2">
          <ArrowRightLeft className="mt-0.5 h-4 w-4 shrink-0" />
          <div className="flex flex-col gap-1">
            <span className="font-medium">{words.title}</span>
            {p && foundBackend(p) && <span>{findingSentence(p, words)}</span>}
          </div>
        </div>

        {p && foundBackend(p) && !finished && (
          <PlanDetails plan={p} profile={profile} commands={commands} busy={busy} onMove={(force) => setConfirm({ force })}
            onShowSteps={() => void showStepsAnyway()} />
        )}

        {refusal && <RefusalNotice refusal={refusal} />}

        {view && <Progress view={view} plan={p} profile={profile} commands={commands} onCheckAgain={followed ? checkAgain : undefined}
          onTryAgain={tryAgain} />}
      </CardContent>

      <ConfirmDialog
        open={confirm !== null}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void move(confirm?.force ?? false)}
        title={words.confirmTitle}
        description={confirmText(p, confirm?.force ?? false, profile, commands, words, engine)}
        confirmLabel={words.moveNow}
        cancelLabel={cancel}
      />
    </Card>
  );
}

/** How to get in at the moved address, as a sentence: the launch link where no sign-in exists there. */
function wayIn(p: BackendMigrationPlan | null | undefined, webapp: string, words: BackendMigrationWords): string {
  const access = accessAfterMove(p);
  if (access === "launch") return fillCopy(words.launchWayIn, { command: webapp });
  if (access === "stays") return words.opensAsToday;
  return access === "signIn" ? words.signInSame : fillCopy(words.signInSameOrLaunch, { command: webapp });
}

function confirmText(
  p: BackendMigrationPlan | null | undefined,
  force: boolean,
  profile: string | null,
  commands: MigrateCommands | null,
  words: BackendMigrationWords,
  engine: EngineText,
): string {
  const stops = (p?.takes_over ?? []).map(engine);
  const address = p?.old_address ?? null;
  const after = p?.keep_webapp_address
    ? p.old_address && p.old_address === p.new_address
      ? fillCopy(words.afterStaysSame, { address: p.old_address })
      : words.afterStaysElsewhere
    : address === null ? words.afterServesHere : fillCopy(words.afterServes, { address });
  return paragraph([
    address === null ? words.confirmStopsHere : fillCopy(words.confirmStops, { address }),
    after,
    wayIn(p, webappCommand(profile, commands), words),
    // Forced: the chats and gateways the plan named are stopped; messaging is down until the gateway service runs.
    force && words.forced,
    ...stops,
    words.putBackDuringMove,
    fillCopy(words.undoFinished, { command: migrateCommand(profile, "--restore", commands) }),
  ], words.sentenceSeparator);
}

/** What the move would change, what blocks it, and the Move / Move anyway buttons. */
function PlanDetails({ plan: p, profile, commands, busy, onMove, onShowSteps }: {
  plan: BackendMigrationPlan;
  profile: string | null;
  commands: MigrateCommands | null;
  busy: boolean;
  onMove: (force: boolean) => void;
  onShowSteps: () => void;
}) {
  const { words, engine } = useMigrationWords();
  const all = p.blockers ?? [];
  const byHand = p.unsupported.length > 0;
  // What consent clears is not a blocker on the card: the Move confirmation says it is stopped instead.
  const needsConsent = all.some((b) => consentClears(b, p));
  const blockers = byHand ? all : all.filter((b) => !consentClears(b, p));
  const canForce = byHand && all.length > 0 && all.every((b) => consentClears(b, p));
  return (
    <>
      <ul className="list-disc pl-6 text-muted-foreground">
        {impactLines(p, profile, commands, words).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      {p.unsupported.map((u) => (
        <div key={u.instructions} className="text-warning">
          {words.cannotMoveHere}{words.sentenceSeparator}{qualifyCommands(u.instructions, profile)}
          {blockers.length === 0 && !!u.steps?.length && (
            <div className="flex flex-col gap-1">
              <EngineSteps steps={u.steps} profile={null} />
            </div>
          )}
        </div>
      ))}
      {!byHand && !!p.takes_over?.length && (
        <ul className="list-disc pl-6 text-muted-foreground" data-slot="backend-migration-takes-over">
          {p.takes_over.map((t) => (
            <li key={t}>{engine(t)}</li>
          ))}
        </ul>
      )}
      {blockers.map((b) => (
        <div key={b} className="text-warning" data-slot="backend-migration-blocker">
          • {engine(blockerAdvice(b, byHand).text)}
        </div>
      ))}
      {!busy && (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            className="uppercase"
            disabled={blockers.length > 0 || p.unsupported.length > 0}
            title={blockers.length ? words.sortOutFirst : undefined}
            onClick={() => onMove(needsConsent)}
          >
            {words.move}
          </Button>
          {canForce && (
            <Button size="sm" ghost className="uppercase text-warning" onClick={onShowSteps}>
              {words.showStepsAnyway}
            </Button>
          )}
        </div>
      )}
    </>
  );
}

function RefusalNotice({ refusal }: { refusal: Refusal }) {
  const { engine } = useMigrationWords();
  return (
    <div className="text-warning" data-slot="backend-migration-refusal">
      {engine(refusal.message)}
      {refusal.blockers?.map((b) => (
        <div key={b}>• {engine(blockerAdvice(b).text)}</div>
      ))}
    </div>
  );
}

function Cmd({ children }: { children: string }) {
  return <code className="select-all">{children}</code>;
}

function Progress({ view, plan, profile, commands, onCheckAgain, onTryAgain }: {
  view: PollView;
  plan: BackendMigrationPlan | null | undefined;
  profile: string | null;
  commands: MigrateCommands | null;
  onCheckAgain?: () => void;
  onTryAgain?: () => void;
}) {
  const { words, engine } = useMigrationWords();
  const status = migrateCommand(profile, "--status", commands);
  const restore = migrateCommand(profile, "--restore", commands);
  const webapp = webappCommand(profile, commands);
  const checkAgain = onCheckAgain && (
    <div>
      <Button size="sm" ghost className="uppercase" onClick={onCheckAgain}>
        {words.checkAgain}
      </Button>
    </div>
  );
  switch (view.kind) {
    case "starting":
      return <Line spin>{words.starting}</Line>;
    case "checking":
      return <Line spin>{words.checking}</Line>;
    case "running":
      return <Line spin>{stepWords(view.step, words)}…</Line>;
    case "switching":
      return (
        <div className="flex flex-col gap-2">
          <Line spin>{words.switching}</Line>
          <span className="text-muted-foreground">{fill(words.switchingDetail, { command: <Cmd>{status}</Cmd> })}</span>
        </div>
      );
    case "signInAgain":
      return <SignInAgain plan={plan} webapp={webapp} />;
    case "unknown":
    case "unreachable":
      return (
        <div className="flex flex-col gap-2 text-warning" data-slot="backend-migration-unknown">
          <span>
            {fill(view.kind === "unknown" ? words.notKnownYet : words.noAnswer, { command: <Cmd>{status}</Cmd> })}
          </span>
          {checkAgain}
        </div>
      );
    case "stalled": {
      // Mid-sentence, the English step words are lowercased; a translation is shown as written.
      const step = stepWords(view.step, words);
      return (
        <div className="flex flex-col gap-2 text-warning" data-slot="backend-migration-stalled">
          <span>
            {fill(words.stalled, {
              step: step === stepWords(view.step) ? step.toLowerCase() : step,
              command: <Cmd>{restore}</Cmd>,
            })}
          </span>
          {checkAgain}
        </div>
      );
    }
    case "done":
      return (
        <div className="text-success" data-slot="backend-migration-done">
          {fill(words.done, {
            where: view.address ? fillCopy(words.atAddress, { address: view.address }) : words.atSameAddress,
            wayIn: wayIn(plan, webapp, words),
            command: <Cmd>{restore}</Cmd>,
          })}
        </div>
      );
    case "rolledBack":
      return (
        <div className="flex flex-col gap-2 text-warning" data-slot="backend-migration-rolled-back">
          <span>{fillCopy(words.rolledBack, { reason: engine(view.reason) })}</span>
          {onTryAgain && (
            <div>
              <Button size="sm" ghost className="uppercase" onClick={onTryAgain}>
                {words.tryAgain}
              </Button>
            </div>
          )}
        </div>
      );
    case "manual":
      return (
        <div className="flex flex-col gap-1 text-destructive" data-slot="backend-migration-manual">
          <span>{fillCopy(words.manual, { reason: engine(view.reason) })}</span>
          {view.detail && <span>{qualifyCommands(view.detail, profile)}</span>}
          <EngineSteps steps={view.steps} profile={profile} />
        </div>
      );
    case "restored":
      return <div>{words.restored}</div>;
    case "notStarted": {
      // The card's own warning among the engine's lines reads in the reader's language too.
      const shown = (line: string) => (line === SAVE_BOTH_WARNING ? words.saveBothWarning : engine(line));
      return (
        <div className="flex flex-col gap-1 text-warning" data-slot="backend-migration-not-started">
          <span>{words.notStarted}</span>
          <pre className="whitespace-pre-wrap text-xs">{view.lines.map((line) => qualifyCommands(shown(line), profile)).join("\n")}</pre>
        </div>
      );
    }
  }
}

/** The address restarted and refused this page: how to get back in, which on a loopback address with no
 *  sign-in is `hermes webapp`, never a sign-in that does not exist there. */
function SignInAgain({ plan, webapp }: { plan: BackendMigrationPlan | null | undefined; webapp: string }) {
  const { words } = useMigrationWords();
  const access = accessAfterMove(plan);
  const launch = access === "launch";
  return (
    <div className="flex flex-col gap-2" data-slot="backend-migration-signin">
      {launch ? (
        <span>{fill(words.signInLaunch, { command: <Cmd>{webapp}</Cmd> })}</span>
      ) : access === "stays" ? (
        <span>{words.signInStays}</span>
      ) : (
        <span>
          {words.signInAgain}
          {access === "unknown" && (
            <>{words.sentenceSeparator}{fill(words.signInLoopback, { command: <Cmd>{webapp}</Cmd> })}</>
          )}
        </span>
      )}
      <div>
        <Button size="sm" className="uppercase" onClick={() => window.location.assign(`${HERMES_BASE_PATH}/`)}>
          {launch || access === "stays" ? words.reload : words.signInAgainButton}
        </Button>
      </div>
    </div>
  );
}

/** Engine steps to follow by hand: the save-both-files warning first when a step replaces or removes
 *  config.yaml or .env, then the steps in order (prose as words, commands as code). *profile*: qualify the
 *  `hermes` commands (null: shown as the server gave them). */
function EngineSteps({ steps, profile }: { steps: string[]; profile: string | null }) {
  const { words } = useMigrationWords();
  if (steps.length === 0) return null;
  return (
    <>
      {steps.some(replacesConfigFile) && <span>{words.saveBothWarning}</span>}
      <span>{steps.some(isProseStep) ? words.followSteps : words.runOnThisComputer}</span>
      <ol className="list-decimal pl-6">
        {steps.map((s, index) => (
          <li key={index}>
            {isProseStep(s) ? qualifyCommands(proseText(s), profile) : <code>{qualifyCommands(s, profile)}</code>}
          </li>
        ))}
      </ol>
    </>
  );
}

function Line({ children, spin }: { children: ReactNode; spin?: boolean }) {
  return (
    <div className="flex items-center gap-2" data-slot="backend-migration-progress">
      {spin && <Spinner className="h-3.5 w-3.5" />}
      <span>{children}</span>
    </div>
  );
}
