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

test("standalone geography shows a band picker, then the atlas on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/geography/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("altitude band");
  await expect(page.locator(".untested-banner")).toHaveText(/Untested, awaiting parent test/);
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await noHorizontalOverflow(page);

  await page.locator('[data-band="early"]').click();
  await expect(page.locator("h1.board-title")).toContainText("Expedition");
  await expect(page.locator(".atlas-hero svg")).toBeVisible();
  await expect(page.locator(".atlas-hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  await expect(page.locator(".flight-btn").first()).toBeVisible();
  await minTarget(page, ".flight-btn");
  await minTarget(page, ".topbar .icon-btn");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/geography-mobile-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("pin quiz keeps 56px targets and the chart stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/geography/index.html?band=early", { waitUntil: "load" });
  await page.getByRole("button", { name: /New England coast/ }).click();
  await expect(page.locator("h1")).toContainText("New England");
  await minTarget(page, ".brass-btn");
  await page.getByRole("button", { name: "Pin quiz" }).click();
  await expect(page.locator(".choice").first()).toBeVisible();
  await minTarget(page, ".choice");
  await minTarget(page, '[data-act="talk"]');
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("desktop atlas uses two columns and stays on screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/geography/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator(".flight-list")).toBeVisible();
  await expect(page.locator(".atlas-hero")).toBeVisible();
  const cols = await page.locator(".flight-list").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/geography-desktop-1280x800.png", fullPage: true });
});

test("runner hides the atlas bar and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=geography&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.topbar")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("#app-root")).toContainText("Expedition");
  await noHorizontalOverflow(page);
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});
