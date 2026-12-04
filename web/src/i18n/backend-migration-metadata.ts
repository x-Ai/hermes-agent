import type { Locale } from "./types";

/**
 * The engine's own sentences on the System page's "move to a single Hermes" card, in Chinese: the route's
 * refusals (`hermes_cli/web_routers/backend_migration.py`), what a move also stops (`takes_over`), and the
 * chat blockers and late rollback reasons as the card rewords them (`blockerAdvice`, `rolledBackReason` in
 * `lib/backend-migration.ts`). The card matches the engine's English by whole text, so these are keyed by it
 * too. Anything else the engine says (paths, units, diagnostics, steps to follow) is shown as written, and a
 * reworded sentence falls back to its English.
 */
type Slots = Record<string, string | undefined>;

const OLD_HERMES =
  "it runs a Hermes older than v2026.7.30, which has no GET /api/health and writes no turn markers, so finding none does not mean it is idle";

/** Why the engine cannot tell whether turns are running (`_turns_unknown`). */
function turnsUnknownCause(cause = ""): string {
  if (cause === "its turn activity could not be read") return "无法读取其回合活动";
  if (cause === "its process id is not known") return "其进程 ID 未知";
  const old =
    "它运行的是早于 v2026.7.30 的 Hermes，没有 GET /api/health，也不会写入回合标记，因此找不到标记并不代表它处于空闲状态";
  if (cause === OLD_HERMES) return old;
  if (cause.startsWith(`${OLD_HERMES}; `)) return `${old}；${turnsUnknownCause(cause.slice(OLD_HERMES.length + 2))}`;
  const files = /^these turn-marker files cannot be read, or hold a marker whose writer cannot be checked: ([\s\S]+)$/.exec(cause);
  return files ? `以下回合标记文件无法读取，或其中的标记无法确认写入者：${files[1]}` : cause;
}

/** How the old backend's process changed since the check (`_changed_since_check`). */
function changedProcess(detail = ""): string {
  const parts = /^it was (pid \d+|not running) at the check and is (pid \d+|not running) now$/.exec(detail);
  if (!parts) return detail;
  const state = (s: string) => (s === "not running" ? "未运行" : ` PID 为 ${s.slice(4)}`);
  return `检查时${state(parts[1])}，现在${state(parts[2])}`;
}

const STRAY_STARTED_BY: Record<string, string> = {
  "started by a chat window; it ends by itself when idle": "由对话窗口启动，空闲时会自行退出",
  "started by hand or by another program": "由手动或其他程序启动",
};

function strayChats(chats = ""): string {
  if (!chats) return "";
  if (chats === "its chats cannot be read") return "；无法读取其对话";
  return `；其上有 ${/^\d+/.exec(chats)?.[0] ?? chats} 个对话正在运行`;
}

const MOVE_ANYWAY = "然后仍然迁移（正在写入的回复会被中断）";
const SHOW_STEPS_ANYWAY = "然后仍然显示步骤（按这些步骤操作会中断正在写入的回复）";
const UNREADABLE = "无法读取旧版后端正在运行的回合，因此无法确认其中没有正在写入的回复。请先确认它处于空闲状态，";

