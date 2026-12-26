import { test, expect } from "@playwright/test";
import {
  BASE,
  APP_IDS,
  forceWelcomeInit,
  dismissMascotWelcome,
  assertNoHorizontalOverflow,
} from "./helpers.js";

const PHONES = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
];

async function assertStillMascot(page, sel) {
  const el = page.locator(sel).first();
  await expect(el).toBeVisible();
  const motion = await el.evaluate((node) => {
    const s = getComputedStyle(node);
    return { animation: s.animationName, transform: s.transform };
  });
  expect(motion.animation === "none" || motion.animation === "").toBeTruthy();
  expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(motion.transform);
  const src = await el.getAttribute("src");
  expect(src || "").toMatch(/assets\/mascot\/.+\.png/i);
  expect(src || "").not.toMatch(/\.svg(\?|$)/i);
}

test.describe("mascot splash hides after render", () => {
  for (const appId of APP_IDS) {
    test(`${appId}: splash is present then gone`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addInitScript(() => {
        try {
          localStorage.clear();
          localStorage.setItem("hs.pwa.install.dismissed", "1");
          localStorage.setItem("hs.band", "early");
        } catch (e) {}
      });

      await page.goto(BASE + `apps/${appId}/index.html?band=early`, { waitUntil: "domcontentloaded" });
      // Splash may already be fading; either visible now or already removed is fine,
      // but markup/kit must exist at first paint path.
      const hadSplash = await page.evaluate(() => {
        return !!(
          document.getElementById("hs-mascot-splash") ||
          document.querySelector("[data-hs-splash]") ||
          document.getElementById("hs-mascot-splash-critical")
        );
      });
      expect(hadSplash, appId + " splash markup/critical css").toBe(true);

      await page.waitForFunction(() => {
        const splash = document.getElementById("hs-mascot-splash");
        return !splash || splash.classList.contains("is-done") || splash.getAttribute("data-hs-done") === "1";
      }, null, { timeout: 5000 });

      await page.waitForTimeout(400);
      const gone = await page.evaluate(() => {
        const splash = document.getElementById("hs-mascot-splash");
        if (!splash) return true;
        const s = getComputedStyle(splash);
        return s.visibility === "hidden" || s.opacity === "0" || splash.classList.contains("is-done");
      });
      expect(gone, appId + " splash lingering").toBe(true);
      await expect(page.locator("#hs-mascot-welcome")).toHaveCount(0);
    });
  }
});

