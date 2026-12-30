import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(msg.text());
  });
}

async function openPlay(page, band) {
  await page.goto(BASE + "apps/drums/index.html?band=" + (band || "upper"), { waitUntil: "load" });
  await enterPlayIfNeeded(page);
}

async function perfectFinish(page, id, bpm) {
  return page.evaluate(({ id, bpm }) => {
    window.__drums.choose(id);
    window.__drums.notes().forEach((n) => {
      if (n.rest) return;
      n.judge = "Perfect";
      n.hand = n.stick || n.hand || "R";
      n.vel = n.dynamic || "mf";
      n.hitHand = n.hand;
      n.hitVel = n.vel;
      n.offsetMs = 0;
    });
    if (bpm) window.__drums.setBpm(bpm);
    return window.__drums.finishNow();
  }, { id, bpm });
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
  await seedOnboarded(page);
});

test.describe("drums past results history", () => {
  test("records multiple runs, reloads, shows focus and practice jump", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");

    const first = await perfectFinish(page, "four-steady", 80);
    expect(first.phase).toBe("done");

    await page.evaluate(() => {
      window.__drums.choose("grip-matched");
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        /* Miss sticking so weak area prefers sticking when required. */
        n.judge = "Perfect";
        n.hand = n.hand === "R" ? "L" : "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
        n.offsetMs = 0;
      });
      window.__drums.setBpm(60);
      window.__drums.finishNow();
    });

    await perfectFinish(page, "how-to-hands", 60);

    const stored = await page.evaluate(() => {
      const raw = JSON.parse(localStorage.getItem("hs.progress.drums") || "{}");
      const hist = window.DrumHistory.read(raw);
      return {
        recent: hist.recent.length,
        ids: hist.recent.map((r) => r.id),
        hasBest: !!hist.best["four-steady"],
        focus: window.DrumHistory.focus(hist)
      };
    });
    expect(stored.recent).toBeGreaterThanOrEqual(3);
    expect(stored.ids).toContain("four-steady");
    expect(stored.hasBest).toBe(true);
    expect(stored.focus).toBeTruthy();
    expect(stored.focus.run.id).toBeTruthy();

    const dump = await page.evaluate(() => localStorage.getItem("hs.progress.drums"));
    await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
    await enterPlayIfNeeded(page);
    await page.evaluate((raw) => {
      localStorage.setItem("hs.progress.drums", raw);
    }, dump);

    const afterReload = await page.evaluate(() => {
      const hist = window.__drums.history();
      return {
        recent: hist.recent.length,
        focus: window.__drums.historyFocus()
      };
    });
    expect(afterReload.recent).toBe(stored.recent);
    expect(afterReload.focus && afterReload.focus.run.id).toBe(stored.focus.run.id);

    await page.evaluate(() => window.__drums.openHistory());
    await expect(page.locator("#history")).toBeVisible();
    await expect(page.locator("#hist-focus")).toBeVisible();
    await expect(page.locator("#hist-focus")).toContainText(/What to work on|Timing|Sticking|Dynamics/i);
    await expect(page.locator("#hist-list .hist-row").first()).toBeVisible();
    await expect(page.locator("#hist-practice")).toBeVisible();

    const jumpId = await page.locator("#hist-practice").getAttribute("data-id");
    expect(jumpId).toBeTruthy();
    await page.locator("#hist-practice").click();
    await expect(page.locator("#app")).toHaveAttribute("data-screen", "play");
    const playingId = await page.evaluate(() => window.__drums.exerciseId());
    expect(playingId).toBe(jumpId);
    expect(errors).toEqual([]);
  });

  test("history sanitizes bad storage and stays bounded", async ({ page }) => {
    await openPlay(page, "upper");
    const clean = await page.evaluate(() => {
      const prog = {
        history: {
          recent: [
            { id: "../evil", title: "x", composite: 999, at: "nope" },
            { id: "four-steady", title: "Four Steady", bpm: 80, composite: 70, stars: 2, at: "2026-01-01T12:00:00.000Z", day: "2026-01-01", timing: { hit: 7, need: 8, rate: 0.8, stars: 2 }, weak: "timing" }
          ],
          best: { "four-steady": { id: "four-steady", title: "Four Steady", bpm: 80, composite: 90, stars: 3, at: "2026-01-02T12:00:00.000Z", day: "2026-01-02", timing: { hit: 8, need: 8, rate: 1, stars: 3 }, weak: "" } }
        }
      };
      window.DrumHistory.sanitizeProg(prog);
      return prog.history;
    });
    expect(clean.recent.length).toBe(1);
    expect(clean.recent[0].id).toBe("four-steady");
    expect(clean.recent[0].composite).toBe(70);
    expect(clean.best["four-steady"].composite).toBe(90);
  });

  test("hamburger has no Past results; journey History still opens", async ({ page }) => {
    await openPlay(page, "upper");
    await perfectFinish(page, "four-steady", 80);
    await page.locator("#menu").click();
    await expect(page.locator("#menu-drawer")).toBeVisible();
    await expect(page.locator("#history-menu")).toHaveCount(0);
    const menuLabels = await page.locator("#menu-drawer > button").allTextContents();
    expect(menuLabels.join("\n")).not.toMatch(/Past results|Previous results/i);
    await page.locator("#menu-drawer .menu-head button").click();
    await expect(page.locator("#menu-drawer")).toBeHidden();

    await page.evaluate(() => window.__drums.openJourney());
    await expect(page.locator("#journey-history")).toBeVisible();
    await page.locator("#journey-history").click();
    await expect(page.locator("#history")).toBeVisible();
  });

  test("Previous results hidden at 0 attempts, visible and opens lesson detail after >=1", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");

    await page.evaluate(() => window.__drums.choose("four-steady"));
    await expect(page.locator("#app")).toHaveAttribute("data-screen", "play");
    await expect(page.locator("#lesson-history")).toHaveCount(0);

    await perfectFinish(page, "four-steady", 80);
    await page.evaluate(() => window.__drums.choose("four-steady"));
    await expect(page.locator("#app")).toHaveAttribute("data-phase", "ready");
    await expect(page.locator("#lesson-history")).toBeVisible();
    await expect(page.locator("#lesson-history")).toContainText(/Previous results/i);

    await page.locator("#lesson-history").click();
    await expect(page.locator("#history")).toBeVisible();
    await expect(page.locator("#history")).toHaveAttribute("data-lesson", "four-steady");
    await expect(page.locator("#history h1")).toContainText(/Previous results/i);
    await expect(page.locator("#hist-focus")).toBeVisible();
    await expect(page.locator("#hist-focus")).toContainText(/What to work on/i);
    await expect(page.locator("#hist-list .hist-row").first()).toBeVisible();
    const ids = await page.locator("#hist-list .hist-btn").evaluateAll((nodes) =>
      nodes.map((n) => n.getAttribute("data-id"))
    );
    expect(ids.length).toBeGreaterThan(0);
    expect(ids.every((id) => id === "four-steady")).toBe(true);
    expect(errors).toEqual([]);
  });
});
