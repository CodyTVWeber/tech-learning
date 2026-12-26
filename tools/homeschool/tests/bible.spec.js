import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { clickKitMuteExpectQuiet } from "./helpers.js";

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
    const iw = window.innerWidth;
    return {
      rootOk: root.scrollWidth <= iw + 1 && root.scrollWidth <= root.clientWidth + 1,
      bodyOk: body.scrollWidth <= iw + 1 && body.scrollWidth <= body.clientWidth + 1,
      sw: root.scrollWidth,
      cw: root.clientWidth,
      iw,
    };
  });
  expect(box.rootOk, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
  expect(box.bodyOk).toBe(true);
}

async function minTarget(page, selector) {
  const loc = page.locator(selector).first();
  await expect(loc).toBeVisible();
  await loc.scrollIntoViewIfNeeded();
  const box = await loc.boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(44);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(44);
  return box;
}

async function skipOnboard(page) {
  const skip = page.locator("[data-act='onboard-skip']");
  if (await skip.count()) {
    await skip.evaluate((el) => el.click());
  } else if (await page.locator("[data-act='onboard-done']").count()) {
    await page.locator("[data-act='onboard-done']").evaluate((el) => el.click());
  } else if (await page.locator("[data-act='onboard-next']").count()) {
    await page.locator("[data-act='onboard-next']").evaluate((el) => el.click());
    const goal = page.locator("[data-act='onboard-goal']").first();
    if (await goal.count()) await goal.evaluate((el) => el.click());
    const done = page.locator("[data-act='onboard-done']");
    if (await done.count()) await done.evaluate((el) => el.click());
  }
  await expect(page.locator("#journey")).toBeVisible({ timeout: 10000 });
}

async function openMenu(page) {
  const btn = page.locator(".journey-sheet .menu-btn, .study-stage .menu-btn, .map-mast .menu-btn, .menu-btn").locator("visible=true").first();
  await btn.click();
  await expect(page.locator("#hill-menu")).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone bible shows a band picker, then the scenic journey", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/bible/index.html", { waitUntil: "load" });
  await expect(page.locator("h1, h2").first()).toContainText(/Shepherd|climb|Hi|path/i);
  await expect(page.locator(".untested-banner")).toHaveText(/Untested, awaiting parent test/);
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".colophon")).toBeVisible();
  await expect(page.locator(".lion-buddy, .mascot-wrap img").first()).toBeVisible();
  await expect(page.locator("[data-band]").first()).toBeVisible();

  const blurbs = await page.locator(".picker button span").evaluateAll((els) =>
    els.map((el) => {
      const s = getComputedStyle(el);
      return {
        font: parseFloat(s.fontSize),
        width: el.parentElement.getBoundingClientRect().width,
        height: el.parentElement.getBoundingClientRect().height,
        band: el.parentElement.getAttribute("data-band"),
      };
    })
  );
  expect(blurbs.length).toBe(6);
  for (const b of blurbs) {
    expect(b.font, b.band + " blurb px").toBeGreaterThanOrEqual(14);
  }
  const baby = blurbs.find((b) => b.band === "baby");
  const upper = blurbs.find((b) => b.band === "upper");
  expect(upper.width).toBeGreaterThan(baby.width);
  expect(upper.height).toBeGreaterThan(baby.height);
  await minTarget(page, '[data-band="upper"]');
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-lion-picker-390.png", fullPage: true });

  await page.locator('[data-band="toddler"]').click();
  await skipOnboard(page);
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".journey-path, #journey-path")).toBeVisible();
  await expect(page.locator(".lion-buddy").first()).toBeVisible();
  await expect(page.locator(".unit-banner").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-landmarks, .map-landmark")).toHaveCount(0);
  await expect(page.locator(".journey-mascot .lion-buddy, .journey-mascot.perch .lion-buddy").first()).toBeVisible();
  await minTarget(page, ".node-btn");
  await minTarget(page, ".hud-history");
  await minTarget(page, ".map-mast .menu-btn");

  const mascotMotion = await page.locator(".lion-buddy").first().evaluate((el) => {
    const s = getComputedStyle(el);
    return { animation: s.animationName, transform: s.transform };
  });
  expect(mascotMotion.animation === "none" || mascotMotion.animation === "").toBe(true);

  const lessonArt = page.locator(".journey-node .node-art, .journey-node .lesson-art");
  await expect(lessonArt.first()).toBeVisible();
  expect(await lessonArt.count()).toBeGreaterThanOrEqual(3);
  const artSrc = await lessonArt.first().getAttribute("src");
  expect(artSrc).toMatch(/assets\/lessons\/.+\.png/);
  const artMotion = await lessonArt.first().evaluate((el) => {
    const s = getComputedStyle(el);
    return { animation: s.animationName, transform: s.transform };
  });
  expect(artMotion.animation === "none" || artMotion.animation === "").toBe(true);
  expect(artMotion.transform === "none" || artMotion.transform === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);

  const cta = await page.locator(".history-link, .btn-primary").first().evaluate((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      align: s.textAlign,
      justify: s.justifyContent,
      radius: parseFloat(s.borderRadius),
      width: r.width,
      height: r.height,
    };
  });
  expect(cta.height).toBeGreaterThanOrEqual(44);
  expect(cta.width).toBeLessThanOrEqual(300);
  expect(cta.radius).toBeGreaterThanOrEqual(14);

  await page.screenshot({ path: "/opt/cursor/artifacts/bible-lion-journey-390.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("journey HUD and hamburger reach study paths", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
  await skipOnboard(page);
  await expect(page.locator(".map-hud .streak-chip")).toBeVisible();
  await expect(page.locator(".map-hud .xp-chip")).toBeVisible();
  await expect(page.locator(".hud-progress")).toBeVisible();
  await openMenu(page);
  await expect(page.locator('#hill-menu [data-go="memory"]')).toBeVisible();
  await page.locator('#hill-menu [data-go="memory"]').click();
  await expect(page.locator("#verse-full")).toBeVisible();
  await expect(page.locator(".study-stage .mascot-wrap")).toHaveCount(0);
  await expect(page.locator(".verse-card")).toBeVisible();
  await minTarget(page, "#choices .choice, #choices .btn");
  await page.locator(".fold.settings summary").click();
  await minTarget(page, '[data-tr="kjv"]');
  await page.locator('[data-tr="web"]').click();
  await expect(page.locator('[data-tr="web"]')).toHaveClass(/on/);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-lion-memory-390.png" });
  expect(errors).toEqual([]);
});

