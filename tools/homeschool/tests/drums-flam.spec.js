import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
}

async function openPlay(page, band) {
  await page.goto(BASE + "apps/drums/index.html?band=" + (band || "upper"), { waitUntil: "load" });
  await enterPlayIfNeeded(page);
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

test.describe("drums flam notation, audio, and two-hand grading", () => {
  test("flam rudiment renders grace note plus primary stroke", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    expect(await page.evaluate(() => window.__drums.choose("flam"))).toBe("flam");
    await expect(page.locator("h1")).toContainText("Flam");
    const drawn = await page.evaluate(() => {
      const grace = Array.from(document.querySelectorAll("#staff .grace"));
      const slashes = document.querySelectorAll("#staff .grace-slash");
      const heads = document.querySelectorAll("#staff ellipse.head");
      const first = grace[0];
      return {
        grace: grace.length,
        slashes: slashes.length,
        heads: heads.length,
        stick: first ? first.getAttribute("data-stick") : "",
        headI: first && first.querySelector(".grace-head") ? 1 : 0
      };
    });
    expect(drawn.grace).toBeGreaterThan(0);
    expect(drawn.slashes).toBeGreaterThan(0);
    expect(drawn.heads).toBeGreaterThan(0);
    expect(drawn.stick).toMatch(/^[LR]$/);
    expect(drawn.headI).toBe(1);
    expect(errors).toEqual([]);
  });

  test("playFlam schedules a quieter grace before the primary stroke", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    const audio = await page.evaluate(async () => {
      const ctx = window.DrumAudio.unlockSync();
      if (ctx && ctx.state !== "running") await ctx.resume();
      const t = window.DrumAudio.now() + 0.35;
      const rows = window.DrumAudio.playFlam(t, "ff", 1, 0.5);
      return {
        count: rows.length,
        roles: rows.map((r) => r.role),
        dyns: rows.map((r) => r.dynamic),
        lead: rows.length > 1 ? rows[rows.length - 1].when - rows[0].when : 0,
        peaks: {
          p: window.DrumAudio.peakFor("p"),
          ff: window.DrumAudio.peakFor("ff")
        }
      };
    });
    expect(audio.count).toBe(2);
    expect(audio.roles).toEqual(["grace", "primary"]);
    expect(audio.dyns).toEqual(["p", "ff"]);
    expect(audio.lead).toBeGreaterThan(0.02);
    expect(audio.lead).toBeLessThan(0.12);
    expect(audio.peaks.ff).toBeGreaterThan(audio.peaks.p);
    expect(errors).toEqual([]);
  });

  test("near-simultaneous L+R taps grade a flam without extra misses", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    const both = await page.evaluate(() => window.__drums.probeFlam({
      stick: "R",
      taps: [
        { hand: "L", vel: "p", dt: -0.04 },
        { hand: "R", vel: "f", dt: 0 }
      ]
    }));
    expect(both.graceHit).toBe(true);
    expect(both.primaryHit).toBe(true);
    expect(both.extraTaps).toBe(0);
    expect(["Perfect", "Good"]).toContain(both.judge);

    const reverse = await page.evaluate(() => window.__drums.probeFlam({
      stick: "L",
      taps: [
        { hand: "L", vel: "f", dt: 0 },
        { hand: "R", vel: "p", dt: 0.03 }
      ]
    }));
    expect(reverse.extraTaps).toBe(0);
    expect(["Perfect", "Good"]).toContain(reverse.judge);

    const keys = await page.evaluate(() => window.__drums.probeFlam({
      stick: "R",
      taps: [
        { hand: "L", vel: "p", dt: -0.01 },
        { hand: "R", vel: "ff", dt: 0.01 }
      ]
    }));
    expect(keys.extraTaps).toBe(0);
    expect(["Perfect", "Good"]).toContain(keys.judge);
    expect(errors).toEqual([]);
  });

  test("two pad pointers on a live flam are not swallowed", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    expect(await page.evaluate(() => window.__drums.choose("flam"))).toBe("flam");
    await page.evaluate(() => {
      window.__drums.setLoop("off");
      window.__drums.setCountIn(false);
      window.__drums.setBpm(66);
    });
    await page.locator("#start").click();
    await page.waitForFunction(() => window.__drums && window.__drums.playing());
    const hit = await page.evaluate(() => new Promise((resolve) => {
      const api = window.__drums;
      const started = performance.now();
      function step() {
        const now = api.audioNow();
        const note = api.openNoteNear(now);
        if (note && note.grace) {
          const left = document.getElementById("pad-l");
          const right = document.getElementById("pad-r");
          const lb = left.getBoundingClientRect();
          const rb = right.getBoundingClientRect();
          const extrasBefore = api.extraTaps();
          left.dispatchEvent(new PointerEvent("pointerdown", {
            bubbles: true, cancelable: true, pointerId: 501, pointerType: "touch", isPrimary: true,
            clientX: lb.left + lb.width * 0.55, clientY: lb.top + lb.height * 0.55, buttons: 1
          }));
          right.dispatchEvent(new PointerEvent("pointerdown", {
            bubbles: true, cancelable: true, pointerId: 502, pointerType: "touch", isPrimary: false,
            clientX: rb.left + rb.width * 0.55, clientY: rb.top + rb.height * 0.2, buttons: 1
          }));
          const n = api.notes()[note.i];
          resolve({
            judge: n && n.judge,
            extraDelta: api.extraTaps() - extrasBefore,
            graceHit: !!(n && n.graceHit),
            primaryHit: !!(n && n.primaryHit)
          });
          return;
        }
        if (performance.now() - started > 4000) {
          resolve({ judge: "", extraDelta: -1, timeout: true });
          return;
        }
        requestAnimationFrame(step);
      }
      step();
    }));
    expect(hit.timeout, JSON.stringify(hit)).toBeFalsy();
    expect(hit.extraDelta).toBe(0);
    expect(["Perfect", "Good", "pending", ""]).toContain(hit.judge);
    expect(hit.graceHit || hit.primaryHit).toBe(true);
    await page.locator("#start").click();
    expect(errors).toEqual([]);
  });
});
