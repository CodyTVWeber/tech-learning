import { expect } from "@playwright/test";

export const BASE = "/tech-learning/homeschool/";
export const PWA_DISMISS_KEY = "hs.pwa.install.dismissed";
export const APP_IDS = [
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

/** Opt into the real fresh-session mascot greeting under Playwright.
 * Runs on every navigation: arm force once, and only clear seen flags the
 * first time so a same-session reload can prove the greeting stays dismissed.
 */
export function forceWelcomeInit() {
  return () => {
    try {
      if (sessionStorage.getItem("hs.session.welcome.force") === "1") return;
      sessionStorage.setItem("hs.session.welcome.force", "1");
      sessionStorage.removeItem("hs.session.welcome.__skip");
      [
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
      ].forEach(function (id) {
        sessionStorage.removeItem("hs.session.welcome." + id);
      });
    } catch (e) {}
  };
}

/** Dismiss the session greeting if it is on screen (safe no-op otherwise). */
export async function dismissMascotWelcome(page) {
  const go = page.locator("#hs-mascot-welcome-go");
  if ((await go.count()) === 0) return;
  if (await go.isVisible().catch(() => false)) {
    await go.click();
  }
  await expect(page.locator("#hs-mascot-welcome")).toHaveCount(0);
}

/** Wait until boot splash + loading overlay are gone (or fully inert) so clicks reach the app. */
export async function waitForSplashGone(page, timeout = 5000) {
  await page.waitForFunction(() => {
    function inert(el) {
      if (!el) return true;
      if (el.hasAttribute("hidden") || el.classList.contains("is-hidden")) return true;
      if (el.getAttribute("data-hs-done") === "1" || el.classList.contains("is-done")) {
        const s = getComputedStyle(el);
        return s.pointerEvents === "none" || s.visibility === "hidden" || s.opacity === "0";
      }
      const s = getComputedStyle(el);
      return s.pointerEvents === "none" || s.visibility === "hidden" || s.opacity === "0" || s.display === "none";
    }
    return inert(document.getElementById("hs-mascot-splash")) &&
      inert(document.getElementById("hs-loading-overlay"));
  }, null, { timeout });
}

export function trackErrFailed(page, bucket) {
  page.on("requestfailed", (req) => {
    const err = req.failure();
    const text = (err && err.errorText) || "";
    if (text.includes("ERR_FAILED")) bucket.push(req.url() + " " + text);
  });
}

export async function assertNoHorizontalOverflow(page) {
  const box = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    box.scrollWidth,
    "scrollWidth " + box.scrollWidth + " <= clientWidth " + box.clientWidth + " at 412px"
  ).toBeLessThanOrEqual(box.clientWidth);
}

async function swInfo(page) {
  return page.evaluate(async () => {
    const regs = await navigator.serviceWorker.getRegistrations();
    return {
      href: location.href,
      controller: navigator.serviceWorker.controller && navigator.serviceWorker.controller.scriptURL,
      regs: regs.map(function (r) {
        return r.scope + " active=" + !!(r.active);
      }),
    };
  });
}

/** Wait until the standalone SW finishes background-caching assets.json. */
export async function waitForStandaloneAssetFill(page) {
  const result = await page.evaluate(async () => {
    const ctl = navigator.serviceWorker && navigator.serviceWorker.controller;
    if (!ctl) return { ok: false, reason: "no-controller" };
    return await new Promise(function (resolve) {
      const ch = new MessageChannel();
      const t = setTimeout(function () {
        resolve({ ok: false, reason: "timeout" });
      }, 120000);
      ch.port1.onmessage = function (ev) {
        const data = ev.data || {};
        if (data.type === "fill-progress") return;
        clearTimeout(t);
        resolve(data.ok != null ? data : { ok: false, reason: "empty" });
      };
      ctl.postMessage({ type: "ensure-apps" }, [ch.port2]);
    });
  });
  expect(result && result.ok, "standalone asset fill " + JSON.stringify(result)).toBe(true);
  return result;
}

