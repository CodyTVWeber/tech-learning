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
      ".field-chrome, .field-chrome > *, .tabs-home, .menu-toggle, header.mast h1, .map-hud, .journey-node .node-btn"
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

async function seedOnboarded(page) {
  await page.addInitScript(() => {
    try {
      const keys = [
        "hs.progress.standalone.science",
        "hs.progress.science",
        "hs.progress.Theo.science",
        "hs.progress.Piper.science"
      ];
      keys.forEach((key) => {
        const raw = localStorage.getItem(key);
        const prog = raw ? JSON.parse(raw) : {};
        prog.journey = Object.assign({
          xp: 0, streak: 0, done: {}, onboarded: true, introSeen: true, dailyGoal: 5
        }, prog.journey || {}, { onboarded: true });
        localStorage.setItem(key, JSON.stringify(prog));
      });
    } catch (e) {}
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

test("standalone science shows a band picker, then Otter onboard on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/science/index.html", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Field Expedition");
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("footer.colophon")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator(".kicker").first()).toContainText(/Otter field buddy|Choose a trail/);
  await expect(page.locator("[data-act='choose-band']").first()).toBeVisible();
  await noHorizontalOverflow(page);

  await page.locator('[data-act="choose-band"][data-id="toddler"]').click();
  await expect(page.locator("#onboard")).toBeVisible();
  await expect(page.locator(".science-buddy.is-satchel-rock")).toBeVisible();
  await expect(page.locator("#btn-menu")).toBeVisible();
  await minTarget(page, "#btn-menu");
  await minTarget(page, "#onboard-next");
  await noHorizontalOverflow(page);
  await noChromeClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-mobile-onboard-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("390 hamburger folds Habitats through Trail and does not scroll sideways", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/science/index.html?band=toddler", { waitUntil: "load" });

  const menu = page.locator("#btn-menu");
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#field-menu")).toBeHidden();
  await expect(page.locator(".tabs-home button", { hasText: "Map" })).toBeVisible();
  await expect(page.locator("#journey")).toBeVisible();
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
  await expect(page.locator("#view-habitats .science-buddy")).toHaveCount(0);
  await noHorizontalOverflow(page);
  await noChromeClip(page);
  expect(errors).toEqual([]);
});

test("habitats keep 56px targets and the tin stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page);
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
  await expect(page.locator("#view-habitat .science-buddy")).toHaveCount(0);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-mobile-habitat-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("desktop journey map shows winding units and Otter", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/science/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("#btn-menu")).toBeHidden();
  await expect(page.locator("#field-menu")).toBeVisible();
  await expect(page.locator(".journey-path")).toBeVisible();
  await expect(page.locator(".journey-unit").first()).toBeVisible();
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-scenery, .map-landmark")).toHaveCount(0);
  await expect(page.locator(".path-perch .science-buddy, .unit-guest .science-buddy").first()).toBeVisible();
  await expect(page.locator(".journey-mascot .science-buddy")).toBeVisible();
  await expect(page.locator(".journey-mascot .science-buddy")).toHaveAttribute("src", /assets\/mascot\/field-journal\.png/);
  await expect(page.locator(".journey-node.is-active .start-pill")).toBeVisible();
  await expect(page.locator(".journey-node .node-badge .node-art").first()).toHaveAttribute("src", /assets\/lessons\/.+\.png/);
  const lessonArtAnim = await page.locator(".journey-node .node-badge .node-art").first().evaluate((el) => getComputedStyle(el).animationName);
  expect(lessonArtAnim === "none" || lessonArtAnim === "").toBe(true);
  const mascotAnim = await page.locator(".science-buddy").first().evaluate((el) => getComputedStyle(el).animationName);
  expect(mascotAnim === "none" || mascotAnim === "").toBe(true);
  const pathBox = await page.locator(".journey-stage .journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  const seam = await page.locator(".journey-unit").nth(0).evaluate((el) => getComputedStyle(el).marginBottom);
  expect(seam).toBe("-56px");
  await noHorizontalOverflow(page);
  await noChromeClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-desktop-journey-1280x800.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("runner hides the mast and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=science&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.mast")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("#btn-menu")).toBeVisible();
  await expect(page.locator(".tabs-home")).toBeVisible();
  await expect(page.locator(".tabs")).toBeHidden();
  await expect(page.locator("#view-journey.on")).toBeVisible();
  await expect(page.locator("#journey")).toBeVisible();
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/science-mobile-runner-390x844.png", fullPage: true });
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("locked units show a gate hint and test-out with Otter", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await seedOnboarded(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/science/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-scenery, .map-landmark")).toHaveCount(0);
  await page.locator(".journey-node.is-locked .node-btn").first().click();
  await expect(page.locator("#gate-hint")).toBeVisible();
  await expect(page.locator("#gate-hint")).toContainText(/Unit /);
  await expect(page.locator(".testout-btn")).toBeVisible();
  await page.locator(".testout-btn").click();
  await expect(page.locator("#celebrate-testout")).toBeVisible();
  await expect(page.locator("#celebrate-testout .science-buddy")).toBeVisible();
  await expect(page.locator("#celebrate-testout .science-buddy")).toHaveAttribute("src", /assets\/mascot\/.+\.png/);
  expect(errors).toEqual([]);
});

test("painted trail backgrounds are listed and cached", () => {
  const root = "../../";
  const assets = JSON.parse(fs.readFileSync(root + "homeschool/apps/science/assets.json", "utf8"));
  for (let i = 0; i <= 9; i++) {
    const rel = "assets/img/bg-unit-" + i + ".webp";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/science/" + rel)).toBe(true);
  }
  const sw = fs.readFileSync(root + "homeschool/apps/science/sw.js", "utf8");
  expect(sw).toMatch(/hs-science-v24/);
});
