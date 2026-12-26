import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";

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

test.describe("drums journey payoff and fuzz fixes", () => {
  test("locked units cannot jump and show a gate hint", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    await page.locator("#menu").click();
    await page.locator("#journey-menu").click();
    await expect(page.locator("#journey")).toBeVisible();
    await page.locator(".journey-node.is-locked .node-btn").first().click();
    await expect(page.locator("#gate-hint")).toBeVisible({ timeout: 5000 });
    await expect(page.locator("#gate-hint")).toContainText(/pass|1★|75%/i);
    await expect(page.locator("#journey")).toBeVisible();
    const jumped = await page.evaluate(() => {
      const before = document.querySelector("h1") ? document.querySelector("h1").textContent : "";
      /* jumpUnit must refuse locked units even if choose() allows free practice */
      if (window.__drums.jumpUnit) window.__drums.jumpUnit(5);
      else {
        const btn = document.querySelector('.journey-node.is-locked .node-btn');
        if (btn) btn.click();
      }
      return {
        before,
        after: document.querySelector("h1") ? document.querySelector("h1").textContent : "",
        gate: (document.getElementById("gate-hint") || {}).textContent || ""
      };
    });
    expect(jumped.after).toMatch(/Snare Journey|Silver\+/);
    expect(jumped.after).not.toMatch(/Paradiddle/);
    expect(errors).toEqual([]);
  });

  test("empty age-band units are skipped, not shown as 0 of 0", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "preschool");
    await page.locator("#menu").click();
    await page.locator("#journey-menu").click();
    const info = await page.evaluate(() => {
      const units = Array.from(document.querySelectorAll(".journey-unit"));
      const nodes = Array.from(document.querySelectorAll(".journey-node"));
      return {
        count: units.length,
        nodeCount: nodes.length,
        ids: window.DrumJourney.unitsForBand("preschool").map((u) => u.id),
        emptyComplete: window.DrumJourney.unitComplete(window.DrumJourney.empty(), 3, "preschool"),
        text: units.map((n) => n.textContent).join(" | ")
      };
    });
    expect(info.ids).not.toContain(3);
    expect(info.emptyComplete).toBe(false);
    expect(info.text).not.toMatch(/0 of 0/);
    expect(info.count).toBe(info.ids.length);
    expect(info.nodeCount).toBeGreaterThan(info.ids.length);
    expect(errors).toEqual([]);
  });

  test("XP and streak alone do not unlock the next unit", async ({ page }) => {
    await openPlay(page, "upper");
    const unlocked = await page.evaluate(() => {
      const j = window.DrumJourney.empty();
      j.xp = 999;
      j.streak = 12;
      return window.DrumJourney.unitUnlocked(j, 1, "upper");
    });
    expect(unlocked).toBe(false);
  });

  test("CTA open-unit label matches the next lesson unit", async ({ page }) => {
    await openPlay(page, "upper");
    const label = await page.evaluate(() => {
      const items = window.DrumJourney.itemsForUnit(0, "upper");
      const prog = {
        band: "upper",
        journey: { xp: 0, streak: 0, lastDay: "", tiers: {}, bestBpm: {}, dynBest: {}, playedAt: {}, rewards: {} }
      };
      items.forEach((ex, i) => {
        if (i < items.length - 1) prog.journey.tiers[ex.id] = "silver";
      });
      localStorage.setItem("hs.progress.drums", JSON.stringify(prog));
      const last = items[items.length - 1];
      window.__drums.choose(last.id);
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || n.hand || "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
        n.offsetMs = 0;
      });
      window.__drums.setBpm(last.bpmTarget || last.bpm);
      const done = window.__drums.finishNow();
      const next = document.getElementById("next");
      const pause = document.getElementById("pause-journey");
      const unitGate = document.getElementById("unit-gate");
      return {
        text: next ? next.textContent : "",
        pause: pause ? pause.textContent : "",
        hasGate: !!unitGate,
        unitComplete: document.getElementById("report")
          ? document.getElementById("report").getAttribute("data-unit-complete")
          : null,
        nextId: done.sequence && done.sequence.nextId,
        nextUnit: done.sequence && done.sequence.nextUnit,
        unlocked: done.report && done.report.unlockedUnit && done.report.unlockedUnit.id,
        finished: done.report && done.report.unitFinished && done.report.unitFinished.id
      };
    });
    expect(label.nextUnit).toBe(1);
    expect(label.unlocked).toBe(1);
    expect(label.finished).toBe(0);
    expect(label.hasGate).toBe(true);
    expect(label.unitComplete).toBe("1");
    expect(label.text).toMatch(/Continue to Unit 1/);
    expect(label.text).not.toMatch(/Up Stroke/);
    expect(label.pause).toMatch(/Pause \/ Back to Journey/);
  });

  test("journey nodes show completed, active, and locked states", async ({ page }) => {
    await openPlay(page, "upper");
    const states = await page.evaluate(() => {
      const items = window.DrumJourney.itemsForUnit(0, "upper");
      const prog = {
        band: "upper",
        journey: window.DrumJourney.empty()
      };
      prog.journey.introSeen = true;
      items.forEach((ex) => { prog.journey.tiers[ex.id] = "silver"; });
      localStorage.setItem("hs.progress.drums", JSON.stringify(prog));
      window.__drums.openJourney();
      const nodes = Array.from(document.querySelectorAll(".journey-path .journey-node"));
      return nodes.map((n) => ({
        state: n.getAttribute("data-state"),
        cls: n.className,
        hasBar: !!n.querySelector(".node-progress"),
        label: (n.querySelector(".node-state") || {}).textContent || ""
      }));
    });
    expect(states[0].state).toBe("completed");
    expect(states[0].cls).toMatch(/is-completed|is-done/);
    expect(states[0].label).toMatch(/Completed/i);
    expect(states.some((s) => s.state === "active" || s.cls.includes("is-active"))).toBe(true);
    expect(states.some((s) => s.state === "locked")).toBe(true);
  });

  test("lesson pass shows celebration meter without unit-complete gate", async ({ page }) => {
    await openPlay(page, "upper");
    const out = await page.evaluate(() => {
      const items = window.DrumJourney.itemsForUnit(0, "upper");
      const prog = {
        band: "upper",
        journey: window.DrumJourney.empty()
      };
      localStorage.setItem("hs.progress.drums", JSON.stringify(prog));
      const first = items[0];
      window.__drums.choose(first.id);
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || n.hand || "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
        n.offsetMs = 0;
      });
      window.__drums.setBpm(first.bpmTarget || first.bpm || 80);
      const done = window.__drums.finishNow();
      const report = document.getElementById("report");
      return {
        lessonPass: report ? report.getAttribute("data-lesson-pass") : null,
        unitComplete: report ? report.getAttribute("data-unit-complete") : null,
        celebrate: !!document.getElementById("celebrate-lesson"),
        gate: !!document.getElementById("unit-gate"),
        tier: done.report && done.report.tier,
        pct: done.report && done.report.unitProgress && done.report.unitProgress.pct
      };
    });
    expect(out.tier).toMatch(/silver|gold/);
    expect(out.lessonPass).toBe("1");
    expect(out.unitComplete).toBeNull();
    expect(out.celebrate).toBe(true);
    expect(out.gate).toBe(false);
    expect(out.pct).toBeGreaterThan(0);
  });

  test("0% fail flow makes Again primary and Next secondary", async ({ page }) => {
    await openPlay(page, "upper");
    await page.evaluate(() => {
      window.__drums.choose("four-steady");
      window.__drums.finishNow();
    });
    await expect(page.locator("#again")).toBeVisible();
    await expect(page.locator("#again")).toHaveClass(/btn-primary/);
    const next = page.locator("#next");
    if (await next.count()) {
      await expect(next).toHaveClass(/btn-secondary/);
    }
  });

  test("streak uses local date and only bumps on tier-earning runs", async ({ page }) => {
    await openPlay(page, "upper");
    const out = await page.evaluate(() => {
      const prog = { band: "upper", journey: window.DrumJourney.empty() };
      const ex = window.DrumCatalog.byId("four-steady");
      const fail = window.DrumJourney.applyRun(prog, ex, { need: 8, landed: 0, hitRate: 0 }, 60);
      const afterFail = window.DrumJourney.read(prog);
      const pass = window.DrumJourney.applyRun(prog, ex, {
        need: 8, landed: 8, hitRate: 1, dynNeed: 0, dynHit: 0
      }, ex.bpm);
      const afterPass = window.DrumJourney.read(prog);
      const today = window.DrumJourney.todayStamp();
      const utc = (function () {
        const d = new Date();
        const m = d.getUTCMonth() + 1;
        const day = d.getUTCDate();
        return d.getUTCFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
      })();
      return {
        failStreak: afterFail.streak,
        failDay: afterFail.lastDay,
        passStreak: afterPass.streak,
        passDay: afterPass.lastDay,
        today,
        utc,
        tier: pass.reward.tier
      };
    });
    expect(out.failStreak).toBe(0);
    expect(out.failDay).toBe("");
    expect(out.passStreak).toBeGreaterThanOrEqual(1);
    expect(out.passDay).toBe(out.today);
    expect(out.tier).toBeTruthy();
  });

  test("bad localStorage journey values are sanitized", async ({ page }) => {
    await openPlay(page, "upper");
    const clean = await page.evaluate(() => {
      localStorage.setItem("hs.progress.drums", JSON.stringify({
        journey: { xp: -99, streak: -3, tiers: { x: "diamond", y: "silver" }, lastDay: "nope" }
      }));
      const prog = JSON.parse(localStorage.getItem("hs.progress.drums"));
      window.DrumJourney.sanitizeProg(prog);
      return prog.journey;
    });
    expect(clean.xp).toBe(0);
    expect(clean.streak).toBe(0);
    expect(clean.tiers.x).toBeUndefined();
    expect(clean.tiers.y).toBe("silver");
    expect(clean.lastDay).toBe("");
  });

  test("composite stars map to bronze / silver / gold tiers", async ({ page }) => {
    await openPlay(page, "upper");
    const tiers = await page.evaluate(() => {
      const ex = window.DrumCatalog.byId("grip-matched");
      const S = window.DrumScore;
      return {
        fail: window.DrumJourney.tierFor({ need: 8, landed: 5, hitRate: 0.6, composite: 60, stars: S.starRating(60) }, ex, ex.bpm),
        bronze: window.DrumJourney.tierFor({ need: 8, landed: 6, hitRate: 0.75, composite: 75, stars: 1 }, ex, ex.bpm),
        silver: window.DrumJourney.tierFor({ need: 8, landed: 7, hitRate: 0.85, composite: 85, stars: 2 }, ex, ex.bpm),
        gold: window.DrumJourney.tierFor({ need: 8, landed: 8, hitRate: 1, composite: 92, stars: 3 }, ex, ex.bpmTarget),
        goldLabel: window.DrumJourney.goldBpm(ex),
        passRank: window.DrumJourney.PASS_RANK
      };
    });
    expect(tiers.fail).toBe("");
    expect(tiers.bronze).toBe("bronze");
    expect(tiers.silver).toBe("silver");
    expect(tiers.gold).toBe("gold");
    expect(tiers.passRank).toBe(1);
    expect(tiers.goldLabel).toBeGreaterThan(0);
    await page.evaluate(() => window.__drums.choose("grip-matched"));
    await expect(page.locator("#tempo-target")).toContainText(/Gold at/);
  });

  test("Bronze / 1★ pass completes a unit; below 75% does not", async ({ page }) => {
    await openPlay(page, "upper");
    const result = await page.evaluate(() => {
      const items = window.DrumJourney.itemsForUnit(0, "upper");
      const j = window.DrumJourney.empty();
      items.forEach((ex) => { j.tiers[ex.id] = ""; });
      const none = window.DrumJourney.unitComplete(j, 0, "upper");
      items.forEach((ex) => { j.tiers[ex.id] = "bronze"; });
      const bronzeOk = window.DrumJourney.unitComplete(j, 0, "upper");
      items.forEach((ex) => { j.tiers[ex.id] = "silver"; });
      const silverOk = window.DrumJourney.unitComplete(j, 0, "upper");
      return { none, bronzeOk, silverOk, passRank: window.DrumJourney.PASS_RANK };
    });
    expect(result.none).toBe(false);
    expect(result.bronzeOk).toBe(true);
    expect(result.silverOk).toBe(true);
    expect(result.passRank).toBe(1);
  });

  test("path meter endows a head-start stamp before first pass", async ({ page }) => {
    await openPlay(page, "upper");
    await page.evaluate(() => window.__drums.openJourney());
    await expect(page.locator("#path-meter")).toBeVisible();
    await expect(page.locator(".path-meter-label")).toContainText(/Head start credited/);
    const scale = await page.locator(".path-meter-fill").evaluate((el) => getComputedStyle(el).transform);
    expect(scale).toMatch(/matrix|scale/);
    await expect(page.locator(".path-meter-label")).toContainText(/Head start credited|Start credited/);
  });

  test("groove check surfaces spaced review after dated plays", async ({ page }) => {
    await openPlay(page, "upper");
    const check = await page.evaluate(() => {
      const j = window.DrumJourney.empty();
      const a = window.DrumCatalog.byId("flam");
      const b = window.DrumCatalog.byId("drag");
      const c = window.DrumCatalog.byId("paradiddle");
      const old = "2020-01-01";
      j.tiers[a.id] = "silver";
      j.tiers[b.id] = "gold";
      j.tiers[c.id] = "silver";
      j.playedAt[a.id] = old;
      j.playedAt[b.id] = old;
      j.playedAt[c.id] = old;
      const g = window.DrumJourney.grooveCheck(j, "upper");
      return g && g.exercises ? g.exercises.map((ex) => ex.id) : [];
    });
    expect(check.length).toBeGreaterThanOrEqual(2);

    const gaps = await page.evaluate(() => {
      const j = window.DrumJourney.empty();
      const a = window.DrumCatalog.byId("flam");
      const b = window.DrumCatalog.byId("drag");
      j.tiers[a.id] = "silver";
      j.tiers[b.id] = "silver";
      j.playedAt[a.id] = "2020-01-01";
      j.playedAt[b.id] = "2020-01-01";
      j.reviewCount[a.id] = 1; /* next due at 3 days */
      j.reviewCount[b.id] = 2; /* next due at 7 days */
      const today = new Date();
      const d2 = new Date(today); d2.setDate(today.getDate() - 2);
      const d5 = new Date(today); d5.setDate(today.getDate() - 5);
      const stamp = (d) => d.toISOString().slice(0, 10);
      j.playedAt[a.id] = stamp(d2); /* age 2 < gap 3 → not due */
      j.playedAt[b.id] = stamp(d5); /* age 5 < gap 7 → not due */
      const none = window.DrumJourney.grooveCheck(j, "upper");
      j.playedAt[a.id] = stamp(new Date(today.getTime() - 4 * 86400000)); /* age 4 >= 3 */
      j.playedAt[b.id] = stamp(new Date(today.getTime() - 8 * 86400000)); /* age 8 >= 7 */
      const both = window.DrumJourney.grooveCheck(j, "upper");
      return {
        none: !!(none && none.exercises && none.exercises.length),
        both: both && both.exercises ? both.exercises.map((ex) => ex.id).sort() : []
      };
    });
    expect(gaps.none).toBe(false);
    expect(gaps.both).toEqual(["drag", "flam"].sort());
  });

  test("tier-earning finish can play a musical payoff", async ({ page }) => {
    await openPlay(page, "upper");
    const played = await page.evaluate(() => {
      let calls = 0;
      const origPayoff = window.DrumAudio.playPayoff;
      const origChime = window.DrumAudio.playGradeChime;
      const origFanfare = window.DrumAudio.playFanfare;
      window.DrumAudio.playPayoff = function () {
        calls += 1;
        return true;
      };
      window.DrumAudio.playGradeChime = function () {
        calls += 1;
        return true;
      };
      window.DrumAudio.playFanfare = function () {
        calls += 1;
        return true;
      };
      window.__drums.choose("four-steady");
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || n.hand || "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
      });
      window.__drums.setBpm(80);
      window.__drums.finishNow();
      window.DrumAudio.playPayoff = origPayoff;
      window.DrumAudio.playGradeChime = origChime;
      window.DrumAudio.playFanfare = origFanfare;
      return calls;
    });
    expect(played).toBeGreaterThanOrEqual(1);
  });
});
