import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";
const PHONE = { width: 390, height: 844 };
/* Sub-pixel antialias / transform rounding only — geometry must not drift. */
const EPS = 0.75;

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

function layoutSnap() {
  function box(el) {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, w: b.width, h: b.height };
  }
  const chrome = document.querySelector(".play-chrome");
  const bar = document.getElementById("bar-indicator");
  const barText = bar && bar.querySelector("[data-bar-text]");
  const liveStrip = document.getElementById("live-strip");
  const host = document.getElementById("staff-host");
  const win = document.querySelector(".staff-window");
  const preview = document.getElementById("next-preview");
  const label = document.getElementById("preview-label");
  const sheetFoot = document.getElementById("sheet-foot");
  const svg = document.getElementById("staff");
  /* Every staff row (including padded End placeholders) — CLS locks slot boxes. */
  const slots = Array.from(document.querySelectorAll("#staff .measure")).map((m) => {
    const paper = m.querySelector(".measure-paper") || m.querySelector(".measure-bg");
    const pill = m.querySelector(".measure-tag-pill");
    return {
      m: Number(m.getAttribute("data-m")),
      slot: m.getAttribute("data-slot"),
      tag: (m.querySelector(".measure-tag") || {}).textContent || "",
      paper: box(paper || m),
      pill: box(pill)
    };
  });
  return {
    bar: window.__drums && window.__drums.bar(),
    barLabel: barText ? barText.textContent : "",
    rows: svg ? Number(svg.getAttribute("data-rows")) : 0,
    pageSize: window.__drums && window.__drums.barsPerPage
      ? window.__drums.barsPerPage()
      : 0,
    chrome: box(chrome),
    barInd: box(bar),
    liveStrip: box(liveStrip),
    host: box(host),
    win: box(win),
    preview: box(preview),
    label: box(label),
    sheetFoot: box(sheetFoot),
    svg: box(svg),
    slots,
    pillGeom: slots.map((p) => p.pill).filter(Boolean)
  };
}

function maxBoxDelta(a, b) {
  if (!a || !b) return a || b ? Infinity : 0;
  return Math.max(
    Math.abs(a.x - b.x),
    Math.abs(a.y - b.y),
    Math.abs(a.w - b.w),
    Math.abs(a.h - b.h)
  );
}

function assertStableShell(prev, cur, label) {
  ["chrome", "barInd", "liveStrip", "host", "win", "preview", "label", "sheetFoot", "svg"].forEach((key) => {
    const d = maxBoxDelta(prev[key], cur[key]);
    expect(d, label + " " + key + " drift=" + d).toBeLessThanOrEqual(EPS);
  });
  expect(cur.rows, label + " rows").toBe(prev.rows);
  expect(cur.pageSize, label + " pageSize").toBe(prev.pageSize);
}

function assertStableSlots(prev, cur, label) {
  expect(cur.slots.length, label + " slot count").toBe(prev.slots.length);
  for (let i = 0; i < prev.slots.length; i++) {
    const d = maxBoxDelta(prev.slots[i].paper, cur.slots[i].paper);
    expect(d, label + " slot[" + i + "] drift=" + d).toBeLessThanOrEqual(EPS);
  }
}

function assertStablePills(prev, cur, label) {
  expect(cur.pillGeom.length, label + " pill count").toBe(prev.pillGeom.length);
  for (let i = 0; i < prev.pillGeom.length; i++) {
    const a = prev.pillGeom[i];
    const b = cur.pillGeom[i];
    expect(Math.abs(a.x - b.x), label + " pill[" + i + "] x").toBeLessThanOrEqual(EPS);
    expect(Math.abs(a.y - b.y), label + " pill[" + i + "] y").toBeLessThanOrEqual(EPS);
    expect(Math.abs(a.w - b.w), label + " pill[" + i + "] w").toBeLessThanOrEqual(EPS);
    expect(Math.abs(a.h - b.h), label + " pill[" + i + "] h").toBeLessThanOrEqual(EPS);
  }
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

test.describe("drums live-play CLS = 0 at 390×844", () => {
  test("measure switches and page turns keep staff geometry locked", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.setViewportSize(PHONE);
    await openBackbeatDoor(page);
    await waitBarSettled(page, 1);

    const base = await page.evaluate(layoutSnap);
    expect(base.pageSize).toBeGreaterThanOrEqual(2);
    const total = await page.evaluate(() => window.__drums.bars());
    const multiPage = total > base.pageSize;
    const expectRows = multiPage ? base.pageSize + 1 : Math.min(total, base.pageSize);
    expect(base.rows).toBe(expectRows);
    expect(base.slots.length).toBe(expectRows);

    const playable = base.slots
      .filter((p) => p.slot !== "peek" && p.slot !== "end" && p.m >= 0)
      .map((p) => p.m + 1);
    const peekBar = await page.evaluate(() => {
      const peek = window.__drums.previewBar();
      return peek >= 0 ? peek + 1 : null;
    });

    /* Same-page advances through every playable row on page 1. */
    let prev = base;
    const samePageBars = playable.filter((b) => b > 1 && (!peekBar || b < peekBar));
    for (const bar of samePageBars) {
      await waitBarSettled(page, bar);
      const cur = await page.evaluate(layoutSnap);
      expect(cur.bar).toBe(bar);
      assertStableShell(prev, cur, "same-page bar " + bar);
      assertStableSlots(prev, cur, "same-page bar " + bar);
      assertStablePills(prev, cur, "same-page bar " + bar);
      prev = cur;
    }

    /* Page turn onto the look-ahead peek measure (when the chart spans pages). */
    if (peekBar) {
      await waitBarSettled(page, peekBar);
      const afterTurn = await page.evaluate(layoutSnap);
      expect(afterTurn.bar).toBe(peekBar);
      assertStableShell(base, afterTurn, "page-turn shell");
      assertStableSlots(base, afterTurn, "page-turn slots");
      assertStablePills(base, afterTurn, "page-turn pills");

      /* Continue through remaining bars including final page (padded End rows). */
      prev = afterTurn;
      for (let bar = peekBar + 1; bar <= total; bar++) {
        await waitBarSettled(page, bar);
        const cur = await page.evaluate(layoutSnap);
        expect(cur.bar).toBe(bar);
        expect(cur.rows, "rows stay locked on bar " + bar).toBe(expectRows);
        expect(cur.slots.length, "slot count on bar " + bar).toBe(expectRows);
        assertStableShell(prev, cur, "later bar " + bar);
        assertStableSlots(prev, cur, "later bar " + bar);
        assertStablePills(prev, cur, "later bar " + bar);
        prev = cur;
      }
    }

    await page.screenshot({
      path: "/opt/cursor/artifacts/drums-live-cls-390x844-final.png",
      fullPage: false
    });
    expect(errors).toEqual([]);
  });
});
