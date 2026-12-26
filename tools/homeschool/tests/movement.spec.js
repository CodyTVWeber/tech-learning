import { test, expect } from "@playwright/test";
import fs from "node:fs";
import {
  BASE,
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
      root: root.scrollWidth <= inner + 1,
      body: body.scrollWidth <= inner + 1,
      sw: root.scrollWidth,
      inner,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " <= innerWidth " + box.inner).toBe(true);
  expect(box.body).toBe(true);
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
  expect(box.height + 0.02, selector + " height").toBeGreaterThanOrEqual(44);
  expect(box.width + 0.02, selector + " width").toBeGreaterThanOrEqual(44);
  return box;
}

async function skipOnboardIfPresent(page) {
  const skip = page.locator("#onboard-skip");
  const map = page.locator(".map-hud");
  await Promise.race([
    skip.waitFor({ state: "visible", timeout: 20000 }),
    map.waitFor({ state: "visible", timeout: 20000 }),
  ]);
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
  }
  await expect(map).toBeVisible();
}

async function cueSize(page) {
  return page.locator(".cue-name, .move-stage h2, .counter, .timer").first().evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      fontSize: parseFloat(style.fontSize),
      tabular: /tabular-nums/.test(style.fontVariantNumeric),
    };
  });
}

async function expectMascotStill(page) {
  const style = await page.locator(".cheetah-buddy").first().evaluate((el) => {
    const s = getComputedStyle(el);
    return { animation: s.animationName, transform: s.transform };
  });
  expect(style.animation === "none" || style.animation === "").toBeTruthy();
  expect(style.transform === "none" || style.transform === "matrix(1, 0, 0, 1, 0, 0)").toBeTruthy();
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone movement shows band picker, then scenic Cheetah map", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Who is marching?");
  await expect(page.locator(".cheetah-buddy").first()).toBeVisible();
  await expectMascotStill(page);
  expect(await page.locator("header.mast .untested-banner").count()).toBe(1);
  await expect(page.locator("#home-btn-top .ctrl-label")).toHaveText(/Map/i);
  await expect(page.locator("#menu-btn")).toBeVisible();
  await expect(page.locator("#quiet-btn")).toBeHidden();
  await openGymMenu(page);
  await expect(page.locator(".untested-banner")).toHaveText(/Untested, awaiting parent test/);
  await expect(page.locator("#quiet-btn .ctrl-label")).toHaveText(/Sound|Muted/i);
  await minTarget(page, "#menu-btn");
  await minTarget(page, "#quiet-btn");
  await closeGymMenu(page);
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await expect(page.locator(".band-ring")).toHaveCount(6);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-onboarding-picker.png", fullPage: false });

  await page.locator('[data-band="toddler"]').click();
  await skipOnboardIfPresent(page);
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator("#streak-flame")).toBeVisible();
  await expect(page.locator("#xp-chip")).toBeVisible();
  await expect(page.locator("#path-meter")).toBeVisible();
  await expect(page.locator("#journey-history")).toBeVisible();
  await expect(page.locator(".unit-banner").first()).toBeVisible();
  await expect(page.locator(".journey-path")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-scenery, .landmark")).toHaveCount(0);
  await expect(page.locator(".path-perch .cheetah-buddy, .unit-guest .cheetah-buddy").first()).toBeVisible();
  await expect(page.locator(".cheetah-buddy").first()).toBeVisible();
  await expectMascotStill(page);
  await minTarget(page, ".node-btn");
  await minTarget(page, "#home-btn-top");
  await noHorizontalOverflow(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-journey-map.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop map keeps mast chrome and scenic trail", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/movement/index.html", { waitUntil: "load" });
  await expect(page.locator(".band-pick [data-band]")).toHaveCount(6);
  await page.goto(BASE + "apps/movement/index.html?band=early", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".unit-banner").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-scenery, .landmark")).toHaveCount(0);
  await expect(page.locator(".path-perch, .unit-guest").first()).toBeVisible();
  await expect(page.locator("#menu-btn")).toBeHidden();
  await expect(page.locator("#quiet-btn")).toBeVisible();
  const pathBox = await page.locator(".journey-stage .journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  const seam = await page.locator(".journey-unit").nth(0).evaluate((el) => getComputedStyle(el).marginBottom);
  expect(seam).toBe("-56px");
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-desktop-map.png", fullPage: false });
  expect(errors).toEqual([]);
});

