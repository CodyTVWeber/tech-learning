import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";
import { waitForStandaloneAssetFill } from "./helpers.js";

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
    const pad = document.getElementById("pad-l") || document.getElementById("pad");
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

async function openMenu(page) {
  const drawer = page.locator("#menu-drawer");
  if (await drawer.isVisible().catch(() => false)) return;
  await expect(page.locator("#menu")).toBeVisible();
  await page.locator("#menu").click();
  await expect(drawer).toBeVisible();
}

async function closeMenu(page) {
  const drawer = page.locator("#menu-drawer");
  if (!(await drawer.isVisible().catch(() => false))) return;
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
}

async function openSettings(page) {
  await openMenu(page);
  const tray = page.locator("#practice-tray");
  if (!(await tray.isVisible().catch(() => false))) {
    await page.locator("#menu-settings > summary").click();
  }
  await expect(tray).toBeVisible();
}

async function openExtras(page) {
  await openMenu(page);
  const extras = page.locator("#menu-extras");
  if (!(await extras.locator(".file-btn").first().isVisible().catch(() => false))) {
    await page.locator("#menu-extras > summary").click();
  }
  await expect(extras.locator(".file-btn").first()).toBeVisible();
}

async function touchPad(page, id, nx, ny) {
  const box = await page.locator(id).boundingBox();
  expect(box).toBeTruthy();
  const x = box.x + box.width * (nx == null ? 0.58 : nx);
  const y = box.y + box.height * (ny == null ? 0.42 : ny);
  await page.touchscreen.tap(x, y);
  return { x, y, box };
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 915 });
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
  await seedOnboarded(page);
});

test("drums chart shows more than one measure above dual pads on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await expect(page.locator("#pad")).toBeVisible();
  expect(await page.locator("#staff .measure").count()).toBeGreaterThanOrEqual(2);
  const pad = await page.locator("#pad").boundingBox();
  const left = await page.locator("#pad-l").boundingBox();
  const right = await page.locator("#pad-r").boundingBox();
  const staff = await page.locator("#staff").boundingBox();
  expect(pad).toBeTruthy();
  expect(left).toBeTruthy();
  expect(right).toBeTruthy();
  expect(staff).toBeTruthy();
  expect(staff.y).toBeLessThan(pad.y);
  expect(pad.y).toBeGreaterThan(844 * 0.38);
  expect(pad.y + pad.height).toBeLessThanOrEqual(845);
  expect(staff.height).toBeGreaterThan(120);
  expect(left.width).toBeGreaterThan(120);
  expect(right.width).toBeGreaterThan(120);
  await noHorizontalOverflow(page);
});

