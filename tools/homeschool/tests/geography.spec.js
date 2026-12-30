import { test, expect } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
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
    const iw = window.innerWidth;
    return {
      root: root.scrollWidth <= root.clientWidth + 1,
      body: body.scrollWidth <= body.clientWidth + 1,
      inner: root.scrollWidth <= iw + 1,
      sw: root.scrollWidth,
      cw: root.clientWidth,
      iw: iw,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBe(true);
  expect(box.body).toBe(true);
  expect(box.inner, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
}

async function noClip(page) {
  const clipped = await page.evaluate(() => {
    const vw = window.innerWidth;
    const bad = [];
    const nodes = document.body.querySelectorAll("*");
    for (const el of nodes) {
      if (el.classList.contains("skip")) continue;
      if (el.hasAttribute("hidden")) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (r.right > vw + 1.5) {
        const name = (el.className && String(el.className).trim()) || el.tagName;
        bad.push(name + " right=" + Math.round(r.right) + " vw=" + vw);
      }
    }
    return bad.slice(0, 10);
  });
  expect(clipped, "clipped: " + clipped.join("; ")).toEqual([]);
}

async function minTarget(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(56);
  return box;
}

function parseRgb(color) {
  const m = String(color).match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function srgbLin(c) {
  const x = c / 255;
  return x <= 0.04045 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
}

function luminance(rgb) {
  return 0.2126 * srgbLin(rgb[0]) + 0.7152 * srgbLin(rgb[1]) + 0.0722 * srgbLin(rgb[2]);
}

function contrastRatio(fg, bg) {
  const L1 = luminance(fg);
  const L2 = luminance(bg);
  const hi = Math.max(L1, L2);
  const lo = Math.min(L1, L2);
  return (hi + 0.05) / (lo + 0.05);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("geography landing is a compact chart table on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/geography/", { waitUntil: "load" });

  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".untested-banner")).toHaveText(/Untested, awaiting parent test/);
  await expect(page.locator("h1")).toContainText("altitude band");
  await expect(page.locator(".topbar")).toBeVisible();
  await expect(page.locator(".brand strong")).toHaveText("Expedition");
  await expect(page.locator(".geo-hero svg")).toBeVisible();
  await expect(page.locator(".geo-hero svg")).toHaveAttribute("preserveAspectRatio", /xMidYMid/);
  await expect(page.locator(".no-grades")).toContainText("No grades");
  await expect(page.locator(".band-card")).toHaveCount(6);
  await expect(page.locator(".band-card-summit")).toHaveAttribute("data-band", "upper");

  const header = await page.locator(".topbar").boundingBox();
  expect(header.height, "single-row compact header").toBeLessThan(80);

  const title = await page.locator(".brand strong").evaluate((el) => {
    const cs = getComputedStyle(el);
    return { size: parseFloat(cs.fontSize), y: el.getBoundingClientRect().y };
  });
  expect(title.size, "display title not 13px").toBeGreaterThanOrEqual(18);

  const menu = await page.locator(".topbar .menu-btn").first().boundingBox();
  expect(menu.height).toBeGreaterThanOrEqual(56);
  expect(menu.width).toBeGreaterThanOrEqual(56);
  expect(Math.abs(title.y - menu.y), "title and tools on one row").toBeLessThan(24);
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeVisible();
  await expect(page.locator(".topbar-tools")).toBeHidden();

  const baby = await page.locator('[data-band="baby"] strong').boundingBox();
  const toddler = await page.locator('[data-band="toddler"] strong').boundingBox();
  expect(Math.abs(baby.y - toddler.y), "toddler label shares the row baseline").toBeLessThan(2);

  const grades = await page.locator(".no-grades .grade-mark").evaluate((el) => {
    const cs = getComputedStyle(el);
    let bgEl = el;
    let bg = "rgba(0, 0, 0, 0)";
    while (bgEl) {
      bg = getComputedStyle(bgEl).backgroundColor;
      const parsed = bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent";
      if (parsed) break;
      bgEl = bgEl.parentElement;
    }
    return { color: cs.color, bg: bg, weight: cs.fontWeight };
  });
  const fg = parseRgb(grades.color);
  const bg = parseRgb(grades.bg);
  expect(fg, "No grades foreground").toBeTruthy();
  expect(bg, "No grades background").toBeTruthy();
  expect(contrastRatio(fg, bg), "No grades contrast").toBeGreaterThanOrEqual(7);
  expect(Number(grades.weight)).toBeGreaterThanOrEqual(700);

  const last = await page.locator(".band-card-summit").boundingBox();
  expect(last.y + last.height, "cards fill the mobile fold").toBeGreaterThan(844 * 0.78);
  await noHorizontalOverflow(page);
  await noClip(page);

  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/geography-r3-mobile.png", fullPage: false });
  expect(errors).toEqual([]);
});