test("stories, books, and heart paths stay on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
  await skipOnboard(page);

  await openMenu(page);
  await page.locator('#hill-menu [data-go="stories"]').click();
  await expect(page.locator("h2")).toContainText(/first light|Lamb/i);
  await minTarget(page, ".row");
  await page.locator(".row").first().click();
  await expect(page.locator(".lead")).toBeVisible();
  await minTarget(page, "[data-storydone], [data-speak]");

  await openMenu(page);
  await page.locator('#hill-menu [data-go="books"]').click();
  await expect(page.locator("h2")).toContainText(/Books of the Bible/);
  await minTarget(page, "[data-act='bookquiz']");

  await openMenu(page);
  await page.locator('#hill-menu [data-go="character"]').click();
  await expect(page.locator("h2")).toContainText(/Character qualities/);
  await minTarget(page, "[data-qual]");
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("desktop journey stays on screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/bible/index.html", { waitUntil: "load" });
  await expect(page.locator(".picker [data-band]")).toHaveCount(6);
  await expect(page.locator(".colophon")).toBeVisible();
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-lion-picker-1280.png", fullPage: true });

  await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
  await skipOnboard(page);
  await expect(page.locator(".journey-path")).toBeVisible();
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-landmarks, .map-landmark")).toHaveCount(0);
  const pathBox = await page.locator(".journey-stage .journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-lion-desktop.png", fullPage: true });
});

test("runner hides the mast and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.setItem("hs.progress.Theo.bible", JSON.stringify({
        journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, cleared: {}, placed: 0, dailyGoal: 5 },
        done: { memory: {}, stories: {}, books: {}, character: {} },
        sheep: [], lanterns: 0, stars: 0, translation: "kjv"
      }));
    } catch (e) {}
  });
  await page.goto(BASE + "Theo/play.html?app=bible&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.mast")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("#journey")).toBeVisible({ timeout: 10000 });
  await expect(page.locator("#stage")).toContainText(/gather the sheep|Journey|Memory|path/i);
  await noHorizontalOverflow(page);
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("band query and hash screens survive a reload", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.addInitScript(() => {
    try {
      const key = "hs.progress.standalone.bible";
      localStorage.setItem(key, JSON.stringify({
        journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, cleared: {}, placed: 0, dailyGoal: 5 },
        done: { memory: {}, stories: {}, books: {}, character: {} },
        sheep: [], lanterns: 0, stars: 0, translation: "kjv"
      }));
    } catch (e) {}
  });
  await page.goto(BASE + "apps/bible/index.html?band=preschool#memory", { waitUntil: "load" });
  await expect(page.locator("#verse-full")).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/band-preschool/);
  await page.reload({ waitUntil: "load" });
  await expect(page.locator("#verse-full")).toBeVisible();
  await page.locator(".fold.settings summary").click();
  await expect(page.locator('[data-tr="kjv"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("baby pasture speaks only after Hear (ask-to-listen)", async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("hs.progress.standalone.bible", JSON.stringify({
        journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, cleared: {}, placed: 0, dailyGoal: 5 },
        done: { memory: {}, stories: {}, books: {}, character: {} },
        sheep: [], lanterns: 0, stars: 0, translation: "kjv"
      }));
    } catch (e) {}
    window.__spoken = [];
    function note(u) {
      window.__spoken.push(String((u && (u.text || u.utteranceText)) || ""));
    }
    if (typeof window.SpeechSynthesisUtterance !== "function") {
      window.SpeechSynthesisUtterance = function SpeechSynthesisUtterance(text) {
        this.text = String(text || "");
      };
    }
    const proto = window.SpeechSynthesis && window.SpeechSynthesis.prototype;
    if (proto && typeof proto.speak === "function") {
      proto.speak = function (u) { note(u); };
      proto.cancel = function () {};
    } else {
      window.speechSynthesis = {
        cancel() {},
        speak(u) { note(u); },
        getVoices() { return []; },
        addEventListener() {},
        removeEventListener() {},
      };
    }
  });
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/bible/index.html?band=baby#memory", { waitUntil: "load" });
  await expect(page.locator("[data-sheep]")).toBeVisible();
  await page.waitForTimeout(400);
  const before = await page.evaluate(() => (window.__spoken || []).join(" "));
  expect(before.length).toBe(0);
  await page.locator("[data-speak]").click();
  await page.waitForFunction(
    () => (window.__spoken || []).some((line) => String(line).length > 8),
    null,
    { timeout: 10000 }
  );
  const spoken = await page.evaluate(() => (window.__spoken || []).join(" "));
  expect(spoken.length).toBeGreaterThan(8);
  await minTarget(page, "[data-sheep]");
  expect(errors).toEqual([]);
});

