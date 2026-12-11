import { test, expect } from "@playwright/test";

const BASE = "/tech-learning/homeschool/";

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(msg.text());
  });
}

async function noHorizontalOverflow(page) {
  const box = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return {
      root: root.scrollWidth <= root.clientWidth + 1,
      body: body.scrollWidth <= body.clientWidth + 1,
      sw: root.scrollWidth,
      cw: root.clientWidth,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBe(true);
  expect(box.body).toBe(true);
}

async function tapPad(page) {
  return page.evaluate(() => {
    const pad = document.getElementById("pad");
    const rect = pad.getBoundingClientRect();
    pad.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 4,
      pointerType: "touch",
      isPrimary: true,
      clientX: rect.left + rect.width / 2,
      clientY: rect.top + rect.height / 2,
      buttons: 1,
    }));
    return window.__drums.soundCount();
  });
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
  });
});

test("drums chart shows more than one measure above a low pad on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await expect(page.locator("#staff .measure")).toHaveCount(2);
  const pad = await page.locator("#pad").boundingBox();
  const staff = await page.locator("#staff").boundingBox();
  expect(pad).toBeTruthy();
  expect(staff).toBeTruthy();
  expect(staff.y).toBeLessThan(pad.y);
  expect(pad.y).toBeGreaterThan(844 * 0.45);
  expect(pad.y + pad.height).toBeLessThanOrEqual(845);
  expect(staff.height).toBeGreaterThan(120);
  await noHorizontalOverflow(page);
});

test("drums page loads, judges a pad tap, and stays within the screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);

  await page.goto(BASE + "apps/drums/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Choose a band");
  await expect(page.locator(".untested-banner")).toBeVisible();
  await noHorizontalOverflow(page);

  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await expect(page.locator(".untested-banner")).toHaveText(/Untested, awaiting parent test/);
  await expect(page.locator("#pad")).toBeVisible();
  await expect(page.locator("#staff")).toBeVisible();
  await expect(page.locator("h1")).toContainText("Four Steady");
  await noHorizontalOverflow(page);

  await page.locator("#patterns").click();
  await expect(page.locator("h1")).toContainText("Set list");
  await noHorizontalOverflow(page);
  await page.locator('[data-act="lineup"]').click();
  await expect(page.locator("h1")).toContainText("Line up taps");
  await noHorizontalOverflow(page);
  await page.locator("#back").click();

  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  const judged = await page.evaluate(() => new Promise((resolve, reject) => {
    const started = performance.now();
    function step() {
      const api = window.__drums;
      const now = api.audioNow();
      const note = api.openNoteNear(now);
      if (note) {
        const pad = document.getElementById("pad");
        const rect = pad.getBoundingClientRect();
        pad.dispatchEvent(new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          pointerId: 9,
          pointerType: "touch",
          isPrimary: true,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + 40,
          buttons: 1,
        }));
        resolve(api.lastJudge());
        return;
      }
      if (performance.now() - started > 12000) reject(new Error("no note window opened"));
      else requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }));
  expect(judged).toMatch(/Perfect|Good/);
  await expect(page.locator(".marker").filter({ hasText: /Perfect|Good/ }).first()).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums offline reload with ?band=toddler still accepts a tap", async ({ page, context }) => {
  const errors = [];
  const failed = [];
  onErrors(page, errors);
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (/favicon\.ico/.test(url)) return;
    const err = req.failure();
    failed.push(((err && err.errorText) || "failed") + " " + url);
  });

  await page.goto(BASE + "apps/drums/index.html?band=toddler", { waitUntil: "load" });
  await expect(page.locator("#pad")).toBeVisible();
  await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  await context.setOffline(true);
  let navError = "";
  try {
    await page.reload({ waitUntil: "load" });
  } catch (e) {
    navError = String(e);
  }
  expect(navError, "offline reload of ?band=toddler").not.toMatch(/ERR_FAILED|net::/);
  await expect(page.locator("#pad")).toBeVisible();
  await expect(page.locator("h1")).toContainText("Four Steady");
  const sounds = await tapPad(page);
  expect(sounds).toBeGreaterThan(0);
  await noHorizontalOverflow(page);
  expect(failed.filter((text) => /ERR_FAILED/.test(text))).toEqual([]);
  expect(errors).toEqual([]);
});

test("runner hides the app bar, fits the pad, and kit mute silences the snare", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "Joey/play.html?app=drums&band=upper", { waitUntil: "load" });
  await expect(page.locator("#pad")).toBeVisible();
  await expect(page.locator(".app-bar")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);

  const pad = await page.locator("#pad").boundingBox();
  const staff = await page.locator("#staff").boundingBox();
  const start = await page.locator("#start").boundingBox();
  expect(pad).toBeTruthy();
  expect(staff).toBeTruthy();
  expect(start).toBeTruthy();
  expect(staff.y).toBeGreaterThanOrEqual(0);
  expect(start.y + start.height).toBeLessThanOrEqual(916);
  expect(pad.y + pad.height).toBeLessThanOrEqual(916);
  expect(pad.height).toBeGreaterThanOrEqual(56);
  expect(start.height).toBeGreaterThanOrEqual(56);
  await noHorizontalOverflow(page);

  const before = await tapPad(page);
  expect(before).toBeGreaterThan(0);
  await page.locator("#hs-mute-btn").click();
  const after = await tapPad(page);
  expect(after).toBe(before);
  expect(errors).toEqual([]);
});

