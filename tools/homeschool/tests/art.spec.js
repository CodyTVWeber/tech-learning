import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { clickKitMuteExpectQuiet, offlineReloadToddler, waitForSplashGone } from "./helpers.js";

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
      vsInner: root.scrollWidth <= window.innerWidth,
      sw: root.scrollWidth,
      cw: root.clientWidth,
      iw: window.innerWidth,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBe(true);
  expect(box.body).toBe(true);
  expect(box.vsInner, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
}

async function minTarget(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(44);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(44);
  return box;
}

async function openStudioMenu(page) {
  const btn = page.locator("#menu-btn");
  if (await btn.isVisible()) {
    const expanded = await btn.getAttribute("aria-expanded");
    if (expanded !== "true") await btn.click();
    await expect(page.locator("#atelier-menu")).toBeVisible();
  }
}

async function seedOnboarded(page, band) {
  await page.addInitScript(({ bandId }) => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
      if (bandId) localStorage.setItem("hs.band", bandId);
      const key = "hs.progress.standalone.art";
      localStorage.setItem(
        key,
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
  }, { bandId: band || "" });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone art shows a band picker, then the scenic journey on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/art/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Who is in the studio");
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("#band-chip")).toBeHidden();
  await expect(page.locator("#menu-btn")).toBeVisible();
  await expect(page.locator("#menu-btn")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#atelier-menu")).toBeHidden();
  await expect(page.locator("#star-count")).toContainText(/XP/i);
  await minTarget(page, "#menu-btn");
  await openStudioMenu(page);
  await expect(page.locator("#home-btn-top")).toContainText(/Home/i);
  await expect(page.locator("#quiet-btn")).toContainText(/Sound/i);
  await minTarget(page, "#home-btn-top");
  await minTarget(page, "#quiet-btn");
  await page.locator("#menu-btn").click();
  await expect(page.locator("#atelier-menu")).toBeHidden();
  await expect(page.locator(".kicker").first()).toContainText(/Sunlit Atelier/i);
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await expect(page.locator(".atelier-hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMin meet");
  await minTarget(page, "[data-band]");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/art-r1-mobile.png", fullPage: true });

  await page.locator('[data-band="toddler"]').click();
  await expect(page.locator(".studio-buddy, .chameleon, .mascot-wrap img").first()).toBeVisible();
  await expect(page.locator("#onboard-next, #journey")).toBeVisible();
  /* Finish short onboard if shown */
  if (await page.locator("#onboard-next").isVisible()) {
    await page.locator("#onboard-next").click();
    await page.locator('[data-act="onboard-goal"][data-goal="5"]').click();
    await page.locator('[data-act="onboard-skill"][data-skill="new"]').click();
  }
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator("h1")).toContainText("Harbor Studio");
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".journey-path")).toBeVisible();
  await expect(page.locator(".unit-banner").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-landmark")).toHaveCount(0);
  await expect(page.locator(".journey-perch, .journey-mascot-perch").first()).toBeVisible();
  const seam = await page.evaluate(() => {
    const units = Array.from(document.querySelectorAll("#view .journey-unit.map-zone"));
    return units.map((el) => getComputedStyle(el).marginBottom);
  });
  expect(seam.length).toBeGreaterThan(1);
  for (let i = 0; i < seam.length - 1; i++) expect(seam[i]).toBe("-56px");
  expect(seam[seam.length - 1]).toBe("0px");
  await expect(page.locator(".node-btn").first()).toBeVisible();
  await expect(page.locator(".atelier-hero")).toBeHidden();
  await minTarget(page, ".node-btn");
  await minTarget(page, "#menu-btn");
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/art-journey-mobile.png", fullPage: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/art-mobile-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("390 hamburger toggles studio controls with no horizontal scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page, "early");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/art/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#menu-btn")).toBeVisible();
  await expect(page.locator("#atelier-menu")).toBeHidden();
  await expect(page.locator("#star-count")).toBeVisible();
  await expect(page.locator(".atelier-hero")).toBeHidden();
  await expect(page.locator("h1")).toBeVisible();
  await minTarget(page, "#menu-btn");
  await noHorizontalOverflow(page);

  await page.locator("#menu-btn").click();
  await expect(page.locator("#menu-btn")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#atelier-menu")).toBeVisible();
  await expect(page.locator("#home-btn-top")).toBeVisible();
  await expect(page.locator("#quiet-btn")).toBeVisible();
  await expect(page.locator("#band-chip")).toBeVisible();
  await minTarget(page, "#home-btn-top");
  await minTarget(page, "#quiet-btn");
  await minTarget(page, "#band-chip");
  await noHorizontalOverflow(page);

  await page.locator("#menu-btn").click();
  await expect(page.locator("#menu-btn")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#atelier-menu")).toBeHidden();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("open canvas keeps targets and hides the hero strip and mascot", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page, "early");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/art/index.html?band=early#canvas", { waitUntil: "load" });
  await expect(page.locator("#paint")).toBeVisible();
  await expect(page.locator("h1")).toContainText("Paint canvas");
  await expect(page.locator("body")).toHaveAttribute("data-studio", "canvas");
  await expect(page.locator(".atelier-hero")).toBeHidden();
  await expect(page.locator(".studio-buddy, .chameleon, .kingfisher, .peacock, .bowerbird")).toHaveCount(0);
  const paint = await page.locator("#paint").boundingBox();
  expect(paint).toBeTruthy();
  expect(paint.height).toBeGreaterThan(120);
  await minTarget(page, ".swatch");
  await minTarget(page, "#undo");
  await minTarget(page, "#home-btn");
  const touch = await page.locator("#paint").evaluate((el) => getComputedStyle(el).touchAction);
  expect(touch).toBe("none");
  await noHorizontalOverflow(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator("#paint")).toBeVisible();
  await minTarget(page, ".swatch");
  await minTarget(page, "#undo");
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("desktop journey stays on screen with map HUD", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page, "early");
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/art/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Harbor Studio");
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-landmark")).toHaveCount(0);
  await expect(page.locator("#menu-btn")).toBeHidden();
  await expect(page.locator("#home-btn-top")).toBeVisible();
  await expect(page.locator("#quiet-btn")).toBeVisible();
  await expect(page.locator(".atelier-hero")).toBeHidden();
  await expect(page.locator(".studio-buddy, .chameleon").first()).toBeVisible();
  const lead = page.locator(".studio-buddy.is-lead, .chameleon").first();
  await expect(lead).toHaveAttribute("data-mascot", "chameleon");
  const anim = await lead.evaluate((el) => getComputedStyle(el).animationName);
  expect(anim === "none" || anim === "").toBeTruthy();
  const pathBox = await page.locator("#view .journey-stage .journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/art-desktop-1280x800.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("runner hides the atelier bar and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
      localStorage.setItem(
        "hs.progress.Theo.art",
        JSON.stringify({
          stars: 0,
          postcards: [],
          stamps: [],
          done: {},
          journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, doneNodes: {}, testedOut: {}, history: [] },
        })
      );
    } catch (e) {}
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=art&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.atelier-bar")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("h1")).toContainText("Harbor Studio");
  await noHorizontalOverflow(page);
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("color dock, mix pan, and looking wall keep learning paths from the map", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page, "preschool");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/art/index.html?band=preschool", { waitUntil: "load" });
  await waitForSplashGone(page);
  await expect(page.locator("#journey")).toBeVisible();
  await page.locator('.node-btn[data-id="colors"]').click({ force: true });
  await expect(page.locator("body")).toHaveAttribute("data-studio", "colors");
  await expect(page.locator("h1")).toContainText(/Red|Yellow|Blue|Orange|Green|Purple|White|Black/);
  await minTarget(page, ".swatch");
  await page.locator("#hear").click();
  await page.locator("#home-btn").click();
  await expect(page.locator("#journey")).toBeVisible();

  await page.evaluate(() => { location.hash = "mix"; });
  await expect(page.locator("body")).toHaveAttribute("data-studio", "mix");
  await expect(page.locator("h1")).toContainText("What do they make");
  await expect(page.locator(".mix-pan")).toBeVisible();
  await page.locator('.swatch[data-id="red"]').click();
  await page.locator('.swatch[data-id="yellow"]').click();
  await expect(page.locator(".prompt")).toContainText(/orange/i);

  await page.evaluate(() => { location.hash = "looking"; });
  await expect(page.locator("body")).toHaveAttribute("data-studio", "looking");
  await expect(page.locator(".look-frame img")).toBeVisible();
  await expect(page.locator(".look-frame figcaption")).toBeVisible();
  await expect(page.locator("#next")).toBeVisible();
  await minTarget(page, "#next");
  await noHorizontalOverflow(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(page.locator(".look-frame img")).toBeVisible();
  await minTarget(page, "#next");
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("query band and hash open the named studio view", async ({ page }) => {
  await seedOnboarded(page, "upper");
  await page.goto(BASE + "apps/art/index.html?band=upper#looking", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-band", "upper");
  await expect(page.locator("body")).toHaveAttribute("data-studio", "looking");
  await expect(page.locator(".look-frame img")).toBeVisible();
  await page.locator("#home-btn").click();
  await expect(page.locator("h1")).toContainText("Harbor Studio");
  expect(page.url()).toMatch(/band=upper/);
});

test("standalone quiet button reports data-app-quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page, "early");
  await page.goto(BASE + "apps/art/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-app-quiet", "0");
  await openStudioMenu(page);
  await page.locator("#quiet-btn").click();
  await expect(page.locator("html")).toHaveAttribute("data-app-quiet", "1");
  const stored = await page.evaluate(() => ({
    mute: localStorage.getItem("hs.mute"),
    quiet: localStorage.getItem("hs.art.quiet"),
    engine: window.HSAudio && window.HSAudio.quiet,
  }));
  expect(stored.mute).toBe("1");
  expect(stored.quiet).toBe("1");
  expect(stored.engine).toBe(true);
  await openStudioMenu(page);
  await page.locator("#quiet-btn").click();
  await expect(page.locator("html")).toHaveAttribute("data-app-quiet", "0");
  expect(errors).toEqual([]);
});

test("art offline reload with ?band=toddler still opens the studio map", async ({ page, context }) => {
  const errors = [];
  const failed = [];
  onErrors(page, errors);
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (/favicon\.ico/.test(url)) return;
    const err = req.failure();
    failed.push(((err && err.errorText) || "failed") + " " + url);
  });
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        "hs.progress.standalone.art",
        JSON.stringify({
          stars: 0,
          postcards: [],
          stamps: [],
          done: {},
          journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, doneNodes: {}, testedOut: {}, history: [] },
        })
      );
    } catch (e) {}
  });
  await offlineReloadToddler(page, context, "art", failed);
  await expect(page.locator("h1")).toContainText("Harbor Studio");
  await page.goto(BASE + "apps/art/index.html?band=toddler#canvas", { waitUntil: "load" });
  await expect(page.locator("#paint")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(failed.filter((text) => /ERR_FAILED/.test(text))).toEqual([]);
  expect(errors).toEqual([]);
});

