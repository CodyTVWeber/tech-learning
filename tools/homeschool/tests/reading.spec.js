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
      sw: root.scrollWidth,
      cw: root.clientWidth,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBe(true);
  expect(box.body).toBe(true);
}

async function minTarget(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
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
  const toddler = await page.locator('[data-band="toddler"]').boundingBox();
  const toddlerRibbon = await page.locator('[data-band="toddler"] .garden-band-ribbon').boundingBox();
  expect(baby && babyRibbon && primary && toddler && toddlerRibbon).toBeTruthy();
  expect(babyRibbon.x - baby.x).toBeLessThan(40);
  expect(toddlerRibbon.x - toddler.x).toBeGreaterThan(toddler.width / 2);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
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
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r1-mobile.png", fullPage: true });

  await page.locator('[data-band="toddler"]').click();
  await expect(page.locator("h1")).toContainText("Garden sounds");
  await expect(page.locator(".garden-lamp")).toBeVisible();
  await expect(page.locator(".garden-path")).toBeVisible();
  await minTarget(page, "#go-sounds");
  await minTarget(page, "#mute-btn");
  const sounds = await page.locator("#go-sounds").boundingBox();
  expect(sounds.height).toBeGreaterThanOrEqual(64);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-mobile-desk-390x844.png", fullPage: true });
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
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-r1-desktop.png", fullPage: true });

  await page.goto(BASE + "apps/reading/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator(".garden-path")).toBeVisible();
  await expect(page.locator(".garden-lamp")).toBeVisible();
  const cols = await page.locator(".garden-path").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/reading-desktop-desk-1280x800.png", fullPage: true });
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
