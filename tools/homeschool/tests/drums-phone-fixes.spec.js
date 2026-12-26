import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";
const DYN = ["pp", "p", "mp", "mf", "f", "ff"];

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(msg.text());
  });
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

test.describe("drums phone fixes, intro, and test-out", () => {
  test("results Details is scrollable on 390x844 with full content reachable", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    await page.evaluate(() => {
      window.__drums.choose("stroke-up");
      window.__drums.finishNow();
    });
    await expect(page.locator("#report")).toBeVisible();
    await page.locator("#details-toggle").click();
    await expect(page.locator("#app")).toHaveClass(/is-details-open/);
    await expect(page.locator("#score-tts")).toBeVisible();
    const scroll = await page.evaluate(() => {
      const root = document.scrollingElement || document.documentElement;
      const tip = document.querySelector("#details-body .tip, #details-body .tts-line");
      const staff = document.querySelector("#staff-host svg, #staff");
      const before = root.scrollTop;
      root.scrollTop = root.scrollHeight;
      const after = root.scrollTop;
      root.scrollTop = 0;
      return {
        docScrollable: root.scrollHeight > root.clientHeight + 8,
        moved: after > before,
        tipH: tip ? tip.getBoundingClientRect().height : 0,
        staffH: staff ? staff.getBoundingClientRect().height : 0,
        padHidden: !document.getElementById("pad") || getComputedStyle(document.getElementById("pad")).display === "none",
        blankGap: (() => {
          const body = document.getElementById("details-body");
          if (!body) return 999;
          const kids = Array.from(body.children);
          if (!kids.length) return body.getBoundingClientRect().height;
          const last = kids[kids.length - 1].getBoundingClientRect();
          const box = body.getBoundingClientRect();
          return Math.max(0, box.bottom - last.bottom);
        })()
      };
    });
    expect(scroll.docScrollable).toBe(true);
    expect(scroll.moved).toBe(true);
    expect(scroll.tipH).toBeGreaterThan(0);
    expect(scroll.staffH).toBeGreaterThan(0);
    expect(scroll.padHidden).toBe(true);
    expect(scroll.blankGap).toBeLessThan(24);
    expect(errors).toEqual([]);
  });

  test("metronome and loops are silent on Results/Details", async ({ page }) => {
    await openPlay(page, "upper");
    const quiet = await page.evaluate(async () => {
      window.__drums.choose("four-steady");
      if (window.__drums.setLoop) window.__drums.setLoop("bar");
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || n.hand || "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
      });
      window.__drums.finishNow();
      await new Promise((r) => setTimeout(r, 50));
      const details = document.getElementById("report-details");
      if (details && !details.open) {
        details.open = true;
        details.dispatchEvent(new Event("toggle"));
      }
      if (window.__drums.silenceResults) window.__drums.silenceResults();
      await new Promise((r) => setTimeout(r, 80));
      return {
        phase: window.__drums.phase(),
        freeMetro: window.__drums.freeMetro(),
        busy: window.__drums.audioBusy ? window.__drums.audioBusy() : false,
        pending: window.DrumAudio.pendingCount ? window.DrumAudio.pendingCount() : 0
      };
    });
    expect(quiet.phase).toBe("done");
    expect(quiet.freeMetro).toBe(false);
    expect(quiet.busy).toBe(false);
    expect(quiet.pending).toBe(0);
  });

  test("pad maps all six dynamics including top-of-pad ff", async ({ page }) => {
    await openPlay(page, "upper");
    await expect(page.locator("#pad-l")).toBeVisible();
    const zones = await page.evaluate((dyns) => {
      const pad = document.getElementById("pad-l");
      const rect = pad.getBoundingClientRect();
      const out = [];
      for (let i = 0; i < 6; i++) {
        const ny = (i + 0.5) / 6;
        const y = rect.top + ny * rect.height;
        const x = rect.left + rect.width * 0.5;
        const hit = window.__drums.hitAt
          ? window.__drums.hitAt(x, y, "L")
          : null;
        const fromNy = window.__drums.velFromHeight
          ? window.__drums.velFromHeight(ny)
          : null;
        pad.dispatchEvent(new PointerEvent("pointerdown", {
          bubbles: true,
          clientX: x,
          clientY: y,
          pointerId: 40 + i,
          pointerType: "touch"
        }));
        out.push({
          i,
          ny,
          expect: dyns[5 - i],
          hitVel: hit && hit.vel,
          fromNy,
          last: window.__drums.vel()
        });
      }
      const top = window.__drums.hitAt
        ? window.__drums.hitAt(rect.left + rect.width / 2, rect.top + 1, "L")
        : null;
      return { out, top: top && top.vel, topNy: window.__drums.velFromHeight(0) };
    }, DYN);
    zones.out.forEach((row) => {
      expect(row.fromNy, "ny " + row.ny).toBe(row.expect);
      expect(row.hitVel || row.last, "tap " + row.ny).toBe(row.expect);
    });
    expect(zones.topNy).toBe("ff");
    expect(zones.top).toBe("ff");
  });

  test("Unit 0 is How to play and Unit 1 starts grip", async ({ page }) => {
    await openPlay(page, "upper");
    await page.locator("#menu").click();
    await page.locator("#journey-menu").click();
    await expect(page.locator("#journey-intro")).toBeVisible();
    await expect(page.locator("#journey-howto")).toBeVisible();
    const meta = await page.evaluate(() => {
      const u0 = window.DrumJourney.UNITS[0];
      const u1 = window.DrumJourney.UNITS[1];
      const items0 = window.DrumJourney.itemsForUnit(0, "upper").map((e) => e.id);
      const items1 = window.DrumJourney.itemsForUnit(1, "upper").map((e) => e.id);
      return { u0: u0.title, u1: u1.title, items0, items1 };
    });
    expect(meta.u0).toMatch(/How to play/i);
    expect(meta.u1).toMatch(/Grip/i);
    expect(meta.items0[0]).toBe("how-to-hands");
    expect(meta.items1).toContain("grip-matched");
    await page.locator("#journey-howto").click();
    await expect(page.locator("h1")).toContainText(/Left and Right|How to/i);
  });

  test("test-out pass unlocks a locked unit without breaking normal gates", async ({ page }) => {
    await openPlay(page, "upper");
    const unlocked = await page.evaluate(() => {
      const empty = window.DrumJourney.empty();
      const locked1 = !window.DrumJourney.unitUnlocked(empty, 1, "upper");
      const locked2 = !window.DrumJourney.unitUnlocked(empty, 2, "upper");
      const prog = { band: "upper", journey: window.DrumJourney.empty() };
      prog.journey.introSeen = true;
      localStorage.setItem("hs.progress.drums", JSON.stringify(prog));
      const started = window.__drums.startTestOut(2);
      const ex = window.DrumCatalog.byId(started.id);
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || n.hand || "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
      });
      window.__drums.setBpm(ex.bpmTarget || ex.bpm);
      const done = window.__drums.finishNow();
      const saved = JSON.parse(localStorage.getItem("hs.progress.drums"));
      const j = window.DrumJourney.read(saved);
      return {
        locked1,
        locked2,
        startedId: started.id,
        testOutUnit: started.testOutUnit,
        placed: j.placed,
        open2: window.DrumJourney.unitUnlocked(j, 2, "upper"),
        stillNeeds3: !window.DrumJourney.unitUnlocked(j, 3, "upper"),
        rewardUnit: done.report && done.report.unlockedUnit && done.report.unlockedUnit.id,
        tier: done.report && done.report.tier
      };
    });
    expect(unlocked.locked1).toBe(true);
    expect(unlocked.locked2).toBe(true);
    expect(unlocked.startedId).toBeTruthy();
    expect(unlocked.placed).toBeGreaterThanOrEqual(2);
    expect(unlocked.open2).toBe(true);
    expect(unlocked.stillNeeds3).toBe(true);
    expect(["bronze", "silver", "gold"]).toContain(unlocked.tier);

    await page.evaluate(() => {
      const prog = JSON.parse(localStorage.getItem("hs.progress.drums") || "{}");
      const j = window.DrumJourney.read(prog);
      j.introSeen = true;
      window.DrumJourney.writeInto(prog, j);
      localStorage.setItem("hs.progress.drums", JSON.stringify(prog));
    });
    await page.locator("#menu").click();
    await page.locator("#journey-menu").click();
    await expect(page.locator('.journey-unit[data-unit="2"] .unit-num')).toBeVisible();
  });
});
