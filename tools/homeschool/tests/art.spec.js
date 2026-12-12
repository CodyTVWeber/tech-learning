import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { clickKitMuteExpectQuiet, offlineReloadToddler } from "./helpers.js";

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
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(56);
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

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone art shows a band picker, then the atelier on a phone", async ({ page }) => {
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
  await expect(page.locator("#star-count")).toContainText(/Stars/i);
  await minTarget(page, "#menu-btn");
  await openStudioMenu(page);
  await expect(page.locator("#home-btn-top")).toContainText(/Home/i);
  await expect(page.locator("#quiet-btn")).toContainText(/Sound/i);
  const homeBg = await page.locator("#home-btn-top").evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(homeBg, "Home is not saturated cobalt").not.toMatch(/47,\s*95,\s*138/);
  await minTarget(page, "#home-btn-top");
  await minTarget(page, "#quiet-btn");
  await page.locator("#menu-btn").click();
  await expect(page.locator("#atelier-menu")).toBeHidden();
  await expect(page.locator("#menu-btn")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator(".kicker").first()).toContainText(/Sunlit Atelier/i);
  const kickerSize = await page.locator(".kicker").first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(kickerSize).toBeGreaterThanOrEqual(12);
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await expect(page.locator(".atelier-hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMin meet");
  const hero = page.locator(".atelier-hero");
  await expect(hero).toBeVisible();
  const heroMetrics = await hero.evaluate((el) => {
    const svg = el.querySelector("svg");
    const cs = getComputedStyle(el);
    const er = el.getBoundingClientRect();
    const sr = svg.getBoundingClientRect();
    return {
      ratio: cs.aspectRatio.replace(/\s/g, ""),
      overflow: cs.overflow,
      eh: er.height,
      sh: sr.height,
      viewBox: svg.getAttribute("viewBox"),
    };
  });
  expect(heroMetrics.ratio).toMatch(/720\s*\/\s*220|3\.27/);
  expect(heroMetrics.viewBox).toMatch(/0 0 720 220/);
  expect(heroMetrics.sh).toBeLessThanOrEqual(heroMetrics.eh + 1);
  const swatches = await page.locator("[data-band]").evaluateAll((els) =>
    els.map((el) => getComputedStyle(el).getPropertyValue("--swatch").trim())
  );
  expect(new Set(swatches).size).toBe(6);
  const blurbWeight = await page.locator(".band-pick button span").first().evaluate((el) => getComputedStyle(el).fontWeight);
  expect(Number(blurbWeight), "mobile band blurb is lighter than the title").toBeLessThanOrEqual(500);
  const titleWeight = await page.locator(".band-pick button strong").first().evaluate((el) => getComputedStyle(el).fontWeight);
  expect(Number(titleWeight)).toBeGreaterThanOrEqual(600);
  const stack = await page.locator(".band-pick").boundingBox();
  expect(stack.height, "band stack is tighter than the 1041px uniform pile").toBeLessThan(720);
  await minTarget(page, "[data-band]");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/art-r1-mobile.png", fullPage: true });

  await page.locator('[data-band="toddler"]').click();
  await expect(page.locator("h1")).toContainText("Harbor Studio");
  await expect(page.locator(".card").first()).toBeVisible();
  await expect(page.locator(".atelier-hero")).toBeHidden();
  await expect(page.locator(".hero img")).toBeVisible();
  await expect(page.locator(".extras-fold")).toBeVisible();
  await expect(page.locator(".extras-fold")).not.toHaveAttribute("open");
  await minTarget(page, ".card");
  await minTarget(page, "#menu-btn");
  await openStudioMenu(page);
  await minTarget(page, "#home-btn-top");
  await minTarget(page, "#quiet-btn");
  await noHorizontalOverflow(page);
  await page.locator("#menu-btn").click();
  await expect(page.locator(".card .plate img").first()).toBeVisible();
  const platePad = await page.locator(".card .plate").first().evaluate((el) => getComputedStyle(el).padding);
  expect(platePad, "thumbnail sits in a mat").not.toBe("0px");
  const h1Face = await page.locator("h1").evaluate((el) => getComputedStyle(el).fontFamily);
  expect(h1Face.toLowerCase()).toMatch(/didot|bodoni|garamond|times/);
  await page.screenshot({ path: "/opt/cursor/artifacts/art-r3-mobile.png", fullPage: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/art-mobile-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("390 hamburger toggles studio controls with no horizontal scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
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

test("open canvas keeps 56px targets and hides the hero strip", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/art/index.html?band=early#canvas", { waitUntil: "load" });
  await expect(page.locator("#paint")).toBeVisible();
  await expect(page.locator("h1")).toContainText("Paint canvas");
  await expect(page.locator("body")).toHaveAttribute("data-studio", "canvas");
  await expect(page.locator(".atelier-hero")).toBeHidden();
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

test("desktop studio uses two columns and stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/art/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Harbor Studio");
  await expect(page.locator(".grid.two")).toBeVisible();
  const cols = await page.locator(".grid.two").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBe(3);
  await expect(page.locator("#menu-btn")).toBeHidden();
  await expect(page.locator("#home-btn-top")).toBeVisible();
  await expect(page.locator("#quiet-btn")).toBeVisible();
  await expect(page.locator(".atelier-hero")).toBeHidden();
  await expect(page.locator(".card .plate img").first()).toBeVisible();
  const lastRow = await page.locator(".grid.two").evaluate((el) => {
    const cards = [...el.querySelectorAll(".card")];
    const rows = new Map();
    cards.forEach((c) => {
      const y = Math.round(c.getBoundingClientRect().top);
      rows.set(y, (rows.get(y) || 0) + 1);
    });
    const counts = [...rows.values()];
    return { cards: cards.length, last: counts[counts.length - 1], max: Math.max.apply(null, counts) };
  });
  expect(lastRow.cards).toBe(9);
  expect(lastRow.last, "early hub last row is a full 3-up").toBe(3);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/art-desktop-1280x800.png", fullPage: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/art-r3-desktop.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("runner hides the atelier bar and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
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

test("color dock, mix pan, and looking wall keep learning paths", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/art/index.html?band=preschool", { waitUntil: "load" });
  await page.locator('[data-go="colors"]').click();
  await expect(page.locator("h1")).toContainText(/Red|Yellow|Blue|Orange|Green|Purple|White|Black/);
  await minTarget(page, ".swatch");
  await page.locator("#hear").click();
  await page.locator("#home-btn").click();

  await page.locator('[data-go="mix"]').click();
  await expect(page.locator("h1")).toContainText("What do they make");
  await expect(page.locator(".mix-pan")).toBeVisible();
  await page.locator('.swatch[data-id="red"]').click();
  await page.locator('.swatch[data-id="yellow"]').click();
  await expect(page.locator(".prompt")).toContainText(/orange/i);
  await page.locator("#home-btn").click();

  await page.locator('[data-go="looking"]').click();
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

test("art offline reload with ?band=toddler still opens the studio", async ({ page, context }) => {
  const errors = [];
  const failed = [];
  onErrors(page, errors);
  page.on("requestfailed", (req) => {
    const url = req.url();
    if (/favicon\.ico/.test(url)) return;
    const err = req.failure();
    failed.push(((err && err.errorText) || "failed") + " " + url);
  });
  await offlineReloadToddler(page, context, "art", failed);
  await expect(page.locator("h1")).toContainText("Harbor Studio");
  await page.locator('[data-go="canvas"]').click();
  await expect(page.locator("#paint")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(failed.filter((text) => /ERR_FAILED/.test(text))).toEqual([]);
  expect(errors).toEqual([]);
});
