import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";
const PHONES = [
  { width: 390, height: 844 },
  { width: 375, height: 667 }
];
const DESKTOP = { width: 1280, height: 900 };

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

function pageProbe() {
  function box(el) {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, r: b.right, b: b.bottom, w: b.width, h: b.height };
  }
  const host = document.getElementById("staff-host");
  const win = document.querySelector(".staff-window");
  const preview = document.getElementById("next-preview");
  const pad = document.getElementById("pad");
  const svg = document.getElementById("staff");
  const now = document.querySelector("#staff .measure.is-now");
  const nowPaper = now && (now.querySelector(".measure-paper") || now.querySelector(".measure-bg"));
  const staffLine = now && now.querySelector(".staff-line");
  const ph = document.getElementById("playhead");
  const hostBox = box(host);
  const winBox = box(win);
  const previewBox = box(preview);
  const padBox = box(pad);
  const nowBox = box(nowPaper || now);
  const lineBox = box(staffLine);
  const phBox = box(ph);
  const playBottom = Math.min(
    hostBox ? hostBox.b : Infinity,
    winBox ? winBox.b : Infinity,
    previewBox ? previewBox.y : Infinity,
    padBox ? padBox.y : Infinity
  );
  const measures = Array.from(document.querySelectorAll("#staff .measure:not(.is-end)"));
  const clippedMeasures = measures.filter((m) => {
    const paper = m.querySelector(".measure-paper, .measure-bg");
    const pb = box(paper || m);
    if (!pb) return true;
    return pb.b > playBottom + 1 || (winBox && pb.b > winBox.b + 1);
  }).length;
  const near = (elBox, paperBox) => paperBox
    && elBox.y >= paperBox.y - 4
    && elBox.b <= paperBox.b + 56;
  const nowHeads = Array.from(document.querySelectorAll("#staff ellipse.head"))
    .map(box)
    .filter((h) => near(h, nowBox));
  const nowSticks = Array.from(document.querySelectorAll("#staff .stick"))
    .map(box)
    .filter((s) => near(s, nowBox));
  const nowClipped = nowHeads.concat(nowSticks).filter((n) => n.b > playBottom + 1).length;
  const phCenter = phBox ? phBox.y + phBox.h / 2 : null;
  const lineY = lineBox ? lineBox.y + lineBox.h / 2 : null;
  const phInStaff = !!(phBox && nowBox && lineY != null
    && Math.abs(phCenter - lineY) <= 10
    && phBox.y >= nowBox.y - 2
    && phBox.b <= nowBox.b + 2);
  const rows = Number(svg && svg.getAttribute("data-rows")) || 0;
  const pageSize = Number(svg && svg.getAttribute("data-page-size")) || rows;
  const apiSize = window.__drums && window.__drums.barsPerPage
    ? window.__drums.barsPerPage()
    : pageSize;
  const slots = window.__drums && window.__drums.visibleMeasures
    ? window.__drums.visibleMeasures()
    : [];
  const peek = window.__drums && window.__drums.previewBar
    ? window.__drums.previewBar()
    : null;
  return {
    bar: window.__drums && window.__drums.bar(),
    rows: rows,
    pageSize: pageSize,
    apiSize: apiSize,
    slots: slots,
    peek: peek,
    clippedMeasures: clippedMeasures,
    nowClipped: nowClipped,
    nowHeads: nowHeads.length,
    nowSticks: nowSticks.length,
    phInStaff: phInStaff,
    phVsStaff: phCenter != null && lineY != null ? Math.abs(phCenter - lineY) : null,
    playBottom: playBottom,
    now: nowBox,
    ph: phBox
  };
}

