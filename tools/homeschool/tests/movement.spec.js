import { test, expect } from "@playwright/test";
import fs from "node:fs";
import {
  BASE,
  assertNoHorizontalOverflow,
  clickKitMuteExpectQuiet,
  offlineReloadToddler,
  trackErrFailed,
} from "./helpers.js";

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
    const inner = window.innerWidth;
    return {
      root: root.scrollWidth <= inner,
      body: body.scrollWidth <= inner,
      sw: root.scrollWidth,
      inner,
      clipped: Array.from(document.querySelectorAll("header.mast, .gym, .mast-panel, .court-hero, .field-plaque, h1, .card, .btn-row, .menu-btn, #home-btn-top")).some((el) => {
        const r = el.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return false;
        return r.right > inner + 1 || r.left < -1;
      }),
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " <= innerWidth " + box.inner).toBe(true);
  expect(box.body).toBe(true);
  expect(box.clipped, "no clipping past innerWidth").toBe(false);
}

async function openGymMenu(page) {
  const menu = page.locator("#menu-btn");
  await expect(menu).toBeVisible();
  const expanded = await menu.getAttribute("aria-expanded");
  if (expanded !== "true") await menu.click();
  await expect(menu).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#mast-menu")).toBeVisible();
}

async function closeGymMenu(page) {
  const menu = page.locator("#menu-btn");
  const expanded = await menu.getAttribute("aria-expanded");
  if (expanded === "true") {
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "false");
  }
}

async function minTarget(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height + 0.02, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width + 0.02, selector + " width").toBeGreaterThanOrEqual(56);
  return box;
}

async function cueSize(page) {
  return page.locator(".cue-name, .move-stage h2, .counter, .timer").first().evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      fontSize: parseFloat(style.fontSize),
      tabular: /tabular-nums/.test(style.fontVariantNumeric),
      tracking: style.letterSpacing,
    };
  });
}

async function bannerTone(page) {
  return page.locator(".untested-banner").evaluate((el) => {
    const s = getComputedStyle(el);
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, 1, 1);
    ctx.fillStyle = s.backgroundColor;
    ctx.fillRect(0, 0, 1, 1);
    const px = ctx.getImageData(0, 0, 1, 1).data;
    const r = px[0];
    const g = px[1];
    const b = px[2];
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    return {
      r,
      g,
      b,
      sat: max - min,
      lum: (max + min) / 2,
      weight: parseInt(s.fontWeight, 10) || 0,
      css: s.backgroundColor,
    };
  });
}

function expectMutedFieldhouseTag(tone) {
  expect(tone.r, "untested tag must not be loud orange").toBeLessThan(140);
  expect(tone.sat, "untested tag chroma stays muted").toBeLessThan(90);
  expect(tone.lum, "untested tag sits back on the forest mast").toBeLessThan(120);
  expect(tone.weight).toBeLessThan(700);
}

