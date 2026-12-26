import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";
const PHONES = [
  { width: 390, height: 844 },
  { width: 375, height: 667 }
];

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

function backbeatProbe() {
  function box(el) {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, r: b.right, b: b.bottom, w: b.width, h: b.height };
  }
  const host = document.getElementById("staff-host");
  const win = document.querySelector(".staff-window");
  const preview = document.getElementById("next-preview");
  const pad = document.getElementById("pad");
  const now = document.querySelector("#staff .measure.is-now");
  const nowPaper = now && (now.querySelector(".measure-paper") || now.querySelector(".measure-bg"));
  const staffLine = now && now.querySelector(".staff-line");
  const ph = document.getElementById("playhead");
  const m4 = document.querySelector('#staff .measure[data-m="3"]');
  const m4Paper = m4 && (m4.querySelector(".measure-paper") || m4.querySelector(".measure-bg"));
  const hostBox = box(host);
  const winBox = box(win);
  const previewBox = box(preview);
  const padBox = box(pad);
  const nowBox = box(nowPaper || now);
  const lineBox = box(staffLine);
  const phBox = box(ph);
  const m4Box = box(m4Paper);
  const playBottom = Math.min(
    hostBox ? hostBox.b : Infinity,
    winBox ? winBox.b : Infinity,
    previewBox ? previewBox.y : Infinity,
    padBox ? padBox.y : Infinity
  );
  const near = (elBox, paperBox) => paperBox
    && elBox.y >= paperBox.y - 4
    && elBox.b <= paperBox.b + 56;
  const m4Heads = Array.from(document.querySelectorAll("#staff ellipse.head"))
    .map(box)
    .filter((h) => near(h, m4Box));
  const m4Sticks = Array.from(document.querySelectorAll("#staff .stick"))
    .map(box)
    .filter((s) => near(s, m4Box));
  const m4Clipped = m4Heads.concat(m4Sticks).filter((n) => {
    return n.b > playBottom + 1
      || (winBox && n.b > winBox.b + 1)
      || (hostBox && n.b > hostBox.b + 1);
  });
  const phCenter = phBox ? phBox.y + phBox.h / 2 : null;
  const lineY = lineBox ? lineBox.y + lineBox.h / 2 : null;
  const phInStaff = !!(phBox && nowBox && lineY != null
    && Math.abs(phCenter - lineY) <= 10
    && phBox.y >= nowBox.y - 2
    && phBox.b <= nowBox.b + 2
    && phBox.x >= nowBox.x - 4
    && phBox.r <= nowBox.r + 4);
  const m4FullyVisible = !!(m4Box && m4Box.h > 8
    && m4Box.y >= (hostBox ? hostBox.y : 0) - 1
    && m4Box.b <= playBottom + 1
    && m4Clipped.length === 0
    && m4Heads.length > 0
    && m4Sticks.length > 0);
  return {
    bar: window.__drums && window.__drums.bar(),
    phInStaff: phInStaff,
    phVsStaff: phCenter != null && lineY != null ? Math.abs(phCenter - lineY) : null,
    phInNowPaper: !!(phBox && nowBox && phBox.y >= nowBox.y - 2 && phBox.b <= nowBox.b + 2),
    m4FullyVisible: m4FullyVisible,
    m4Heads: m4Heads.length,
    m4Sticks: m4Sticks.length,
    m4Clipped: m4Clipped.length,
    playBottom: playBottom,
    now: nowBox,
    ph: phBox,
    m4: m4Box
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

test.describe("drums phone Backbeat Door staff + playhead", () => {
  for (const phone of PHONES) {
    test("Backbeat Door bars 1/3/4 stay unclipped with zero-drift playhead at "
      + phone.width + "x" + phone.height, async ({ page }) => {
      const errors = [];
      onErrors(page, errors);
      await page.setViewportSize(phone);
      await openBackbeatDoor(page);

      for (const bar of [1, 3, 4]) {
        await waitBarSettled(page, bar);
        const probe = await page.evaluate(backbeatProbe);
        expect(probe.bar, phone.width + " bar").toBe(bar);
        expect(probe.phInStaff, phone.width + " playhead bar " + bar + " " + JSON.stringify(probe)).toBe(true);
        expect(probe.phInNowPaper, phone.width + " playhead in paper bar " + bar).toBe(true);
        expect(probe.phVsStaff, phone.width + " drift bar " + bar).toBeLessThanOrEqual(10);
        if (bar <= 3) {
          expect(probe.m4FullyVisible, phone.width + " bar4 visible while on " + bar + " " + JSON.stringify(probe)).toBe(true);
          expect(probe.m4Clipped, phone.width + " bar4 clipped while on " + bar).toBe(0);
          expect(probe.m4Heads, phone.width + " bar4 heads").toBeGreaterThan(0);
          expect(probe.m4Sticks, phone.width + " bar4 sticks").toBeGreaterThan(0);
        }
      }

      await waitBarSettled(page, 3);
      await page.screenshot({
        path: "/opt/cursor/artifacts/drums-backbeat-" + phone.width + "x" + phone.height + "-bar3.png",
        fullPage: false
      });
      await waitBarSettled(page, 4);
      await page.screenshot({
        path: "/opt/cursor/artifacts/drums-backbeat-" + phone.width + "x" + phone.height + "-bar4.png",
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
          /* Leave the last howto lesson open so the map still shows an active node. */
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
