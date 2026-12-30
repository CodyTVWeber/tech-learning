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
  const peekEl = document.querySelector("#staff .measure.is-peek");
  const nowPaper = now && (now.querySelector(".measure-paper") || now.querySelector(".measure-bg"));
  const peekPaper = peekEl && (peekEl.querySelector(".measure-paper") || peekEl.querySelector(".measure-bg"));
  const staffLine = now && now.querySelector(".staff-line");
  const ph = document.getElementById("playhead");
  const hostBox = box(host);
  const winBox = box(win);
  const previewBox = box(preview);
  const padBox = box(pad);
  const nowBox = box(nowPaper || now);
  const peekBox = box(peekPaper || peekEl);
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
  const pageStep = Number(svg && svg.getAttribute("data-page-step")) || Math.max(1, pageSize);
  const apiSize = window.__drums && window.__drums.barsPerPage
    ? window.__drums.barsPerPage()
    : pageSize;
  const slots = window.__drums && window.__drums.visibleMeasures
    ? window.__drums.visibleMeasures()
    : [];
  const peek = window.__drums && window.__drums.previewBar
    ? window.__drums.previewBar()
    : null;
  const peekTag = peekEl && peekEl.querySelector(".measure-tag");
  const nowTag = now && now.querySelector(".measure-tag");
  const peekUnclipped = !!(peekBox && winBox
    && peekBox.h >= 40
    && peekBox.b <= winBox.b + 1
    && peekBox.b <= playBottom + 1);
  return {
    bar: window.__drums && window.__drums.bar(),
    rows: rows,
    pageSize: pageSize,
    pageStep: pageStep,
    apiSize: apiSize,
    slots: slots,
    peek: peek,
    peekM: peekEl ? Number(peekEl.getAttribute("data-m")) : null,
    peekTag: peekTag ? peekTag.textContent : null,
    nowM: now ? Number(now.getAttribute("data-m")) : null,
    nowTag: nowTag ? nowTag.textContent : null,
    peekUnclipped: peekUnclipped,
    peekH: peekBox ? peekBox.h : null,
    clippedMeasures: clippedMeasures,
    nowClipped: nowClipped,
    nowHeads: nowHeads.length,
    nowSticks: nowSticks.length,
    phInStaff: phInStaff,
    phVsStaff: phCenter != null && lineY != null ? Math.abs(phCenter - lineY) : null,
    playBottom: playBottom,
    now: nowBox,
    peekBox: peekBox,
    ph: phBox,
    footerLabel: (document.getElementById("preview-label") || {}).textContent || ""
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
    const phoneMulti = phone.peek >= 0 || phone.slots.some((m) => m < 0);
    expect(phone.rows).toBe(phoneMulti ? phone.apiSize + 1 : phone.apiSize);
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
      const multi = base.peek >= 0 || base.slots.some((m) => m < 0);
      expect(base.rows).toBe(multi ? base.apiSize + 1 : base.apiSize);

      const playable = base.slots.filter((m) => m >= 0 && m !== base.peek);
      const first = playable[0] + 1;
      const mid = playable[Math.floor(playable.length / 2)] + 1;
      const lastPlayable = playable[playable.length - 1] + 1;
      const checkBars = Array.from(new Set([first, mid, lastPlayable]));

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

      if (base.peek >= 0 && base.apiSize >= 1) {
        await waitBarSettled(page, lastPlayable);
        const beforeTurn = await page.evaluate(pageProbe);
        expect(beforeTurn.peek, "peek bar before turn").toBe(base.peek);
        expect(beforeTurn.peekM, "peek measure in staff").toBe(base.peek);
        expect(beforeTurn.peekTag, "peek badge").toMatch(/Next page|On deck/);
        expect(beforeTurn.peekUnclipped, "full-size unclipped peek " + JSON.stringify(beforeTurn)).toBe(true);
        expect(beforeTurn.footerLabel, "footer label").toMatch(new RegExp("Next page.*bar " + (base.peek + 1), "i"));

        await waitBarSettled(page, base.peek + 1);
        const turned = await page.evaluate(pageProbe);
        expect(turned.bar, "turned onto peek bar").toBe(base.peek + 1);
        expect(turned.nowM, "peek became Now").toBe(base.peek);
        expect(turned.nowTag, "Now badge after turn").toMatch(/Now/);
        expect(turned.clippedMeasures, "after page turn").toBe(0);
        expect(turned.phInStaff, "playhead after page turn " + JSON.stringify(turned)).toBe(true);
        expect(turned.phVsStaff, "playhead drift after turn").toBeLessThanOrEqual(10);
      }

      await waitBarSettled(page, lastPlayable);
      await page.screenshot({
        path: "/opt/cursor/artifacts/drums-backbeat-" + phone.width + "x" + phone.height + "-bar-last.png",
        fullPage: false
      });
      expect(errors).toEqual([]);
    });
  }
});

test.describe("drums look-ahead preview measure before page turn", () => {
  for (const phone of PHONES) {
    test("full-size peek promotes to Now on turn at "
      + phone.width + "x" + phone.height, async ({ page }) => {
      const errors = [];
      onErrors(page, errors);
      await page.setViewportSize(phone);
      await openBackbeatDoor(page);
      await waitBarSettled(page, 1);
      const base = await page.evaluate(pageProbe);
      expect(base.apiSize).toBeGreaterThanOrEqual(1);
      test.skip(!(base.peek >= 0), "viewport fits the whole chart — no page turn");

      expect(base.pageStep).toBe(base.apiSize);
      expect(base.slots.length).toBe(base.apiSize + 1);
      expect(base.slots[base.slots.length - 1]).toBe(base.peek);
      expect(base.peekM).toBe(base.peek);
      expect(base.peekUnclipped, JSON.stringify(base)).toBe(true);
      expect(base.peekH).toBeGreaterThanOrEqual(40);
      expect(base.peekTag).toMatch(/Next page|On deck/);
      expect(base.footerLabel).toMatch(/Next page/i);

      /* Last playable bar on this page (1-based) is pageStart + barsPerPage. */
      const lastPlayable = base.apiSize;
      await waitBarSettled(page, lastPlayable);
      const pre = await page.evaluate(pageProbe);
      expect(pre.peekM).toBe(base.peek);
      expect(pre.peekUnclipped, "pre-turn peek " + JSON.stringify(pre)).toBe(true);
      expect(pre.clippedMeasures).toBe(0);

      await waitBarSettled(page, base.peek + 1);
      const post = await page.evaluate(pageProbe);
      expect(post.nowM).toBe(base.peek);
      expect(post.nowTag).toMatch(/Now/);
      expect(post.slots[0]).toBe(base.peek);
      expect(post.phInStaff, "post-turn playhead " + JSON.stringify(post)).toBe(true);
      expect(post.phVsStaff).toBeLessThanOrEqual(10);
      expect(post.clippedMeasures).toBe(0);

      await page.screenshot({
        path: "/opt/cursor/artifacts/drums-lookahead-" + phone.width + "x" + phone.height + "-after-turn.png",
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