async function courtCraft(page) {
  return page.locator(".court-hero").evaluate((el) => {
    const svg = el.querySelector("svg");
    const plaque = el.querySelector(".field-plaque");
    const hero = el.getBoundingClientRect();
    const svgBox = svg.getBoundingClientRect();
    const p = plaque.getBoundingClientRect();
    const markup = svg.innerHTML;
    return {
      viewBox: svg.getAttribute("viewBox"),
      grain: markup.includes("feTurbulence") && markup.includes("mv-grain"),
      lamps: (markup.match(/mv-lamp-/g) || []).length,
      plaqueTop: p.top - hero.top,
      bleacherH: svgBox.height * (34 / 300),
      rightGap: hero.right - p.right,
      courtPad: svgBox.width * (36 / 720),
    };
  });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone movement shows a band picker, then the fieldhouse on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Who is marching?");
  expect(await page.locator("header.mast .untested-banner").count()).toBe(1);
  const stacked = await page.evaluate(() => {
    const gym = document.querySelector(".gym");
    const first = gym && gym.firstElementChild;
    return first && first.classList.contains("untested-banner");
  });
  expect(stacked, "untested strip must not sit above the mast").toBe(false);
  await expect(page.locator("#home-btn-top .ctrl-label")).toHaveText(/Home/i);
  await expect(page.locator("#menu-btn")).toBeVisible();
  await expect(page.locator("#menu-btn .ctrl-label")).toHaveText(/Menu/i);
  await expect(page.locator("#quiet-btn")).toBeHidden();
  await openGymMenu(page);
  const banner = page.locator(".untested-banner");
  await expect(banner).toHaveText(/Untested, awaiting parent test/);
  await expect(banner).toBeVisible();
  expectMutedFieldhouseTag(await bannerTone(page));
  await expect(page.locator("#quiet-btn .ctrl-label")).toHaveText(/Sound|Muted/i);
  await expect(page.locator("#star-count .ctrl-label")).toHaveText(/Stars/i);
  await expect(page.locator("#star-num")).toHaveText("0");
  await minTarget(page, "#menu-btn");
  await minTarget(page, "#quiet-btn");
  await closeGymMenu(page);
  await expect(page.locator("#quiet-btn")).toBeHidden();
  await expect(page.locator("#home-btn-top")).toBeVisible();
  await expect(page.locator(".kicker").first()).toContainText("Fieldhouse Coach");
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await expect(page.locator(".band-ring")).toHaveCount(6);
  await expect(page.locator(".band-blurb").first()).toBeVisible();
  const blurb = await page.locator(".band-blurb").first().evaluate((el) => {
    const style = getComputedStyle(el);
    return { weight: parseInt(style.fontWeight, 10), transform: style.textTransform };
  });
  expect(blurb.weight).toBeLessThan(600);
  expect(blurb.transform).not.toBe("uppercase");
  await expect(page.locator(".court-hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  const scoreboard = await page.locator(".court-hero svg").evaluate((el) => el.textContent || "");
  expect(scoreboard).not.toMatch(/\b12\b/);
  expect(scoreboard).not.toMatch(/\b08\b/);
  await expect(page.locator(".field-plaque")).toContainText("Fieldhouse");
  await expect(page.locator(".plaque-stats dt").first()).toHaveText(/Stars/i);
  await expect(page.locator("#plaque-stars")).toHaveText("0");
  await expect(page.locator("#plaque-drills")).toHaveText("0");
  const hero = await page.locator(".court-hero").evaluate((el) => {
    const svg = el.querySelector("svg");
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const svgBox = svg.getBoundingClientRect();
    return {
      overflow: style.overflow,
      ratio: style.aspectRatio,
      viewBox: svg.getAttribute("viewBox"),
      height: box.height,
      svgHeight: svgBox.height,
    };
  });
  expect(hero.overflow).not.toBe("hidden");
  expect(hero.viewBox).toBe("0 0 720 300");
  expect(hero.height).toBeGreaterThan(100);
  expect(Math.abs(hero.height - hero.svgHeight)).toBeLessThan(8);
  const craft = await courtCraft(page);
  expect(craft.grain, "court has hardwood grain").toBe(true);
  expect(craft.lamps, "warm gym lamps").toBeGreaterThanOrEqual(3);
  expect(craft.plaqueTop).toBeGreaterThan(craft.bleacherH - 2);
  expect(Math.abs(craft.rightGap - craft.courtPad)).toBeLessThan(10);
  await noHorizontalOverflow(page);
  await minTarget(page, "[data-band]");
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-r1-mobile.png", fullPage: false });

  await page.locator('[data-band="toddler"]').click();
  await expect(page.locator("h1")).toContainText("Circus Parade");
  await expect(page.locator(".card").first()).toBeVisible();
  await expect(page.locator(".court-hero")).toBeVisible();
  await expect(page.locator(".field-plaque")).toBeVisible();
  await minTarget(page, ".card");
  await minTarget(page, "#home-btn-top");
  await minTarget(page, "#menu-btn");
  await openGymMenu(page);
  await minTarget(page, "#quiet-btn");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-mobile-390x844.png", fullPage: false });
  expect(errors).toEqual([]);
});

test("desktop fieldhouse uses two columns and stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/movement/index.html", { waitUntil: "load" });
  await expect(page.locator(".band-pick [data-band]")).toHaveCount(6);
  await expect(page.locator(".field-plaque")).toContainText("Fieldhouse");
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-r1-desktop.png", fullPage: false });
  await page.goto(BASE + "apps/movement/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Circus Parade");
  await expect(page.locator(".grid .card").first()).toBeVisible();
  const cols = await page.locator(".grid").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await noHorizontalOverflow(page);
  await expect(page.locator(".field-plaque")).toContainText("Circus Parade");
  await expect(page.locator("#menu-btn")).toBeHidden();
  await expect(page.locator("#quiet-btn")).toBeVisible();
  await expect(page.locator("#star-count")).toBeVisible();
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-desktop-1280x800.png", fullPage: false });
  expect(errors).toEqual([]);
});

