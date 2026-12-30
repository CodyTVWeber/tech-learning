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

test.describe("drums hear example and two-pass mastery", () => {
  test("Hear example is a quiet footer-corner control, not above the staff or beside Start", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    await page.evaluate(() => window.__drums.choose("four-steady"));
    await expect(page.locator("#start")).toBeVisible();
    await expect(page.locator("#start")).toHaveText(/Start|Again|Stop/);

    const hear = page.locator("#hear-example");
    await expect(hear).toBeVisible();
    await expect(hear).toHaveText(/Hear example/);
    await expect(hear).toHaveClass(/hear-example-quiet/);
    await expect(page.locator("#sheet-foot #hear-example")).toHaveCount(1);
    await expect(page.locator("#preview-label")).toBeVisible();

    const placement = await page.evaluate(() => {
      const btn = document.getElementById("hear-example");
      const start = document.getElementById("start");
      const chrome = document.querySelector(".play-chrome");
      const foot = document.getElementById("sheet-foot");
      const blurb = document.querySelector(".staff-pane .blurb");
      const staffHost = document.getElementById("staff-host");
      const drawer = document.getElementById("menu-drawer");
      const startParent = start && start.parentElement;
      const besideStart = !!(startParent && startParent.contains(btn) && chrome && chrome.contains(btn));
      const br = btn.getBoundingClientRect();
      const staffTop = staffHost ? staffHost.getBoundingClientRect().top : 0;
      const blurbBottom = blurb ? blurb.getBoundingClientRect().bottom : 0;
      return {
        besideStart,
        inChrome: !!(chrome && chrome.contains(btn)),
        inMenu: !!(drawer && drawer.contains(btn)),
        menuExampleFold: !!document.getElementById("menu-example"),
        inSheetFoot: !!(foot && foot.contains(btn)),
        quiet: btn && btn.classList.contains("hear-example-quiet"),
        /* No dedicated band above the staff: button sits below the staff area. */
        belowStaff: br.top >= staffTop - 2,
        /* Staff starts tightly under the tip — no Hear-example row between. */
        gapTipToStaff: Math.round(staffTop - blurbBottom)
      };
    });
    expect(placement.besideStart).toBe(false);
    expect(placement.inChrome).toBe(false);
    expect(placement.inMenu).toBe(false);
    expect(placement.menuExampleFold).toBe(false);
    expect(placement.inSheetFoot).toBe(true);
    expect(placement.quiet).toBe(true);
    expect(placement.belowStaff).toBe(true);
    expect(placement.gapTipToStaff).toBeLessThan(80);

    await page.locator("#menu").click();
    await expect(page.locator("#menu-drawer")).toBeVisible();
    await expect(page.locator("#menu-drawer #hear-example")).toHaveCount(0);
    await expect(page.locator("#menu-example")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("Hear example plays demo and hard-stops on Stop", async ({ page }) => {
    await openPlay(page, "upper");
    await page.evaluate(() => window.__drums.choose("four-steady"));
    await page.locator("#hear-example").click();
    await expect(page.locator("#app")).toHaveAttribute("data-phase", "demo");
    await expect(page.locator("#start")).toHaveText("Stop");
    await expect(page.locator("#pass-note")).toContainText(/2 passes needed|Heard example/);
    await expect(page.locator("#hear-example")).toHaveText(/Stop example/);

    const busy = await page.evaluate(() => window.__drums.audioBusy());
    expect(busy).toBe(true);

    await page.locator("#start").click();
    await expect(page.locator("#app")).toHaveAttribute("data-phase", "ready");
    const after = await page.evaluate(() => ({
      phase: window.__drums.phase(),
      busy: window.__drums.audioBusy(),
      status: window.__drums.passStatus()
    }));
    expect(after.phase).toBe("ready");
    expect(after.busy).toBe(false);
    expect(after.status && after.status.need).toBe(2);
  });

  test("normal lesson still locks on one pass without hearing example", async ({ page }) => {
    await openPlay(page, "upper");
    const done = await perfectFinish(page, "four-steady", 80);
    expect(done.report.deferred).toBeFalsy();
    const tier = await page.evaluate(() => {
      const j = window.DrumJourney.read(JSON.parse(localStorage.getItem("hs.progress.drums")));
      return j.tiers["four-steady"];
    });
    expect(tier).toMatch(/silver|gold/);
  });

  test("after Hear example, first pass is 1 of 2 and reloads; second pass locks", async ({ page }) => {
    await openPlay(page, "upper");
    await page.evaluate(async () => {
      window.__drums.choose("four-steady");
      await window.__drums.hearExample();
    });
    await expect.poll(async () => page.evaluate(() => window.__drums.phase())).toBe("demo");
    await expect.poll(async () => page.evaluate(() => {
      const raw = localStorage.getItem("hs.progress.drums")
        || localStorage.getItem("hs.progress.standalone.drums")
        || "{}";
      const prog = JSON.parse(raw);
      const j = prog.journey || {};
      return !!(j.exampleHeard && j.exampleHeard["four-steady"]);
    })).toBe(true);
    await page.evaluate(() => {
      window.__drums.silenceResults();
      if (window.__drums.phase() === "demo") document.getElementById("start").click();
    });
    await expect(page.locator("#app")).toHaveAttribute("data-phase", "ready");

    const first = await perfectFinish(page, "four-steady", 80);
    expect(first.report.deferred).toBe(true);
    expect(first.report.passProgress.have).toBe(1);
    expect(first.report.passProgress.need).toBe(2);
    await expect(page.locator("#pass-progress")).toContainText(/1 of 2/);
    await expect(page.locator("#again")).toContainText(/lock it in/);
    await expect(page.locator("#next")).toHaveClass(/btn-secondary/);

    const mid = await page.evaluate(() => {
      const j = window.DrumJourney.read(JSON.parse(localStorage.getItem("hs.progress.drums")));
      return {
        tier: j.tiers["four-steady"] || "",
        count: j.passCount["four-steady"],
        need: j.passNeed["four-steady"],
        heard: !!j.exampleHeard["four-steady"]
      };
    });
    expect(mid.tier).toBe("");
    expect(mid.count).toBe(1);
    expect(mid.need).toBe(2);
    expect(mid.heard).toBe(true);

    const dump = await page.evaluate(() => localStorage.getItem("hs.progress.drums"));
    await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
    await enterPlayIfNeeded(page);
    await page.evaluate((raw) => localStorage.setItem("hs.progress.drums", raw), dump);

    const restored = await page.evaluate(() => {
      window.__drums.choose("four-steady");
      return window.__drums.passStatus();
    });
    expect(restored.have).toBe(1);
    expect(restored.need).toBe(2);
    await expect(page.locator("#pass-note")).toContainText(/1 of 2/);

    const second = await perfectFinish(page, "four-steady", 80);
    expect(second.report.deferred).toBeFalsy();
    const locked = await page.evaluate(() => {
      const j = window.DrumJourney.read(JSON.parse(localStorage.getItem("hs.progress.drums")));
      return {
        tier: j.tiers["four-steady"],
        count: j.passCount["four-steady"],
        need: j.passNeed["four-steady"]
      };
    });
    expect(locked.tier).toMatch(/silver|gold/);
    expect(locked.count == null || locked.count === undefined).toBe(true);
    expect(locked.need == null || locked.need === undefined).toBe(true);
  });
});
