import { test, expect } from "@playwright/test";
import { BASE } from "./helpers.js";

const APPS = [
  "art",
  "bible",
  "drums",
  "geography",
  "history",
  "math",
  "movement",
  "reading",
  "science",
  "singing",
];

async function waitForAppController(page, appId) {
  const controlled = (id) => {
    const c = navigator.serviceWorker && navigator.serviceWorker.controller;
    return !!(c && c.scriptURL.indexOf("/apps/" + id + "/") !== -1);
  };
  await page.waitForFunction(controlled, appId, { timeout: 45000 });
}

async function ensureAssetsFilled(page) {
  const result = await page.evaluate(async () => {
    const ctl = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!ctl) return { ok: false, reason: "no-controller" };
    return await new Promise((resolve) => {
      const ch = new MessageChannel();
      const t = setTimeout(function () {
        resolve({ ok: false, reason: "timeout" });
      }, 120000);
      ch.port1.onmessage = function (ev) {
        clearTimeout(t);
        resolve(ev.data || { ok: false, reason: "empty" });
      };
      ctl.postMessage({ type: "ensure-apps" }, [ch.port2]);
    });
  });
  expect(result && result.ok, "ensure-apps fill " + JSON.stringify(result)).toBe(true);
  return result;
}

async function cacheCoverage(page) {
  return page.evaluate(async () => {
    const assets = await (await fetch(new URL("./assets.json", location.href))).json();
    const files = assets.files || [];
    const swText = await (await fetch(new URL("./sw.js", location.href), { cache: "reload" })).text();
    const m = swText.match(/const CACHE = ["']([^"']+)["']/);
    const cacheName = m && m[1];
    if (!cacheName) return { ok: false, reason: "no-cache-name", total: files.length };
    const cache = await caches.open(cacheName);
    const missing = [];
    for (let i = 0; i < files.length; i++) {
      const url = new URL(files[i], location.href).href;
      const hit = await cache.match(url, { ignoreSearch: true });
      if (!hit) missing.push(files[i]);
    }
    return {
      ok: missing.length === 0,
      cacheName,
      total: files.length,
      missing: missing.slice(0, 12),
      missingCount: missing.length,
    };
  });
}

test.describe("standalone apps background-cache all assets.json files", () => {
  for (const appId of APPS) {
    test(`${appId}: fills Cache Storage then serves PNGs offline`, async ({ page, context }) => {
      test.setTimeout(180000);
      await context.setOffline(false);
      await page.goto(BASE + "apps/" + appId + "/index.html?band=early", { waitUntil: "load" });
      await waitForAppController(page, appId);
      await ensureAssetsFilled(page);

      const coverage = await cacheCoverage(page);
      expect(coverage.ok, appId + " missing " + JSON.stringify(coverage)).toBe(true);
      expect(coverage.total).toBeGreaterThan(10);

      const pngSample = await page.evaluate(async () => {
        const assets = await (await fetch(new URL("./assets.json", location.href))).json();
        return (assets.files || []).filter(function (f) {
          return /\.png$/i.test(f);
        }).slice(0, 8);
      });
      expect(pngSample.length, appId + " should list PNGs").toBeGreaterThan(0);

      await context.setOffline(true);
      const offlineHits = await page.evaluate(async (files) => {
        const out = [];
        for (let i = 0; i < files.length; i++) {
          const url = new URL(files[i], location.href).href;
          try {
            const res = await fetch(url);
            const swText = await (await fetch(new URL("./sw.js", location.href))).text();
            const m = swText.match(/const CACHE = ["']([^"']+)["']/);
            const cacheName = m && m[1];
            const cache = cacheName ? await caches.open(cacheName) : null;
            const cached = cache ? !!(await cache.match(url, { ignoreSearch: true })) : false;
            out.push({ file: files[i], ok: res.ok, status: res.status, cached });
          } catch (e) {
            out.push({ file: files[i], ok: false, error: String(e), cached: false });
          }
        }
        return out;
      }, pngSample);
      const failed = offlineHits.filter((h) => !h.ok || !h.cached);
      expect(failed, appId + " offline PNG misses " + JSON.stringify(failed)).toEqual([]);
    });
  }
});

test("app service workers install shell without blocking on every PNG", async ({ page }) => {
  await page.goto(BASE + "apps/drums/index.html?band=early", { waitUntil: "load" });
  const drums = await page.evaluate(async () => {
    const res = await fetch(new URL("./sw.js", location.href), { cache: "reload" });
    return res.text();
  });
  expect(drums).toContain("isShellRel");
  expect(drums).toContain("fillRemaining");
  expect(drums).toContain("BATCH");
  expect(drums).toMatch(/hs-drums-v41/);
  // Install waits on shellUrls, not a bare assets.files map of every PNG.
  expect(drums).toMatch(/shellUrls\(\)/);
  // Journey WebPs are runtime assets but not shell — background fill only.
  expect(drums).toMatch(/isShellRel/);
  const drumsAssets = await page.evaluate(async () => {
    const assets = await (await fetch(new URL("./assets.json", location.href))).json();
    return (assets.files || []).filter(function (f) {
      return /assets\/backgrounds\/unit-\d\.webp$/i.test(f);
    });
  });
  expect(drumsAssets).toEqual([
    "assets/backgrounds/unit-0.webp",
    "assets/backgrounds/unit-1.webp",
    "assets/backgrounds/unit-2.webp",
    "assets/backgrounds/unit-3.webp",
    "assets/backgrounds/unit-4.webp",
    "assets/backgrounds/unit-5.webp",
    "assets/backgrounds/unit-6.webp",
    "assets/backgrounds/unit-7.webp",
    "assets/backgrounds/unit-8.webp"
  ]);
});