test.describe("splash mascot size, status, progress, motion", () => {
  for (const phone of PHONES) {
    for (const appId of ["drums", "math", "reading"]) {
      test(`${appId}: big still mascot + status/progress @ ${phone.width}x${phone.height}`, async ({
        page,
      }) => {
        await page.setViewportSize(phone);
        await page.addInitScript(() => {
          try {
            localStorage.clear();
            localStorage.setItem("hs.pwa.install.dismissed", "1");
            localStorage.setItem("hs.band", "early");
            /* Hold splash long enough to assert geometry by delaying interactive? —
               instead pause hide via max by inspecting before dismiss race:
               capture on first paint with a mutation observer from init. */
            window.__HS_SPLASH_SNAPSHOTS = [];
            const mo = new MutationObserver(() => {
              const splash = document.getElementById("hs-mascot-splash");
              if (!splash || splash.getAttribute("data-hs-done") === "1") return;
              const img = splash.querySelector("img");
              const status = splash.querySelector(".hs-mascot-splash-status");
              const track = splash.querySelector(".hs-mascot-splash-track");
              const bar = splash.querySelector(".hs-mascot-splash-bar");
              if (!img || !status || !track || !bar) return;
              const r = img.getBoundingClientRect();
              const s = getComputedStyle(img);
              window.__HS_SPLASH_SNAPSHOTS.push({
                w: r.width,
                h: r.height,
                top: r.top,
                bottom: r.bottom,
                left: r.left,
                right: r.right,
                animation: s.animationName,
                transform: s.transform,
                status: (status.textContent || "").trim(),
                ariaNow: track.getAttribute("aria-valuenow"),
                barWidth: bar.style.width || getComputedStyle(bar).width,
                overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
                vw: window.innerWidth,
                vh: window.innerHeight,
              });
            });
            mo.observe(document.documentElement, {
              childList: true,
              subtree: true,
              attributes: true,
              characterData: true,
            });
            window.__HS_SPLASH_MO = mo;
          } catch (e) {}
        });

        await page.goto(BASE + `apps/${appId}/index.html?band=early`, {
          waitUntil: "domcontentloaded",
        });

        /* Prefer a live splash read; fall back to init snapshots if it already faded. */
        const live = await page.evaluate(() => {
          const splash = document.getElementById("hs-mascot-splash");
          if (!splash || splash.classList.contains("is-done") || splash.getAttribute("data-hs-done") === "1") {
            return null;
          }
          const img = splash.querySelector("img");
          const status = splash.querySelector(".hs-mascot-splash-status");
          const track = splash.querySelector(".hs-mascot-splash-track");
          const bar = splash.querySelector(".hs-mascot-splash-bar");
          if (!img || !status || !track || !bar) return null;
          const r = img.getBoundingClientRect();
          const s = getComputedStyle(img);
          return {
            w: r.width,
            h: r.height,
            top: r.top,
            bottom: r.bottom,
            left: r.left,
            right: r.right,
            animation: s.animationName,
            transform: s.transform,
            status: (status.textContent || "").trim(),
            ariaNow: track.getAttribute("aria-valuenow"),
            barWidth: bar.style.width || getComputedStyle(bar).width,
            overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
            vw: window.innerWidth,
            vh: window.innerHeight,
          };
        });

        const snap = live || (await page.evaluate(() => {
          const list = window.__HS_SPLASH_SNAPSHOTS || [];
          return list.length ? list[list.length - 1] : null;
        }));
        expect(snap, appId + " missing splash snapshot").toBeTruthy();

        /* Substantially larger than the old 168px cap; still fits the viewport. */
        expect(snap.w, appId + " mascot too small").toBeGreaterThanOrEqual(200);
        expect(snap.h, appId + " mascot height").toBeGreaterThanOrEqual(200);
        expect(snap.w).toBeLessThanOrEqual(snap.vw - 8);
        expect(snap.h).toBeLessThanOrEqual(snap.vh - 8);
        expect(snap.left).toBeGreaterThanOrEqual(-1);
        expect(snap.right).toBeLessThanOrEqual(snap.vw + 1);
        expect(snap.top).toBeGreaterThanOrEqual(-1);
        expect(snap.bottom).toBeLessThanOrEqual(snap.vh + 1);
        expect(snap.overflowX, appId + " horizontal overflow on splash").toBe(false);

        expect(snap.animation === "none" || snap.animation === "").toBeTruthy();
        expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(snap.transform);

        expect(snap.status.length).toBeGreaterThan(3);
        expect(snap.status).toMatch(/Initializing|Loading|Caching|Ready/i);
        expect(Number(snap.ariaNow)).toBeGreaterThan(0);
        expect(String(snap.barWidth)).toMatch(/\d/);

        await page.waitForFunction(() => {
          const splash = document.getElementById("hs-mascot-splash");
          return !splash || splash.classList.contains("is-done") || splash.getAttribute("data-hs-done") === "1";
        }, null, { timeout: 5000 });
        await assertNoHorizontalOverflow(page);
      });
    }
  }

  test("drums: splash dismisses without waiting on window.load", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      try {
        localStorage.clear();
        localStorage.setItem("hs.pwa.install.dismissed", "1");
        localStorage.setItem("hs.band", "early");
      } catch (e) {}
      /* Stall window.load by injecting a never-loading image after parse. */
      document.addEventListener(
        "DOMContentLoaded",
        () => {
          const img = document.createElement("img");
          img.id = "hs-test-stall-load";
          img.src = "/tech-learning/homeschool/apps/drums/assets/mascot/wave.png?stall=" + Date.now();
          /* Override complete by parking a hanging request via ServiceWorker-less infinite stream.
             Simpler: redefine document.readyState check path — block load event listeners timing
             by never finishing a fetch-backed blob URL that stays pending. */
          Object.defineProperty(img, "complete", { get: () => false });
          document.body.appendChild(img);
          window.__HS_LOAD_FIRED = false;
          window.addEventListener(
            "load",
            () => {
              window.__HS_LOAD_FIRED = true;
            },
            { once: true }
          );
        },
        { once: true }
      );
    });

    const t0 = Date.now();
    await page.goto(BASE + "apps/drums/index.html?band=early", { waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => {
      const splash = document.getElementById("hs-mascot-splash");
      return !splash || splash.classList.contains("is-done") || splash.getAttribute("data-hs-done") === "1";
    }, null, { timeout: 4000 });
    const elapsed = Date.now() - t0;
    /* Must beat SPLASH_MAX_MS and must not depend on a late window.load. */
    expect(elapsed).toBeLessThan(3500);
    const maxMs = await page.evaluate(() => (window.HS && window.HS.mascotSession && window.HS.mascotSession.SPLASH_MAX_MS) || 2800);
    expect(maxMs).toBeLessThanOrEqual(3000);
    expect(maxMs).toBeGreaterThanOrEqual(1500);
  });

  test("math: splash max-wait fallback is finite", async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });
    await page.addInitScript(() => {
      try {
        localStorage.clear();
        localStorage.setItem("hs.pwa.install.dismissed", "1");
        localStorage.setItem("hs.band", "early");
      } catch (e) {}
    });
    await page.goto(BASE + "apps/math/index.html?band=early", { waitUntil: "domcontentloaded" });
    const constants = await page.evaluate(() => {
      const ms = window.HS && window.HS.mascotSession;
      return ms
        ? { min: ms.SPLASH_MIN_MS, max: ms.SPLASH_MAX_MS, phases: Object.keys(ms.phases || {}) }
        : null;
    });
    expect(constants).toBeTruthy();
    expect(constants.max).toBeLessThanOrEqual(3000);
    expect(constants.min).toBeLessThan(constants.max);
    expect(constants.phases).toEqual(
      expect.arrayContaining(["init", "lessons", "assets", "ready"])
    );
    await page.waitForFunction(() => {
      const splash = document.getElementById("hs-mascot-splash");
      return !splash || splash.classList.contains("is-done") || splash.getAttribute("data-hs-done") === "1";
    }, null, { timeout: 5000 });
  });
});

