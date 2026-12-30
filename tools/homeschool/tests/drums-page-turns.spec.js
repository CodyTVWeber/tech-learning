import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";
const PHONE = { width: 390, height: 844 };

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(msg.text());
  });
}

async function openBackbeatDoor(page) {
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await page.evaluate(() => {
    window.__drums.choose("backbeat-door");
    window.__drums.setCountIn(false);
  });
  await expect(page.locator("h1")).toContainText("Backbeat Door");
  await page.waitForFunction(() => {
    const svg = document.getElementById("staff");
    return svg && Number(svg.getAttribute("data-rows") || 0) >= 1;
  });
}

async function waitBarSettled(page, bar) {
  await page.evaluate((n) => window.__drums.advanceToBar(n), bar);
  await page.waitForFunction((n) => window.__drums && window.__drums.bar() === n, bar);
  await page.waitForFunction(() => {
    const roll = document.getElementById("staff-roll");
    return !!roll && !roll.classList.contains("is-roll");
  });
  await page.waitForTimeout(60);
}

function pageMeta() {
  const svg = document.getElementById("staff");
  const ps = window.__drums.barsPerPage();
  const bar = window.__drums.bar();
  const active = bar - 1;
  const pageStart = Number(svg && svg.getAttribute("data-page")) || 0;
  const peek = window.__drums.previewBar();
  const slots = window.__drums.visibleMeasures();
  return {
    bar: bar,
    active: active,
    pageSize: ps,
    pageStart: pageStart,
    pageStep: Number(svg && svg.getAttribute("data-page-step")) || ps,
    peek: peek,
    slots: slots,
    expectedStart: Math.floor(active / ps) * ps
  };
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

test.describe("drums true sheet-music page turns", () => {
  test("pageStart stays fixed within a page, flips by barsPerPage, and preview tracks next page", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.setViewportSize(PHONE);
    await openBackbeatDoor(page);
    await waitBarSettled(page, 1);

    const base = await page.evaluate(pageMeta);
    expect(base.pageSize).toBeGreaterThanOrEqual(1);
    test.skip(base.peek < 0, "chart fits on one page at this viewport");

    expect(base.pageStep).toBe(base.pageSize);
    expect(base.pageStart).toBe(0);
    expect(base.pageStart).toBe(base.expectedStart);
    expect(base.peek).toBe(base.pageStart + base.pageSize);
    expect(base.slots.slice(0, base.pageSize)).toEqual(
      Array.from({ length: base.pageSize }, (_, i) => base.pageStart + i)
    );
    expect(base.slots[base.slots.length - 1]).toBe(base.peek);
    await expect(page.locator("#staff .measure.is-peek")).toHaveAttribute(
      "data-m",
      String(base.peek)
    );
    await expect(page.locator("#preview-label")).toContainText(String(base.peek + 1));

    /* Within page 1: pageStart stays fixed while playhead advances. */
    for (let bar = 2; bar <= base.pageSize; bar++) {
      await waitBarSettled(page, bar);
      const mid = await page.evaluate(pageMeta);
      expect(mid.bar).toBe(bar);
      expect(mid.pageStart, "pageStart fixed on bar " + bar).toBe(0);
      expect(mid.pageStart).toBe(mid.expectedStart);
      expect(mid.peek, "peek stays next-page first bar").toBe(base.pageSize);
      expect(mid.slots.slice(0, mid.pageSize)).toEqual(
        Array.from({ length: mid.pageSize }, (_, i) => i)
      );
    }

    /* Crossing the page boundary flips pageStart by barsPerPage. */
    await waitBarSettled(page, base.pageSize + 1);
    const page2 = await page.evaluate(pageMeta);
    expect(page2.bar).toBe(base.pageSize + 1);
    expect(page2.pageStart).toBe(base.pageSize);
    expect(page2.pageStart).toBe(page2.expectedStart);
    expect(page2.slots.slice(0, page2.pageSize).filter((m) => m >= 0)[0]).toBe(base.pageSize);
    if (page2.peek >= 0) {
      expect(page2.peek).toBe(page2.pageStart + page2.pageSize);
      await expect(page.locator("#preview-label")).toContainText(String(page2.peek + 1));
    } else {
      await expect(page.locator("#preview-label")).toContainText(/Last page/i);
    }

    expect(errors).toEqual([]);
  });

  test("journey map has no roadside landmarks while mascot poses stay visible", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.setViewportSize(PHONE);
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.drums", JSON.stringify({
        band: "upper",
        journey: { onboarded: true, introSeen: true, dailyGoal: 5, skill: "new", tiers: {} }
      }));
    });
    await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
    await page.waitForFunction(() => window.__drumsReady);
    await expect(page.locator("#journey")).toBeVisible();
    await expect(page.locator(".journey-path")).toBeVisible();
    await expect(page.locator(".map-landmark")).toHaveCount(0);
    await expect(page.locator(".map-scenery .map-hill").first()).toBeVisible();
    await expect(page.locator(".map-buddy .drum-buddy, .journey-mascot .drum-buddy").first()).toBeVisible();
    expect(errors).toEqual([]);
  });
});