test("mascot poses stay static and celebration uses cheer", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page, "toddler");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/art/index.html?band=toddler", { waitUntil: "load" });
  await expect(page.locator("#journey")).toBeVisible();
  const lead = page.locator(".studio-buddy.is-lead, .chameleon").first();
  await expect(lead).toBeVisible();
  await expect(lead).toHaveAttribute("data-mascot", "chameleon");
  const src = await lead.getAttribute("src");
  expect(src).toMatch(/assets\/mascot\/(sit|wave|color-wheel)\.png/);
  expect(src).not.toMatch(/guests\//);
  const transform = await lead.evaluate((el) => getComputedStyle(el).transform);
  expect(transform === "none" || transform === "matrix(1, 0, 0, 1, 0, 0)").toBeTruthy();
  await page.evaluate(() => { location.hash = "colors"; });
  await expect(page.locator("body")).toHaveAttribute("data-studio", "colors");
  await expect(page.locator(".studio-buddy, .chameleon, .kingfisher, .peacock, .bowerbird")).toHaveCount(0);
  await page.locator("#home-btn").click();
  await expect(page.locator("#journey")).toBeVisible();
  await page.locator("#journey-history").click();
  await expect(page.locator("#history")).toBeVisible();
  const hist = page.locator(".studio-buddy, .chameleon").first();
  await expect(hist).toBeVisible();
  await expect(hist).toHaveAttribute("data-mascot", "chameleon");
  const histSrc = await hist.getAttribute("src");
  expect(histSrc).toMatch(/assets\/mascot\/(sit|encourage|charcoal-sketch)\.png/);
  expect(errors).toEqual([]);
});