const ZH_SENTENCES: [RegExp, (s: Slots) => string][] = [
  // blockerAdvice: a movable plan, then a by-hand one.
  [
    /^(?<count>\d+) turn\(s\) are running on the old backend\. Wait for them to finish\. Or move anyway \(those replies are cut off\)\.$/,
    (s) => `旧版后端上有 ${s.count} 个回合正在运行。请等待它们结束，或者仍然迁移（这些回复会被中断）`,
  ],
  [
    /^(?<count>\d+) turn\(s\) are running on the old backend\. Wait for them to finish\. Or show the steps anyway \(following them cuts those replies off\)\.$/,
    (s) => `旧版后端上有 ${s.count} 个回合正在运行。请等待它们结束，或者仍然显示步骤（按这些步骤操作会中断这些回复）`,
  ],
  [
    /^Cannot tell whether turns are running on the old backend: (?<cause>[\s\S]+)\. To move it, confirm it is idle, then move anyway \(any reply being written is cut off\)\.$/,
    (s) => `无法判断旧版后端上是否有回合正在运行：${turnsUnknownCause(s.cause)}。如需迁移，请先确认它处于空闲状态，${MOVE_ANYWAY}`,
  ],
  [
    /^Cannot tell whether turns are running on the old backend: (?<cause>[\s\S]+)\. To move it, confirm it is idle, then show the steps anyway \(following them cuts off any reply being written\)\.$/,
    (s) => `无法判断旧版后端上是否有回合正在运行：${turnsUnknownCause(s.cause)}。如需迁移，请先确认它处于空闲状态，${SHOW_STEPS_ANYWAY}`,
  ],
  [
    /^The old backend's running turns cannot be read, so this command cannot prove no reply is being written in it\. Confirm it is idle, then move anyway \(any reply being written is cut off\)\. Nothing changed\.$/,
    () => `${UNREADABLE}${MOVE_ANYWAY}。未做任何更改`,
  ],
  [
    /^The old backend's running turns cannot be read, so this command cannot prove no reply is being written in it\. Confirm it is idle, then show the steps anyway \(following them cuts off any reply being written\)\. Nothing changed\.$/,
    () => `${UNREADABLE}${SHOW_STEPS_ANYWAY}。未做任何更改`,
  ],
  // rolledBackReason: a move the engine stopped before it stopped the old backend.
  [
    /^(?<count>\d+) turn\(s\) are running on the old backend\. Wait for them to finish, then try again\. The old backend has not been stopped\.$/,
    (s) => `旧版后端上有 ${s.count} 个回合正在运行。请等待它们结束后重试。旧版后端尚未停止`,
  ],
  [
    /^Cannot tell whether turns are running on the old backend: (?<cause>[\s\S]+)\. To move it, confirm it is idle, then try again\. The old backend has not been stopped\.$/,
    (s) => `无法判断旧版后端上是否有回合正在运行：${turnsUnknownCause(s.cause)}。如需迁移，请先确认它处于空闲状态，然后重试。旧版后端尚未停止`,
  ],
  [
    /^A gateway for this home started outside its service after the check \(pid (?<pid>\d+)\); try again\. The old backend has not been stopped\.$/,
    (s) => `检查之后，此 Hermes 主目录的网关在其服务之外启动了（PID ${s.pid}），请重试。旧版后端尚未停止`,
  ],
  [
    /^the old backend changed since the check \((?<detail>[\s\S]+)\), so the stop would reach a process the checks never saw\. The old backend has not been stopped; try again\.$/,
    (s) => `检查之后旧版后端发生了变化（${changedProcess(s.detail)}），停止操作会作用到检查时没有见过的进程。旧版后端尚未停止，请重试`,
  ],
  // takes_over: what the move also stops or replaces.
  [
    /^Cuts off the (?<count>\d+) reply\(ies\) being written on the old backend\.$/,
    (s) => `中断旧版后端上正在写入的 ${s.count} 条回复`,
  ],
  [
    /^Cuts off any reply being written on the old backend \(its chat activity cannot be read\)\.$/,
    () => "中断旧版后端上任何正在写入的回复（无法读取其对话活动）",
  ],
  [
    /^Stops the gateway running outside its service \(pid (?<pid>\d+), (?<by>started by a chat window; it ends by itself when idle|started by hand or by another program)(?:; (?<chats>its chats cannot be read|\d+ chat\(s\) running on it))?\); the gateway service takes over its chats and messaging bots\.$/,
    (s) => `停止在其服务之外运行的网关（PID ${s.pid}，${STRAY_STARTED_BY[s.by ?? ""]}${strayChats(s.chats)}），由网关服务接管它的对话和消息机器人`,
  ],
  [
    /^Replaces the old (?<unit>[\s\S]+) with the gateway service, which keeps its environment settings; its messaging bots keep their logins\.$/,
    (s) => `用网关服务替换旧的 ${s.unit}，并保留其环境设置；它的消息机器人保持登录`,
  ],
  // The route's refusals.
  [
    /^What this server would move changed since it was shown\. Check the new details and confirm again\.$/,
    () => "此服务器要迁移的内容在显示之后发生了变化。请查看新的详情并再次确认",
  ],
  [/^This server cannot be moved automatically\.$/, () => "无法自动迁移此服务器"],
  [/^The move cannot start yet\.$/, () => "迁移暂时无法开始"],
  [/^Nothing was started\.$/, () => "没有启动任何操作"],
  [/^No older Hermes server serves this home: nothing to move\.$/, () => "没有旧版 Hermes 服务器在为此 Hermes 主目录提供服务，无需迁移"],
  [
    /^An earlier move did not finish \(state (?<state>[^,()]*), step (?<step>[^()]*)\)\. Open a terminal on this machine and run: (?<command>[\s\S]+) \(it undoes the earlier run first\)\.$/,
    (s) => `之前的一次迁移没有完成（状态 ${s.state}，步骤 ${s.step}）。请在这台机器上打开终端并运行：${s.command}（它会先撤销之前的那次运行）`,
  ],
];

/** *text*, an engine sentence the card shows, in the reader's language (only Simplified Chinese has a map). */
export function localizeMigrationEngineText(text: string, locale: Locale): string {
  if (locale !== "zh") return text;
  for (const [sentence, render] of ZH_SENTENCES) {
    const match = sentence.exec(text);
    if (match) return render(match.groups ?? {});
  }
  return text;
}