test("standalone geography shows a band picker, then the atlas on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/geography/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("altitude band");
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await noHorizontalOverflow(page);

  await page.locator('[data-band="early"]').click();
  await expect(page.locator("h1.board-title")).toContainText("Expedition");
  await expect(page.locator(".atlas-hero svg")).toBeVisible();
  await expect(page.locator(".atlas-hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  await expect(page.locator(".flight-btn").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-landmark")).toHaveCount(0);
  const unitDisplay = await page.locator(".flight-list .journey-unit").first().evaluate((el) => getComputedStyle(el).display);
  expect(unitDisplay).not.toBe("contents");
  await expect(page.locator(".unit-guest-perch .geo-guest, .mascot-perch .geo-falcon, .mascot-perch .mascot-wrap").first()).toBeVisible();
  await minTarget(page, ".flight-btn");
  await minTarget(page, ".topbar .icon-btn");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/geography-mobile-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("geography landing holds craft at desktop width", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/geography/", { waitUntil: "load" });
  await expect(page.locator(".geo-hero svg")).toBeVisible();
  await expect(page.locator(".band-card-summit")).toBeVisible();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeHidden();
  const cols = await page.locator(".band-grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBe(3);
  const upper = await page.locator(".band-card-summit").boundingBox();
  expect(upper.y + upper.height, "Upper band above the desktop fold").toBeLessThanOrEqual(800);
  await noHorizontalOverflow(page);
  await noClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/geography-r3-desktop.png", fullPage: false });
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

test("desktop atlas uses a single painted trail column and stays on screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/geography/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator(".flight-list")).toBeVisible();
  await expect(page.locator(".atlas-hero")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-landmark")).toHaveCount(0);
  const unitDisplay = await page.locator(".flight-list .journey-unit").first().evaluate((el) => getComputedStyle(el).display);
  expect(unitDisplay).not.toBe("contents");
  const pathBox = await page.locator(".journey-path-wrap .flight-list").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/geography-desktop-1280x800.png", fullPage: true });
});

test("geography keeps band query, hash screens, and runner chrome hidden", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);

  await page.setViewportSize({ width: 412, height: 915 });
  await page.goto(BASE + "apps/geography/?band=early", { waitUntil: "load" });
  await expect(page.locator(".flight-btn").first()).toBeVisible();
  await expect(page).toHaveURL(/band=early/);
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("dialog", { name: "Expedition menu" }).getByRole("button", { name: "Log" }).click();
  await expect(page.locator("h2")).toContainText("Expedition log");
  await expect(page).toHaveURL(/#stamps/);

  await page.goto(BASE + "apps/geography/?band=early#map", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Expedition chart");

  await page.goto(BASE + "Bella/play.html?app=geography&band=early", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator(".topbar")).toHaveCount(0);
  await expect(page.locator(".geo-hero")).toHaveCount(0);
  await expect(page.locator(".flight-btn").first()).toBeVisible();
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("geography 390 hamburger toggles with no sideways scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/geography/", { waitUntil: "load" });

  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await expect(menu).toBeVisible();
  await minTarget(page, ".menu-btn");
  const drawer = page.getByRole("dialog", { name: "Expedition menu" });
  await expect(drawer).toBeHidden();
  await noHorizontalOverflow(page);
  await noClip(page);

  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Log" })).toBeVisible();
  await expect(drawer.getByRole("button", { name: /Sound|Off/ })).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Band" })).toBeVisible();
  await minTarget(page, "#geo-menu .icon-btn");
  await noHorizontalOverflow(page);
  await noClip(page);

  await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(drawer).toBeHidden();
  await noHorizontalOverflow(page);

  await page.locator('[data-band="early"]').click();
  await expect(page.locator(".flight-btn").first()).toBeVisible();
  await expect(page.locator(".extras-fold")).toBeVisible();
  await expect(page.locator(".extras-fold")).not.toHaveAttribute("open");
  await expect(page.getByRole("button", { name: "Open the chart" })).toBeVisible();
  await page.locator(".extras-fold summary").click();
  await expect(page.locator(".extras-fold")).toHaveAttribute("open");
  await noHorizontalOverflow(page);
  await noClip(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await noHorizontalOverflow(page);
  await noClip(page);
  expect(errors).toEqual([]);
});

test("landing chart SVG is a US silhouette with engraved hachures", () => {
  const svg = fs.readFileSync(
    path.join(process.cwd(), "../../homeschool/apps/geography/images/hero-expedition.svg"),
    "utf8"
  );
  expect(svg).toMatch(/hachure/i);
  expect(svg).toMatch(/GREAT LAKES/);
  expect(svg).toMatch(/PLAINS/);
  expect(svg).toMatch(/ATLANTIC/);
  expect(svg, "no inverted-triangle mountain icons").not.toMatch(/<polygon\b/);
  expect(svg).toMatch(/balloon-craft/);
});

test("painted trail backgrounds are listed and cached", () => {
  const root = path.join(process.cwd(), "../../");
  const assets = JSON.parse(fs.readFileSync(path.join(root, "homeschool/apps/geography/assets.json"), "utf8"));
  for (let i = 0; i <= 4; i++) {
    const rel = "assets/img/bg-unit-" + i + ".webp";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(path.join(root, "homeschool/apps/geography", rel))).toBe(true);
  }
  const sw = fs.readFileSync(path.join(root, "homeschool/apps/geography/sw.js"), "utf8");
  expect(sw).toMatch(/hs-geography-v28/);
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