test("drums metronome toggles clicks, changes BPM, and pulses", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  const metro = page.locator("#metro");
  await expect(metro).toHaveAttribute("aria-pressed", "true");
  await expect(metro).toHaveText(/Clicks on/);
  await expect(page.locator("#metro-pulse")).toBeVisible();
  await expect(page.locator("#metro-bpm")).toHaveText("60");
  await page.locator('[data-act="bpm-up"]').click();
  await expect(page.locator("#metro-bpm")).toHaveText("62");
  await metro.click();
  await expect(metro).toHaveAttribute("aria-pressed", "false");
  await expect(metro).toHaveText(/Clicks off/);
  await metro.click();
  await expect(metro).toHaveAttribute("aria-pressed", "true");
  await page.waitForFunction(() => {
    const el = document.getElementById("metro-pulse");
    return el && el.classList.contains("is-on");
  });
  await page.locator("#mute").click();
  await expect(page.locator("html")).toHaveAttribute("data-app-quiet", "1");
  await expect(metro).toHaveAttribute("aria-pressed", "true");
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums rudiments show sticking and song lessons stay on the set list", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await page.locator("#patterns").click();
  await expect(page.locator("h2", { hasText: "Rudiments" })).toBeVisible();
  await expect(page.locator("h2", { hasText: "Song lessons" })).toBeVisible();
  await expect(page.locator("h2", { hasText: "Play-along" })).toBeVisible();
  await expect(page.locator('[data-act="pick-line"][data-id="single-stroke"]')).toContainText("Single Stroke");
  await expect(page.locator('[data-act="pick-line"][data-id="backbeat-door"]')).toContainText("Backbeat Door");
  await expect(page.locator('[data-act="pick-line"][data-id="yard-gate"]')).toContainText("Yard Gate");
  await expect(page.locator('label.file-btn', { hasText: "Load audio" })).toBeVisible();
  await expect(page.locator('input[data-act="song-audio"]')).toHaveAttribute("accept", /audio/);
  await expect(page.locator('input[data-act="song-chart"]')).toHaveCount(1);
  await page.locator('[data-act="pick-line"][data-id="paradiddle"]').click();
  await expect(page.locator("h1")).toContainText("Paradiddle");
  await expect(page.locator("#staff .stick").first()).toHaveText(/R|L/);
  await expect(page.locator("#staff .measure")).toHaveCount(2);
  const pad = await page.locator("#pad").boundingBox();
  const staff = await page.locator("#staff").boundingBox();
  expect(staff.y).toBeLessThan(pad.y);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums post-run report stores a privacy-safe mastery mark", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await page.locator("#metro").click();
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  await page.waitForFunction(() => window.__drums && window.__drums.phase() === "done", null, { timeout: 20000 });
  await expect(page.locator("#report")).toBeVisible();
  await expect(page.locator("#report .hit-line").first()).toContainText(/Landed 0 of 8/);
  await expect(page.locator("#report .mark-line")).toContainText(/trying/);
  await expect(page.locator("#report .tip")).not.toHaveText("");
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("hs.progress.drums") || "{}"));
  expect(stored.mastery["four-steady"].mark).toBe("trying");
  expect(stored.mastery["four-steady"].runs).toBe(1);
  expect(JSON.stringify(stored)).not.toMatch(/Joey|Theo|Bella|grade|birthday/i);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums catalog check and score helper stay on the page", async ({ page }) => {
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  const info = await page.evaluate(() => {
    window.DrumCatalog.checkAll();
    const groups = window.DrumCatalog.grouped("upper");
    const yard = window.DrumCatalog.byId("yard-gate");
    const beats = (yard.notes || []).reduce((n, note) => n + note.beats, 0);
    const summary = window.DrumScore.summarize([
      { rest: false, judge: "Perfect", offsetMs: -4 },
      { rest: false, judge: "Good", offsetMs: 18 },
      { rest: true, judge: "" },
      { rest: false, judge: "Miss", offsetMs: 80 }
    ], 1, 2);
    return {
      lines: groups.line.length,
      rudiments: groups.rudiment.length,
      lessons: groups.lesson.length,
      songs: groups.song.length,
      yardBars: beats / 4,
      landed: summary.landed,
      mark: summary.mark,
      lean: summary.lean
    };
  });
  expect(info.lines).toBeGreaterThanOrEqual(8);
  expect(info.rudiments).toBeGreaterThanOrEqual(5);
  expect(info.lessons).toBeGreaterThanOrEqual(4);
  expect(info.songs).toBeGreaterThanOrEqual(1);
  expect(info.yardBars).toBeGreaterThanOrEqual(8);
  expect(info.landed).toBe(2);
  expect(info.mark).toBe("steady");
});