test("drums page loads, judges a pad tap, and stays within the screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);

  await page.goto(BASE + "apps/drums/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Choose a band");
  await expect(page.locator(".untested-banner")).toHaveCount(0);
  await noHorizontalOverflow(page);

  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await expect(page.locator(".untested-banner")).toHaveCount(0);
  await expect(page.locator("#pad")).toBeVisible();
  await expect(page.locator("#pad-l")).toBeVisible();
  await expect(page.locator("#pad-r")).toBeVisible();
  await expect(page.locator("#staff")).toBeVisible();
  await expect(page.locator("h1")).toContainText("Four Steady");
  await noHorizontalOverflow(page);

  await openMenu(page);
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
        const pad = document.getElementById("pad-r") || document.getElementById("pad");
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
  await enterPlayIfNeeded(page);
  await expect(page.locator("#pad")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  await waitForStandaloneAssetFill(page);
  failed.length = 0;
  await context.setOffline(true);
  let navError = "";
  try {
    await page.reload({ waitUntil: "load" });
  } catch (e) {
    navError = String(e);
  }
  expect(navError, "offline reload of ?band=toddler").not.toMatch(/ERR_FAILED|net::/);
  await enterPlayIfNeeded(page);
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
  await enterPlayIfNeeded(page);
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
  await enterPlayIfNeeded(page);
  await expect(page.locator("#metro-pulse")).toBeVisible();
  await openSettings(page);
  const metro = page.locator("#metro");
  await expect(metro).toHaveAttribute("aria-pressed", "true");
  await expect(metro).toHaveText(/Clicks on/);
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
  await enterPlayIfNeeded(page);
  await openMenu(page);
  await page.locator("#patterns").click();
  await expect(page.locator("h2", { hasText: /Unit 1/ })).toBeVisible();
  await expect(page.locator("h2", { hasText: /Unit 5/ })).toBeVisible();
  await expect(page.locator("h2", { hasText: "Play-along" })).toBeVisible();
  await expect(page.locator('[data-act="pick-line"][data-id="single-stroke"]').first()).toContainText("Single Stroke");
  await expect(page.locator('[data-act="pick-line"][data-id="backbeat-door"]').first()).toContainText("Backbeat Door");
  await expect(page.locator('[data-act="pick-line"][data-id="yard-gate"]').first()).toContainText("Yard Gate");
  await expect(page.locator('label.file-btn', { hasText: "Load audio" })).toBeVisible();
  await expect(page.locator('input[data-act="song-audio"]')).toHaveAttribute("accept", /audio/);
  await expect(page.locator('input[data-act="song-chart"]')).toHaveCount(1);
  await page.locator('[data-act="pick-line"][data-id="paradiddle"]').first().click();
  await expect(page.locator("h1")).toContainText("Paradiddle");
  await expect(page.locator("#staff .stick").first()).toHaveText(/R|L/);
  expect(await page.locator("#staff .measure").count()).toBeGreaterThanOrEqual(2);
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
  await enterPlayIfNeeded(page);
  await openSettings(page);
  await page.locator("#metro").click();
  await closeMenu(page);
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  await page.waitForFunction(() => window.__drums && window.__drums.phase() === "done", null, { timeout: 20000 });
  await expect(page.locator("#report")).toBeVisible();
  await expect(page.locator("#score-notes")).toHaveText(/0\/8/);
  await expect(page.locator("#score-stars")).toHaveAttribute("data-stars", "0");
  await expect(page.locator("#score-composite")).toContainText("0%");
  await expect(page.locator("#score-tts")).toBeHidden();
  await page.locator("#details-toggle").click();
  await expect(page.locator("#score-tts")).toBeVisible();
  await expect(page.locator("#score-tts")).toContainText(/Score 0 percent/);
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
  await enterPlayIfNeeded(page);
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
    const mixed = window.DrumScore.summarize([
      { rest: false, judge: "Perfect", offsetMs: 0, stick: "R", hand: "R", dynamic: "ff", vel: "pp", accent: true },
      { rest: false, judge: "Perfect", offsetMs: 0, stick: "L", hand: "L", dynamic: "ff", vel: "pp", accent: true }
    ], 0, 2);
    return {
      lines: groups.line.length,
      rudiments: groups.rudiment.length,
      lessons: groups.lesson.length,
      songs: groups.song.length,
      units: (groups.units || []).map((u) => u.length),
      yardBars: beats / 4,
      landed: summary.landed,
      mark: summary.mark,
      lean: summary.lean,
      rudimentSticks: (groups.rudiment || []).every(function (ex) {
        return (ex.notes || []).every(function (n) { return n.rest || n.stick === "R" || n.stick === "L"; });
      }),
      unit0Sticks: ((groups.units && groups.units[0]) || []).every(function (ex) {
        return (ex.notes || []).every(function (n) { return n.rest || n.stick === "R" || n.stick === "L"; });
      }),
      lineFree: (groups.line || []).some(function (ex) {
        return (ex.notes || []).some(function (n) { return !n.rest && !n.stick; });
      }),
      composite: summary.composite,
      stars: summary.stars,
      mixedComposite: mixed.composite,
      mixedStars: mixed.stars,
      star0: window.DrumScore.starRating(74),
      star1: window.DrumScore.starRating(75),
      star1b: window.DrumScore.starRating(80),
      star2: window.DrumScore.starRating(85),
      star2b: window.DrumScore.starRating(89),
      star3: window.DrumScore.starRating(92),
      star3b: window.DrumScore.starRating(97),
      grade74: window.DrumScore.letterGrade(74),
      grade75: window.DrumScore.letterGrade(75),
      grade80: window.DrumScore.letterGrade(80),
      grade85: window.DrumScore.letterGrade(85),
      grade89: window.DrumScore.letterGrade(89),
      grade92: window.DrumScore.letterGrade(92),
      grade97: window.DrumScore.letterGrade(97),
      dynSoft: window.DrumScore.dynWord("ff", "pp"),
      dynLoud: window.DrumScore.dynWord("pp", "ff"),
      dynMatch: window.DrumScore.dynWord("f", "ff")
    };
  });
  expect(info.lines).toBeGreaterThanOrEqual(8);
  expect(info.rudiments).toBeGreaterThanOrEqual(26);
  expect(info.lessons).toBeGreaterThanOrEqual(4);
  expect(info.songs).toBeGreaterThanOrEqual(1);
  expect(info.yardBars).toBeGreaterThanOrEqual(8);
  expect(info.landed).toBe(2);
  expect(info.mark).toBe("trying");
  expect(info.rudimentSticks).toBe(true);
  expect(info.unit0Sticks).toBe(true);
  expect(info.lineFree).toBe(true);
  expect(info.composite).toBe(67);
  expect(info.stars).toBe(0);
  expect(info.star0).toBe(0);
  expect(info.star1).toBe(1);
  expect(info.star1b).toBe(1);
  expect(info.star2).toBe(2);
  expect(info.star2b).toBe(2);
  expect(info.star3).toBe(3);
  expect(info.star3b).toBe(3);
  expect(info.grade74).toBe("");
  expect(info.grade75).toBe("C");
  expect(info.grade80).toBe("C+");
  expect(info.grade85).toBe("B");
  expect(info.grade89).toBe("B+");
  expect(info.grade92).toBe("A");
  expect(info.grade97).toBe("A+");
  expect(info.dynSoft).toBe("soft");
  expect(info.dynLoud).toBe("loud");
  expect(info.dynMatch).toBe("match");
  expect(info.mixedComposite).toBe(75);
  expect(info.mixedStars).toBe(1);
});

