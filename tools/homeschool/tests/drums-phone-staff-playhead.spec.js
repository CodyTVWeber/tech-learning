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

async function openMenu(page) {
  const drawer = page.locator("#menu-drawer");
  if (await drawer.isVisible().catch(() => false)) return;
  await expect(page.locator("#menu")).toBeVisible();
  await page.locator("#menu").click();
  await expect(drawer).toBeVisible();
}

async function openFourBarHouse(page) {
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await enterPlayIfNeeded(page);
  await openMenu(page);
  await page.locator("#patterns").click();
  await page.locator('[data-act="pick-line"][data-id="four-bar-house"]').click();
  await expect(page.locator("h1")).toContainText("Four-Bar House");
  await page.evaluate(() => {
    window.__drums.setCountIn(false);
  });
}

function visibilityProbe() {
  function box(el) {
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.x, y: b.y, r: b.right, b: b.bottom, w: b.width, h: b.height };
  }
  const host = document.getElementById("staff-host");
  const win = document.querySelector(".staff-window");
  const view = document.querySelector(".staff-view");
  const pad = document.getElementById("pad");
  const preview = document.getElementById("next-preview");
  const now = document.querySelector("#staff .measure.is-now");
  const nowBg = now && now.querySelector(".measure-bg");
  const staffLine = now && now.querySelector(".staff-line");
  const ph = document.getElementById("playhead");
  const nowBox = box(nowBg || now);
  const hostBox = box(host);
  const viewBox = box(view);
  const winBox = box(win);
  const padBox = box(pad);
  const previewBox = box(preview);
  const lineBox = box(staffLine);
  const phBox = box(ph);
  const playBottom = Math.min(
    viewBox ? viewBox.b : Infinity,
    hostBox ? hostBox.b : Infinity,
    padBox ? padBox.y : Infinity,
    previewBox ? previewBox.y : Infinity
  );
  const heads = Array.from(document.querySelectorAll("#staff ellipse.head"))
    .map(box)
    .filter((h) => nowBox && h.y >= nowBox.y - 2 && h.b <= nowBox.b + 48);
  const sticks = Array.from(document.querySelectorAll("#staff .stick"))
    .map(box)
    .filter((s) => nowBox && s.y >= nowBox.y - 2 && s.b <= nowBox.b + 56);
  const noteBoxes = heads.concat(sticks);
  const clipped = noteBoxes.filter((n) => {
    return n.y < (hostBox ? hostBox.y : 0) - 1
      || n.b > playBottom + 1
      || (winBox && (n.y < winBox.y - 1 || n.b > winBox.b + 1));
  });
  const phAligned = !!(phBox && lineBox && nowBox
    && Math.abs((phBox.y + phBox.h / 2) - (lineBox.y + lineBox.h / 2)) <= 18
    && phBox.x >= nowBox.x - 4
    && phBox.r <= nowBox.r + 4
    && phBox.y >= nowBox.y - 8
    && phBox.b <= nowBox.b + 12);
  const nowVisible = !!(nowBox && nowBox.h > 8
    && nowBox.y >= (hostBox ? hostBox.y : 0) - 1
    && nowBox.b <= playBottom + 1
    && (!winBox || (nowBox.y >= winBox.y - 1 && nowBox.b <= winBox.b + 1)));
  return {
    bar: window.__drums && window.__drums.bar(),
    noteCount: noteBoxes.length,
    clipped: clipped.length,
    nowVisible: nowVisible,
    phAligned: phAligned,
    phVsStaff: phBox && lineBox
      ? Math.abs((phBox.y + phBox.h / 2) - (lineBox.y + lineBox.h / 2))
      : null,
    playBottom: playBottom,
    now: nowBox,
    ph: phBox,
    host: hostBox,
    win: winBox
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

test.describe("drums phone staff + playhead on bottom measures", () => {
  for (const phone of PHONES) {
    test("active bottom measures stay visible with aligned playhead at "
      + phone.width + "x" + phone.height, async ({ page }) => {
      const errors = [];
      onErrors(page, errors);
      await page.setViewportSize(phone);
      await openFourBarHouse(page);

      const bars = [4, 8];
      for (const bar of bars) {
        await page.evaluate((n) => {
          window.__drums.advanceToBar(n);
        }, bar);
        await page.waitForFunction((n) => window.__drums && window.__drums.bar() === n, bar);
        await page.waitForFunction(() => {
          const roll = document.getElementById("staff-roll");
          return !!roll && !roll.classList.contains("is-roll");
        });
        await page.waitForTimeout(60);
        const probe = await page.evaluate(visibilityProbe);
        expect(probe.bar, phone.width + " bar").toBe(bar);
        expect(probe.noteCount, phone.width + " notes on bar " + bar).toBeGreaterThan(0);
        expect(probe.nowVisible, phone.width + " now visible bar " + bar + " " + JSON.stringify(probe)).toBe(true);
        expect(probe.clipped, phone.width + " clipped bar " + bar + " " + JSON.stringify(probe)).toBe(0);
        expect(probe.phAligned, phone.width + " playhead bar " + bar + " " + JSON.stringify(probe)).toBe(true);
      }

      await page.setViewportSize({
        width: Math.max(320, phone.width - 40),
        height: Math.max(560, phone.height - 80)
      });
      await page.waitForTimeout(80);
      await page.setViewportSize(phone);
      await page.waitForTimeout(120);
      await page.evaluate(() => window.__drums.advanceToBar(4));
      await page.waitForFunction(() => window.__drums && window.__drums.bar() === 4);
      await page.waitForFunction(() => {
        const roll = document.getElementById("staff-roll");
        return !!roll && !roll.classList.contains("is-roll");
      });
      await page.waitForTimeout(60);
      const afterResize = await page.evaluate(visibilityProbe);
      expect(afterResize.nowVisible, phone.width + " after resize").toBe(true);
      expect(afterResize.clipped, phone.width + " after resize clipped").toBe(0);
      expect(afterResize.phAligned, phone.width + " after resize playhead").toBe(true);

      await page.screenshot({
        path: "/opt/cursor/artifacts/drums-phone-staff-" + phone.width + "x" + phone.height + "-bar4.png",
        fullPage: false
      });
      await page.evaluate(() => window.__drums.advanceToBar(8));
      await page.waitForFunction(() => window.__drums && window.__drums.bar() === 8);
      await page.waitForTimeout(100);
      await page.screenshot({
        path: "/opt/cursor/artifacts/drums-phone-staff-" + phone.width + "x" + phone.height + "-bar8.png",
        fullPage: false
      });

      expect(errors).toEqual([]);
    });
  }
});
