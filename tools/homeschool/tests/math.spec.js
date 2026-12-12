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
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(56);
  const vp = page.viewportSize();
  expect(box.x, selector + " clips left").toBeGreaterThanOrEqual(-1);
  expect(box.y, selector + " clips top").toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width, selector + " clips right").toBeLessThanOrEqual(vp.width + 1);
  return box;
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

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone math shows a band picker, then the chart on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/math/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Treasure Voyage");
  await expectHumanBandCards(page);
  await expectQuietUntestedNote(page, 844);
  await expectFullBleedHero(page, 388);
  await expect(page.locator(".voyage-schooner")).toBeVisible();
  await minTarget(page, '[data-band="toddler"]');
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/math-r3-mobile.png" });

  await page.locator('[data-band="toddler"]').click();
  await expect(page.locator("h1")).toContainText("Treasure Voyage");
  await expect(page.locator(".voyage-island-btn").first()).toBeVisible();
  await expect(page.locator(".voyage-compass")).toBeVisible();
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
  await page.setViewportSize({ width: 390, height: 844 });
  await expectHamburgerClosed(page);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("Cast off opens a crate and keeps 56px targets", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/math/index.html?band=toddler", { waitUntil: "load" });
  await expectHamburgerClosed(page);
  await page.locator(".voyage-island-btn").first().click();
  await expect(page.locator("#math-start")).toBeVisible();
  await minTarget(page, "#math-start");
  await expectHamburgerClosed(page);
  await toggleHamburger(page);
  await page.locator("#math-start").click();
  await expect(page.locator(".voyage-cabin h2")).toBeVisible();
  await minTarget(page, "#math-hear");
  await minTarget(page, "#math-back");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/math-mobile-cabin-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop picker is full-bleed and the chart uses two columns", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/math/index.html", { waitUntil: "load" });
  await expectHumanBandCards(page);
  await expectQuietUntestedNote(page, 800);
  await expectFullBleedHero(page, 1260);
  await expect(page.locator(".voyage-schooner")).toBeVisible();
  const picker = await page.locator(".voyage-picker").boundingBox();
  expect(picker.width, "picker must not float as a 696px column").toBeGreaterThan(1200);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/math-r3-desktop.png" });

  await page.goto(BASE + "apps/math/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator(".voyage-chart")).toBeVisible();
  const cols = await page.locator(".voyage-chart").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await expect(page.locator("#math-menu")).toBeHidden();
  await expect(page.locator("#math-mute")).toBeVisible();
  await expect(page.locator(".voyage-crew-row")).toBeVisible();
  await expectFullBleedHero(page, 1260);
  await expect(page.locator("body")).not.toContainText(/Chart table/i);
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/math-desktop-chart-1280x800.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("runner hides voyage tools and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=math&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator(".voyage-tools")).toHaveCount(0);
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("h1")).toContainText("Treasure Voyage");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/math-mobile-runner-390x844.png", fullPage: true });
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});
