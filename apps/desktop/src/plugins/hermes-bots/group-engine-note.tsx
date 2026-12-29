import { botOnConnection } from './canonical-group-capabilities'
import type { GroupHostPlan } from './canonical-group-host'
import { currentSetupKey, needsSignIn, peerSetupText } from './canonical-group-peers'
import type { GroupCreateEngine } from './group-create-peer'
import { useBots } from './i18n'
import type { RosterRow } from './types'

interface GroupEngineNoteProps {
  connectionId: null | string
  engine: GroupCreateEngine
  /** This connection's name, or the chosen host's name. */
  owner: string
  ownerConnectionId?: string
  plan: GroupHostPlan
  reason?: string
  selected: RosterRow[]
}

type BotsCopy = ReturnType<typeof useBots>

/** Lender reasons that need no setup note: the owner seats no peers. */
const NO_SETUP_NOTE = new Set(['peer_owner_unavailable'])

function groupPlanProblem(
  { reason = '', outdated }: GroupHostPlan,
  where: string,
  local: boolean,
  b: BotsCopy
): string {
  const place = local ? b.bot.thisDevice : where

  const words: Record<string, string> = {
    owner_update_required: b.crossGateway.ownerUpdateRequired(place),
    peer_owner_unavailable: b.crossGateway.ownerCannotSeatPeers(place),
    route_unavailable: b.crossGateway.peerRouteMissing,
    peer_gateway_changed: b.crossGateway.peerGatewayChanged(place)
  }

  if (words[reason]) {
    return words[reason]
  }

  if (needsSignIn(reason)) {
    return b.crossGateway.peerSignInNeeded(place)
  }

  // Setup advice is for an older Hermes, or for what a current one still needs; else it cannot be reached.
  return reason !== 'unreachable' && (outdated || currentSetupKey(reason))
    ? peerSetupText(reason, place, b.canonical, outdated)
    : b.crossGateway.peerCheckFailed(where, local)
}

/** Says, before creation, where and how the group chat will run. A gateway that can host the
 *  selection runs it there (including across computers via saved machines or peer links) and says
 *  which computer hosts it; when a hostable peer plan is blocked on reachability/sign-in it names
 *  that computer and offers Retry. Anything no gateway can host falls back to a Desktop room here. */
export function GroupEngineNote({
  connectionId,
  engine,
  owner,
  ownerConnectionId,
  plan,
  reason,
  selected
}: GroupEngineNoteProps) {
  const b = useBots()
  const where = plan.connection || owner
  const hostLocal = connectionId === 'local'
  const problemLocal = (ownerConnectionId ?? connectionId) === 'local'

  if (engine === 'gateway') {
    if (selected.length < 2) {
      return null
    }

    return (
      <p className="text-xs text-(--ui-text-secondary)" data-group-engine="gateway" role="note">
        {b.crossGateway.runsOn(owner, hostLocal)}
      </p>
    )
  }

  if (engine === 'gateway-peer') {
    return (
      <p className="text-xs text-(--ui-text-secondary)" data-group-engine="gateway-peer" role="note">
        {`${b.crossGateway.runsOn(owner, hostLocal)} ${b.crossGateway.textOnlyPeers}`}
      </p>
    )
  }

  if (engine === 'checking') {
    return (
      <p className="text-xs text-(--ui-text-secondary)" data-group-engine="checking" role="note">
        {b.crossGateway.checkingPeers}
      </p>
    )
  }

  if (engine === 'unavailable') {
    if (plan.reason === 'owner_unavailable') {
      return null
    }

    return (
      <p className="text-xs text-(--ui-text-secondary)" data-group-engine="unavailable" role="note">
        {groupPlanProblem(plan, where, problemLocal, b)}
      </p>
    )
  }

  if (!selected.some(bot => !botOnConnection(bot, connectionId))) {
    return null
  }

  // The lender's refusal code becomes what to change on that computer, never the raw code.
  const setup =
    reason && !NO_SETUP_NOTE.has(reason)
      ? peerSetupText(reason, problemLocal ? b.bot.thisDevice : where, b.canonical, plan.outdated)
      : ''

  return (
    <p className="text-xs text-(--ui-text-secondary)" data-group-engine="desktop" role="note">
      {b.crossGateway.desktopDriven}
      {setup && <span> {setup}</span>}
    </p>
  )
}
