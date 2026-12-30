import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { clickKitMuteExpectQuiet } from "./helpers.js";

const BASE = "/tech-learning/homeschool/";
const RAW_BAND = /^(baby|toddler|preschool|early|primary|upper)$/;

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
      inner: root.scrollWidth <= window.innerWidth + 1,
      sw: root.scrollWidth,
      cw: root.clientWidth,
      iw: window.innerWidth,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBe(true);
  expect(box.body).toBe(true);
  expect(box.inner, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
}

async function expectHamburgerClosed(page) {
  const menu = page.locator("#math-menu");
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#math-menu-drawer")).toBeHidden();
  await minTarget(page, "#math-menu");
}

async function toggleHamburger(page) {
  const menu = page.locator("#math-menu");
  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  const drawer = page.locator("#math-menu-drawer");
  await expect(drawer).toBeVisible();
  await expect(page.locator("#math-mute")).toBeVisible();
  await expect(page.locator("#math-reband")).toBeVisible();
  await minTarget(page, "#math-mute");
  await minTarget(page, "#math-reband");
  await noHorizontalOverflow(page);
  await page.locator("#math-menu-close").click();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).toBeHidden();
}

async function minTarget(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(44);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(44);
  const vp = page.viewportSize();
  expect(box.x, selector + " clips left").toBeGreaterThanOrEqual(-1);
  expect(box.y, selector + " clips top").toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width, selector + " clips right").toBeLessThanOrEqual(vp.width + 1);
  return box;
}

async function skipOnboardIfPresent(page) {
  const skip = page.locator("#onboard-skip");
  const map = page.locator(".map-hud");
  await Promise.race([
    skip.waitFor({ state: "visible", timeout: 20000 }),
    map.waitFor({ state: "visible", timeout: 20000 }),
  ]);
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
  }
  await expect(map).toBeVisible();
}

async function expectHumanBandCards(page) {
  const cards = page.locator("[data-band]");
  await expect(cards).toHaveCount(5);
  await expect(page.locator('[data-band="toddler"]')).toContainText(/Little sailors/);
  await expect(page.locator('[data-band="preschool"]')).toContainText(/Harbor hands/);
  await expect(page.locator('[data-band="early"]')).toContainText(/Chart readers/);
  await expect(page.locator('[data-band="primary"]')).toContainText(/Bosun/);
  await expect(page.locator('[data-band="upper"]')).toContainText(/Quartermaster/);
  const cues = await page.locator("[data-band] small").allTextContents();
  expect(cues.length).toBe(5);
  for (const cue of cues) {
    expect(cue.trim().toLowerCase(), "raw band id leaking as subtitle").not.toMatch(RAW_BAND);
  }
  await expect(page.locator("body")).not.toContainText(/Chart table/i);
}

async function expectQuietUntestedNote(page, viewportHeight) {
  const banner = page.locator(".untested-banner");
  await expect(banner).toBeVisible();
  await expect(banner).toHaveText(/Untested, awaiting parent test/);
  const box = await banner.boundingBox();
  expect(box, "untested note box").toBeTruthy();
  expect(box.y, "untested note stays in the top corner, not mid-screen or bottom").toBeLessThan(120);
  expect(box.height, "untested note is not a strip").toBeLessThan(64);
  expect(box.y + box.height).toBeLessThan(viewportHeight / 3);
}

async function expectFullBleedHero(page, minWidth) {
  const hero = page.locator(".voyage-hero-art").first();
  await expect(hero).toBeVisible();
  const box = await hero.boundingBox();
  expect(box.x, "hero should start at the left edge").toBeLessThanOrEqual(2);
  expect(box.width, "hero should be full-bleed").toBeGreaterThanOrEqual(minWidth);
}

