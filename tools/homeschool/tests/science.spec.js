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

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
  });
});

test("standalone science shows a band picker, then the herbarium on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/science/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Field Expedition");
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("footer.colophon")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator(".kicker").first()).toContainText(/Herbarium bench|Choose a trail/);
  await expect(page.locator("[data-act='choose-band']").first()).toBeVisible();
  await noHorizontalOverflow(page);

  await page.locator('[data-act="choose-band"][data-id="toddler"]').click();
  await expect(page.locator("#camp-grid .card").first()).toBeVisible();
  await expect(page.locator(".field-hero")).toBeVisible();
  await expect(page.locator(".tabs")).toBeVisible();
  await expect(page.locator(".tabs button", { hasText: "Map" })).toHaveCount(1);
  await expect(page.locator("header.mast button", { hasText: "Map" })).toHaveCount(0);
  await minTarget(page, "#camp-grid .card");
  await minTarget(page, ".tabs button");
  const trail = await page.locator("#camp-grid .card").first().boundingBox();
  expect(trail.height).toBeGreaterThanOrEqual(64);
  const hero = await page.locator(".field-hero").boundingBox();
  expect(hero.height, "mobile hero ~70px").toBeGreaterThanOrEqual(56);
  expect(hero.height, "mobile hero ~70px").toBeLessThanOrEqual(80);
  const main = await page.locator("#main").boundingBox();
  expect(main.y, "field content starts high in the fold").toBeLessThan(220);
  const tabs = await page.locator(".tabs").boundingBox();
  expect(tabs.height, "tabs are one compact row").toBeLessThan(72);
  await expect(page.locator("#camp-grid .card.featured")).toHaveCount(1);
  const featured = await page.locator("#camp-grid .card.featured").boundingBox();
  const sibling = await page.locator("#camp-grid .card:not(.featured)").first().boundingBox();
  expect(featured.width).toBeGreaterThan(sibling.width + 20);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-mobile-camp-390x844.png", fullPage: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-r1-mobile.png" });
  expect(errors).toEqual([]);
});

test("habitats keep 56px targets and the tin stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/science/index.html?band=toddler", { waitUntil: "load" });
  await page.locator('.tabs button[data-view="habitats"]').click();
  await expect(page.locator("#habitat-grid .card").first()).toBeVisible();
  await minTarget(page, "#habitat-grid .card");
  await minTarget(page, ".tabs button");
  await page.locator("#habitat-grid .card").first().click();
  await expect(page.locator("#habitat-detail h2")).toBeVisible();
  await minTarget(page, "#habitat-detail button");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-mobile-habitat-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop map uses two columns and stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/science/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#camp-grid")).toBeVisible();
  await expect(page.locator(".field-hero")).toBeVisible();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("#camp-grid .card.featured")).toHaveCount(1);
  const cols = await page.locator("#camp-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-desktop-camp-1280x800.png", fullPage: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-r1-desktop.png" });
  expect(errors).toEqual([]);
});

test("runner hides the mast and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=science&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.mast")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator(".tabs")).toBeVisible();
  await expect(page.locator("#view-camp.on h2")).toContainText("Naturalist's map");
  await expect(page.locator(".field-hero")).toBeVisible();
  const hero = await page.locator(".field-hero").boundingBox();
  expect(hero.height).toBeLessThanOrEqual(80);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-mobile-runner-390x844.png", fullPage: true });
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});