function journeyProbe() {
  const done = document.querySelector(".journey-node.is-completed .node-btn, .journey-node.is-done .node-btn");
  if (!done) return { hasCompleted: false };
  const btn = done.getBoundingClientRect();
  const img = done.querySelector(".node-ico-png");
  const check = done.querySelector(".node-state-mark.is-check");
  const imgBox = img ? img.getBoundingClientRect() : null;
  const checkBox = check ? check.getBoundingClientRect() : null;
  const cs = getComputedStyle(done);
  const bg = cs.backgroundImage + " " + cs.backgroundColor;
  const green = /2c6b4c|3f8f5c|8fce9a|145|rgb\(\s*\d+\s*,\s*1\d\d\s*,\s*\d+/i.test(bg)
    || /oklch\([^)]*145/i.test(bg);
  return {
    hasCompleted: true,
    btn: { w: btn.width, h: btn.height },
    imgFill: imgBox && btn.width ? imgBox.width / btn.width : 0,
    checkW: checkBox ? checkBox.width : 0,
    greenBg: green,
    bgSample: bg.slice(0, 120)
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

test.describe("drums dynamic barsPerPage + playhead", () => {
  test("375×667 uses fewer bars per page than desktop, with no clipped bars", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);

    await page.setViewportSize({ width: 375, height: 667 });
    await openBackbeatDoor(page);
    await waitBarSettled(page, 1);
    const phone = await page.evaluate(pageProbe);
    expect(phone.apiSize).toBeGreaterThanOrEqual(1);
    expect(phone.rows).toBe(phone.apiSize);
    expect(phone.clippedMeasures, JSON.stringify(phone)).toBe(0);

    await page.setViewportSize(DESKTOP);
    await page.waitForTimeout(120);
    await waitBarSettled(page, 1);
    const desk = await page.evaluate(pageProbe);
    expect(desk.apiSize).toBeGreaterThanOrEqual(phone.apiSize);
    expect(desk.apiSize).toBeGreaterThan(phone.apiSize);
    expect(desk.clippedMeasures, JSON.stringify(desk)).toBe(0);
    expect(errors).toEqual([]);
  });

  for (const phone of PHONES) {
    test("Backbeat Door dynamic pages stay unclipped with aligned playhead at "
      + phone.width + "x" + phone.height, async ({ page }) => {
      const errors = [];
      onErrors(page, errors);
      await page.setViewportSize(phone);
      await openBackbeatDoor(page);
      await waitBarSettled(page, 1);
      const base = await page.evaluate(pageProbe);
      expect(base.apiSize).toBeGreaterThanOrEqual(1);
      expect(base.rows).toBe(base.apiSize);

      const first = base.slots[0] + 1;
      const mid = base.slots[Math.floor(base.slots.length / 2)] + 1;
      const last = base.slots[base.slots.length - 1] + 1;
      const checkBars = Array.from(new Set([first, mid, last]));

      for (const bar of checkBars) {
        await waitBarSettled(page, bar);
        const probe = await page.evaluate(pageProbe);
        expect(probe.bar, phone.width + " bar").toBe(bar);
        expect(probe.apiSize).toBe(base.apiSize);
        expect(probe.clippedMeasures, phone.width + " clipped " + JSON.stringify(probe)).toBe(0);
        expect(probe.nowClipped, phone.width + " now clipped bar " + bar).toBe(0);
        expect(probe.nowHeads, phone.width + " heads bar " + bar).toBeGreaterThan(0);
        expect(probe.phInStaff, phone.width + " playhead bar " + bar + " " + JSON.stringify(probe)).toBe(true);
        expect(probe.phVsStaff, phone.width + " drift bar " + bar).toBeLessThanOrEqual(10);
      }

      if (base.peek >= 0) {
        await waitBarSettled(page, base.peek + 1);
        const turned = await page.evaluate(pageProbe);
        expect(turned.clippedMeasures, "after page turn").toBe(0);
        expect(turned.phInStaff, "playhead after page turn").toBe(true);
      }

      await waitBarSettled(page, last);
      await page.screenshot({
        path: "/opt/cursor/artifacts/drums-backbeat-" + phone.width + "x" + phone.height + "-bar-last.png",
        fullPage: false
      });
      expect(errors).toEqual([]);
    });
  }
});

test.describe("drums journey node polish on phone", () => {
  for (const phone of PHONES) {
    test("completed journey nodes are green with larger art + check at "
      + phone.width + "x" + phone.height, async ({ page }) => {
      const errors = [];
      onErrors(page, errors);
      await page.setViewportSize(phone);
      await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
      await enterPlayIfNeeded(page);
      await page.evaluate(() => {
        const items = window.DrumJourney.itemsForUnit(0, "upper");
        const prog = {
          band: "upper",
          journey: window.DrumJourney.empty()
        };
        prog.journey.onboarded = true;
        prog.journey.introSeen = true;
        items.forEach((ex, i) => {
          if (i < items.length - 1) prog.journey.tiers[ex.id] = "silver";
        });
        localStorage.setItem("hs.progress.drums", JSON.stringify(prog));
        window.__drums.openJourney();
      });
      await expect(page.locator("#journey")).toBeVisible();
      await expect(page.locator(".journey-node.is-completed, .journey-node.is-done").first()).toBeVisible();

      const probe = await page.evaluate(journeyProbe);
      expect(probe.hasCompleted).toBe(true);
      expect(probe.imgFill, JSON.stringify(probe)).toBeGreaterThanOrEqual(0.65);
      expect(probe.imgFill).toBeLessThanOrEqual(0.9);
      expect(probe.checkW, "check badge size").toBeGreaterThanOrEqual(24);
      expect(probe.greenBg, "completed green bg " + probe.bgSample).toBe(true);

      await page.screenshot({
        path: "/opt/cursor/artifacts/drums-journey-nodes-" + phone.width + "x" + phone.height + ".png",
        fullPage: false
      });
      expect(errors).toEqual([]);
    });
  }
});
