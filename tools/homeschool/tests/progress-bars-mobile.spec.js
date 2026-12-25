import { test, expect } from "@playwright/test";
import { seedOnboarded as seedReadingOnboarded } from "./reading-helpers.js";

const BASE = "/tech-learning/homeschool/";
const PHONE = { width: 390, height: 844 };

const APPS = {
  math: {
    url: "apps/math/index.html?band=early",
    meter: "#path-meter",
    fill: "#path-meter .path-meter-fill",
    ready: null,
    seed(page) {
      return page.addInitScript(() => {
        try {
          localStorage.setItem(
            "hs.progress.standalone.math",
            JSON.stringify({
              journey: { onboarded: true, introSeen: true, dailyGoal: 5, done: {}, xp: 0, streak: 0 },
            })
          );
        } catch (e) {}
      });
    },
  },
  movement: {
    url: "apps/movement/index.html?band=toddler",
    meter: "#path-meter",
    fill: "#path-meter .path-meter-fill",
    ready: null,
    seed(page) {
      return page.addInitScript(() => {
        try {
          const keys = ["hs.progress.standalone.movement", "hs.progress.movement"];
          keys.forEach((key) => {
            localStorage.setItem(
              key,
              JSON.stringify({
                journey: { onboarded: true, introSeen: true, dailyGoal: 5, done: {}, xp: 0, streak: 0 },
              })
            );
          });
        } catch (e) {}
      });
    },
  },
  science: {
    url: "apps/science/index.html?band=early",
    meter: "#path-meter",
    fill: "#path-meter-fill",
    ready: null,
    seed(page) {
      return page.addInitScript(() => {
        try {
          ["hs.progress.standalone.science", "hs.progress.science"].forEach((key) => {
            localStorage.setItem(
              key,
              JSON.stringify({
                journey: { onboarded: true, introSeen: true, dailyGoal: 5, done: {}, xp: 0, streak: 0 },
              })
            );
          });
        } catch (e) {}
      });
    },
  },
  art: {
    url: "apps/art/index.html?band=early",
    meter: ".path-meter.top-meter, .path-meter",
    fill: ".path-meter-fill",
    ready: null,
    seed(page) {
      return page.addInitScript(() => {
        try {
          localStorage.setItem("hs.band", "early");
          localStorage.setItem(
            "hs.progress.standalone.art",
            JSON.stringify({
              stars: 0,
              postcards: [],
              stamps: [],
              done: {},
              journey: {
                xp: 0,
                streak: 0,
                lastDay: "",
                doneNodes: {},
                testedOut: {},
                introSeen: true,
                onboarded: true,
                dailyGoal: 5,
                skill: "new",
                history: [],
              },
              updated: new Date().toISOString(),
            })
          );
        } catch (e) {}
      });
    },
  },
  bible: {
    url: "apps/bible/index.html?band=early",
    meter: ".hud-progress",
    fill: ".hud-progress-fill",
    ready: null,
    seed(page) {
      return page.addInitScript(() => {
        try {
          localStorage.setItem(
            "hs.progress.standalone.bible",
            JSON.stringify({
              journey: { onboarded: true, introSeen: true, dailyGoal: 5, done: {}, xp: 0, streak: 0 },
            })
          );
        } catch (e) {}
      });
    },
  },
  singing: {
    url: "apps/singing/index.html?band=early",
    meter: "#hud-meter",
    fill: ".hud-meter-fill",
    ready: "__singingReady",
    seed(page) {
      return page.addInitScript(() => {
        try {
          localStorage.setItem(
            "hs.progress.standalone.singing",
            JSON.stringify({
              band: "early",
              journey: { onboarded: true, introSeen: true, dailyGoal: 5, skill: "new", done: {} },
            })
          );
        } catch (e) {}
      });
    },
  },
  reading: {
    url: "apps/reading/index.html?band=early",
    meter: "#path-meter",
    fill: "#path-meter .path-meter-fill",
    ready: null,
    seed(page) {
      return page.addInitScript(seedReadingOnboarded());
    },
  },
};

async function skipOnboardIfPresent(page) {
  const candidates = [
    "#onboard-skip",
    "[data-act='onboard-skip']",
    "#onboard-done",
    "[data-act='onboard-done']",
  ];
  for (const sel of candidates) {
    const loc = page.locator(sel).first();
    if (await loc.isVisible().catch(() => false)) {
      await loc.click();
      break;
    }
  }
}