test("390×844 hamburger toggles secondary chrome with no horizontal scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html?band=toddler", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  await expect(page.locator("#menu-btn")).toBeVisible();
  await expect(page.locator("#quiet-btn")).toBeHidden();
  await noHorizontalOverflow(page);
  await openGymMenu(page);
  await expect(page.locator("#quiet-btn")).toBeVisible();
  await expect(page.locator("#star-count")).toBeVisible();
  await expect(page.locator("#band-chip")).toBeVisible();
  await minTarget(page, "#quiet-btn");
  await noHorizontalOverflow(page);
  await page.keyboard.press("Escape");
  await expect(page.locator("#menu-btn")).toHaveAttribute("aria-expanded", "false");
  expect(errors).toEqual([]);
});

test("URL band and hash open the named drill without mascot on play", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        "hs.progress.standalone.movement",
        JSON.stringify({
          stars: 0,
          ribbons: [],
          stamps: [],
          done: {},
          journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, dailyGoal: 5, history: [] },
        })
      );
    } catch (e) {}
  });
  await page.goto(BASE + "apps/movement/index.html?band=preschool#freeze", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-band", "preschool");
  await expect(page.locator("h1")).toContainText("Freeze Band");
  await expect(page.locator("#start")).toBeVisible();
  await expect(page.locator(".cheetah-buddy")).toHaveCount(0);
  await minTarget(page, "#start");
  await noHorizontalOverflow(page);

  await page.goto(BASE + "apps/movement/index.html?band=primary#count", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Step Counter");
  await expect(page.locator("#num")).toHaveText("0");
  expect(await cueSize(page)).toMatchObject({ tabular: true });
  await expect(page.locator(".cheetah-buddy")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("follow-the-leader cues stay readable; mascot stays off drill", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        "hs.progress.standalone.movement",
        JSON.stringify({
          stars: 0,
          ribbons: [],
          stamps: [],
          done: {},
          journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, dailyGoal: 5, history: [] },
        })
      );
    } catch (e) {}
  });
  await page.goto(BASE + "apps/movement/index.html?band=toddler#parade", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Join the Parade");
  await expect(page.locator(".cue-name")).toContainText("Tap start");
  await expect(page.locator(".cheetah-buddy")).toHaveCount(0);
  const ready = await cueSize(page);
  expect(ready.fontSize).toBeGreaterThanOrEqual(40);
  await minTarget(page, "#go-btn");
  await page.locator("#go-btn").click();
  await expect(page.locator(".cue-name")).not.toHaveText("Tap start");
  await expect(page.locator(".pose-still")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("practice timer uses tabular numbers and a 44px+ start control", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        "hs.progress.standalone.movement",
        JSON.stringify({
          stars: 0,
          ribbons: [],
          stamps: [],
          done: {},
          journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, dailyGoal: 5, history: [] },
        })
      );
    } catch (e) {}
  });
  await page.goto(BASE + "apps/movement/index.html?band=early#practice", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Practice Tent");
  await expect(page.locator("#clock")).toHaveText(/5:00|10:00|\d:\d\d/);
  await expect(page.locator(".cheetah-buddy")).toHaveCount(0);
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
  expect(errors).toEqual([]);
});