async function expectCenteredCta(page, selector) {
  const btn = page.locator(selector).first();
  await expect(btn).toBeVisible();
  const box = await btn.boundingBox();
  const vp = page.viewportSize();
  expect(box.width, selector + " should not be a full-bleed bar").toBeLessThanOrEqual(300);
  const center = box.x + box.width / 2;
  expect(Math.abs(center - vp.width / 2), selector + " should be roughly centered").toBeLessThan(80);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone math shows a band picker, then the scenic chart on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/math/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Treasure Voyage");
  await expectHumanBandCards(page);
  await expectQuietUntestedNote(page, 844);
  await expectFullBleedHero(page, 388);
  const ship = page.locator("img.voyage-hero-art").first();
  await expect(ship).toBeVisible();
  await expect(ship).toHaveAttribute("src", /images\/hero-ship\.png/);
  const shipOk = await ship.evaluate((img) => img.complete && img.naturalWidth > 0);
  expect(shipOk, "hero-ship.png should load").toBe(true);
  await expect(page.locator(".math-buddy").first()).toBeVisible();
  await expect(page.locator('.math-buddy[data-character="octopus"]').first()).toBeVisible();
  await minTarget(page, '[data-band="toddler"]');
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/math-r3-mobile.png" });

  await page.locator('[data-band="toddler"]').click();
  await skipOnboardIfPresent(page);
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator("#streak-flame")).toBeVisible();
  await expect(page.locator("#xp-chip")).toBeVisible();
  await expect(page.locator("#path-meter")).toBeVisible();
  await expect(page.locator("#math-history")).toBeVisible();
  await expect(page.locator(".voyage-island-btn").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-1\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".voyage-trail, .map-landmark, .map-landmark-slot")).toHaveCount(0);
  await expect(page.locator(".trail-perch .math-buddy, .journey-mascot .math-buddy").first()).toBeVisible();
  await expect(page.locator(".unit-banner")).toBeVisible();
  await expect(page.locator(".math-buddy").first()).toBeVisible();
  await expect(page.locator("#math-hear-map")).toBeVisible();
  await expect(page.locator(".voyage-extras-toggle")).toBeVisible();
  await expect(page.locator(".voyage-crew-row")).toBeHidden();
  await expect(page.locator("body")).not.toContainText(/Chart table/i);
  await minTarget(page, ".voyage-island-btn");
  await minTarget(page, "#math-hear-map");
  await minTarget(page, "#math-extras");
  await expectHamburgerClosed(page);
  await toggleHamburger(page);
  await page.locator("#math-extras").click();
  await expect(page.locator(".voyage-crew-row")).toBeVisible();
  await expect(page.locator(".voyage-diff")).toBeVisible();
  await minTarget(page, '[data-diff="steady"]');
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/math-mobile-chart-390x844.png", fullPage: true });

  await page.setViewportSize({ width: 1280, height: 800 });
  await noHorizontalOverflow(page);
  await expect(page.locator("#math-menu")).toBeHidden();
  await expect(page.locator("#math-mute")).toBeVisible();
  const pathBox = await page.locator(".voyage-map-home .journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await page.setViewportSize({ width: 390, height: 844 });
  await expectHamburgerClosed(page);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("Cast off opens a crate and keeps tap targets; mascot stays off play", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/math/index.html?band=toddler", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  await expectHamburgerClosed(page);
  await page.locator(".voyage-island-btn").first().click();
  await expect(page.locator("#math-start")).toBeVisible();
  await minTarget(page, "#math-start");
  await expectCenteredCta(page, "#math-start");
  await expectHamburgerClosed(page);
  await toggleHamburger(page);
  await page.locator("#math-start").click();
  await expect(page.locator(".voyage-cabin h2")).toBeVisible();
  await expect(page.locator(".math-buddy")).toHaveCount(0);
  await minTarget(page, "#math-hear");
  await minTarget(page, "#math-back");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/math-mobile-cabin-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop picker is full-bleed and the chart uses a scenic winding path", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/math/index.html", { waitUntil: "load" });
  await expectHumanBandCards(page);
  await expectQuietUntestedNote(page, 800);
  await expectFullBleedHero(page, 1260);
  const desktopShip = page.locator("img.voyage-hero-art").first();
  await expect(desktopShip).toBeVisible();
  await expect(desktopShip).toHaveAttribute("src", /images\/hero-ship\.png/);
  const picker = await page.locator(".voyage-picker").boundingBox();
  expect(picker.width, "picker must not float as a 696px column").toBeGreaterThan(1200);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/math-r3-desktop.png" });

  await page.goto(BASE + "apps/math/index.html?band=early", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  await expect(page.locator(".voyage-chart")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-3\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".voyage-trail, .map-landmark, .map-landmark-slot")).toHaveCount(0);
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".unit-banner")).toBeVisible();
  await expect(page.locator("#math-menu")).toBeHidden();
  await expect(page.locator("#math-mute")).toBeVisible();
  await expect(page.locator(".voyage-crew-row")).toBeVisible();
  await expect(page.locator("body")).not.toContainText(/Chart table/i);
  const pathBox = await page.locator(".voyage-map-home .journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/math-desktop-chart-1280x800.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("runner hides voyage tools and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=math&band=primary", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator(".voyage-tools")).toHaveCount(0);
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".unit-banner")).toBeVisible();
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/math-mobile-runner-390x844.png", fullPage: true });
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("mascot poses are static PNGs with no CSS animation", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/math/index.html?band=toddler", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  const buddy = page.locator(".math-buddy").first();
  await expect(buddy).toBeVisible();
  await expect(buddy).toHaveAttribute("data-character", "octopus");
  const anim = await buddy.evaluate((el) => {
    const s = getComputedStyle(el);
    return { animationName: s.animationName, animationDuration: s.animationDuration };
  });
  expect(anim.animationName === "none" || anim.animationDuration === "0s").toBeTruthy();
  await expect(buddy).toHaveAttribute("src", /assets\/mascot\//);
  expect(errors).toEqual([]);
});

