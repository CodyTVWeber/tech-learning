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
    const iw = window.innerWidth;
    return {
      rootOk: root.scrollWidth <= iw + 1 && root.scrollWidth <= root.clientWidth + 1,
      bodyOk: body.scrollWidth <= iw + 1 && body.scrollWidth <= body.clientWidth + 1,
      sw: root.scrollWidth,
      cw: root.clientWidth,
      iw,
    };
  });
  expect(box.rootOk, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
  expect(box.bodyOk).toBe(true);
}

async function noClip(page) {
  const bad = await page.evaluate(() => {
    const iw = window.innerWidth;
    const out = [];
    document.querySelectorAll("header.mast, nav.dock, main, .menu-btn, .tile, h1, h2, .band-chip").forEach((el) => {
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden") return;
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      if (r.right > iw + 1 || r.left < -1) {
        out.push(el.tagName + "." + String(el.className).slice(0, 40) + " L" + Math.round(r.left) + " R" + Math.round(r.right));
      }
    });
    return out;
  });
  expect(bad, bad.join(" | ")).toEqual([]);
}

async function openMenu(page) {
  const mast = page.locator("header.mast .menu-btn");
  const dock = page.locator(".dock .menu-btn");
  if (await mast.isVisible()) await mast.click();
  else await dock.click();
  await expect(page.locator("#hill-menu")).toBeVisible();
}

async function goPath(page, id) {
  const tab = page.locator('.dock button[data-go="' + id + '"]:not(.menu-btn)');
  if (await tab.isVisible()) {
    await tab.click();
    return;
  }
  await openMenu(page);
  await page.locator('#hill-menu [data-go="' + id + '"]').click();
}

async function balancedPairGrid(page, selector) {
  const sizes = await page.locator(selector).evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    })
  );
  expect(sizes.length, selector + " count").toBeGreaterThanOrEqual(2);
  expect(sizes.length % 2, selector + " even count").toBe(0);
  for (let i = 0; i < sizes.length; i += 2) {
    expect(Math.abs(sizes[i].w - sizes[i + 1].w), selector + " row width " + i).toBeLessThanOrEqual(2);
    expect(Math.abs(sizes[i].h - sizes[i + 1].h), selector + " row height " + i).toBeLessThanOrEqual(2);
  }
}

async function minTarget(page, selector) {
  const loc = page.locator(selector).first();
  await expect(loc).toBeVisible();
  await loc.scrollIntoViewIfNeeded();
  const box = await loc.boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(56);
  return box;
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test("standalone bible shows a band picker, then the fold on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/bible/index.html", { waitUntil: "load" });
  await expect(page.locator("h1, h2").first()).toContainText(/Shepherd|climb/i);
  await expect(page.locator(".untested-banner")).toHaveText(/Untested, awaiting parent test/);
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".colophon")).toBeVisible();
  await expect(page.locator(".colophon")).toHaveText(/Untested, awaiting parent test/);
  await expect(page.locator(".kicker").first()).toContainText(/Choose a path|Illuminated/i);
  await expect(page.locator("[data-band]").first()).toBeVisible();
  await expect(page.locator(".desk-hero svg")).toBeVisible();
  const svg = page.locator(".desk-hero svg");
  await expect(svg).toHaveAttribute("preserveAspectRatio", "xMidYMid meet");
  const heroBox = await page.locator(".desk-hero").evaluate((el) => {
    const s = getComputedStyle(el);
    return { radius: s.borderRadius, shadow: s.boxShadow, y: el.getBoundingClientRect().y };
  });
  expect(heroBox.shadow, "hero should not sit in a lifted box").toBe("none");
  expect(heroBox.radius.replace(/ /g, "").split("/").every((part) =>
    part.split(",").every((r) => parseFloat(r) === 0)
  ), "hero radius " + heroBox.radius).toBe(true);
  expect(heroBox.y, "hero should sit at the desk top, not under a gold strip").toBeLessThan(8);

  const blurbs = await page.locator(".picker button span").evaluateAll((els) =>
    els.map((el) => {
      const s = getComputedStyle(el);
      const rgb = s.color.match(/\d+/g) || [];
      return {
        font: parseFloat(s.fontSize),
        r: Number(rgb[0]),
        g: Number(rgb[1]),
        b: Number(rgb[2]),
        width: el.parentElement.getBoundingClientRect().width,
        height: el.parentElement.getBoundingClientRect().height,
        band: el.parentElement.getAttribute("data-band"),
      };
    })
  );
  expect(blurbs.length).toBe(6);
  for (const b of blurbs) {
    expect(b.font, b.band + " blurb px").toBeGreaterThanOrEqual(14);
    if (b.band === "upper") {
      expect(b.r + b.g + b.b, "summit ink stays light on olive").toBeGreaterThan(480);
    } else {
      expect(b.r, b.band + " ink").toBeLessThan(80);
      expect(b.g, b.band + " ink").toBeLessThan(80);
      expect(b.b, b.band + " ink").toBeLessThan(80);
    }
  }
  const widths = new Set(blurbs.map((b) => Math.round(b.width / 4) * 4));
  expect(widths.size, "asymmetric climb widths").toBeGreaterThan(2);
  const baby = blurbs.find((b) => b.band === "baby");
  const upper = blurbs.find((b) => b.band === "upper");
  expect(upper.width).toBeGreaterThan(baby.width);
  expect(upper.height).toBeGreaterThan(baby.height);
  await minTarget(page, '[data-band="upper"]');
  await noHorizontalOverflow(page);
  await noClip(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-r3-picker-390.png", fullPage: true });

  await page.locator('[data-band="toddler"]').click();
  await expect(page.locator("header.mast h1")).toContainText("Shepherd’s Hillside");
  await expect(page.locator(".desk-hero")).toBeVisible();
  await expect(page.locator(".dock")).toBeVisible();
  await expect(page.locator("header.mast .menu-btn")).toBeVisible();
  await expect(page.locator(".band-chip")).toBeHidden();
  await expect(page.locator('.dock button[data-go="stories"]')).toBeHidden();
  await minTarget(page, ".tile");
  await minTarget(page, ".dock button");
  await minTarget(page, "header.mast .menu-btn");
  const tile = await page.locator(".tile").first().boundingBox();
  expect(tile.height).toBeGreaterThanOrEqual(64);
  await balancedPairGrid(page, ".tile");
  await noHorizontalOverflow(page);
  await noClip(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-r3-mobile.png" });
  expect(errors).toEqual([]);
});

