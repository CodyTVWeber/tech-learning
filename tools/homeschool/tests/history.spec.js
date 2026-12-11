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

test("standalone history shows a band picker, then the desk on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/history/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Choose a riding band");
  await expect(page.locator(".untested-banner")).toHaveText(/Untested, awaiting parent test/);
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await expect(page.locator(".hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  await noHorizontalOverflow(page);

  await page.locator('[data-band="early"]').click();
  await expect(page.locator("h1.board-title")).toContainText("Railway of American eras");
  await expect(page.locator(".station-stop .sign").first()).toBeVisible();
  await expect(page.locator(".hero svg")).toBeVisible();
  await minTarget(page, ".station-stop");
  await minTarget(page, ".topbar .icon-btn");
  const sign = await page.locator(".station-stop .sign").first().boundingBox();
  expect(sign.height).toBeGreaterThanOrEqual(56);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/history-mobile-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop desk keeps the railway on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/history/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator(".track-wrap")).toBeVisible();
  await expect(page.locator(".station-stop").first()).toBeVisible();
  await expect(page.locator(".hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  const cols = await page.locator(".photo-row").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await minTarget(page, ".topbar .icon-btn");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/history-desktop-1280x800.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("runner hides the desk chrome and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=history&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.topbar")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator(".station-stop .sign").first()).toBeVisible();
  await expect(page.locator(".hero")).toBeHidden();
  await noHorizontalOverflow(page);
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("query params open a week station and the presidents car", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/history/index.html?band=upper&week=1", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Ocean Crossing");
  await expect(page.locator(".fact-card")).toBeVisible();
  await minTarget(page, '[data-act="quiz"]');
  await noHorizontalOverflow(page);

  await page.goto(BASE + "apps/history/index.html?band=upper", { waitUntil: "load" });
  await page.getByRole("button", { name: "Presidents car" }).click();
  await expect(page.locator("#main")).toContainText(/of 47/);
  await expect(page.locator("#main")).toContainText(/president number|What number was/);
  await expect(page.locator(".choice")).toHaveCount(3);
  await minTarget(page, ".choice");
  expect(errors).toEqual([]);
});

test("toddler picture tickets stay on a phone and hide the railway", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/history/index.html?band=toddler", { waitUntil: "load" });
  await expect(page.locator(".picture-ticket").first()).toBeVisible();
  await expect(page.locator(".lede")).toHaveCount(0);
  await expect(page.locator(".station-stop")).toHaveCount(0);
  await minTarget(page, ".picture-ticket");
  const ticket = await page.locator(".picture-ticket").first().boundingBox();
  expect(ticket.height).toBeGreaterThanOrEqual(64);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});