test("mascot assets are listed and cache version bumped", async () => {
  const root = "../../";
  const assets = JSON.parse(fs.readFileSync(root + "homeschool/apps/bible/assets.json", "utf8"));
  for (const pose of [
    "sit",
    "wave",
    "cheer",
    "celebrate",
    "encourage",
    "shepherd-staff",
    "oil-lamp",
    "open-scroll",
    "harp-listening",
    "lantern-path",
    "resting-hillside"
  ]) {
    expect(assets.files).toContain("assets/mascot/" + pose + ".png");
    expect(fs.existsSync(root + "homeschool/apps/bible/assets/mascot/" + pose + ".png")).toBe(true);
  }
  for (const guest of ["lamb", "donkey", "dove"]) {
    for (const pose of ["sit", "cheer", "celebrate"]) {
      const rel = "assets/mascot/guests/" + guest + "/" + pose + ".png";
      expect(assets.files).toContain(rel);
      expect(fs.existsSync(root + "homeschool/apps/bible/" + rel)).toBe(true);
    }
  }
  const lessonSample = [
    "welcome-fold",
    "mem-gen1-1",
    "story-creation",
    "book-genesis",
    "book-quiz",
    "qual-love",
  ];
  for (const id of lessonSample) {
    const rel = "assets/lessons/" + id + ".png";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/bible/" + rel)).toBe(true);
  }
  expect(assets.files.filter((f) => f.startsWith("assets/lessons/")).length).toBe(60);
  const sw = fs.readFileSync(root + "homeschool/apps/bible/sw.js", "utf8");
  expect(sw).toMatch(/hs-bible-v28/);
  for (let i = 0; i <= 5; i++) {
    const rel = "assets/img/bg-unit-" + i + ".webp";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/bible/" + rel)).toBe(true);
  }
  const cfg = JSON.parse(fs.readFileSync(root + "homeschool/apps/bible/.ai/ui/config.json", "utf8"));
  expect(cfg.critics).toEqual([
    "era",
    "anti-ai-slop",
    "lovability",
    "motion",
    "journey-progress",
    "peak-end",
    "audio-craft",
    "progressive-learning",
  ]);
});

test("topical guests perch on matching units and fall back for wave", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
  await skipOnboard(page);
  const guests = await page.evaluate(() => Object.keys(window.BibleMascot.GUESTS).sort());
  expect(guests).toEqual(["donkey", "dove", "lamb"]);
  expect(await page.evaluate(() => window.BibleJourney.guestForUnit(1))).toBe("lamb");
  expect(await page.evaluate(() => window.BibleJourney.guestForUnit(2))).toBe("donkey");
  expect(await page.evaluate(() => window.BibleJourney.guestForUnit(4))).toBe("dove");
  await expect(page.locator('.journey-unit[data-unit="1"]')).toHaveAttribute("data-guest", "lamb");
  const lamb = page.locator('.journey-unit[data-unit="1"] .bible-guest[data-guest="lamb"]').first();
  await expect(lamb).toBeVisible();
  await expect(lamb).toHaveAttribute("src", /assets\/mascot\/guests\/lamb\//);
  const still = await lamb.evaluate((el) => {
    const s = getComputedStyle(el);
    return { animationName: s.animationName, transform: s.transform };
  });
  expect(still.animationName === "none" || still.animationName === "").toBeTruthy();
  expect(still.transform === "none" || still.transform === "matrix(1, 0, 0, 1, 0, 0)").toBeTruthy();
  const waveMarkup = await page.evaluate(() =>
    window.BibleMascot.wrap("wave", "", { guest: "lamb" })
  );
  expect(waveMarkup).toMatch(/assets\/mascot\/wave\.png/);
  expect(waveMarkup).not.toMatch(/bible-guest/);
  expect(errors).toEqual([]);
});