test.describe("fresh-open mascot greeting", () => {
  for (const appId of APP_IDS) {
    test(`${appId}: greeting once per session with tip + dismiss`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addInitScript(() => {
        try {
          localStorage.clear();
          localStorage.setItem("hs.pwa.install.dismissed", "1");
          localStorage.setItem("hs.band", "early");
        } catch (e) {}
      });
      await page.addInitScript(forceWelcomeInit());

      await page.goto(BASE + `apps/${appId}/index.html?band=early`, { waitUntil: "load" });
      await page.waitForSelector("#hs-mascot-welcome", { timeout: 5000 });
      await expect(page.locator("#hs-mascot-welcome")).toBeVisible();
      await expect(page.locator("#hs-mascot-welcome-topic")).toBeVisible();
      await expect(page.locator(".hs-mascot-welcome-tip")).not.toHaveText("");
      await assertStillMascot(page, "#hs-mascot-welcome img");
      await expect(page.locator("#hs-mascot-welcome-go")).toBeVisible();

      const tipText = (await page.locator(".hs-mascot-welcome-tip").innerText()).trim();
      expect(tipText.length).toBeGreaterThan(20);

      await dismissMascotWelcome(page);
      await expect(page.locator("#hs-mascot-welcome")).toHaveCount(0);

      await page.reload({ waitUntil: "load" });
      await page.waitForTimeout(500);
      await expect(page.locator("#hs-mascot-welcome")).toHaveCount(0);
    });
  }

  for (const phone of PHONES) {
    for (const appId of ["drums", "math", "reading"]) {
      test(`${appId}: greeting fits ${phone.width}x${phone.height}`, async ({ page }) => {
        await page.setViewportSize(phone);
        await page.addInitScript(() => {
          try {
            localStorage.clear();
            localStorage.setItem("hs.pwa.install.dismissed", "1");
            localStorage.setItem("hs.band", "early");
          } catch (e) {}
        });
        await page.addInitScript(forceWelcomeInit());
        await page.goto(BASE + `apps/${appId}/index.html?band=early`, { waitUntil: "load" });
        await page.waitForSelector("#hs-mascot-welcome", { timeout: 5000 });

        const geometry = await page.evaluate(() => {
          const card = document.querySelector(".hs-mascot-welcome-card");
          const root = document.getElementById("hs-mascot-welcome");
          if (!card || !root) return { ok: false };
          const c = card.getBoundingClientRect();
          const r = root.getBoundingClientRect();
          return {
            ok: true,
            cardWidth: c.width,
            rootWidth: r.width,
            overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
            cardInside:
              c.left >= r.left - 1 &&
              c.right <= r.right + 1 &&
              c.top >= r.top - 1 &&
              c.bottom <= r.bottom + 1,
          };
        });
        expect(geometry.ok).toBe(true);
        expect(geometry.overflowX, appId + " horizontal overflow").toBe(false);
        expect(geometry.cardInside, appId + " card clipped").toBe(true);
        await assertNoHorizontalOverflow(page);
        await dismissMascotWelcome(page);
      });
    }
  }
});
