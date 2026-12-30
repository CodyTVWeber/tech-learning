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
      vsInner: root.scrollWidth <= window.innerWidth,
      bodyInner: body.scrollWidth <= window.innerWidth,
      sw: root.scrollWidth,
      cw: root.clientWidth,
      iw: window.innerWidth,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBe(true);
  expect(box.body).toBe(true);
  expect(box.vsInner, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
  expect(box.bodyInner).toBe(true);
}

async function noClip(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector + " clipped").toBeTruthy();
  const vw = page.viewportSize();
  expect(box.x, selector + " left").toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width, selector + " right").toBeLessThanOrEqual(vw.width + 1);
}

async function minTarget(page, selector) {
  const box = await page.locator(selector).first().boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(56);
  return box;
}

async function skipOnboardIfPresent(page) {
  await page.locator("#onboard-skip, #journey, .picture-ticket, .hot, .fact-card").first().waitFor({ timeout: 15000 });
  const skip = page.locator("#onboard-skip");
  if (await skip.isVisible()) {
    await skip.click();
    await expect(page.locator("#journey")).toBeVisible();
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

test("standalone history shows a band picker, then the desk on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/history/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Choose a riding band");
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".enamel")).toHaveCount(0);
  await expect(page.locator("[data-band]")).toHaveCount(6);
  await expect(page.locator(".hero svg")).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  await expect(page.locator(".band-mark svg")).toHaveCount(6);
  const craft = await page.evaluate(() => {
    const card = document.querySelector(".band-card");
    const cap = document.querySelector(".hero figcaption");
    const btn = document.querySelector(".topbar .icon-btn");
    const svg = document.querySelector(".hero svg");
    const csCard = getComputedStyle(card);
    const csCap = cap ? getComputedStyle(cap) : null;
    const csBtn = btn ? getComputedStyle(btn) : null;
    const edges = [...document.querySelectorAll(".band-card")].map((el) => getComputedStyle(el).borderLeftColor);
    return {
      pageH: document.documentElement.scrollHeight,
      cardH: card.getBoundingClientRect().height,
      capPos: csCap && csCap.position,
      capBg: csCap && csCap.backgroundColor,
      capFont: csCap && csCap.fontFamily,
      capStyle: csCap && csCap.fontStyle,
      btnImage: csBtn && csBtn.backgroundImage,
      btnShadow: csBtn && csBtn.boxShadow,
      edges,
      filters: svg ? svg.querySelectorAll("filter").length : 0,
      shadows: svg ? svg.querySelectorAll("feDropShadow").length : 0,
      paths: svg ? svg.querySelectorAll("path").length : 0,
    };
  });
  expect(craft.pageH, "picker height").toBeLessThan(1146);
  expect(craft.cardH).toBeGreaterThanOrEqual(64);
  expect(craft.cardH).toBeLessThanOrEqual(76);
  expect(craft.capPos).toBe("static");
  expect(craft.capBg).toMatch(/rgba?\(0, 0, 0, 0\)|transparent/);
  expect(craft.capFont).toMatch(/Palatino|Iowan|Book Antiqua|Georgia/i);
  expect(craft.capStyle).toBe("italic");
  expect(craft.btnImage).toBe("none");
  expect(craft.btnShadow).toBe("none");
  expect(new Set(craft.edges).size).toBeGreaterThanOrEqual(6);
  expect(craft.filters).toBeGreaterThanOrEqual(1);
  expect(craft.shadows).toBeGreaterThanOrEqual(1);
  expect(craft.paths).toBeGreaterThanOrEqual(12);
  await minTarget(page, ".band-card");
  await minTarget(page, "#desk-menu-btn");
  await noClip(page, "#desk-menu-btn");
  await noClip(page, ".brand strong");
  await noHorizontalOverflow(page);

  await page.locator('[data-band="early"]').click();
  await expect(page.locator("#onboard")).toBeVisible();
  await expect(page.locator(".history-buddy.is-wave.is-elephant")).toBeVisible();
  await expect(page.locator(".history-buddy.is-wave.is-elephant")).toHaveAttribute("src", /assets\/mascot\/wave\.png/);
  await expect(page.locator(".history-buddy.is-wave.is-elephant")).toHaveAttribute("alt", /Elephant/i);
  await skipOnboardIfPresent(page);
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".journey-path")).toBeVisible();
  await expect(page.locator("#map-hud")).toBeVisible();
  await expect(page.locator("#journey-history")).toBeVisible();
  await expect(page.locator(".station-stop").first()).toBeVisible();
  await expect(page.locator(".station-stop .sign").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .unit-scenery, .map-landmark")).toHaveCount(0);
  await expect(page.locator(".bend-mascot .history-buddy, .journey-mascot .history-buddy").first()).toBeVisible();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("#desk-menu-btn")).toBeVisible();
  await expect(page.locator("#desk-menu")).toBeHidden();
  await expect(page.getByRole("button", { name: "Timeline car" })).toBeVisible();
  await expect(page.getByText("More cars")).toBeVisible();
  await minTarget(page, ".station-stop");
  await minTarget(page, "#desk-menu-btn");
  await minTarget(page, "#journey-history");
  await noClip(page, ".station-stop");
  await noHorizontalOverflow(page);
  const mascotAnim = await page.locator(".history-buddy").first().evaluate((el) => getComputedStyle(el).animationName);
  expect(mascotAnim === "none" || mascotAnim === "").toBeTruthy();
  await expect(page.locator('.bend-mascot .history-buddy.is-badger').first()).toBeVisible();
  await expect(page.locator('.bend-mascot .history-buddy.is-badger').first()).toHaveAttribute("src", /assets\/mascot\/guests\/badger\//);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/history-r3-mobile.png" });
  await page.screenshot({ path: "/opt/cursor/artifacts/history-mobile-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop desk keeps the railway on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/history/index.html?band=early", { waitUntil: "load" });
  await skipOnboardIfPresent(page);
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".journey-path")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .unit-scenery, .map-landmark")).toHaveCount(0);
  await expect(page.locator(".station-stop").first()).toBeVisible();
  await expect(page.locator(".journey-mascot .history-buddy.is-elephant")).toBeVisible();
  await expect(page.locator(".journey-mascot .history-buddy.is-elephant")).toHaveAttribute(
    "src",
    /assets\/mascot\/(?:sit|wave|lantern-walk|chronicle-book)\.png/
  );
  const pathBox = await page.locator(".journey-stage .journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  const cols = await page.locator(".photo-row").evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  await minTarget(page, ".topbar-tools .icon-btn");
  await expect(page.locator("#desk-menu-btn")).toBeHidden();
  await expect(page.locator("#desk-menu")).toBeVisible();
  await expect(page.locator(".enamel")).toHaveCount(0);
  await expect(page.locator(".untested-banner")).toBeHidden();
  const deskCraft = await page.evaluate(() => {
    const btn = document.querySelector(".topbar-tools .icon-btn");
    const brass = document.querySelector(".brass-btn");
    const node = document.querySelector(".journey-node .node-badge");
    const csBtn = btn ? getComputedStyle(btn) : null;
    const csBrass = brass ? getComputedStyle(brass) : null;
    const csNode = node ? getComputedStyle(node) : null;
    return {
      btnImage: csBtn && csBtn.backgroundImage,
      btnBg: csBtn && csBtn.backgroundColor,
      brassImage: csBrass && csBrass.backgroundImage,
      brassRadius: csBrass && parseFloat(csBrass.borderRadius),
      brassWidth: brass ? brass.getBoundingClientRect().width : 0,
      nodeRadius: csNode && csNode.borderRadius,
    };
  });
  expect(deskCraft.btnImage).toBe("none");
  expect(deskCraft.btnBg).toMatch(/rgba?\(0, 0, 0, 0\)|transparent/);
  expect(deskCraft.brassImage).toBe("none");
  expect(deskCraft.brassRadius).toBeGreaterThanOrEqual(14);
  expect(deskCraft.brassWidth).toBeLessThanOrEqual(280);
  expect(String(deskCraft.nodeRadius)).toMatch(/50%|999/);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/history-r3-desktop.png" });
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
  await skipOnboardIfPresent(page);
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".station-stop .sign").first()).toBeVisible();
  await expect(page.locator(".hero")).toHaveCount(0);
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
  await skipOnboardIfPresent(page);
  await page.locator("details.fold[data-fold='cars']").locator("summary").click();
  await page.getByRole("button", { name: "Presidents car" }).click();
  await expect(page.locator(".history-buddy")).toHaveCount(0);
  await expect(page.locator("#main")).toContainText(/of 47/);
  await expect(page.locator("#main")).toContainText(/president number|What number was/);
  await expect(page.locator(".choice")).toHaveCount(3);
  await minTarget(page, ".choice");
  expect(errors).toEqual([]);
});

