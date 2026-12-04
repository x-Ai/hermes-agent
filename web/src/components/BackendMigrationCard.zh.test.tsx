// @vitest-environment jsdom
// The "move to a single Hermes" card in a Chinese dashboard: its own words, the plan lines and the engine
// sentences it rewords read in Chinese, while commands and addresses stay as the server gives them.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { I18nProvider } from "@/i18n";
import { dashboardZh } from "@/i18n/dashboard";
import { zh } from "@/i18n/zh";
import type { BackendMigrationPlanResponse, BackendMigrationStatus } from "@/lib/backend-migration";
import { BackendMigrationCard } from "./BackendMigrationCard";
import { lateTurnStatus } from "./BackendMigrationCard.engine.fixture";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const copy = dashboardZh.backendMigration;
const RESTORE = "hermes -p work gateway migrate --backends --restore";

// Node 26 defines an experimental global `localStorage` that shadows jsdom's and is undefined
// without --localstorage-file, so the test and the I18nProvider share one in-memory Storage.
const stored = new Map<string, string>();
const memoryStorage = {
  clear: () => stored.clear(),
  getItem: (key: string) => stored.get(key) ?? null,
  key: (index: number) => [...stored.keys()][index] ?? null,
  get length() {
    return stored.size;
  },
  removeItem: (key: string) => void stored.delete(key),
  setItem: (key: string, value: string) => void stored.set(key, String(value)),
};

let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("localStorage", memoryStorage);
  localStorage.setItem("hermes-locale", "zh");
});

afterEach(async () => {
  await act(async () => root?.unmount());
  container?.remove();
  localStorage.clear();
  vi.unstubAllGlobals();
});

const none: BackendMigrationStatus = {
  state: "none", step: "", steps: [], message: "", old_address: "", new_address: "", started_at: 0, finished_at: null,
};

function planWith(overrides: Partial<BackendMigrationPlanResponse["plan"]>, run = none): BackendMigrationPlanResponse {
  return {
    exit_code: 0,
    run,
    profile: "work",
    plan: {
      old_address: "0.0.0.0:9119", new_address: "0.0.0.0:9119",
      old_backend: { supervisor: "systemd", unit: "hermes-dashboard.service", scope: "user", pid: 1, was_active: true },
      keep_webapp_address: false, copy_env_keys: [], generate_secret: true, public_url: null,
      auth_before: { auth_required: true, providers: ["basic"] }, gateway: { installed: false, active: false },
      linger: false, webapp_bundle_missing: "missing", running_turns: 0, blockers: [], unsupported: [], notices: [],
      nothing_to_do: false, text: [], ...overrides,
    },
  };
}

async function render(initial: BackendMigrationPlanResponse) {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  await act(async () => root.render(<I18nProvider><BackendMigrationCard initial={initial} /></I18nProvider>));
}

const slot = (name: string) => container.querySelector(`[data-slot="backend-migration-${name}"]`)?.textContent ?? "";
const button = (label: string) => [...document.querySelectorAll("button")].find((b) => b.textContent === label);

/** The first run of English words left in *text* once the commands it names (and the brand) are taken out. */
function englishPhrase(text: string, commands: string[] = []): string | undefined {
  const rest = [...commands, "Hermes Desktop"].reduce((left, given) => left.split(given).join(" "), text);
  return /[A-Za-z]{2,}[ ,.;:'()-]+[A-Za-z]{2,}/.exec(rest)?.[0];
}

describe("BackendMigrationCard in Chinese", () => {
  it("describes the finding and every plan line in Chinese, naming the pages as the sidebar does", async () => {
    await render(planWith({}));
    const card = container.querySelector('[data-testid="backend-migration-card"]')!;
    expect(card.textContent).toContain(copy.title);
    expect(card.textContent).toContain("端口 9119 上正在运行一个旧版 Hermes 服务器。使用它的手机和浏览器连接的是另一个 Hermes 副本");
    const lines = [...card.querySelectorAll("li")].map((li) => li.textContent ?? "");
    expect(lines).toContain("原来的用户名和密码继续有效。之后所有人都需要再登录一次");
    expect(lines.at(-1)).toBe(`如果想在此地址保留此管理面板，请不要迁移。迁移完成后，在这台电脑上运行 ${RESTORE} 即可恢复`);
    for (const line of lines) expect(englishPhrase(line, [RESTORE]), line).toBeUndefined();
    const pages = lines.find((line) => line.includes("此管理面板的页面"))!;
    for (const key of ["sessions", "analytics", "logs", "cron", "skills", "plugins", "mcp", "channels", "pairing", "config",
      "keys", "system"] as const) {
      expect(pages).toContain(zh.app.nav[key]);
    }
    expect(button(copy.move)?.disabled).toBe(false);
  });

  it("asks for consent in Chinese, saying in Chinese what the move also stops", async () => {
    const running = "1 turn(s) are running on the old backend. Wait for them to finish, or re-run with --force-interrupt "
      + "(they are interrupted).";
    await render(planWith({
      blockers: [running], forceable_blockers: [running],
      takes_over: ["Cuts off the 1 reply(ies) being written on the old backend."],
    }));
    expect(slot("takes-over")).toBe("中断旧版后端上正在写入的 1 条回复");
    await act(async () => button(copy.move)!.click());
    const dialog = document.querySelector('[role="alertdialog"]')!;
    expect(dialog.textContent).toContain(copy.confirmTitle);
    expect(dialog.textContent).toContain(`${copy.forced}。中断旧版后端上正在写入的 1 条回复。${copy.putBackDuringMove}`);
    expect(dialog.textContent).toContain(`如需撤销已完成的迁移，请在这台电脑上运行 ${RESTORE}`);
    expect(englishPhrase(dialog.textContent ?? "", [RESTORE])).toBeUndefined();
    expect(button(copy.moveNow)).toBeDefined();
    expect(button(zh.common.cancel)).toBeDefined();
  });

  it("reports how a move ended in Chinese, with the command to undo it as code", async () => {
    await render(planWith({ nothing_to_do: true }, lateTurnStatus.running as unknown as BackendMigrationStatus));
    expect(slot("rolled-back")).toBe(`迁移未成功，一切已恢复原状。原因：旧版后端上有 1 个回合正在运行。请等待它们结束后重试。旧版后端尚未停止${copy.tryAgain}`);
    await act(async () => root.unmount());
    container.remove();

    await render(planWith({ nothing_to_do: true }, { ...none, state: "done", started_at: 100, new_address: "0.0.0.0:9119" }));
    expect(slot("done")).toBe(
      `已完成。Hermes 现在在 0.0.0.0:9119 上提供 Hermes 网页应用，而不是此管理面板。请在同一地址重新登录。如需撤销，请在这台电脑上运行 ${RESTORE}`,
    );
    expect(container.querySelector('[data-slot="backend-migration-done"] code')?.textContent).toBe(RESTORE);
    await act(async () => root.unmount());
    container.remove();

    // A translated step keeps its own capitals mid-sentence.
    await render(planWith({ nothing_to_do: true }, { ...none, state: "running", step: "start_gateway", started_at: 100, alive: false }));
    expect(slot("stalled")).toBe(`迁移在中途停止了（正在同一地址上启动 Hermes）。请在这台电脑上运行 ${RESTORE} 恢复原状`);
  });
});