test("step counter, freeze band, and wagon watch keep existing drills", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        "hs.progress.standalone.movement",
        JSON.stringify({
          stars: 0,
          ribbons: [],
          stamps: [],
          done: {},
          journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, dailyGoal: 5, history: [] },
        })
      );
    } catch (e) {}
  });
  await page.goto(BASE + "apps/movement/index.html?band=toddler&drill=count#count", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Step Counter");
  await page.locator("#step").click();
  await expect(page.locator("#num")).toHaveText("1");
  await minTarget(page, "#step");

  await page.goto(BASE + "apps/movement/index.html?band=toddler&drill=freeze#freeze", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Freeze Band");
  await page.locator("#start").click();
  await expect(page.locator("#stage")).toBeVisible();

  await page.goto(BASE + "apps/movement/index.html?band=toddler&drill=peek#peek", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Wagon Watch");
  await page.locator("#flap").click();
  await expect(page.locator("#flap")).toHaveAttribute("aria-expanded", "true");
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("progress writes a privacy-safe movement key with journey", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        "hs.progress.standalone.movement",
        JSON.stringify({
          stars: 0,
          ribbons: [],
          stamps: [],
          done: {},
          journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, dailyGoal: 5, history: [] },
        })
      );
    } catch (e) {}
  });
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
  expect(stored.journey).toBeTruthy();
  expect(stored.journey.xp).toBeGreaterThanOrEqual(1);
  expect(JSON.stringify(stored)).not.toMatch(/Joey|Theo|Bella|grade|birthday|last name/i);
  await page.locator("#home-btn").click();
  await expect(page.locator(".celebrate-kicker, .map-hud").first()).toBeVisible();
  expect(errors).toEqual([]);
});

test("History shows Cheetah sit or encourage pose", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.setItem(
        "hs.progress.standalone.movement",
        JSON.stringify({
          stars: 1,
          ribbons: ["red"],
          stamps: [],
          done: { peek: 1 },
          journey: {
            onboarded: true,
            introSeen: true,
            xp: 20,
            streak: 1,
            dailyGoal: 5,
            history: [{ id: "peek", title: "Wagon Watch", day: "2026-12-25", score: 100, passed: true }],
          },
        })
      );
    } catch (e) {}
  });
  await page.goto(BASE + "apps/movement/index.html?band=toddler", { waitUntil: "load" });
  await expect(page.locator(".map-hud")).toBeVisible();
  await page.locator("#journey-history").click();
  await expect(page.locator("h1")).toContainText("Past results");
  await expect(page.locator(".cheetah-buddy").first()).toBeVisible();
  await expectMascotStill(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/movement-history.png", fullPage: false });
  expect(errors).toEqual([]);
});

test("runner hides the mast and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      const payload = JSON.stringify({
        stars: 0,
        ribbons: [],
        stamps: [],
        done: {},
        journey: { onboarded: true, introSeen: true, xp: 0, streak: 0, dailyGoal: 5, history: [] },
      });
      localStorage.setItem("hs.progress.standalone.movement", payload);
      localStorage.setItem("hs.progress.Theo.movement", payload);
    } catch (e) {}
  });
  await page.goto(BASE + "Theo/play.html?app=movement&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.mast")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator(".map-hud")).toBeVisible();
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
  await expect(page.locator("h1, .map-hud, #onboard-skip").first()).toBeVisible();
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("action buttons are centered and width-capped", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/movement/index.html?band=toddler", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  const next = page.locator(".journey-next .btn-primary");
  await expect(next).toBeVisible();
  const box = await next.boundingBox();
  expect(box.width).toBeLessThanOrEqual(300);
  const center = box.x + box.width / 2;
  expect(Math.abs(center - 195)).toBeLessThan(80);
  const radius = await next.evaluate((el) => getComputedStyle(el).borderRadius);
  expect(parseFloat(radius)).toBeGreaterThanOrEqual(14);
  expect(errors).toEqual([]);
});

test("topical cheetah poses are listed and cached", async () => {
  const root = "../../";
  const assets = JSON.parse(fs.readFileSync(root + "homeschool/apps/movement/assets.json", "utf8"));
  for (const pose of [
    "stretching",
    "balancing-log",
    "sprinting-stride",
    "high-knees",
    "cool-down",
    "jumping-arc",
  ]) {
    const rel = "assets/mascot/" + pose + ".png";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/movement/" + rel)).toBe(true);
  }
  for (let i = 0; i <= 5; i++) {
    const rel = "assets/img/bg-unit-" + i + ".webp";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/movement/" + rel)).toBe(true);
  }
  const sw = fs.readFileSync(root + "homeschool/apps/movement/sw.js", "utf8");
  expect(sw).toMatch(/hs-movement-v28/);
});