test("390 hamburger folds desk tools without clipping or horizontal scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/history/index.html?band=early", { waitUntil: "load" });
  await skipOnboardIfPresent(page);

  const menuBtn = page.locator("#desk-menu-btn");
  const menu = page.locator("#desk-menu");
  await expect(menuBtn).toBeVisible();
  await expect(menuBtn).toHaveAttribute("aria-expanded", "false");
  await expect(menu).toBeHidden();
  await minTarget(page, "#desk-menu-btn");
  await noClip(page, "#desk-menu-btn");
  await noClip(page, ".brand strong");
  await noHorizontalOverflow(page);

  await menuBtn.click();
  await expect(menuBtn).toHaveAttribute("aria-expanded", "true");
  await expect(menu).toBeVisible();
  await expect(menu.getByRole("button", { name: "Stamps" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Sound" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "Band" })).toBeVisible();
  await minTarget(page, "#desk-menu [data-act='stamps']");
  await noClip(page, "#desk-menu [data-act='stamps']");
  await noHorizontalOverflow(page);

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(menuBtn).toHaveAttribute("aria-expanded", "false");
  await noHorizontalOverflow(page);

  await menuBtn.click();
  await expect(menu).toBeVisible();
  await page.locator(".brand strong").click();
  await expect(menu).toBeHidden();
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

test("topical elephant poses are listed and cached", async () => {
  const root = "../../";
  const assets = JSON.parse(fs.readFileSync(root + "homeschool/apps/history/assets.json", "utf8"));
  for (const pose of [
    "scroll-trunk",
    "hourglass",
    "lantern-walk",
    "chronicle-book",
    "pointing-map",
    "resting-wisdom",
  ]) {
    const rel = "assets/mascot/" + pose + ".png";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/history/" + rel)).toBe(true);
  }
  const sw = fs.readFileSync(root + "homeschool/apps/history/sw.js", "utf8");
  expect(sw).toMatch(/hs-history-v27/);
  for (let i = 0; i <= 6; i++) {
    const rel = "assets/img/bg-unit-" + i + ".webp";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/history/" + rel)).toBe(true);
  }
});
