import { test, expect } from "@playwright/test";
import fs from "node:fs";
import { clickKitMuteExpectQuiet, waitForStandaloneAssetFill } from "./helpers.js";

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
      root: root.scrollWidth <= window.innerWidth + 1,
      body: body.scrollWidth <= window.innerWidth + 1,
      sw: root.scrollWidth,
      iw: window.innerWidth,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
  expect(box.body).toBe(true);
}

async function noClip(page) {
  const hit = await page.evaluate(() => {
    const vw = window.innerWidth;
    const nodes = [...document.querySelectorAll("button, a, h1, h2, .row-copy, .tile, .clef, .mast, .dock, .loft-hero")];
    for (const el of nodes) {
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden") continue;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) continue;
      if (r.right > vw + 1) {
        return { name: el.className || el.id || el.tagName, right: r.right, vw };
      }
    }
    return null;
  });
  expect(hit, hit ? JSON.stringify(hit) : "").toBeNull();
}

async function minTarget(page, selector) {
  const loc = page.locator(selector).first();
  await expect(loc, selector).toBeVisible();
  await expect.poll(async () => {
    const box = await loc.boundingBox();
    return box && box.height >= 56 && box.width >= 56 ? box : null;
  }, { message: selector + " 56px target" }).toBeTruthy();
  return loc.boundingBox();
}

async function openMenu(page) {
  const drawer = page.locator("#menu-drawer");
  if (await drawer.isVisible().catch(() => false)) return;
  await expect(page.locator("#menu")).toBeVisible();
  await page.locator("#menu").click();
  await expect(drawer).toBeVisible();
}

async function goLoft(page, id) {
  const menu = page.locator("#menu");
  if (await menu.isVisible()) {
    await openMenu(page);
    await page.locator(`#menu-drawer [data-go="${id}"]`).click();
    return;
  }
  await page.locator(`.dock [data-go="${id}"]`).click();
}