test("drums audio unlocks on a gesture with audible default gain", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await expect(page.locator("#audio-status")).toBeVisible();
  await expect(page.locator("#audio-status")).toHaveText(/Tap to enable|Audio: On/);
  const before = await page.evaluate(() => window.__drums.audioProbe());
  expect(before.muted).toBe(false);
  expect(before.label).not.toMatch(/Muted/);
  const sounds = await tapPad(page);
  expect(sounds).toBeGreaterThan(0);
  const probe = await page.evaluate(() => {
    window.DrumAudio.unlockSync();
    return window.__drums.audioProbe();
  });
  expect(probe.wired).toBe(true);
  expect(probe.muted).toBe(false);
  expect(probe.masterGain).toBe(1);
  expect(probe.countGain).toBe(1);
  expect(probe.metroGain).toBe(1);
  expect(probe.state).toBe("running");
  expect(probe.unlocked).toBe(true);
  await expect(page.locator("#audio-status")).toHaveText(/Audio: On/);
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  await page.waitForFunction(() => window.__drums.clickCount() > 0);
  await page.locator("#start").click();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums rolling staff advances the top bar across more than two measures", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="four-bar-house"]').click();
  await expect(page.locator("h1")).toContainText("Four-Bar House");
  await expect(page.locator("#bar-indicator")).toHaveText("Bar 1 / 8");
  await expect(page.locator("#staff .measure.is-now")).toHaveAttribute("data-m", "0");
  await expect(page.locator("#staff .measure.is-next")).toHaveAttribute("data-m", "1");
  await page.evaluate(() => {
    window.__drums.setCountIn(false);
    window.__drums.setBpm(180);
  });
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  await page.waitForFunction(() => window.__drums && window.__drums.bar() >= 3, null, { timeout: 15000 });
  await page.waitForFunction(() => {
    const roll = document.getElementById("staff-roll");
    return roll && !roll.classList.contains("is-roll");
  });
  expect(await page.evaluate(() => window.__drums.bars())).toBe(8);
  await expect(page.locator("#bar-indicator")).toHaveText(/Bar [3-8] \/ 8/);
  const nowM = await page.locator("#staff .measure.is-now").getAttribute("data-m");
  const nextM = await page.locator("#staff .measure.is-next").getAttribute("data-m");
  expect(Number(nowM)).toBeGreaterThanOrEqual(2);
  expect(Number(nextM)).toBe(Number(nowM) + 1);
  const boxes = await page.evaluate(() => {
    const ph = document.getElementById("playhead");
    const win = document.querySelector(".staff-window");
    const now = document.querySelector("#staff .measure.is-now");
    return {
      ph: ph.getBoundingClientRect(),
      win: win.getBoundingClientRect(),
      now: now.getBoundingClientRect()
    };
  });
  expect(boxes.ph.y + boxes.ph.height / 2).toBeLessThan(boxes.win.y + boxes.win.height * 0.58);
  expect(boxes.now.y).toBeLessThan(boxes.win.y + boxes.win.height * 0.55);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums pad splits hands, rings set dynamics, and practice tools stay compact", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="paradiddle"]').click();
  await expect(page.locator("#staff .stick").first()).toHaveText(/R|L/);
  const hit = await page.evaluate(() => {
    const pad = document.getElementById("pad");
    const rect = pad.getBoundingClientRect();
    pad.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 21,
      pointerType: "touch",
      isPrimary: true,
      clientX: rect.left + rect.width * 0.2,
      clientY: rect.top + rect.height * 0.5,
      buttons: 1
    }));
    const left = { hand: window.__drums.hand(), vel: window.__drums.vel() };
    pad.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 22,
      pointerType: "touch",
      isPrimary: false,
      clientX: rect.left + rect.width * 0.8,
      clientY: rect.top + rect.height * 0.5,
      buttons: 1
    }));
    const right = { hand: window.__drums.hand(), vel: window.__drums.vel() };
    return { left, right, hasZones: !!document.querySelector(".zone-center") };
  });
  expect(hit.left.hand).toBe("L");
  expect(hit.right.hand).toBe("R");
  expect(hit.hasZones).toBe(true);
  await page.keyboard.down("d");
  expect(await page.evaluate(() => window.__drums.hand())).toBe("L");
  await page.keyboard.down("k");
  expect(await page.evaluate(() => window.__drums.hand())).toBe("R");
  await page.locator("#practice").click();
  await expect(page.locator("#practice-tray")).toBeVisible();
  await page.locator("#count-in").click();
  expect(await page.evaluate(() => window.__drums.countIn())).toBe(false);
  await page.locator('[data-act="speed-down"]').click();
  expect(await page.evaluate(() => window.__drums.speed())).toBeLessThan(1);
  await page.locator("#loop-mode").click();
  expect(await page.evaluate(() => window.__drums.loopMode())).toBe("bar");
  const tray = await page.locator("#practice-tray").boundingBox();
  const pad = await page.locator("#pad").boundingBox();
  expect(tray.y + tray.height).toBeLessThan(pad.y);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});