export async function offlineReloadToddler(page, context, appId, failed) {
  await context.setOffline(false);
  const url = BASE + "apps/" + encodeURIComponent(appId) + "/?band=toddler";
  await page.goto(url, { waitUntil: "load" });
  await page.evaluate(async (id) => {
    const regs = await navigator.serviceWorker.getRegistrations();
    await Promise.all(
      regs
        .filter(function (r) {
          return r.scope.indexOf("/apps/" + id + "/") === -1;
        })
        .map(function (r) {
          return r.unregister();
        })
    );
  }, appId);
  const controlledByApp = (id) => {
    const c = navigator.serviceWorker && navigator.serviceWorker.controller;
    return !!(c && c.scriptURL.indexOf("/apps/" + id + "/") !== -1);
  };
  // clients.claim() attaches the worker without another navigation. Reloading
  // while install is still running drops that claim and leaves controller null.
  try {
    await page.waitForFunction(controlledByApp, appId, { timeout: 20000 });
  } catch (err) {
    await page.reload({ waitUntil: "load" });
    try {
      await page.waitForFunction(controlledByApp, appId, { timeout: 10000 });
    } catch (err2) {
      const info = await swInfo(page);
      throw new Error(appId + " sw not controlling " + JSON.stringify(info) + " " + err2);
    }
  }
  // Shell install is fast; PNG fill continues in the background. Wait for 100%
  // before cutting the network so offline reload matches a finished install.
  await waitForStandaloneAssetFill(page);
  failed.length = 0;
  await context.setOffline(true);
  let response = null;
  try {
    response = await page.reload({ waitUntil: "load" });
  } catch (err) {
    failed.push(appId + " " + String(err));
  }
  expect(response, appId + " offline reload").toBeTruthy();
  expect(failed, appId + " ERR_FAILED").toEqual([]);
  await assertNoHorizontalOverflow(page);
  await context.setOffline(false);
}

/** Click the kit Sound button and assert the app reports quiet. */
export async function clickKitMuteExpectQuiet(page) {
  const btn = page.locator("#hs-mute-btn");
  await expect(btn).toBeVisible();
  await page.evaluate(() => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.connect(g);
      g.connect(ctx.destination);
      window.__hsMuteProbe = ctx.__hsMuteGain || null;
    }
    if (window.HS && HS.setMuted) HS.setMuted(false);
  });
  await expect(page.locator("html")).toHaveAttribute("data-app-quiet", "0");
  await expect(btn).toHaveAttribute("aria-pressed", "false");
  const before = await page.evaluate(() => (window.HS && HS.speechSuppressed ? HS.speechSuppressed() : 0));
  await btn.click();
  await expect(btn).toHaveAttribute("aria-pressed", "true");
  await expect(btn).toHaveText("Sound off");
  await expect(page.locator("html")).toHaveAttribute("data-app-quiet", "1");
  const quiet = await page.evaluate((prev) => {
    const probe = window.__hsMuteProbe;
    if (window.speechSynthesis && window.SpeechSynthesisUtterance) {
      window.speechSynthesis.speak(new SpeechSynthesisUtterance("quiet check"));
    }
    if (window.HS && HS.speak) HS.speak("quiet check");
    return {
      muted: !!(window.HS && HS.muted && HS.muted()),
      storage: localStorage.getItem("hs.mute"),
      sink: probe ? probe.gain.value : null,
      suppressed: window.HS && HS.speechSuppressed ? HS.speechSuppressed() : prev,
      engineQuiet: window.HSAudio && "quiet" in window.HSAudio ? !!window.HSAudio.quiet : null,
    };
  }, before);
  expect(quiet.muted, "HS.muted()").toBe(true);
  expect(quiet.storage, "hs.mute").toBe("1");
  expect(quiet.sink, "WebAudio bus after kit mute").toBe(0);
  expect(quiet.suppressed, "speechSynthesis blocked while muted").toBeGreaterThan(before);
  if (quiet.engineQuiet !== null) expect(quiet.engineQuiet, "app engine reports quiet").toBe(true);
}
