import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";

async function openJourney(page) {
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await page.waitForFunction(() => window.__drumsReady);
  await page.evaluate(() => {
    if (window.__drums && window.__drums.showJourney) window.__drums.showJourney();
  });
  if (!(await page.locator("#path-meter").isVisible().catch(() => false))) {
    await page.locator("#menu").click();
    await page.locator("#journey-menu").click();
  }
  await expect(page.locator("#path-meter")).toBeVisible();
}

async function setFill(page, scale) {
  await page.evaluate((s) => {
    const meter = document.getElementById("path-meter");
    const fill = meter && meter.querySelector(".path-meter-fill");
    if (!fill || !meter) return;
    fill.style.setProperty("--fill-scale", String(s));
    meter.setAttribute("data-fill", s <= 0 ? "0" : s >= 1 ? "1" : "partial");
    fill.style.transition = "none";
  }, scale);
  await page.waitForTimeout(40);
}

async function meterGeometry(page, sel) {
  return page.locator(sel).first().evaluate((meter) => {
    const track = meter.querySelector(".path-meter-track, .celebrate-meter") || meter;
    const fill = meter.querySelector(".path-meter-fill, .celebrate-meter-fill");
    const short = meter.querySelector(".path-meter-short");
    const tr = track.getBoundingClientRect();
    const fr = fill ? fill.getBoundingClientRect() : null;
    const mr = meter.getBoundingClientRect();
    const cs = fill ? getComputedStyle(fill) : null;
    const scale = cs ? parseFloat(cs.getPropertyValue("--fill-scale")) || 0 : 0;
    const matrix = cs ? cs.transform : "";
    let matrixScale = scale;
    const m = /matrix\(([^,]+)/.exec(matrix || "");
    if (m) matrixScale = parseFloat(m[1]);
    return {
      meter: { w: mr.width, h: mr.height, x: mr.x, y: mr.y },
      track: { w: tr.width, h: tr.height, x: tr.x, y: tr.y },
      fill: fr ? { w: fr.width, h: fr.height, x: fr.x, y: fr.y } : null,
      scale,
      matrixScale,
      trackOverflow: getComputedStyle(track).overflow,
      fillRadius: cs ? cs.borderRadius : "",
      shortInside:
        !short ||
        (short.getBoundingClientRect().top >= mr.top - 1 &&
          short.getBoundingClientRect().bottom <= mr.bottom + 1),
      fillInsideTrack:
        !fr ||
        (fr.top >= tr.top - 1.5 &&
          fr.bottom <= tr.bottom + 1.5 &&
          fr.left >= tr.left - 1.5 &&
          fr.right <= tr.right + 1.5),
      fillAlignedLeft: !fr || Math.abs(fr.left - tr.left) < 2 || scale <= 0.001,
      fillHeightMatch: !fr || Math.abs(fr.height - tr.height) < 2 || scale <= 0.001
    };
  });
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
  await seedOnboarded(page);
});

test.describe("drums progress bar geometry", () => {
  test("map HUD path meter fill stays inside track at 0 / partial / 100 on phone", async ({ page }) => {
    await openJourney(page);
    await expect(page.locator("#path-meter .path-meter-track")).toBeVisible();

    for (const scale of [0, 0.1, 0.5, 1]) {
      await setFill(page, scale);
      const g = await meterGeometry(page, "#path-meter");
      expect(g.trackOverflow, "track clips fill at " + scale).toMatch(/hidden|auto/);
      expect(g.fillInsideTrack, "fill inside track at " + scale).toBe(true);
      expect(g.fillAlignedLeft, "fill left-aligned at " + scale).toBe(true);
      expect(g.fillHeightMatch, "fill height matches track at " + scale).toBe(true);
      expect(g.shortInside, "count label stays inside meter at " + scale).toBe(true);
      if (scale <= 0) {
        expect(g.matrixScale).toBeLessThan(0.02);
        const opacity = await page.locator("#path-meter .path-meter-fill").evaluate((el) => getComputedStyle(el).opacity);
        expect(Number(opacity)).toBe(0);
      } else {
        expect(Math.abs(g.matrixScale - scale)).toBeLessThan(0.05);
        const expected = g.track.w * scale;
        expect(Math.abs(g.fill.w - expected)).toBeLessThan(Math.max(3, g.track.w * 0.04));
      }
      if (scale >= 1) {
        expect(Math.abs(g.fill.w - g.track.w)).toBeLessThan(2);
      }
    }
  });

  test("play chrome and celebrate meters clip fills cleanly", async ({ page }) => {
    await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
    await enterPlayIfNeeded(page);
    await expect(page.locator(".play-chrome #path-meter .path-meter-track")).toBeVisible();
    await setFill(page, 0.5);
    const play = await meterGeometry(page, ".play-chrome #path-meter");
    expect(play.fillInsideTrack).toBe(true);
    expect(play.fillHeightMatch).toBe(true);
    expect(Math.abs(play.fill.w - play.track.w * 0.5)).toBeLessThan(4);

    await page.evaluate(() => {
      window.__drums.choose("stroke-up");
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || n.hand || "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
      });
      window.__drums.finishNow();
    });
    await expect(page.locator(".celebrate-meter")).toBeVisible();
    await expect(page.locator(".celebrate-meter-label")).toBeVisible();
    const labelOutside = await page.evaluate(() => {
      const meter = document.querySelector(".celebrate-meter");
      const label = document.querySelector(".celebrate-meter-label");
      if (!meter || !label) return false;
      return !meter.contains(label) && label.getBoundingClientRect().height > 0;
    });
    expect(labelOutside).toBe(true);
    const celeb = await page.locator(".celebrate-meter").evaluate((meter) => {
      const fill = meter.querySelector(".celebrate-meter-fill");
      const tr = meter.getBoundingClientRect();
      const fr = fill.getBoundingClientRect();
      const scale = parseFloat(getComputedStyle(fill).getPropertyValue("--fill-scale")) || 0;
      return {
        overflow: getComputedStyle(meter).overflow,
        inside: fr.left >= tr.left - 1.5 && fr.right <= tr.right + 1.5 && fr.top >= tr.top - 1.5 && fr.bottom <= tr.bottom + 1.5,
        heightMatch: Math.abs(fr.height - tr.height) < 2,
        widthOk: Math.abs(fr.width - tr.width * scale) < Math.max(3, tr.width * 0.05)
      };
    });
    expect(celeb.overflow).toMatch(/hidden/);
    expect(celeb.inside).toBe(true);
    expect(celeb.heightMatch).toBe(true);
    expect(celeb.widthOk).toBe(true);
  });
});