test("390×844 hamburger toggles secondary chrome with no horizontal scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html?band=toddler", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Circus Parade");
  await expect(page.locator("#menu-btn")).toBeVisible();
  await expect(page.locator("#menu-btn")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#home-btn-top")).toBeVisible();
  await expect(page.locator(".card").first()).toBeVisible();
  await expect(page.locator("#quiet-btn")).toBeHidden();
  await expect(page.locator(".fold.extras summary")).toContainText(/Coach notes/i);
  await noHorizontalOverflow(page);
  await minTarget(page, "#menu-btn");
  await minTarget(page, ".card");

  await openGymMenu(page);
  await expect(page.locator("#quiet-btn")).toBeVisible();
  await expect(page.locator("#star-count")).toBeVisible();
  await expect(page.locator("#band-chip")).toBeVisible();
  await expect(page.locator(".untested-banner")).toBeVisible();
  expectMutedFieldhouseTag(await bannerTone(page));
  await minTarget(page, "#quiet-btn");
  await minTarget(page, "#band-chip");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-r2-mobile.png", fullPage: false });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-r3-mobile.png", fullPage: false });

  await page.keyboard.press("Escape");
  await expect(page.locator("#menu-btn")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#quiet-btn")).toBeHidden();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("1280×800 keeps the full mast and does not clip", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/movement/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Circus Parade");
  await expect(page.locator("#menu-btn")).toBeHidden();
  await expect(page.locator("#quiet-btn")).toBeVisible();
  await expect(page.locator("#star-count")).toBeVisible();
  await expect(page.locator(".untested-banner")).toBeVisible();
  expectMutedFieldhouseTag(await bannerTone(page));
  const craft = await courtCraft(page);
  expect(craft.grain).toBe(true);
  expect(craft.lamps).toBeGreaterThanOrEqual(3);
  expect(craft.plaqueTop).toBeGreaterThan(craft.bleacherH - 2);
  expect(Math.abs(craft.rightGap - craft.courtPad)).toBeLessThan(10);
  await minTarget(page, "#quiet-btn");
  await minTarget(page, "#home-btn-top");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-r2-desktop.png", fullPage: false });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-r3-desktop.png", fullPage: false });
  expect(errors).toEqual([]);
});