test("kingfisher guest perches on looking-wall nature units", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
      localStorage.setItem("hs.band", "early");
      localStorage.setItem(
        "hs.progress.standalone.art",
        JSON.stringify({
          stars: 20,
          postcards: [],
          stamps: [],
          done: { colors: 1, shapes: 1, "mix-postcard": 1, "lesson-sun": 1 },
          journey: {
            xp: 80,
            streak: 2,
            lastDay: "",
            doneNodes: { colors: true, shapes: true, mix: true, lesson: true },
            testedOut: { "0": true, "1": true, "2": true, "3": true },
            introSeen: true,
            onboarded: true,
            dailyGoal: 5,
            skill: "new",
            history: [],
          },
        })
      );
    } catch (e) {}
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/art/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator('#journey .journey-unit[data-guest="kingfisher"]').first()).toBeVisible();
  await expect(page.locator('.journey-unit[data-unit="4"]')).not.toHaveClass(/is-locked/);
  await expect(page.locator('img[data-mascot="kingfisher"]').first()).toBeVisible();
  const guestSrc = await page.locator('img[data-mascot="kingfisher"]').first().getAttribute("src");
  expect(guestSrc).toMatch(/assets\/mascot\/guests\/kingfisher\/.+\.png/);
  const guestAnim = await page.locator('img[data-mascot="kingfisher"]').first().evaluate((el) => getComputedStyle(el).animationName);
  expect(guestAnim === "none" || guestAnim === "").toBeTruthy();
  expect(errors).toEqual([]);
});
