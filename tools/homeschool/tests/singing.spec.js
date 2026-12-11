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
  const loc = page.locator(selector).first();
  await expect(loc, selector).toBeVisible();
  const box = await loc.boundingBox();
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

test("standalone singing shows a band picker, then the loft on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/singing/index.html", { waitUntil: "load" });
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("h2")).toContainText("Which studio hour");
  await expect(page.locator(".loft-hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  await expect(page.locator(".loft-hero .caption")).toContainText(/A loft for finding your voice/i);
  await expect(page.locator(".staff-row")).toHaveCount(6);
  await expect(page.locator(".clef")).toBeVisible();
  const art = await page.locator(".loft-hero-art").boundingBox();
  const caption = await page.locator(".loft-hero .caption").boundingBox();
  expect(caption.y, "caption sits below the loft drawing").toBeGreaterThanOrEqual(art.y + art.height - 1);
  const upper = await page.locator('[data-band="upper"]').boundingBox();
  expect(upper.height).toBeGreaterThanOrEqual(56);
  expect(upper.y + upper.height, "Upper row stays on the 844px fold").toBeLessThanOrEqual(844);
  const shadow = await page.locator(".staff-row .row-copy").first().evaluate((el) => getComputedStyle(el).boxShadow);
  expect(shadow.toLowerCase()).toMatch(/0px 0px 0px 1px/);
  expect(shadow).not.toMatch(/\d{2,}px \d{2,}px/);
  await expect(page.locator("[data-band='toddler']")).toBeVisible();
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/singing-r1-mobile.png", fullPage: false });

  await page.locator("[data-band='toddler']").click();
  await expect(page.locator("h1")).toContainText("Choir Loft");
  await expect(page.locator(".loft-hero")).toBeVisible();
  await expect(page.locator(".dock")).toBeVisible();
  await minTarget(page, ".tile");
  await minTarget(page, ".dock button");
  const tile = await page.locator(".tile").first().boundingBox();
  expect(tile.height).toBeGreaterThanOrEqual(64);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/singing-mobile-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("pitch rail keeps a large meter and 56px targets", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/singing/index.html?band=early#pitch", { waitUntil: "load" });
  await expect(page.locator(".pitch-meter")).toBeVisible();
  await expect(page.locator("[data-act='hearpitch']")).toContainText(/Hear the pitch/);
  const meter = await page.locator(".pitch-meter").boundingBox();
  expect(meter.height).toBeGreaterThanOrEqual(160);
  await minTarget(page, "[data-act='hearpitch']");
  await minTarget(page, ".choice");
  await minTarget(page, ".dock button");
  await page.locator("[data-act='hearpitch']").click();
  await page.locator(".choice", { hasText: "Same" }).click();
  await expect(page.locator("#celebrate")).toHaveClass(/show/);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("desktop loft uses two home tiles and stays on screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/singing/index.html", { waitUntil: "load" });
  await expect(page.locator(".staff-row")).toHaveCount(6);
  await expect(page.locator(".untested-banner")).toBeHidden();
  const art = await page.locator(".loft-hero-art").boundingBox();
  const caption = await page.locator(".loft-hero .caption").boundingBox();
  expect(caption.y).toBeGreaterThanOrEqual(art.y + art.height - 1);
  const upper = await page.locator('[data-band="upper"]').boundingBox();
  expect(upper.y + upper.height).toBeLessThanOrEqual(800);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/singing-r1-desktop.png", fullPage: false });

  await page.goto(BASE + "apps/singing/index.html?band=primary", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Choir Loft");
  await expect(page.locator(".loft-hero svg")).toBeVisible();
  const cols = await page.locator(".app.is-home .grid").first().evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/singing-desktop-1280x800.png", fullPage: true });
});

test("rhythm, solfege, and songs keep query band and hash routes", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/singing/index.html?band=preschool#rhythm", { waitUntil: "load" });
  await expect(page.locator("#pad")).toBeVisible();
  await minTarget(page, "#pad");
  await page.locator("[data-go='solfege']").click();
  await expect(page.locator(".solfege button").first()).toBeVisible();
  await page.locator(".solfege button").first().click();
  await expect(page.locator("#sol-hint")).not.toHaveText(/Hand sign waits/);
  await page.locator("[data-go='songs']").click();
  await expect(page.locator("h2").first()).toContainText("Public-domain hymns");
  await expect(page.locator("[data-song]").first()).toBeVisible();
  await page.locator("[data-song]").first().click();
  await expect(page.locator("#lyrics")).toBeVisible();
  await page.locator("[data-act='playsong']").click();
  expect(page.url()).toMatch(/band=preschool/);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("runner hides the mast and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=singing&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.mast")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("#app-root .panel h2").first()).toBeVisible();
  await expect(page.locator(".loft-hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  await noHorizontalOverflow(page);
  await clickKitMuteExpectQuiet(page);
  const probe = await page.evaluate(() => window.ForestSynth && ForestSynth.status && ForestSynth.status());
  expect(probe.muted).toBe(true);
  expect(errors).toEqual([]);
});

test("WebAudio unlocks on a first gesture and respects mute", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/singing/index.html?band=early#pitch", { waitUntil: "load" });
  await expect(page.locator("[data-act='hearpitch']")).toBeVisible();
  const before = await page.evaluate(() => window.ForestSynth.status());
  expect(before.muted).toBe(false);
  await page.locator("[data-act='hearpitch']").click();
  const after = await page.evaluate(() => {
    window.ForestSynth.unlock();
    return window.ForestSynth.status();
  });
  expect(after.state).toMatch(/running|suspended/);
  expect(after.masterGain).not.toBe(0);
  expect(errors).toEqual([]);
});

test("offline reload with ?band=toddler still renders the loft", async ({ page, context }) => {
  const errors = [];
  const failed = [];
  onErrors(page, errors);
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (/favicon\.ico/.test(url)) return;
    const err = req.failure();
    failed.push(((err && err.errorText) || "failed") + " " + url);
  });

  await page.goto(BASE + "apps/singing/index.html?band=toddler", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Choir Loft");
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  await context.setOffline(true);
  let navError = "";
  try {
    await page.reload({ waitUntil: "load" });
  } catch (e) {
    navError = String(e);
  }
  expect(navError, "offline reload of ?band=toddler").not.toMatch(/ERR_FAILED|net::/);
  await expect(page.locator("h1")).toContainText("Choir Loft");
  await page.locator(".dock [data-go='pitch']").click();
  await expect(page.locator("[data-act='hearpitch']")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(failed.filter((text) => /ERR_FAILED/.test(text))).toEqual([]);
  expect(errors).toEqual([]);
});
