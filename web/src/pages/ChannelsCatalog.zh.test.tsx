// @vitest-environment jsdom
// The Channels page's "available to install" rows in a Chinese dashboard: the summary and disclosure the
// catalog API sends in English read in Chinese.

import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { CATALOG_PLATFORM_TEXT } from "@hermes/shared/catalog-platform-text";
import { I18nProvider } from "@/i18n";
import { AvailablePlatforms } from "./ChannelsCatalog";

vi.mock("@/lib/api", () => ({ api: { installMessagingCatalogPlatform: vi.fn() } }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

// The summary and disclosure the catalog API sends for weixin (plugin-catalog/weixin.yaml).
const SUMMARY =
  "Weixin (personal WeChat) messaging platform over Tencent's iLink Bot API: QR login in `hermes gateway setup`, DMs with pairing or allowlists, native images, video, voice and documents through the encrypted CDN, and cron home-channel delivery (deliver=weixin).";
const DISCLOSURE =
  "messages and media travel between Tencent's iLink servers (ilinkai.weixin.qq.com, novac2c.cdn.weixin.qq.com) and your Hermes gateway using the bot token from your own QR login, which is saved in your profile's .env and weixin/accounts/.";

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
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  stored.clear();
  vi.unstubAllGlobals();
});

it("shows a catalog platform's summary and disclosure in Chinese", async () => {
  await act(async () => {
    root.render(
      <I18nProvider>
        <AvailablePlatforms
          rows={[{
            name: "weixin", title: "weixin", badge: "official", summary: SUMMARY, disclosure: DISCLOSURE,
            blocked: "", blocked_reason: "", install_command: "hermes plugins install weixin",
          }]}
          onInstalled={async () => undefined}
          showToast={() => undefined}
        />
      </I18nProvider>,
    );
  });

  const text = container.textContent ?? "";
  expect(text).toContain(CATALOG_PLATFORM_TEXT.zh[SUMMARY]);
  expect(text).toContain(CATALOG_PLATFORM_TEXT.zh[DISCLOSURE]);
  expect(text).not.toContain(SUMMARY);
  expect(text).not.toContain(DISCLOSURE);
});
