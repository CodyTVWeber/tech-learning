import { test, expect } from "@playwright/test";
import { BASE } from "./helpers.js";

async function openMathQuiet(page) {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
      localStorage.setItem("hs.band", "early");
      sessionStorage.setItem("hs.session.welcome.__skip", "1");
    } catch (e) {}
  });
  await page.goto(BASE + "apps/math/index.html?band=early", {
    waitUntil: "domcontentloaded",
  });
  await page.waitForFunction(() => window.HS && HS.loading, null, { timeout: 5000 });
  await page.waitForFunction(() => {
    const splash = document.getElementById("hs-mascot-splash");
    return !splash || splash.classList.contains("is-done") || splash.getAttribute("data-hs-done") === "1";
  }, null, { timeout: 5000 });
  /* Drop SW so background fill cannot re-open the overlay mid-assertion. */
  await page.evaluate(async () => {
    if (HS.loading) HS.loading.endAll();
    if (!navigator.serviceWorker) return;
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(regs.map((r) => r.unregister()));
    if (HS.loading) HS.loading.endAll();
  });
  await page.waitForTimeout(350);
}

test.describe("HS.loading overlay delay and safety", () => {
  test("ops finishing under 500ms never flash the overlay", async ({ page }) => {
    await openMathQuiet(page);

    const result = await page.evaluate(async () => {
      const load = HS.loading;
      load.endAll();
      let revealed = false;
      const token = load.begin({
        id: "test-fast",
        label: "Fast work…",
        delayMs: 500,
        timeoutMs: 5000,
      });
      const started = Date.now();
      while (Date.now() - started < 150) {
        if (load.isVisible()) revealed = true;
        await new Promise((r) => setTimeout(r, 20));
      }
      load.end(token);
      await new Promise((r) => setTimeout(r, 50));
      return {
        revealed,
        visibleAfter: load.isVisible(),
        activeCount: load.activeCount(),
      };
    });

    expect(result.revealed, "fast op must not flash overlay").toBe(false);
    expect(result.visibleAfter).toBe(false);
    expect(result.activeCount).toBe(0);
  });

  test("ops over 500ms show mascot overlay with live label/progress and clear", async ({
    page,
  }) => {
    await openMathQuiet(page);

    const shown = await page.evaluate(async () => {
      const load = HS.loading;
      load.endAll();
      const token = load.begin({
        id: "test-slow",
        label: "Loading lessons…",
        delayMs: 500,
        timeoutMs: 10000,
      });
      await new Promise((r) => setTimeout(r, 650));
      const el = document.getElementById("hs-loading-overlay");
      const status = el && el.querySelector(".hs-loading-status, .hs-mascot-splash-status");
      const bar = el && el.querySelector(".hs-loading-bar, .hs-mascot-splash-bar");
      const img = el && el.querySelector("img");
      const snap = {
        on: load.isVisible(),
        label: status ? status.textContent : "",
        hasBar: !!bar,
        mascotStill: img
          ? (() => {
              const s = getComputedStyle(img);
              return (
                (s.animationName === "none" || s.animationName === "") &&
                (s.transform === "none" || s.transform === "matrix(1, 0, 0, 1, 0, 0)")
              );
            })()
          : false,
        src: img ? img.getAttribute("src") || "" : "",
      };
      load.update(token, { label: "Loading assets…", done: 3, total: 10 });
      await new Promise((r) => setTimeout(r, 40));
      const status2 = el && el.querySelector(".hs-loading-status, .hs-mascot-splash-status");
      const bar2 = el && el.querySelector(".hs-loading-bar, .hs-mascot-splash-bar");
      snap.label2 = status2 ? status2.textContent : "";
      snap.barWidth = bar2 ? bar2.style.width : "";
      load.end(token);
      await new Promise((r) => setTimeout(r, 350));
      snap.afterOn = load.isVisible();
      snap.activeCount = load.activeCount();
      return snap;
    });

    expect(shown.on).toBe(true);
    expect(shown.label).toMatch(/Loading lessons/i);
    expect(shown.hasBar).toBe(true);
    expect(shown.mascotStill).toBe(true);
    expect(shown.src).toMatch(/assets\/mascot\/.+\.png/i);
    expect(shown.label2).toMatch(/Loading assets/i);
    expect(shown.label2).toMatch(/3\/10/);
    expect(shown.barWidth).toBe("30%");
    expect(shown.afterOn).toBe(false);
    expect(shown.activeCount).toBe(0);
  });

  test("error/timeout safety clears hung overlay", async ({ page }) => {
    await openMathQuiet(page);

    const result = await page.evaluate(async () => {
      const load = HS.loading;
      load.endAll();
      load.begin({
        id: "test-timeout",
        label: "Stalled work…",
        delayMs: 0,
        timeoutMs: 400,
      });
      await new Promise((r) => setTimeout(r, 80));
      const mid = load.isVisible();
      await new Promise((r) => setTimeout(r, 500));
      return {
        mid,
        afterOn: load.isVisible(),
        activeCount: load.activeCount(),
      };
    });

    expect(result.mid).toBe(true);
    expect(result.afterOn).toBe(false);
    expect(result.activeCount).toBe(0);
  });

  test("loading.js is listed for every app", async ({ page }) => {
    const apps = [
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
    for (const id of apps) {
      const assets = await page.request.get(BASE + `apps/${id}/assets.json`);
      expect(assets.ok()).toBeTruthy();
      const json = await assets.json();
      expect(json.files || []).toContain("../../kit/loading.js");
      expect(json.files || []).toContain("../../kit/loading.css");
      const html = await page.request.get(BASE + `apps/${id}/index.html`);
      const text = await html.text();
      expect(text).toContain("../../kit/loading.js");
    }
  });

  test("learner home overlay never requests missing local mascot PNGs", async ({ page }) => {
    const bad = [];
    page.on("response", (res) => {
      const url = res.url();
      if (/\/Joey\/assets\/mascot\//i.test(url) && res.status() === 404) {
        bad.push(url);
      }
    });
    await page.goto(BASE + "Joey/", { waitUntil: "load" });
    await page.waitForFunction(() => window.HS && HS.loading, null, { timeout: 5000 });
    await page.waitForSelector("h1", { timeout: 15000 });
    /* Force the overlay past the delay with no app id (home shell). */
    const snap = await page.evaluate(async () => {
      const load = HS.loading;
      load.endAll();
      const token = load.begin({
        id: "test-home-overlay",
        label: "Loading home…",
        delayMs: 0,
        timeoutMs: 5000,
      });
      await new Promise((r) => setTimeout(r, 80));
      const img = document.querySelector("#hs-loading-overlay img");
      const out = {
        visible: load.isVisible(),
        hidden: img ? !!img.hidden : true,
        src: img ? img.getAttribute("src") || "" : "",
      };
      load.end(token);
      return out;
    });
    expect(snap.visible).toBe(true);
    expect(snap.hidden || !snap.src).toBe(true);
    await page.waitForTimeout(200);
    expect(bad, "no Joey/assets/mascot 404s").toEqual([]);
  });
});
