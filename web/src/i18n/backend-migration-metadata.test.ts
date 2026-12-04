// The engine's sentences on the "move to a single Hermes" card, as a Chinese dashboard shows them: the ones
// the card rewords read as whole Chinese sentences, and whatever the map does not know stays as written.

import { describe, expect, it } from "vitest";

import {
  changedBackendStatus,
  lateTurnStatus,
  nonFileBackendApply,
  unknownActivityBlocker,
} from "@/components/BackendMigrationCard.engine.fixture";
import { blockerAdvice, reasonOf, rolledBackReason, type BackendMigrationStatus } from "@/lib/backend-migration";
import { localizeMigrationEngineText } from "./backend-migration-metadata";

const zh = (text: string) => localizeMigrationEngineText(text, "zh");
/** A rolled-back run's reason as the card shows it (`viewOf`). */
const shownReason = (record: unknown) => rolledBackReason(reasonOf(record as BackendMigrationStatus));

// The engine's own spellings (hermes_cli/gateway_migrate_backends_plan.py and _apply.py).
const RUNNING = "1 turn(s) are running on the old backend. Wait for them to finish, or re-run with --force-interrupt (they are interrupted).";
const UNREADABLE = "The old backend's running turns cannot be read, so this command cannot prove no reply is being written in it. "
  + "Confirm it is idle, then re-run with --force-interrupt. Nothing changed.";
const STRAY_LATE = "gateway_service failed: A gateway for this home started outside its service after the check (pid 77); re-run "
  + "with --force-interrupt to let the move stop it. The old backend has not been stopped.";

describe("the engine's sentences on the backend-migration card", () => {
  it("stay as written outside Simplified Chinese", () => {
    for (const text of [blockerAdvice(RUNNING).text, shownReason(lateTurnStatus.running), "The move cannot start yet."]) {
      expect(localizeMigrationEngineText(text, "en")).toBe(text);
      expect(localizeMigrationEngineText(text, "zh-hant")).toBe(text);
    }
  });

  it("read the chat blockers the card rewords as whole sentences, for a movable plan and a by-hand one", () => {
    expect(zh(blockerAdvice(RUNNING).text)).toBe("旧版后端上有 1 个回合正在运行。请等待它们结束，或者仍然迁移（这些回复会被中断）");
    expect(zh(blockerAdvice(RUNNING, true).text))
      .toBe("旧版后端上有 1 个回合正在运行。请等待它们结束，或者仍然显示步骤（按这些步骤操作会中断这些回复）");
    for (const byHand of [false, true]) {
      expect(zh(blockerAdvice(UNREADABLE, byHand).text)).toMatch(/^无法读取旧版后端正在运行的回合，.+。未做任何更改$/);
    }
    // The engine's cause is translated; the marker file it names stays as written.
    const unknown = zh(blockerAdvice(unknownActivityBlocker).text);
    expect(unknown).toMatch(/^无法判断旧版后端上是否有回合正在运行：以下回合标记文件无法读取，或其中的标记无法确认写入者：\/var\/tmp\//);
    expect(unknown).toContain("/hermes-home/desktop/interrupted_turns.json。如需迁移，请先确认它处于空闲状态，然后仍然迁移");
  });

  it("read the reasons of a move stopped before the old backend's stop", () => {
    expect(zh(shownReason(lateTurnStatus.running))).toBe("旧版后端上有 1 个回合正在运行。请等待它们结束后重试。旧版后端尚未停止");
    expect(zh(shownReason(lateTurnStatus.unknown)))
      .toBe("无法判断旧版后端上是否有回合正在运行：无法读取其回合活动。如需迁移，请先确认它处于空闲状态，然后重试。旧版后端尚未停止");
    expect(zh(shownReason({ reason: STRAY_LATE, message: STRAY_LATE })))
      .toBe("检查之后，此 Hermes 主目录的网关在其服务之外启动了（PID 77），请重试。旧版后端尚未停止");
    expect(zh(shownReason(changedBackendStatus))).toBe(
      "检查之后旧版后端发生了变化（检查时 PID 为 4242，现在 PID 为 5242），停止操作会作用到检查时没有见过的进程。旧版后端尚未停止，请重试",
    );
  });

  it("read what a move also stops", () => {
    expect(zh("Cuts off the 2 reply(ies) being written on the old backend.")).toBe("中断旧版后端上正在写入的 2 条回复");
    expect(zh("Cuts off any reply being written on the old backend (its chat activity cannot be read)."))
      .toBe("中断旧版后端上任何正在写入的回复（无法读取其对话活动）");
    const stray = (who: string) => `Stops the gateway running outside its service (pid 6041, ${who}); the gateway service `
      + "takes over its chats and messaging bots.";
    expect(zh(stray("started by a chat window; it ends by itself when idle; 2 chat(s) running on it")))
      .toBe("停止在其服务之外运行的网关（PID 6041，由对话窗口启动，空闲时会自行退出；其上有 2 个对话正在运行），由网关服务接管它的对话和消息机器人");
    expect(zh(stray("started by hand or by another program; its chats cannot be read")))
      .toBe("停止在其服务之外运行的网关（PID 6041，由手动或其他程序启动；无法读取其对话），由网关服务接管它的对话和消息机器人");
    expect(zh("Replaces the old hermes.service with the gateway service, which keeps its environment settings; its messaging "
      + "bots keep their logins.")).toBe("用网关服务替换旧的 hermes.service，并保留其环境设置；它的消息机器人保持登录");
  });

  it("read the route's refusals, keeping the command to run", () => {
    expect(zh(nonFileBackendApply.precheck.message)).toBe("迁移暂时无法开始");
    expect(zh("What this server would move changed since it was shown. Check the new details and confirm again."))
      .toBe("此服务器要迁移的内容在显示之后发生了变化。请查看新的详情并再次确认");
    expect(zh("An earlier move did not finish (state failed, step verify). Open a terminal on this machine and run: "
      + "hermes -p work gateway migrate --backends --apply (it undoes the earlier run first)."))
      .toBe("之前的一次迁移没有完成（状态 failed，步骤 verify）。请在这台机器上打开终端并运行：hermes -p work gateway migrate --backends --apply（它会先撤销之前的那次运行）");
  });

  it("leave a sentence they do not know in the engine's words", () => {
    const other = "A legacy system-wide gateway unit is installed (/etc/systemd/system/hermes.service), and this command changes no system unit.";
    expect(zh(other)).toBe(other);
    expect(zh(nonFileBackendApply.precheck.blockers[0])).toBe(nonFileBackendApply.precheck.blockers[0]);
  });
});