test("390×844 hamburger toggles extra tabs without horizontal scroll", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("header.mast .menu-btn")).toBeVisible();
  await expect(page.locator("#hill-menu")).toBeHidden();
  await minTarget(page, "header.mast .menu-btn");
  await minTarget(page, '.dock button[data-go="home"]');
  await minTarget(page, '.dock button[data-go="memory"]');
  await expect(page.locator(".tile").first()).toBeVisible();
  await expect(page.locator(".fold.extras summary")).toBeVisible();
  await expect(page.locator(".flock")).toBeHidden();
  await page.locator(".fold.extras summary").click();
  await expect(page.locator(".flock")).toBeVisible();
  await openMenu(page);
  await expect(page.locator("#hill-menu")).toBeVisible();
  await expect(page.locator('#hill-menu [data-go="stories"]')).toBeVisible();
  await minTarget(page, '#hill-menu [data-act="closemenu"]');
  await page.locator('#hill-menu [data-act="closemenu"]').click();
  await expect(page.locator("#hill-menu")).toBeHidden();
  await openMenu(page);
  await page.locator('#hill-menu [data-go="books"]').click();
  await expect(page.locator("h2")).toContainText(/Books of the Bible/);
  await expect(page.locator("#hill-menu")).toBeHidden();
  await noHorizontalOverflow(page);
  await noClip(page);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator("header.mast .menu-btn")).toBeHidden();
  await expect(page.locator('.dock button[data-go="books"]')).toBeVisible();
  await noHorizontalOverflow(page);
  await noClip(page);
  expect(errors).toEqual([]);
});

test("memory pasture keeps 56px targets and the verse stays on screen", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/bible/index.html?band=toddler", { waitUntil: "load" });
  await page.locator('.dock button[data-go="memory"]').click();
  await expect(page.locator("#verse-full")).toBeVisible();
  await expect(page.locator(".verse-card")).toBeVisible();
  await expect(page.locator(".folio-index")).toContainText(/Memory pasture/);
  const versePad = await page.locator(".verse-card").evaluate((el) => parseFloat(getComputedStyle(el).paddingTop));
  expect(versePad, "verse-card padding").toBeGreaterThanOrEqual(12);
  await minTarget(page, "#choices .choice, #choices .btn");
  await minTarget(page, ".dock button");
  await page.locator(".fold.settings summary").click();
  await minTarget(page, '[data-tr="kjv"]');
  await page.locator('[data-tr="web"]').click();
  await expect(page.locator('[data-tr="web"]')).toHaveClass(/on/);
  await page.locator("[data-reveal]").click();
  await expect(page.locator("#verse-full")).not.toHaveText(/____/);
  const nextBox = await page.locator("[data-mem='1']").boundingBox();
  expect(nextBox.y, "next pasture stays above the dock").toBeLessThan(780);
  await noHorizontalOverflow(page);
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-r3-memory-390.png" });
  expect(errors).toEqual([]);
});