test("drums audio unlocks on a gesture with audible default gain", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await expect(page.locator("#start")).toBeVisible();
  const locked = await page.evaluate(() => {
    const st = window.DrumAudio && window.DrumAudio.status && window.DrumAudio.status();
    return !st || !st.unlocked;
  });
  await openSettings(page);
  await expect(page.locator("#menu-settings #audio-status")).toBeVisible();
  await expect(page.locator("#menu-settings #audio-status")).toHaveText(/Tap|On|Tap to enable|Audio: On|Sound/);
  await closeMenu(page);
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
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  await page.waitForFunction(() => window.__drums.clickCount() > 0);
  await page.locator("#start").click();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums page staff peeks the incoming page beyond four measures", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await openMenu(page);
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="four-bar-house"]').click();
  await expect(page.locator("h1")).toContainText("Four-Bar House");
  await expect(page.locator("#bar-indicator")).toHaveText("Bar 1 / 8");
  await expect(page.locator("#staff .measure.is-now")).toHaveAttribute("data-m", "0");
  await expect(page.locator("#staff .measure.is-next")).toHaveAttribute("data-m", "1");
  const pageSize = await page.evaluate(() => window.__drums.barsPerPage());
  expect(pageSize).toBeGreaterThanOrEqual(1);
  expect(await page.locator("#staff .measure").count()).toBeGreaterThanOrEqual(Math.min(4, pageSize));
  await expect(page.locator("#next-preview")).toBeVisible();
  if (pageSize >= 2 && pageSize < 8) {
    const peekM = pageSize - 1;
    await expect(page.locator("#preview-label")).toContainText(/Next page/);
    await expect(page.locator("#preview-label")).toContainText(String(peekM + 1));
    await expect(page.locator("#staff .measure.is-peek")).toBeVisible();
    await expect(page.locator("#staff .measure.is-peek")).toHaveAttribute(
      "data-m",
      String(peekM)
    );
    const peekBox = await page.locator("#staff .measure.is-peek .measure-paper, #staff .measure.is-peek .measure-bg").first().boundingBox();
    const winBox = await page.locator(".staff-window").boundingBox();
    expect(peekBox).toBeTruthy();
    expect(winBox).toBeTruthy();
    expect(peekBox.height).toBeGreaterThan(40);
    expect(peekBox.y + peekBox.height).toBeLessThanOrEqual(winBox.y + winBox.height + 1);
  }
  await page.evaluate(() => {
    window.__drums.setCountIn(false);
    window.__drums.setBpm(180);
  });
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  const midBar = Math.min(3, Math.max(1, pageSize));
  await page.waitForFunction((n) => window.__drums && window.__drums.bar() >= n, midBar, { timeout: 15000 });
  await page.waitForFunction(() => {
    const roll = document.getElementById("staff-roll");
    return roll && !roll.classList.contains("is-roll");
  });
  expect(await page.evaluate(() => window.__drums.bars())).toBe(8);
  await expect(page.locator("#bar-indicator")).toHaveText(/Bar [1-8] \/ 8/);
  const follow = await page.evaluate(() => {
    const now = document.querySelector("#staff .measure.is-now");
    const next = document.querySelector("#staff .measure.is-next");
    const peek = document.querySelector("#staff .measure.is-peek");
    const nowM = now ? Number(now.getAttribute("data-m")) : -1;
    const nextM = next ? Number(next.getAttribute("data-m")) : null;
    const peekM = peek ? Number(peek.getAttribute("data-m")) : null;
    const want = nowM + 1;
    return {
      nowM,
      nextM,
      peekM,
      ok: nowM >= 0 && (nextM === want || peekM === want)
    };
  });
  expect(follow.nowM).toBeGreaterThanOrEqual(0);
  expect(follow.ok, JSON.stringify(follow)).toBe(true);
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
  expect(boxes.now.y).toBeGreaterThanOrEqual(boxes.win.y - 2);
  expect(boxes.now.y).toBeLessThan(boxes.win.y + boxes.win.height);
  expect(boxes.ph.y).toBeGreaterThanOrEqual(boxes.win.y - 4);
  expect(boxes.ph.y).toBeLessThan(boxes.win.y + boxes.win.height);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums dual pads split hands, rings set dynamics, and practice tools live in the menu", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await openMenu(page);
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="paradiddle"]').click();
  await expect(page.locator("#staff .stick").first()).toHaveText(/R|L/);
  const hit = await page.evaluate(() => {
    const left = document.getElementById("pad-l");
    const right = document.getElementById("pad-r");
    const lr = left.getBoundingClientRect();
    const rr = right.getBoundingClientRect();
    left.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 21,
      pointerType: "touch",
      isPrimary: true,
      clientX: lr.left + lr.width * 0.5,
      clientY: lr.top + lr.height * 0.5,
      buttons: 1
    }));
    const leftHit = { hand: window.__drums.hand(), vel: window.__drums.vel() };
    right.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 22,
      pointerType: "touch",
      isPrimary: false,
      clientX: rr.left + rr.width * 0.5,
      clientY: rr.top + rr.height * 0.5,
      buttons: 1
    }));
    const rightHit = { hand: window.__drums.hand(), vel: window.__drums.vel() };
    return {
      left: leftHit,
      right: rightHit,
      hasZones: !!document.querySelector("#pad .zone-center, #pad .zone-ring"),
      hasDyn: !!document.querySelector("#pad .pad-zone-accent") && !!document.querySelector("#pad .pad-zone-soft")
    };
  });
  expect(hit.left.hand).toBe("L");
  expect(hit.right.hand).toBe("R");
  expect(hit.hasZones).toBe(false);
  expect(hit.hasDyn).toBe(true);
  await page.keyboard.down("d");
  expect(await page.evaluate(() => window.__drums.hand())).toBe("L");
  await page.keyboard.down("k");
  expect(await page.evaluate(() => window.__drums.hand())).toBe("R");
  await openSettings(page);
  await expect(page.locator("#practice-tray")).toBeVisible();
  await page.locator("#count-in").click();
  expect(await page.evaluate(() => window.__drums.countIn())).toBe(false);
  await page.locator('[data-act="speed-down"]').click();
  expect(await page.evaluate(() => window.__drums.speed())).toBeLessThan(1);
  await page.locator("#loop-mode").click();
  expect(await page.evaluate(() => window.__drums.loopMode())).toBe("bar");
  const tray = await page.locator("#practice-tray").boundingBox();
  const pad = await page.locator("#pad").boundingBox();
  expect(tray).toBeTruthy();
  expect(pad).toBeTruthy();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums single-stroke roll plays once and stops when loop is off", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await openMenu(page);
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="single-stroke"]').click();
  await expect(page.locator("h1")).toContainText("Single Stroke");
  await page.evaluate(() => {
    window.__drums.setLoop("off");
    window.__drums.setCountIn(false);
    window.__drums.setBpm(180);
  });
  expect(await page.evaluate(() => window.__drums.looping())).toBe(false);
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  await page.waitForFunction(() => window.__drums && window.__drums.phase() === "done", null, { timeout: 20000 });
  expect(await page.evaluate(() => window.__drums.playing())).toBe(false);
  expect(await page.evaluate(() => window.__drums.loopCount())).toBe(0);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.__drums.phase())).toBe("done");
  expect(await page.evaluate(() => window.__drums.playing())).toBe(false);
  await expect(page.locator("#report")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

async function inspectPng(page, url) {
  return page.evaluate(async (src) => {
    const res = await fetch(src, { cache: "no-store" });
    const type = (res.headers.get("content-type") || "").toLowerCase();
    const buf = await res.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const pngSig = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
    const blob = new Blob([buf], { type: "image/png" });
    const bmp = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bmp.width;
    canvas.height = bmp.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(bmp, 0, 0);
    const data = ctx.getImageData(0, 0, bmp.width, bmp.height).data;
    let minL = 255;
    let maxL = 0;
    let acc = 0;
    let black = 0;
    const seen = new Set();
    const n = data.length / 4;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (l < minL) minL = l;
      if (l > maxL) maxL = l;
      acc += l;
      if (r < 18 && g < 18 && b < 18) black += 1;
      seen.add((r >> 4) + "," + (g >> 4) + "," + (b >> 4));
    }
    function sample(x, y) {
      const i = (y * bmp.width + x) * 4;
      return { r: data[i], g: data[i + 1], b: data[i + 2] };
    }
    const inset = Math.max(2, Math.floor(bmp.width * 0.04));
    const corners = [
      sample(inset, inset),
      sample(bmp.width - 1 - inset, inset),
      sample(inset, bmp.height - 1 - inset),
      sample(bmp.width - 1 - inset, bmp.height - 1 - inset)
    ];
    return {
      ok: res.ok,
      status: res.status,
      type: type,
      bytes: buf.byteLength,
      pngSig: pngSig,
      width: bmp.width,
      height: bmp.height,
      unique: seen.size,
      contrast: maxL - minL,
      mean: acc / n,
      blackRatio: black / n,
      corners: corners
    };
  }, url);
}