async function seedOnboarded(page) {
  await page.addInitScript(() => {
    try {
      const keys = [
        "hs.progress.standalone.singing",
        "hs.progress.singing",
        "hs.progress.Theo.singing",
        "hs.progress.Joey.singing",
      ];
      keys.forEach((key) => {
        const raw = localStorage.getItem(key);
        const prog = raw ? JSON.parse(raw) : {};
        prog.journey = Object.assign(
          { xp: 0, streak: 0, done: {}, onboarded: true, introSeen: true, dailyGoal: 5, skill: "new" },
          prog.journey || {},
          { onboarded: true, introSeen: true }
        );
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
  await seedOnboarded(page);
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
  const clef = await page.locator(".clef").evaluate((el) => {
    const path = el.querySelector("path");
    const box = el.getBoundingClientRect();
    return {
      fill: path.getAttribute("fill"),
      stroke: path.getAttribute("stroke"),
      len: (path.getAttribute("d") || "").length,
      ratio: box.width / box.height
    };
  });
  expect(clef.fill).toBe("currentColor");
  expect(clef.stroke === null || clef.stroke === "none" || clef.stroke === "").toBeTruthy();
  expect(clef.len).toBeGreaterThan(400);
  expect(clef.ratio).toBeGreaterThan(0.3);
  expect(clef.ratio).toBeLessThan(0.48);
  await expect(page.locator(".loft-hero svg .pipe-body")).toHaveCount(5);
  await expect(page.locator(".loft-hero svg .pipe-mouth")).toHaveCount(5);
  await expect(page.locator(".loft-hero svg .lantern")).toBeVisible();
  await expect(page.locator(".loft-hero svg .score-card")).toBeVisible();
  await expect(page.locator(".loft-hero svg .riser-front")).toHaveCount(3);
  const art = await page.locator(".loft-hero-art").boundingBox();
  const caption = await page.locator(".loft-hero .caption").boundingBox();
  expect(caption.y, "caption sits below the loft drawing").toBeGreaterThanOrEqual(art.y + art.height - 1);
  const upper = await page.locator('[data-band="upper"]').boundingBox();
  expect(upper.height).toBeGreaterThanOrEqual(56);
  expect(upper.y + upper.height, "Upper row stays on the 844px fold").toBeLessThanOrEqual(844);
  const shadow = await page.locator(".staff-row .row-copy").first().evaluate((el) => getComputedStyle(el).boxShadow);
  expect(shadow.toLowerCase()).toMatch(/0px 0px 0px 1px/);
  expect(shadow).not.toMatch(/\d{2,}px \d{2,}px/);
  const wrap = await page.locator(".staff-row .row-copy span").first().evaluate((el) => {
    const s = getComputedStyle(el);
    return { whiteSpace: s.whiteSpace, textOverflow: s.textOverflow };
  });
  expect(wrap.whiteSpace).not.toBe("nowrap");
  expect(wrap.textOverflow).not.toBe("ellipsis");
  await expect(page.locator("[data-band='toddler']")).toBeVisible();
  await noHorizontalOverflow(page);
  await noClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/singing-r3-mobile.png", fullPage: false });

  await page.locator("[data-band='toddler']").click();
  await expect(page.locator("h1")).toContainText("Choir Loft");
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".journey-node").first()).toBeVisible();
  await expect(page.locator("#menu")).toBeVisible();
  await expect(page.locator(".dock")).toBeHidden();
  await minTarget(page, ".journey-node .node-btn");
  await minTarget(page, "#menu");
  const node = await page.locator(".journey-node .node-btn").first().boundingBox();
  expect(node.height).toBeGreaterThanOrEqual(64);
  await noHorizontalOverflow(page);
  await noClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/singing-mobile-390x844.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("390×844 hamburger folds nav and does not scroll sideways", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/singing/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("#menu")).toBeVisible();
  await expect(page.locator("#menu")).toHaveAttribute("aria-expanded", "false");
  await expect(page.locator("#menu-drawer")).toBeHidden();
  await expect(page.locator(".dock")).toBeHidden();
  await expect(page.locator(".mast-band")).toBeHidden();
  await expect(page.locator(".loft-extra")).toBeVisible();
  await expect(page.locator(".loft-extra").first()).not.toHaveAttribute("open");
  await minTarget(page, "#menu");
  await minTarget(page, ".journey-node .node-btn");
  await expect(page.locator(".map-hud")).toBeVisible();
  await noHorizontalOverflow(page);
  await noClip(page);

  await openMenu(page);
  await expect(page.locator("#menu")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#menu-drawer")).toBeVisible();
  await expect(page.locator("#menu-drawer [data-go='pitch']")).toBeVisible();
  await minTarget(page, "#menu-drawer [data-go='pitch']");
  await minTarget(page, "#menu-drawer [data-act='menu-close']");
  await noHorizontalOverflow(page);

  await page.locator("#menu-drawer [data-act='menu-close']").click();
  await expect(page.locator("#menu-drawer")).toBeHidden();
  await expect(page.locator("#menu")).toHaveAttribute("aria-expanded", "false");

  await openMenu(page);
  await page.locator("#menu-drawer [data-go='pitch']").click();
  await expect(page.locator("[data-act='hearpitch']")).toBeVisible();
  await expect(page.locator("#menu-drawer")).toBeHidden();
  await minTarget(page, "[data-act='hearpitch']");
  await noHorizontalOverflow(page);
  await noClip(page);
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
  await minTarget(page, "#menu");
  await page.locator("[data-act='hearpitch']").click();
  await page.locator(".choice", { hasText: "Same" }).click();
  await expect(page.locator("#celebrate")).toHaveClass(/show/);
  await expect(page.locator("#celebrate-lesson")).toBeVisible();
  await expect(page.locator("#celebrate .choir-buddy.is-cheer")).toBeVisible();
  await expect(page.locator("#celebrate")).toHaveAttribute("data-stars", "3");
  await expect(page.locator("#celebrate-grade")).toContainText("A+");
  await expect(page.locator("#celebrate-stars")).toHaveAttribute("data-stars", "3");
  await expect(page.locator("#celebrate .choir-buddy")).toHaveCSS("animation-name", "none");
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("singing score thresholds and letter grades match the music pass bar", async ({ page }) => {
  await page.goto(BASE + "apps/singing/index.html?band=early", { waitUntil: "load" });
  const math = await page.evaluate(() => {
    const S = window.SingingScore;
    const rows = [
      { n: 74, stars: 0, grade: "" },
      { n: 75, stars: 1, grade: "C" },
      { n: 80, stars: 1, grade: "C+" },
      { n: 85, stars: 2, grade: "B" },
      { n: 89, stars: 2, grade: "B+" },
      { n: 92, stars: 3, grade: "A" },
      { n: 97, stars: 3, grade: "A+" }
    ];
    return {
      cuts: { three: S.STAR_THREE, two: S.STAR_TWO, one: S.STAR_ONE },
      table: rows.map((row) => ({
        n: row.n,
        stars: S.starRating(row.n),
        wantStars: row.stars,
        grade: S.letterGrade(row.n),
        wantGrade: row.grade,
        passed: S.passed(row.n)
      }))
    };
  });
  expect(math.cuts).toEqual({ three: 92, two: 85, one: 75 });
  math.table.forEach((row) => {
    expect(row.stars, "stars for " + row.n).toBe(row.wantStars);
    expect(row.grade, "grade for " + row.n).toBe(row.wantGrade);
    expect(row.passed).toBe(row.wantStars >= 1);
  });
});

test("desktop loft uses the journey map and stays on screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/singing/index.html", { waitUntil: "load" });
  await expect(page.locator(".staff-row")).toHaveCount(6);
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator("#menu")).toBeHidden();
  const art = await page.locator(".loft-hero-art").boundingBox();
  const caption = await page.locator(".loft-hero .caption").boundingBox();
  expect(caption.y).toBeGreaterThanOrEqual(art.y + art.height - 1);
  const upper = await page.locator('[data-band="upper"]').boundingBox();
  expect(upper.y + upper.height).toBeLessThanOrEqual(800);
  const wrap = await page.locator(".staff-row .row-copy span").first().evaluate((el) => getComputedStyle(el).whiteSpace);
  expect(wrap).not.toBe("nowrap");
  const pill = await page.locator(".staff-row .row-copy").first().evaluate((el) => {
    const row = el.parentElement.getBoundingClientRect();
    const copy = el.getBoundingClientRect();
    return { rowRight: row.right, copyRight: copy.right };
  });
  expect(pill.rowRight - pill.copyRight, "staff pills stretch toward the right barline").toBeLessThan(24);
  await noHorizontalOverflow(page);
  await noClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/singing-r3-desktop.png", fullPage: false });

  await page.goto(BASE + "apps/singing/index.html?band=primary", { waitUntil: "load" });
  await expect(page.locator("h1")).toContainText("Choir Loft");
  await expect(page.locator("#journey")).toBeVisible();
  await expect(page.locator(".map-hud")).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toBeVisible();
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
  await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
  await expect(page.locator(".unit-wind, .map-scenery, .map-link, .map-landmark")).toHaveCount(0);
  await expect(page.locator(".map-buddy.is-perch, .map-buddy.is-checkpoint, .map-buddy.is-unit-guest").first()).toBeVisible();
  await expect(page.locator("#menu")).toBeHidden();
  await expect(page.locator(".dock")).toBeVisible();
  await expect(page.locator(".journey-node.is-active .start-pill")).toBeVisible();
  const pathBox = await page.locator(".journey-map .journey-path").boundingBox();
  expect(pathBox).toBeTruthy();
  expect(Math.round(pathBox.width)).toBe(430);
  const seam = await page.locator(".journey-unit.map-zone").nth(0).evaluate((el) => getComputedStyle(el).marginBottom);
  expect(seam).toBe("-56px");
  await noHorizontalOverflow(page);
  await noClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/singing-desktop-1280x800.png", fullPage: false });
});

test("rhythm, solfege, and songs keep query band and hash routes", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/singing/index.html?band=preschool#rhythm", { waitUntil: "load" });
  await expect(page.locator("#pad")).toBeVisible();
  await minTarget(page, "#pad");
  await goLoft(page, "solfege");
  await expect(page.locator(".solfege button").first()).toBeVisible();
  await page.locator(".solfege button").first().click();
  await expect(page.locator("#sol-hint")).not.toHaveText(/Hand sign waits/);
  await goLoft(page, "songs");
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
  await expect(page.locator("#app-root .map-hud, #app-root #journey, #app-root .journey-node").first()).toBeVisible();
  await expect(page.locator(".dock")).toBeVisible();
  await minTarget(page, ".dock button");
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

test("topical cardinal poses are listed and cached", async () => {
  const root = "../../";
  const assets = JSON.parse(fs.readFileSync(root + "homeschool/apps/singing/assets.json", "utf8"));
  for (const pose of [
    "singing-branch",
    "tuning-fork",
    "listening-headtilt",
    "sheet-stand",
    "warmup-breath",
    "conducting-wing",
  ]) {
    const rel = "assets/mascot/" + pose + ".png";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/singing/" + rel)).toBe(true);
  }
  for (let i = 0; i <= 4; i++) {
    const rel = "assets/img/bg-unit-" + i + ".webp";
    expect(assets.files).toContain(rel);
    expect(fs.existsSync(root + "homeschool/apps/singing/" + rel)).toBe(true);
  }
  const sw = fs.readFileSync(root + "homeschool/apps/singing/sw.js", "utf8");
  expect(sw).toMatch(/hs-singing-v25/);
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
  await expect(page.locator("#journey")).toBeVisible();
  await page.evaluate(() => navigator.serviceWorker && navigator.serviceWorker.ready);
  await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  await waitForStandaloneAssetFill(page);
  failed.length = 0;
  await context.setOffline(true);
  let navError = "";
  try {
    await page.reload({ waitUntil: "load" });
  } catch (e) {
    navError = String(e);
  }
  expect(navError, "offline reload of ?band=toddler").not.toMatch(/ERR_FAILED|net::/);
  await expect(page.locator("h1")).toContainText("Choir Loft");
  await expect(page.locator("#journey")).toBeVisible();
  await goLoft(page, "pitch");
  await expect(page.locator("[data-act='hearpitch']")).toBeVisible();
  await noHorizontalOverflow(page);
  expect(failed.filter((text) => /ERR_FAILED/.test(text))).toEqual([]);
  expect(errors).toEqual([]);
});