test("URL band, hash, and query params open the named drill", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html?band=preschool#freeze", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-band", "preschool");
  await expect(page.locator("h1")).toContainText("Freeze Band");
  await expect(page.locator("#start")).toBeVisible();
  await minTarget(page, "#start");
  await minTarget(page, "#home-btn");
  await noHorizontalOverflow(page);

  await page.goto(BASE + "apps/movement/index.html?band=primary#count", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Step Counter");
  await expect(page.locator("#num")).toHaveText("0");
  expect(await cueSize(page)).toMatchObject({ tabular: true });
  const count = await cueSize(page);
  expect(count.fontSize).toBeGreaterThanOrEqual(40);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("follow-the-leader cues are across-the-room readable with 56px targets", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html?band=toddler", { waitUntil: "load" });
  await page.locator('[data-go="parade"]').click();
  await expect(page.locator("h1")).toContainText("Join the Parade");
  await expect(page.locator(".cue-name")).toContainText("Tap start");
  const ready = await cueSize(page);
  expect(ready.fontSize).toBeGreaterThanOrEqual(40);
  await minTarget(page, "#go-btn");
  await minTarget(page, "#next-btn");
  await page.locator("#go-btn").click();
  await expect(page.locator(".cue-name")).not.toHaveText("Tap start");
  await expect(page.locator(".pose-still")).toBeVisible();
  const pose = await page.locator(".pose-wrap").evaluate((el) => {
    const img = el.querySelector("img");
    const style = getComputedStyle(el);
    return {
      ratio: style.aspectRatio,
      fit: img && getComputedStyle(img).objectFit,
    };
  });
  expect(pose.fit).toBe("contain");
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("practice timer uses tabular numbers and a 56px start control", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html?band=early#practice", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Practice Tent");
  await expect(page.locator("#clock")).toHaveText(/5:00|10:00|\d:\d\d/);
  const clock = await page.locator("#clock").evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      fontSize: parseFloat(style.fontSize),
      tabular: /tabular-nums/.test(style.fontVariantNumeric),
    };
  });
  expect(clock.tabular).toBe(true);
  expect(clock.fontSize).toBeGreaterThanOrEqual(40);
  await minTarget(page, "#start");
  await minTarget(page, "#min5");
  await page.locator("#start").click();
  await expect(page.locator("#clock")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("step counter, freeze band, and wagon watch keep existing drills", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html?band=toddler#count", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Step Counter");
  await page.locator("#step").click();
  await expect(page.locator("#num")).toHaveText("1");
  await minTarget(page, "#step");

  await page.locator("#home-btn").click();
  await page.locator('[data-go="freeze"]').click();
  await expect(page.locator("h1")).toContainText("Freeze Band");
  await page.locator("#start").click();
  await expect(page.locator("#stage")).toBeVisible();

  await page.locator("#home-btn").click();
  await page.locator('[data-go="peek"]').click();
  await expect(page.locator("h1")).toContainText("Wagon Watch");
  await page.locator("#flap").click();
  await expect(page.locator("#flap")).toHaveAttribute("aria-expanded", "true");
  await page.locator("#toot").click();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("progress writes a privacy-safe movement key", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html?band=toddler#count", { waitUntil: "load" });
  await page.locator('[data-t="2"]').click();
  await page.locator("#step").click();
  await page.locator("#step").click();
  await expect(page.locator("#room-win")).toBeVisible();
  await page.locator("#room-win").click();
  const stored = await page.evaluate(() => {
    const raw = localStorage.getItem("hs.progress.standalone.movement");
    return raw ? JSON.parse(raw) : null;
  });
  expect(stored).toBeTruthy();
  expect(stored.stars).toBeGreaterThanOrEqual(1);
  expect(stored.ribbons).toContain("blue");
  expect(JSON.stringify(stored)).not.toMatch(/Joey|Theo|Bella|grade|birthday|last name/i);
  await page.locator("#home-btn").click();
  await expect(page.locator("#plaque-stars")).toHaveText(String(stored.stars));
  await expect(page.locator("#plaque-drills")).not.toHaveText("0");
  expect(errors).toEqual([]);
});

test("runner hides the mast and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=movement&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.mast")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("h1")).toContainText("Circus Parade");
  await expect(page.locator(".court-hero")).toBeVisible();
  await noHorizontalOverflow(page);
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("standalone toddler movement reloads offline", async ({ page, context }) => {
  const errors = [];
  const failed = [];
  onErrors(page, errors);
  trackErrFailed(page, failed);
  await offlineReloadToddler(page, context, "movement", failed);
  await expect(page.locator("h1")).toContainText(/Circus Parade|Who is marching/);
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});