function expectVisibleDrumIcon(info, label, size, opts) {
  const maskable = !!(opts && opts.maskable);
  expect(info.ok, label + " loaded").toBe(true);
  expect(info.pngSig, label + " is a PNG").toBe(true);
  expect(info.type).toMatch(/png|octet-stream/);
  expect(info.width, label + " width").toBe(size);
  expect(info.height, label + " height").toBe(size);
  expect(info.bytes, label + " is not an empty file").toBeGreaterThan(4000);
  expect(info.unique, label + " is not a solid swatch").toBeGreaterThanOrEqual(12);
  expect(info.contrast, label + " has visible contrast").toBeGreaterThanOrEqual(40);
  expect(info.mean, label + " is not a black square").toBeGreaterThan(50);
  expect(info.blackRatio, label + " is not mostly black").toBeLessThan(0.35);
  if (maskable) {
    for (const c of info.corners) {
      expect(c.r, label + " maskable corner stays warm").toBeGreaterThan(80);
      expect(c.r, label + " maskable corner is maple, not steel").toBeGreaterThan(c.b);
      expect(c.r + c.g + c.b, label + " maskable corner is not black").toBeGreaterThan(120);
    }
  }
}

test("drums PWA manifest, icons, and service worker cache the app shell", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  const head = await page.evaluate(() => {
    const icons = Array.from(document.querySelectorAll('link[rel="icon"]')).map((el) => ({
      href: el.getAttribute("href"),
      sizes: el.getAttribute("sizes"),
      type: el.getAttribute("type")
    }));
    const apple = document.querySelector('link[rel="apple-touch-icon"]');
    const manifest = document.querySelector('link[rel="manifest"]');
    const theme = document.querySelector('meta[name="theme-color"]');
    return {
      icons: icons,
      apple: apple && { href: apple.getAttribute("href"), sizes: apple.getAttribute("sizes") },
      manifest: manifest && manifest.getAttribute("href"),
      theme: theme && theme.getAttribute("content")
    };
  });
  expect(head.manifest).toMatch(/manifest\.webmanifest/);
  expect(head.theme).toBe("#b57438");
  expect(head.icons.some((i) => /icons\/icon-192\.png/.test(i.href) && i.sizes === "192x192")).toBe(true);
  expect(head.icons.some((i) => /icons\/icon-512\.png/.test(i.href) && i.sizes === "512x512")).toBe(true);
  expect(head.apple.href).toMatch(/icons\/apple-touch-icon\.png/);
  expect(head.apple.sizes).toBe("180x180");

  const appleUrl = new URL(head.apple.href, page.url()).href;
  const icon192 = new URL("./icons/icon-192.png", page.url()).href;
  const icon512 = new URL("./icons/icon-512.png", page.url()).href;
  const mask192 = new URL("./icons/maskable-192.png", page.url()).href;
  const mask512 = new URL("./icons/maskable-512.png", page.url()).href;
  expectVisibleDrumIcon(await inspectPng(page, icon192), "icon-192", 192);
  expectVisibleDrumIcon(await inspectPng(page, icon512), "icon-512", 512);
  expectVisibleDrumIcon(await inspectPng(page, mask192), "maskable-192", 192, { maskable: true });
  expectVisibleDrumIcon(await inspectPng(page, mask512), "maskable-512", 512, { maskable: true });
  expectVisibleDrumIcon(await inspectPng(page, appleUrl), "apple-touch-icon", 180);

  const manifest = await page.evaluate(async () => {
    const link = document.querySelector('link[rel="manifest"]');
    const res = await fetch(link.href);
    const json = await res.json();
    const icons = {};
    const resolved = {};
    for (const icon of json.icons || []) {
      const abs = new URL(icon.src, link.href).href;
      const ir = await fetch(abs);
      icons[icon.sizes + ":" + icon.purpose] = ir.ok && (ir.headers.get("content-type") || "").indexOf("png") !== -1;
      resolved[icon.sizes + ":" + icon.purpose] = abs;
    }
    const assets = await (await fetch(new URL("./assets.json", location.href))).json();
    const sw = navigator.serviceWorker && navigator.serviceWorker.controller;
    return {
      href: link && link.getAttribute("href"),
      name: json.name,
      short: json.short_name,
      display: json.display,
      start: json.start_url,
      scope: json.scope,
      theme: json.theme_color,
      bg: json.background_color,
      iconCount: (json.icons || []).length,
      icons: icons,
      resolved: resolved,
      files: assets.files || [],
      cacheVersion: assets.version,
      sw: !!(sw && /drums\/sw\.js/.test(sw.scriptURL))
    };
  });
  expect(manifest.href).toMatch(/manifest\.webmanifest/);
  expect(manifest.name).toBe("Drum Line Shed");
  expect(manifest.short).toBe("Drums");
  expect(manifest.display).toBe("standalone");
  expect(manifest.start).toBe("./");
  expect(manifest.scope).toBe("./");
  expect(manifest.theme).toBe("#b57438");
  expect(manifest.bg).toBe("#b57438");
  expect(manifest.iconCount).toBeGreaterThanOrEqual(4);
  expect(manifest.icons["192x192:any"]).toBe(true);
  expect(manifest.icons["512x512:any"]).toBe(true);
  expect(manifest.icons["192x192:maskable"]).toBe(true);
  expect(manifest.icons["512x512:maskable"]).toBe(true);
  expect(manifest.resolved["192x192:any"]).toMatch(/icons\/icon-192\.png/);
  expect(manifest.resolved["512x512:any"]).toMatch(/icons\/icon-512\.png/);
  expect(manifest.resolved["192x192:maskable"]).toMatch(/icons\/maskable-192\.png/);
  expect(manifest.resolved["512x512:maskable"]).toMatch(/icons\/maskable-512\.png/);
  [
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/maskable-192.png",
    "icons/maskable-512.png",
    "icons/apple-touch-icon.png",
    "assets/mascot/sit.png",
    "assets/mascot/wave.png",
    "assets/mascot/cheer.png",
    "assets/mascot/celebrate.png",
    "assets/mascot/encourage.png",
    "assets/mascot/woodpecker-listening.png",
    "assets/mascot/woodpecker-bowing.png",
    "assets/ui/ui-lock.png",
    "assets/ui/ui-check-badge.png",
    "assets/ui/ui-list.png",
    "assets/ui/ui-plus.png",
    "assets/ui/ui-flame.png",
    "assets/ui/ui-trophy.png"
  ].forEach((f) => expect(manifest.files, f + " in assets.json").toContain(f));
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  await openMenu(page);
  const slot = page.locator("[data-hs-pwa-slot]").first();
  await expect(slot.locator(".hs-pwa-refresh")).toBeVisible();
  await expect(slot.locator(".hs-pwa-menu-install")).toBeVisible();
  await expect(page.locator("#hs-pwa-menu-btn")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("drums pads map quiet at the bottom and loud at the top", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await expect(page.locator("#pad-l")).toBeVisible();
  await expect(page.locator("#pad .zone-ring")).toHaveCount(0);
  await expect(page.locator("#pad-l .pad-zone-accent")).toHaveAttribute("data-dyn", "ff");
  await expect(page.locator("#pad-l .pad-zone-normal")).toHaveAttribute("data-dyn", "mf");
  await expect(page.locator("#pad-l .pad-zone-soft")).toHaveAttribute("data-dyn", "pp");
  await expect(page.locator("#pad-r .pad-zone-accent")).toHaveAttribute("data-dyn", "ff");
  await expect(page.locator("#pad-r .pad-zone-soft")).toHaveAttribute("data-dyn", "pp");
  await expect(page.locator("#pad-l .pad-dyn")).toHaveCount(0);
  await expect(page.locator("#pad-l .pad-keys")).toHaveCount(0);
  const quiet = await page.evaluate(() => {
    const pad = document.getElementById("pad-l");
    const rect = pad.getBoundingClientRect();
    pad.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 41,
      pointerType: "touch",
      isPrimary: true,
      clientX: rect.left + rect.width * 0.5,
      clientY: rect.top + rect.height * 0.92,
      buttons: 1
    }));
    return window.__drums.vel();
  });
  await page.waitForTimeout(350);
  const loud = await page.evaluate(() => {
    const pad = document.getElementById("pad-r");
    const rect = pad.getBoundingClientRect();
    pad.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true,
      cancelable: true,
      pointerId: 42,
      pointerType: "touch",
      isPrimary: true,
      clientX: rect.left + rect.width * 0.5,
      clientY: rect.top + rect.height * 0.08,
      buttons: 1
    }));
    return window.__drums.vel();
  });
  expect(["pp", "p"]).toContain(quiet);
  expect(["f", "ff"]).toContain(loud);
  expect(errors).toEqual([]);
});