test("honeybee and nautilus guests are listed with pose fallback", async ({ page }) => {
  const root = "../../";
  const assets = JSON.parse(fs.readFileSync(root + "homeschool/apps/math/assets.json", "utf8"));
  for (const guest of ["honeybee", "nautilus"]) {
    for (const pose of ["sit", "cheer", "celebrate"]) {
      const rel = "assets/mascot/guests/" + guest + "/" + pose + ".png";
      expect(assets.files).toContain(rel);
      expect(fs.existsSync(root + "homeschool/apps/math/" + rel)).toBe(true);
    }
  }
  for (const pose of ["abacus", "compass", "measuring", "juggling-gems", "spyglass", "charting"]) {
    const rel = "assets/mascot/" + pose + ".png";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/math/" + rel)).toBe(true);
  }
  const sw = fs.readFileSync(root + "homeschool/apps/math/sw.js", "utf8");
  expect(sw).toMatch(/hs-math-v31/);
  for (const island of [
    "bond",
    "count",
    "dec",
    "facts",
    "frac",
    "laws",
    "long",
    "match",
    "measure",
    "mix",
    "money",
    "next",
    "peek",
    "place",
    "regroup",
    "rock",
    "rows",
    "sense",
    "shape",
    "share",
    "skip",
    "story",
    "tide",
    "time",
    "times",
  ]) {
    const rel = "assets/lessons/" + island + ".png";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/math/" + rel)).toBe(true);
  }
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/math/index.html?band=preschool", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  const islandArt = page.locator(".voyage-island-btn .voyage-island-pic").first();
  await expect(islandArt).toBeVisible();
  await expect(islandArt).toHaveAttribute("src", /assets\/lessons\/.+\.png/);
  const islandAnim = await islandArt.evaluate((el) => {
    const s = getComputedStyle(el);
    return { animationName: s.animationName, animationDuration: s.animationDuration };
  });
  expect(islandAnim.animationName === "none" || islandAnim.animationDuration === "0s").toBeTruthy();
  expect(await page.evaluate(() => window.MathMascot.guestForIsland("shape"))).toBe("honeybee");
  expect(await page.evaluate(() => window.MathMascot.guestForIsland("count"))).toBe("honeybee");
  expect(await page.evaluate(() => window.MathMascot.guestForIsland("frac"))).toBe("nautilus");
  expect(await page.evaluate(() => window.MathMascot.guestForIsland("long"))).toBe("nautilus");
  expect(await page.evaluate(() => window.MathMascot.guestForIsland("measure"))).toBe("beaver");
  const waveGuest = await page.evaluate(() => window.MathMascot.resolveCharacter("honeybee", "wave"));
  expect(waveGuest).toBe("octopus");
  const sitGuest = await page.evaluate(() => window.MathMascot.resolveCharacter("honeybee", "sit"));
  expect(sitGuest).toBe("honeybee");
  expect(errors).toEqual([]);
});
