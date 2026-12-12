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
    return {
      root: root.scrollWidth <= root.clientWidth + 1,
      body: body.scrollWidth <= body.clientWidth + 1,
      inner: root.scrollWidth <= window.innerWidth,
      sw: root.scrollWidth,
      cw: root.clientWidth,
      iw: window.innerWidth,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBe(true);
  expect(box.body).toBe(true);
  expect(box.inner, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
}

async function minTarget(page, selector) {
  const loc = page.locator(selector).first();
  await expect(loc, selector).toBeVisible();
  const box = await loc.boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(56);
  return box;
}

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

test("standalone reading shows a band picker, then the desk on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/reading/index.html", { waitUntil: "load" });
  await assertPickerCraft(page);
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r3-picker-390x844.png", fullPage: true });

  await expect(page.locator(".garden-hero svg #gh-plate")).toHaveCount(1);
  const stems = await page.locator('.garden-hero svg path[fill="none"]').count();
  expect(stems, "primer plate should draw ink stems, not only filled blobs").toBeGreaterThan(8);

  await page.locator('[data-band="toddler"]').click();
  await expect(page.locator("h1")).toContainText("Garden sounds");
  await expect(page.locator(".garden-lamp")).toBeVisible();
  await expect(page.locator(".garden-path")).toBeVisible();
  await minTarget(page, "#go-sounds");
  await expect(page.locator("#garden-menu")).toBeVisible();
  await expect(page.locator("#garden-menu-drawer")).toBeHidden();
  await minTarget(page, "#garden-menu");
  await page.locator("#garden-menu").click();
  await expect(page.locator("#garden-menu-drawer")).toBeVisible();
  await expect(page.locator("#garden-menu")).toHaveAttribute("aria-expanded", "true");
  await minTarget(page, "#mute-btn");
  await minTarget(page, "#switch-plot");
  await page.locator("#garden-menu").click();
  await expect(page.locator("#garden-menu-drawer")).toBeHidden();
  const sounds = await page.locator("#go-sounds").boundingBox();
  expect(sounds.height).toBeGreaterThanOrEqual(64);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r3-mobile.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("Sound beds keep 56px targets and hide letters until a match", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/reading/index.html?band=toddler", { waitUntil: "load" });
  await page.locator("#go-sounds").click();
  await expect(page.locator(".garden-sound").first()).toBeVisible();
  await expect(page.locator(".garden-flowers .garden-letter").first()).toBeHidden();
  await minTarget(page, ".garden-sound");
  await minTarget(page, "#hear");
  await minTarget(page, "#back-home");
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
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-mobile-sounds-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop desk uses two plot columns and stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/reading/index.html", { waitUntil: "load" });
  await assertPickerCraft(page);
  const pickerCols = await page.locator(".garden-picker").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(pickerCols.split(" ").length).toBeGreaterThanOrEqual(2);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r3-picker-1280x800.png", fullPage: true });

  await page.goto(BASE + "apps/reading/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator(".garden-path")).toBeVisible();
  await expect(page.locator(".garden-lamp")).toBeVisible();
  await expect(page.locator("#garden-menu")).toHaveCount(0);
  await expect(page.locator("#mute-btn")).toBeVisible();
  const cols = await page.locator(".garden-path").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await expect(page.locator(".garden-hero svg #gh-plate")).toHaveCount(1);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r3-desktop.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("phone hamburger toggles secondary chrome with no horizontal scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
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
  await noHorizontalOverflow(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/reading/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#garden-menu")).toHaveCount(0);
  await expect(page.locator("#mute-btn")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("runner hides the desk mute and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=reading&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator(".garden-mute")).toHaveCount(0);
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("h1")).toBeVisible();
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-mobile-runner-390x844.png", fullPage: true });
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});
