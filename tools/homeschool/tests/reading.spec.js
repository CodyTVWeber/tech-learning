import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { clickKitMuteExpectQuiet } from "./helpers.js";
import {
  READING_BASE as BASE,
  seedOnboarded,
  onErrors,
  noHorizontalOverflow,
  minTarget,
} from "./reading-helpers.js";

async function assertPickerCraft(page) {
  await expect(page.locator("h1")).toContainText("Pick a band");
  await expect(page.locator(".garden-kicker")).toHaveCount(0);
  await expect(page.getByText(/Letterpress desk/i)).toHaveCount(0);
  await expect(page.locator('[data-band="primary"] strong')).toHaveText("Primary");
  await expect(page.locator('[data-band="toddler"] strong')).toHaveText("Toddler");
  await expect(page.locator('[data-band="baby"] strong')).toHaveText("Baby");
  await expect(page.locator(".garden-band")).toHaveCount(6);

  const banner = page.locator(".untested-banner");
  await expect(banner).toHaveText(/Untested, awaiting parent test/);
  await expect(banner).toBeVisible();
  const bannerPos = await banner.evaluate((el) => getComputedStyle(el).position);
  expect(bannerPos, "untested copy must not be a sticky/fixed bar").not.toMatch(/sticky|fixed/);

  const paint = await page.locator('[data-band="primary"]').evaluate((el) => {
    const bg = getComputedStyle(el).backgroundColor;
    const m = bg.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
    if (!m) return { bg: bg, lum: 0 };
    const r = Number(m[1]) / 255;
    const g = Number(m[2]) / 255;
    const b = Number(m[3]) / 255;
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    return { bg: bg, lum: lum };
  });
  expect(paint.lum, "parchment card luminance vs orange slab " + paint.bg).toBeGreaterThan(0.72);

  const baby = await page.locator('[data-band="baby"]').boundingBox();
  const babyRibbon = await page.locator('[data-band="baby"] .garden-band-ribbon').boundingBox();
  const primary = await page.locator('[data-band="primary"]').boundingBox();
  const primaryRibbon = await page.locator('[data-band="primary"] .garden-band-ribbon').boundingBox();
  const toddler = await page.locator('[data-band="toddler"]').boundingBox();
  const toddlerRibbon = await page.locator('[data-band="toddler"] .garden-band-ribbon').boundingBox();
  expect(baby && babyRibbon && primary && primaryRibbon && toddler && toddlerRibbon).toBeTruthy();
  expect(babyRibbon.x - baby.x).toBeLessThan(40);
  expect(toddlerRibbon.x - toddler.x).toBeGreaterThan(toddler.width / 2);

  const primaryStrong = await page.locator('[data-band="primary"] strong').boundingBox();
  expect(primaryStrong).toBeTruthy();
  expect(primaryRibbon.y + primaryRibbon.height, "maroon ribbon must sit above Primary").toBeLessThanOrEqual(
    primaryStrong.y + 2
  );
  expect(primaryRibbon.x + primaryRibbon.width, "maroon ribbon must not cover the P").toBeLessThanOrEqual(
    primaryStrong.x + 2
  );
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone reading shows a band picker, then the Journey map on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/reading/index.html", { waitUntil: "load" });
  await assertPickerCraft(page);
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await noHorizontalOverflow(page, expect);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r3-picker-390x844.png", fullPage: true });

  const hero = page.locator("img.garden-hero").first();
  await expect(hero).toBeVisible();
  await expect(hero).toHaveAttribute("src", /images\/hero-garden\.png/);
  const heroOk = await hero.evaluate((img) => img.complete && img.naturalWidth > 0);
  expect(heroOk, "hero-garden.png should load").toBe(true);

  await page.locator('[data-band="toddler"]').click();
  await expect(page.locator("#onboard")).toBeVisible();
  await page.locator("#onboard-skip").click();
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator("h1")).toContainText("Garden sounds");
  await expect(page.locator(".journey-path")).toBeVisible();
  await expect(page.locator(".journey-hud")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .journey-landmarks, .map-landmark")).toHaveCount(0);
  await expect(page.locator(".owl-perch, .journey-mascot .owl-buddy").first()).toBeVisible();
  await expect(page.locator(".owl-buddy")).toBeVisible();
  await minTarget(page, expect, "#go-sounds");
  await expect(page.locator("#garden-menu")).toBeVisible();
  await expect(page.locator("#garden-menu-drawer")).toBeHidden();
  await minTarget(page, expect, "#garden-menu");
  await page.locator("#garden-menu").click();
  await expect(page.locator("#garden-menu-drawer")).toBeVisible();
  await expect(page.locator("#garden-menu")).toHaveAttribute("aria-expanded", "true");
  await minTarget(page, expect, "#mute-btn");
  await minTarget(page, expect, "#switch-plot");
  await page.locator("#garden-menu").click();
  await expect(page.locator("#garden-menu-drawer")).toBeHidden();
  const sounds = await page.locator("#go-sounds").boundingBox();
  expect(sounds.height).toBeGreaterThanOrEqual(64);
  await noHorizontalOverflow(page, expect);
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r3-mobile.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("Sound beds keep 56px targets and hide letters until a match", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.addInitScript(seedOnboarded());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/reading/index.html?band=toddler", { waitUntil: "load" });
  await page.locator("#go-sounds").click();
  await expect(page.locator(".garden-sound").first()).toBeVisible();
  await expect(page.locator(".owl-buddy")).toHaveCount(0);
  await expect(page.locator(".garden-flowers .garden-letter").first()).toBeHidden();
  await minTarget(page, expect, ".garden-sound");
  await minTarget(page, expect, "#hear");
  await minTarget(page, expect, "#back-home");
  const tilePaint = await page.locator(".garden-flowers > button").first().evaluate((el) => {
    const bg = getComputedStyle(el).backgroundColor;
    const fg = getComputedStyle(el).color;
    function lum(c) {
      const m = String(c).match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
      if (!m) return 0;
      const r = Number(m[1]) / 255;
      const g = Number(m[2]) / 255;
      const b = Number(m[3]) / 255;
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
    return { bg: bg, fg: fg, bgLum: lum(bg), fgLum: lum(fg) };
  });
  expect(tilePaint.bgLum, "phonics tile face should stay cream, not a dark slab " + tilePaint.bg).toBeGreaterThan(0.78);
  expect(tilePaint.fgLum, "phonics tile ink should stay dark " + tilePaint.fg).toBeLessThan(0.35);
  await noHorizontalOverflow(page, expect);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-mobile-sounds-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop Journey map stays on screen with HUD and trail", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/reading/index.html", { waitUntil: "load" });
  await assertPickerCraft(page);
  const pickerCols = await page.locator(".garden-picker").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(pickerCols.split(" ").length).toBeGreaterThanOrEqual(2);
  await noHorizontalOverflow(page, expect);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r3-picker-1280x800.png", fullPage: true });

  await page.addInitScript(seedOnboarded());
  await page.goto(BASE + "apps/reading/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".journey-path")).toBeVisible();
  await expect(page.locator(".journey-hud")).toBeVisible();
  await expect(page.locator(".unit-banner").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-2\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .journey-landmarks, .map-landmark")).toHaveCount(0);
  await expect(page.locator(".garden-lamp")).toBeVisible();
  await expect(page.locator("#garden-menu")).toHaveCount(0);
  await expect(page.locator("#mute-btn")).toBeVisible();
  await expect(page.locator(".owl-buddy").first()).toBeVisible();
  const pathBox = await page.locator("#reading-root .garden-path.journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  const seam = await page.evaluate(() => {
    const units = Array.from(document.querySelectorAll("#reading-root .journey-unit"));
    return units.map((el) => getComputedStyle(el).marginBottom);
  });
  expect(seam.length).toBeGreaterThan(1);
  for (let i = 0; i < seam.length - 1; i++) expect(seam[i]).toBe("-56px");
  expect(seam[seam.length - 1]).toBe("0px");
  await noHorizontalOverflow(page, expect);
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r3-desktop.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("phone hamburger toggles secondary chrome with no horizontal scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.addInitScript(seedOnboarded());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/reading/index.html?band=toddler", { waitUntil: "load" });
  await expect(page.locator("#garden-menu")).toBeVisible();
  await expect(page.locator("#go-sounds")).toBeVisible();
  await expect(page.locator("#garden-menu-drawer")).toBeHidden();
  await page.locator("#garden-menu").click();
  await expect(page.locator("#garden-menu-drawer")).toBeVisible();
  await expect(page.getByRole("dialog", { name: "Garden menu" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#garden-menu-drawer")).toBeHidden();
  await noHorizontalOverflow(page, expect);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/reading/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#garden-menu")).toHaveCount(0);
  await expect(page.locator("#mute-btn")).toBeVisible();
  await noHorizontalOverflow(page, expect);
  expect(errors).toEqual([]);
});

test("runner hides the desk mute and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.addInitScript(seedOnboarded());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=reading&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator(".garden-mute")).toHaveCount(0);
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("h1")).toBeVisible();
  await noHorizontalOverflow(page, expect);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-mobile-runner-390x844.png", fullPage: true });
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("assets list owl mascot poses, lesson beds, and cache bump", async ({ page }) => {
  await page.goto(BASE + "apps/reading/index.html", { waitUntil: "load" });
  const assets = await page.evaluate(async () => {
    const res = await fetch(new URL("./assets.json", location.href));
    return res.json();
  });
  const sw = await page.evaluate(async () => {
    const res = await fetch(new URL("./sw.js", location.href));
    return res.text();
  });
  for (const pose of [
    "sit",
    "wave",
    "cheer",
    "celebrate",
    "encourage",
    "lantern",
    "quill",
    "stack-books",
    "perched-listening",
    "bookmark",
    "scroll"
  ]) {
    expect(assets.files).toContain("assets/mascot/" + pose + ".png");
  }
  for (const pose of ["sit", "cheer", "celebrate"]) {
    expect(assets.files).toContain("assets/mascot/guests/hedgehog/" + pose + ".png");
  }
  for (const bed of [
    "sounds",
    "blends",
    "books",
    "cvc",
    "helpers",
    "digraphs",
    "silent-e",
    "teams",
    "vocab",
    "r-controlled",
    "multisyllable",
    "timer",
    "comprehend",
  ]) {
    expect(assets.files).toContain("assets/lessons/" + bed + ".png");
  }
  expect(assets.files).toContain("mascot.js");
  expect(assets.files).toContain("journey.js");
  expect(sw).toMatch(/hs-reading-v29/);
});