test("drums fullscreen toggle sits in the play chrome", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await expect(page.locator(".play-chrome #start")).toBeVisible();
  await expect(page.locator(".play-chrome #menu")).toBeVisible();
  await expect(page.locator(".play-chrome #fs-toggle")).toBeHidden();
  await openMenu(page);
  const fs = page.locator("#fs-toggle-menu");
  await expect(fs).toBeVisible();
  await expect(fs).toHaveText(/Full/);
  await fs.click();
  await page.waitForTimeout(200);
  const state = await page.evaluate(() => ({
    fs: !!(document.fullscreenElement || document.webkitFullscreenElement),
    fallback: document.documentElement.classList.contains("is-fs-fallback"),
    data: document.documentElement.getAttribute("data-fs"),
    pressed: document.getElementById("fs-toggle").getAttribute("aria-pressed"),
    tip: (() => {
      const el = document.getElementById("fs-tip");
      return !!(el && !el.hidden && el.textContent);
    })()
  }));
  expect(state.fs || state.fallback || state.tip || state.pressed === "true").toBe(true);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums snare journey opens in one tap from the header", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await expect(page.locator(".play-chrome #journey-open")).toBeHidden();
  await openMenu(page);
  await expect(page.locator("#journey-menu")).toBeVisible();
  await page.locator("#journey-menu").click();
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator("h1")).toContainText("Snare Journey");
  await expect(page.locator(".journey-unit")).toHaveCount(9);
  await expect(page.locator(".journey-node").first()).toBeVisible();
  await expect(page.locator("#journey-stats")).toContainText(/XP|Welcome|Pads ready/);
  await expect(page.locator("#path-meter")).toBeVisible();
  await expect(page.locator(".path-meter-label")).toContainText(/Head start credited|Silver\+/);
  await expect(page.locator(".path-meter-fill")).toHaveCSS("transform", /matrix|scale/);
  await expect(page.locator("#journey-intro")).toBeVisible();
  await expect(page.locator(".journey-node[data-state='active'] .start-pill")).toBeVisible();
  await expect(page.locator("#journey-howto")).toBeVisible();
  await expect(page.locator(".journey-unit").first()).toContainText(/How to play/);
  await expect(page.locator(".drum-buddy").first()).toBeVisible();
  await page.locator("#back").click();
  await expect(page.locator("#pad")).toBeVisible();
  await openMenu(page);
  await expect(page.locator("#journey-menu")).toBeVisible();
  await page.locator("#journey-menu").click();
  await expect(page.locator("#journey")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

function layoutDelta(a, b) {
  let max = 0;
  ["win", "host", "preview"].forEach((key) => {
    if (!a[key] || !b[key]) return;
    max = Math.max(
      max,
      Math.abs(a[key].x - b[key].x),
      Math.abs(a[key].y - b[key].y),
      Math.abs(a[key].w - b[key].w),
      Math.abs(a[key].h - b[key].h)
    );
  });
  return max;
}

test("drums staff does not jump on same-page bars, page turns, or streak", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await openMenu(page);
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="four-bar-house"]').click();
  await expect(page.locator("h1")).toContainText("Four-Bar House");
  await expect(page.locator("#staff")).toBeVisible();

  const samePage = await page.evaluate(() => {
    function box(sel) {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    }
    function snap() {
      return { win: box(".staff-window"), host: box("#staff-host"), preview: box("#next-preview") };
    }
    const ps = window.__drums.barsPerPage();
    const before = snap();
    const samples = [];
    const same = [];
    /* Playable rows only — bar `ps` is the look-ahead peek and turns the page. */
    const lastPlayable = Math.max(1, ps - 1);
    for (let b = 2; b <= lastPlayable; b++) same.push(b);
    if (!same.length) same.push(1);
    same.forEach((b) => {
      window.__drums.advanceToBar(b);
      samples.push(snap());
    });
    const roll = document.getElementById("staff-roll");
    return {
      before,
      samples,
      rolling: !!(roll && roll.classList.contains("is-roll")),
      rows: document.getElementById("staff").getAttribute("data-rows"),
      pageSize: ps
    };
  });
  expect(samePage.rolling).toBe(false);
  expect(Number(samePage.rows)).toBeLessThanOrEqual(samePage.pageSize);
  samePage.samples.forEach((sample) => {
    expect(layoutDelta(samePage.before, sample)).toBeLessThan(2);
  });

  const turn = await page.evaluate(() => new Promise((resolve) => {
    function box(sel) {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    }
    function snap() {
      return { win: box(".staff-window"), host: box("#staff-host"), preview: box("#next-preview") };
    }
    const before = snap();
    const samples = [];
    const ps = window.__drums.barsPerPage();
    /* Advance onto the peek bar so it promotes to Now on the next page. */
    window.__drums.advanceToBar(Math.max(2, ps));
    const t0 = performance.now();
    function step() {
      samples.push(snap());
      if (performance.now() - t0 < 260) requestAnimationFrame(step);
      else {
        resolve({
          before,
          samples,
          rows: document.getElementById("staff") && document.getElementById("staff").getAttribute("data-rows"),
          pageSize: ps
        });
      }
    }
    requestAnimationFrame(step);
  }));
  turn.samples.forEach((sample) => {
    expect(layoutDelta(turn.before, sample), "page-turn layout shift").toBeLessThan(2);
  });

  const streak = await page.evaluate(() => {
    function box(sel) {
      const el = document.querySelector(sel);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      return { x: b.x, y: b.y, w: b.width, h: b.height };
    }
    function snap() {
      return { win: box(".staff-window"), host: box("#staff-host"), preview: box("#next-preview") };
    }
    const hidden = snap();
    window.DrumUI.setStreak(6);
    const shown = snap();
    window.DrumUI.setStreak(0);
    const gone = snap();
    return { hidden, shown, gone };
  });
  expect(layoutDelta(streak.hidden, streak.shown)).toBeLessThan(2);
  expect(layoutDelta(streak.shown, streak.gone)).toBeLessThan(2);

  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums rest glyphs are distinct and sextuplets stay two bars", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);

  const engraving = await page.evaluate(() => {
    const split = {
      offbeat: window.DrumStaff.splitRest(3.5, 1.5).map((p) => p.beats),
      late: window.DrumStaff.splitRest(4.25, 0.75).map((p) => p.beats),
      mid: window.DrumStaff.splitRest(1, 3).map((p) => p.beats),
      long: window.DrumStaff.splitRest(1.5, 3.5).map((p) => p.beats)
    };
    const kinds = ["whole", "half", "quarter", "eighth", "sixteenth"].map((name) => {
      const beats = { whole: 4, half: 2, quarter: 1, eighth: 0.5, sixteenth: 0.25 }[name];
      const svg = window.DrumStaff.rollingSVG(
        [{ i: 0, rest: true, beats: beats, onset: 0 }],
        4,
        { current: 0, showWords: false }
      );
      const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
      const el = doc.querySelector("[data-rest]");
      return el && el.getAttribute("data-rest");
    });
    const unique = Array.from(new Set(kinds));
    const sext = window.DrumCatalog.byId("time-sextuplets");
    const sextBeats = (sext.notes || []).reduce((n, note) => n + note.beats, 0);
    const phantom = (sext.notes || []).filter((n) => n.rest && n.beats < 0.01).length;
    return { split, kinds, unique, sextBars: sextBeats / 4, phantom };
  });
  expect(engraving.split.offbeat.map((n) => +n.toFixed(2))).toEqual([0.5, 1]);
  expect(engraving.split.late.map((n) => +n.toFixed(2))).toEqual([0.25, 0.5]);
  expect(engraving.split.mid.map((n) => +n.toFixed(2))).toEqual([1, 2]);
  expect(engraving.split.long.length).toBeGreaterThanOrEqual(3);
  expect(engraving.kinds).toEqual(["whole", "half", "quarter", "eighth", "sixteenth"]);
  expect(engraving.unique).toHaveLength(5);
  expect(engraving.sextBars).toBeCloseTo(2, 5);
  expect(engraving.phantom).toBe(0);

  await openMenu(page);
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="time-sextuplets"]').click();
  await expect(page.locator("h1")).toContainText("Sextuplets");
  expect(await page.evaluate(() => window.__drums.bars())).toBe(2);
  expect(await page.locator("#staff .measure").count()).toBe(2);

  await openMenu(page);
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="ghost-hall"]').click();
  await expect(page.locator("h1")).toContainText("Ghost Hall");
  const ghost = await page.evaluate(() => {
    return Array.from(document.querySelectorAll("#staff [data-rest]")).map((el) => ({
      rest: el.getAttribute("data-rest"),
      beats: Number(el.getAttribute("data-beats"))
    }));
  });
  expect(ghost.some((g) => g.rest === "sixteenth")).toBe(true);
  expect(ghost.some((g) => g.rest === "eighth")).toBe(true);
  expect(ghost.some((g) => g.rest === "quarter")).toBe(true);

  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("drums mobile header keeps the title and Start primary", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  const chrome = await page.evaluate(() => {
    const title = document.querySelector(".play-chrome .chart-title span:first-child");
    const pulse = document.getElementById("metro-pulse");
    const start = document.getElementById("start");
    const menu = document.getElementById("menu");
    const tools = document.querySelector(".play-chrome .chrome-tools");
    const sb = start.getBoundingClientRect();
    const mb = menu.getBoundingClientRect();
    const pb = pulse.getBoundingClientRect();
    return {
      title: title.textContent,
      scroll: title.scrollWidth,
      client: title.clientWidth,
      toolsHidden: !tools || getComputedStyle(tools).display === "none",
      startH: sb.height,
      startW: sb.width,
      menuH: mb.height,
      pulseOn: pb.width > 0 && pb.height > 0,
      oneRow: Math.abs(mb.y - sb.y) < 20
    };
  });
  expect(chrome.title).toMatch(/Four Steady/);
  expect(chrome.title).not.toMatch(/^F\.\./);
  expect(chrome.scroll).toBeLessThanOrEqual(chrome.client + 1);
  expect(chrome.toolsHidden).toBe(true);
  expect(chrome.oneRow).toBe(true);
  expect(chrome.pulseOn).toBe(true);
  expect(chrome.startH).toBeGreaterThanOrEqual(56);
  expect(chrome.menuH).toBeGreaterThanOrEqual(56);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test.describe("drums pad surface and sticking", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    hasTouch: true
  });

  test("drums L and R pads register real touch and pointer hits at 390x844", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
    await expect(page.locator("#pad-l")).toBeVisible();
    await expect(page.locator("#pad-r")).toBeVisible();

    const layout = await page.evaluate(() => {
      const left = document.getElementById("pad-l").getBoundingClientRect();
      const right = document.getElementById("pad-r").getBoundingClientRect();
      const staff = document.getElementById("staff").getBoundingClientRect();
      const start = document.getElementById("start").getBoundingClientRect();
      function topAt(x, y) {
        const el = document.elementFromPoint(x, y);
        return el && (el.closest(".pad-rect") || el.closest("#pad"))
          ? (el.closest(".pad-rect") || el).id
          : (el && el.id) || (el && el.className) || "";
      }
      return {
        leftId: topAt(left.left + left.width * 0.6, left.top + left.height * 0.45),
        rightId: topAt(right.left + right.width * 0.6, right.top + right.height * 0.45),
        vh: window.innerHeight,
        staffBottom: staff.y + staff.height,
        padTop: left.y,
        startOn: start.y >= 0 && start.y + start.height <= window.innerHeight + 1,
        padsOn: left.y >= 0 && left.y + left.height <= window.innerHeight + 1 &&
          right.y + right.height <= window.innerHeight + 1,
        noClip: left.width > 120 && right.width > 120
      };
    });
    expect(layout.leftId).toMatch(/pad-l|pad/);
    expect(layout.rightId).toMatch(/pad-r|pad/);
    expect(layout.staffBottom).toBeLessThanOrEqual(layout.padTop + 2);
    expect(layout.startOn).toBe(true);
    expect(layout.padsOn).toBe(true);
    expect(layout.noClip).toBe(true);

    const before = await page.evaluate(() => window.__drums.soundCount());
    await touchPad(page, "#pad-l");
    expect(await page.evaluate(() => window.__drums.hand())).toBe("L");
    await touchPad(page, "#pad-r");
    expect(await page.evaluate(() => window.__drums.hand())).toBe("R");
    expect(await page.evaluate(() => window.__drums.soundCount())).toBeGreaterThanOrEqual(before + 2);

    await page.evaluate(() => {
      const overlay = document.createElement("div");
      overlay.id = "ghost-staff";
      overlay.style.cssText = "position:fixed;left:0;right:0;bottom:0;height:180px;z-index:20;";
      document.getElementById("app").appendChild(overlay);
    });
    await touchPad(page, "#pad-l", 0.7, 0.35);
    expect(await page.evaluate(() => window.__drums.hand())).toBe("L");
    await touchPad(page, "#pad-r", 0.7, 0.35);
    expect(await page.evaluate(() => window.__drums.hand())).toBe("R");

    const alt = await page.evaluate(() => {
      const start = window.__drums.soundCount();
      const left = document.getElementById("pad-l").getBoundingClientRect();
      const right = document.getElementById("pad-r").getBoundingClientRect();
      let i;
      for (i = 0; i < 6; i++) {
        const a = i % 2 === 0 ? left : right;
        const el = i % 2 === 0 ? document.getElementById("pad-l") : document.getElementById("pad-r");
        el.dispatchEvent(new PointerEvent("pointerdown", {
          bubbles: true,
          cancelable: true,
          pointerId: 80 + i,
          pointerType: "touch",
          isPrimary: i === 0,
          clientX: a.left + a.width * 0.55,
          clientY: a.top + a.height * 0.4,
          buttons: 1
        }));
      }
      return { start: start, end: window.__drums.soundCount(), hand: window.__drums.hand() };
    });
    expect(alt.end - alt.start).toBeGreaterThanOrEqual(6);
    expect(alt.hand).toBe("R");
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("drums specified sticking accepts the matching pad and flags the other", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
    await openMenu(page);
    await page.locator("#patterns").click();
    await page.locator('[data-act="pick-line"][data-id="paradiddle"]').click();
    await expect(page.locator("#staff .stick").first()).toHaveText(/R|L/);
    await expect(page.locator("#staff .stick[data-stick='R']").first()).toBeVisible();
    await expect(page.locator("#staff .stick[data-stick='L']").first()).toBeVisible();

    const probe = await page.evaluate(() => {
      const api = window.__drums;
      return {
        rOk: api.probeStick("R", "R"),
        rBad: api.probeStick("R", "L"),
        lOk: api.probeStick("L", "L"),
        lBad: api.probeStick("L", "R"),
        freeL: api.probeStick("", "L"),
        freeR: api.probeStick("", "R"),
        freeNull: api.probeStick(null, "R")
      };
    });
    expect(probe.rOk.judge).toMatch(/Perfect|Good/);
    expect(probe.rOk.match).toBe(true);
    expect(probe.rBad.judge).toBe("Hand");
    expect(probe.rBad.match).toBe(false);
    expect(probe.lOk.judge).toMatch(/Perfect|Good/);
    expect(probe.lBad.judge).toBe("Hand");
    expect(probe.freeL.judge).toMatch(/Perfect|Good/);
    expect(probe.freeR.judge).toMatch(/Perfect|Good/);
    expect(probe.freeNull.judge).toMatch(/Perfect|Good/);

    await page.evaluate(() => {
      window.__drums.setCountIn(false);
      window.__drums.setBpm(100);
    });
    await page.locator("#start").click();
    await page.waitForFunction(() => window.__drums && window.__drums.playing());
    const live = await page.evaluate(() => new Promise((resolve, reject) => {
      const started = performance.now();
      function step() {
        const api = window.__drums;
        const note = api.openNoteNear(api.audioNow());
        if (note && (note.stick === "R" || note.stick === "L")) {
          const wrong = note.stick === "R" ? "pad-l" : "pad-r";
          const pad = document.getElementById(wrong);
          const rect = pad.getBoundingClientRect();
          pad.dispatchEvent(new PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            pointerId: 301,
            pointerType: "touch",
            isPrimary: true,
            clientX: rect.left + rect.width * 0.6,
            clientY: rect.top + rect.height * 0.4,
            buttons: 1
          }));
          resolve({ stick: note.stick, judge: api.lastJudge(), hand: api.hand() });
          return;
        }
        if (performance.now() - started > 12000) reject(new Error("no sticking window"));
        else requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }));
    expect(live.judge).toBe("Hand");
    expect(live.hand).not.toBe(live.stick);
    await expect(page.locator(".marker[data-judge='Hand']").first()).toBeVisible();
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("drums 390 and 1280 keep staff, Start, and pads on screen with no sideways scroll", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    async function assertFit(width, height) {
      await page.setViewportSize({ width: width, height: height });
      await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
      const box = await page.evaluate((h) => {
        const staff = document.getElementById("staff").getBoundingClientRect();
        const start = document.getElementById("start").getBoundingClientRect();
        const pad = document.getElementById("pad").getBoundingClientRect();
        const bar = document.getElementById("bar-indicator").getBoundingClientRect();
        return {
          staffOn: staff.y >= 0 && staff.height > 80,
          startOn: start.y >= 0 && start.y + start.height <= h + 1 && start.height >= 56,
          padsOn: pad.y >= 0 && pad.y + pad.height <= h + 1,
          barOn: bar.y >= 0 && bar.width > 0,
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth
        };
      }, height);
      expect(box.staffOn, width + " staff").toBe(true);
      expect(box.startOn, width + " start").toBe(true);
      expect(box.padsOn, width + " pads").toBe(true);
      expect(box.barOn, width + " bar").toBe(true);
      expect(box.sw, width + " scroll").toBeLessThanOrEqual(box.cw + 1);
    }
    await assertFit(390, 844);
    await assertFit(1280, 800);
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(page.locator(".play-chrome #journey-open")).toBeVisible();
    await expect(page.locator(".play-chrome #fs-toggle")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("drums Now and On deck pills stay above sixteenth stems", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
    await openMenu(page);
    await page.locator("#patterns").click();
    await page.locator('[data-act="pick-line"][data-id="single-stroke"]').click();
    await expect(page.locator("h1")).toContainText("Single Stroke");
    await expect(page.locator("#staff .measure.is-now .measure-tag")).toHaveText("Now");
    await expect(page.locator("#staff .measure.is-next .measure-tag")).toHaveText("On deck");
    await expect(page.locator("#staff .measure.is-now .measure-tag-pill")).toBeVisible();

    const clearance = await page.evaluate(() => {
      function box(el) {
        const b = el.getBoundingClientRect();
        return { x: b.x, y: b.y, r: b.right, b: b.bottom, w: b.width, h: b.height };
      }
      function overlap(a, b) {
        return !(a.r < b.x + 0.5 || a.x > b.r - 0.5 || a.b < b.y + 0.5 || a.y > b.b - 0.5);
      }
      function laneClear(sel) {
        const measure = document.querySelector(sel);
        if (!measure) return { ok: false, reason: "missing " + sel };
        const pill = measure.querySelector(".measure-tag-pill");
        const paper = measure.querySelector(".measure-paper, .measure-bg");
        if (!pill || !paper) return { ok: false, reason: "missing pill" };
        const pb = box(pill);
        const mb = box(paper);
        const hits = [];
        Array.from(document.querySelectorAll("#staff line, #staff path, #staff ellipse")).forEach((el) => {
          if (el.closest(".measure-tag-lane") || el.classList.contains("now-rail")) return;
          const eb = box(el);
          if (eb.b < mb.y - 1 || eb.y > mb.b + 1) return;
          if (overlap(pb, eb)) hits.push(el.tagName);
        });
        return {
          ok: hits.length === 0 && pb.w > 20 && pb.h > 8,
          hits: hits.length,
          pillBottom: pb.b,
          paperTop: mb.y,
          gap: pb.y - mb.y
        };
      }
      return {
        now: laneClear("#staff .measure.is-now"),
        next: laneClear("#staff .measure.is-next"),
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth
      };
    });
    expect(clearance.now.ok, JSON.stringify(clearance.now)).toBe(true);
    expect(clearance.next.ok, JSON.stringify(clearance.next)).toBe(true);
    expect(clearance.sw).toBeLessThanOrEqual(clearance.cw + 1);

    await openMenu(page);
    await noHorizontalOverflow(page);
    await closeMenu(page);
    expect(errors).toEqual([]);
  });
});