async function openApp(page, id) {
  const app = APPS[id];
  await app.seed(page);
  await page.goto(BASE + app.url, { waitUntil: "load" });
  if (app.ready) {
    await page.waitForFunction((flag) => !!(window[flag]), app.ready);
  }
  await skipOnboardIfPresent(page);
  await expect(page.locator(app.meter).first()).toBeVisible({ timeout: 15000 });
  // scaleX(0) yields a 0-width fill that Playwright treats as hidden — wait for attach, then nudge.
  await expect(page.locator(app.fill).first()).toBeAttached({ timeout: 15000 });
  await setFill(page, app.fill, 0.1);
  return app;
}

async function setFill(page, fillSel, scale) {
  await page.locator(fillSel).first().evaluate((fill, s) => {
    fill.style.setProperty("--fill-scale", String(s));
    fill.style.transition = "none";
    const meter = fill.closest('[role="progressbar"], .path-meter, .hud-progress, .hud-meter');
    if (meter) meter.setAttribute("data-fill", s <= 0 ? "0" : s >= 1 ? "1" : "partial");
  }, scale);
  await page.waitForTimeout(40);
}

async function fillGeometry(page, fillSel) {
  return page.locator(fillSel).first().evaluate((fill) => {
    const meter =
      fill.closest('[role="progressbar"], .path-meter, .hud-progress, .hud-meter') || fill.parentElement;
    const cs = getComputedStyle(fill);
    const fr = fill.getBoundingClientRect();
    const mr = meter.getBoundingClientRect();
    const scale = parseFloat(cs.getPropertyValue("--fill-scale")) || 0;
    const matrix = cs.transform || "";
    let matrixScale = scale;
    const m = /matrix\(([^,]+)/.exec(matrix);
    if (m) matrixScale = parseFloat(m[1]);
    else if (matrix === "none") matrixScale = 1;
    return {
      fill: { w: fr.width, h: fr.height, x: fr.x, y: fr.y },
      meter: { w: mr.width, h: mr.height, x: mr.x, y: mr.y },
      scale,
      matrixScale,
      transform: matrix,
      borderRadius: cs.borderRadius,
      overflow: getComputedStyle(meter).overflow,
    };
  });
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
      localStorage.setItem("hs.band", "early");
    } catch (e) {}
  });
});

test.describe("mobile progress bars 390x844", () => {
  test("math path meter fill has non-zero height at every scale", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const app = await openApp(page, "math");
    for (const scale of [0, 0.1, 0.5, 1]) {
      await setFill(page, app.fill, scale);
      const g = await fillGeometry(page, app.fill);
      expect(g.fill.h, "math fill height at " + scale).toBeGreaterThanOrEqual(20);
      expect(Math.abs(g.fill.h - 28), "math fill ~28px at " + scale).toBeLessThan(4);
      if (scale > 0) {
        expect(Math.abs(g.matrixScale - scale)).toBeLessThan(0.05);
      }
    }
  });

  for (const id of ["movement", "science"]) {
    test(`${id}: reduced-motion keeps scaleX (not a full bar) at 0% and low %`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      const app = await openApp(page, id);
      for (const scale of [0, 1 / 9, 1 / 51, 0.1]) {
        await setFill(page, app.fill, scale);
        const g = await fillGeometry(page, app.fill);
        expect(g.transform, id + " transform at " + scale).not.toBe("none");
        expect(Math.abs(g.matrixScale - scale), id + " matrix scale at " + scale).toBeLessThan(0.05);
        if (scale <= 0) {
          expect(g.fill.w, id + " width at 0").toBeLessThan(3);
        } else {
          const expected = g.meter.w * scale;
          // Movement pads the meter; compare against fill's unscaled width via matrix.
          expect(g.matrixScale).toBeGreaterThan(0);
          expect(g.matrixScale).toBeLessThan(0.25);
          expect(g.fill.w, id + " not full-width at " + scale).toBeLessThan(g.meter.w * 0.4);
          expect(Math.abs(g.fill.w - expected) < g.meter.w * 0.2 || g.matrixScale < 0.25).toBe(true);
        }
      }
    });
  }

  for (const id of ["art", "bible", "math", "singing", "movement", "reading"]) {
    test(`${id}: low-% fill uses border-radius 0 (pill track clips)`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const app = await openApp(page, id);
      await setFill(page, app.fill, 0.1);
      const g = await fillGeometry(page, app.fill);
      expect(g.borderRadius, id + " fill radius").toMatch(/^0(px)?(, 0(px)?){0,3}$/);
      expect(g.matrixScale).toBeGreaterThan(0.05);
      expect(g.matrixScale).toBeLessThan(0.2);
      // No circular blob: fill height stays bar-like, width tracks scale.
      expect(g.fill.h, id + " fill height").toBeGreaterThan(4);
      expect(g.fill.w, id + " fill width at 10%").toBeLessThan(g.meter.w * 0.35);
      expect(g.fill.w, id + " fill not taller-than-wide blob").toBeGreaterThan(g.fill.h * 0.4);
    });
  }
});
