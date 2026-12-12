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

async function noChromeClip(page) {
  const clip = await page.evaluate(() => {
    const w = window.innerWidth;
    const off = [];
    const nodes = document.querySelectorAll(
      ".field-chrome, .field-chrome > *, .tabs-home, .menu-toggle, header.mast h1, #camp-grid .card"
    );
    nodes.forEach((el) => {
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      if (r.right > w + 1.5 || r.left < -1.5) {
        off.push({
          tag: el.tagName,
          cls: String(el.className || "").slice(0, 40),
          left: Math.round(r.left),
          right: Math.round(r.right),
          w: w
        });
      }
    });
    return off;
  });
  expect(clip, JSON.stringify(clip.slice(0, 6))).toEqual([]);
}

async function minTarget(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(56);
  return box;
}

async function openFieldMenu(page) {
  const btn = page.locator("#btn-menu");
  if (await btn.isVisible()) {
    const expanded = await btn.getAttribute("aria-expanded");
    if (expanded !== "true") await btn.click();
    await expect(page.locator("#field-menu")).toBeVisible();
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
  await expect(page.locator("#btn-menu")).toBeVisible();
  await expect(page.locator(".tabs-home button", { hasText: "Map" })).toHaveCount(1);
  await expect(page.locator(".tabs")).toBeHidden();
  await expect(page.locator("header.mast button", { hasText: "Map" })).toHaveCount(0);
  await minTarget(page, "#camp-grid .card");
  await minTarget(page, ".tabs-home button");
  await minTarget(page, "#btn-menu");
  const trail = await page.locator("#camp-grid .card").first().boundingBox();
  expect(trail.height).toBeGreaterThanOrEqual(64);
  const hero = await page.locator(".field-hero").boundingBox();
  expect(hero.height, "mobile hero ~70px").toBeGreaterThanOrEqual(56);
  expect(hero.height, "mobile hero ~70px").toBeLessThanOrEqual(80);
  const main = await page.locator("#main").boundingBox();
  expect(main.y, "field content starts high in the fold").toBeLessThan(220);
  const chrome = await page.locator(".field-chrome").boundingBox();
  expect(chrome.height, "chrome is one compact row").toBeLessThan(72);
  await expect(page.locator("#camp-grid .card.featured")).toHaveCount(1);
  const featured = await page.locator("#camp-grid .card.featured").boundingBox();
  const sibling = await page.locator("#camp-grid .card:not(.featured)").first().boundingBox();
  expect(featured.width).toBeGreaterThan(sibling.width + 20);
  await noHorizontalOverflow(page);
  await noChromeClip(page);
  await expect(page.locator(".field-hero img")).toHaveAttribute("src", /banner\.svg/);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-mobile-camp-390x844.png", fullPage: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-r2-mobile.png" });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-r3-mobile.png" });
  expect(errors).toEqual([]);
});

test("390 hamburger folds Habitats through Trail and does not scroll sideways", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/science/index.html?band=toddler", { waitUntil: "load" });

  const menu = page.locator("#btn-menu");
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#field-menu")).toBeHidden();
  await expect(page.locator(".tabs-home button", { hasText: "Map" })).toBeVisible();
  await expect(page.locator("#camp-satchel > summary")).toBeVisible();
  await minTarget(page, "#btn-menu");
  await noHorizontalOverflow(page);
  await noChromeClip(page);

  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#field-menu")).toBeVisible();
  for (const label of ["Habitats", "Tin", "Lab", "Body", "Journal", "Read", "Trail"]) {
    await expect(page.locator("#field-menu button", { hasText: label })).toBeVisible();
  }
  await minTarget(page, "#field-menu button[data-view='habitats']");
  await noHorizontalOverflow(page);

  await page.locator("#field-menu button[data-view='habitats']").click();
  await expect(page.locator("#view-habitats.on")).toBeVisible();
  await expect(page.locator("#field-menu")).toBeHidden();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await noHorizontalOverflow(page);
  await noChromeClip(page);
  expect(errors).toEqual([]);
});

test("habitats keep 56px targets and the tin stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/science/index.html?band=toddler", { waitUntil: "load" });
  await openFieldMenu(page);
  await page.locator('.tabs button[data-view="habitats"]').click();
  await expect(page.locator("#habitat-grid .card").first()).toBeVisible();
  await minTarget(page, "#habitat-grid .card");
  await minTarget(page, ".tabs-home button");
  await page.locator("#habitat-grid .card").first().click();
  await expect(page.locator("#habitat-detail h2")).toBeVisible();
  await minTarget(page, "#habitat-detail button");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-mobile-habitat-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop map uses two columns and row 2 peeks above the fold", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/science/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#camp-grid")).toBeVisible();
  await expect(page.locator(".field-hero")).toBeVisible();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("#btn-menu")).toBeHidden();
  await expect(page.locator("#field-menu")).toBeVisible();
  await expect(page.locator("#camp-grid .card.featured")).toHaveCount(1);
  const cols = await page.locator("#camp-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  const featured = await page.locator("#camp-grid .card.featured").boundingBox();
  expect(featured.height, "featured trail is compact on desktop").toBeLessThan(160);
  const row2 = await page.locator("#camp-grid .card:not(.featured)").first().boundingBox();
  expect(row2.y, "row 2 trail cards peek above the fold").toBeLessThan(760);
  expect(row2.y + 36).toBeLessThan(800);
  await noHorizontalOverflow(page);
  await noChromeClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-desktop-camp-1280x800.png", fullPage: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-r2-desktop.png" });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-r3-desktop.png" });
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
  await expect(page.locator("#btn-menu")).toBeVisible();
  await expect(page.locator(".tabs-home")).toBeVisible();
  await expect(page.locator(".tabs")).toBeHidden();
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