test("stories, books, and heart paths stay on a phone", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });

  await goPath(page, "stories");
  await expect(page.locator("h2")).toContainText(/first light|Lamb/i);
  await minTarget(page, ".row");
  await page.locator(".row").first().click();
  await expect(page.locator(".lead")).toBeVisible();
  await minTarget(page, "[data-storydone], [data-speak]");
  await noHorizontalOverflow(page);

  await goPath(page, "books");
  await expect(page.locator("h2")).toContainText(/Books of the Bible/);
  await minTarget(page, "[data-act='bookquiz']");
  await page.locator("[data-act='bookquiz']").click();
  await expect(page.locator("[data-nextbook]").first()).toBeVisible();
  await minTarget(page, "[data-nextbook]");

  await goPath(page, "character");
  await expect(page.locator("h2")).toContainText(/Character qualities/);
  await minTarget(page, "[data-qual]");
  await noHorizontalOverflow(page);
  expect(errors).toEqual([]);
});

test("desktop fold uses two columns and stays on screen", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(BASE + "apps/bible/index.html", { waitUntil: "load" });
  await expect(page.locator(".picker [data-band]")).toHaveCount(6);
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".colophon")).toBeVisible();
  fs.mkdirSync("/opt/cursor/artifacts", { recursive: true });
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-r3-picker-1280.png", fullPage: true });

  await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
  await expect(page.locator(".grid").first()).toBeVisible();
  await expect(page.locator(".desk-hero")).toBeVisible();
  await expect(page.locator("header.mast .menu-btn")).toBeHidden();
  await expect(page.locator(".band-chip")).toBeVisible();
  await expect(page.locator('.dock button[data-go="stories"]')).toBeVisible();
  const cols = await page.locator(".grid").first().evaluate((el) => getComputedStyle(el).gridTemplateColumns);
  expect(cols.split(" ").length).toBeGreaterThanOrEqual(2);
  const measure = await page.locator("#stage").evaluate((el) => el.getBoundingClientRect().width);
  expect(measure).toBeLessThanOrEqual(640);
  await balancedPairGrid(page, ".tile");
  const chip = await page.locator(".band-chip").evaluate((el) => getComputedStyle(el).backgroundColor);
  expect(chip, "band chip stays quiet, not gold fill").not.toMatch(/rgb\(\s*196\s*,\s*160\s*,\s*86\s*\)/);
  await noHorizontalOverflow(page);
  await noClip(page);
  await page.screenshot({ path: "/opt/cursor/artifacts/bible-r3-desktop.png" });
});

test("runner hides the mast and kit mute reports quiet", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(BASE + "Theo/play.html?app=bible&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("header.mast")).toBeHidden();
  await expect(page.locator(".untested-banner")).toBeHidden();
  await expect(page.locator(".hs-banner")).toContainText(/Untested, awaiting parent test/);
  await expect(page.locator("#stage h2")).toContainText(/gather the sheep/i);
  await expect(page.locator(".desk-hero")).toBeVisible();
  await expect(page.locator(".dock .menu-btn")).toBeVisible();
  await noHorizontalOverflow(page);
  await clickKitMuteExpectQuiet(page);
  expect(errors).toEqual([]);
});

test("band query and hash screens survive a reload", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/bible/index.html?band=preschool#memory", { waitUntil: "load" });
  await expect(page.locator("#verse-full")).toBeVisible();
  await expect(page.locator("body")).toHaveClass(/band-preschool/);
  await page.reload({ waitUntil: "load" });
  await expect(page.locator("#verse-full")).toBeVisible();
  await page.locator(".fold.settings summary").click();
  await expect(page.locator('[data-tr="kjv"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("baby pasture speaks the verse when it opens", async ({ page }) => {
  await page.addInitScript(() => {
    window.__spoken = [];
    function note(u) {
      window.__spoken.push(String((u && (u.text || u.utteranceText)) || ""));
    }
    if (typeof window.SpeechSynthesisUtterance !== "function") {
      window.SpeechSynthesisUtterance = function SpeechSynthesisUtterance(text) {
        this.text = String(text || "");
      };
    }
    const proto = window.SpeechSynthesis && window.SpeechSynthesis.prototype;
    if (proto && typeof proto.speak === "function") {
      proto.speak = function (u) { note(u); };
      proto.cancel = function () {};
    } else {
      window.speechSynthesis = {
        cancel() {},
        speak(u) { note(u); },
        getVoices() { return []; },
        addEventListener() {},
        removeEventListener() {},
      };
    }
  });
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "apps/bible/index.html?band=baby#memory", { waitUntil: "load" });
  await page.waitForFunction(
    () => (window.__spoken || []).some((line) => String(line).length > 8),
    null,
    { timeout: 20000 }
  );
  const spoken = await page.evaluate(() => (window.__spoken || []).join(" "));
  expect(spoken.length).toBeGreaterThan(8);
  await expect(page.locator("[data-sheep]")).toBeVisible();
  await minTarget(page, "[data-sheep]");
  expect(errors).toEqual([]);
});
