import { test, expect } from "@playwright/test";

const BASE = "/tech-learning/homeschool/";

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(msg.text());
  });
}

async function noHorizontalOverflow(page) {
  const box = await page.evaluate(() => {
    const root = document.documentElement;
    return { sw: root.scrollWidth, cw: root.clientWidth };
  });
  expect(box.sw, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBeLessThanOrEqual(box.cw + 1);
}

async function openPlay(page, band) {
  await page.goto(BASE + "apps/drums/index.html?band=" + (band || "upper"), { waitUntil: "load" });
  await page.waitForFunction(() => window.__drumsReady);
}

async function finishPiece(page) {
  await page.evaluate(() => {
    window.__drums.setLoop("off");
    window.__drums.setCountIn(false);
    window.__drums.setBpm(180);
  });
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  await page.waitForFunction(() => window.__drums && window.__drums.phase() === "done", null, { timeout: 25000 });
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try { localStorage.clear(); } catch (e) {}
  });
});

test.describe("drums live dual indicators, score, and results UX", () => {
  test("drums results card stays scrollable and concise at 1.5x font on a phone", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    expect(await page.evaluate(() => window.__drums.choose("stroke-up"))).toBe("stroke-up");
    await expect(page.locator("h1")).toContainText("Up Stroke");
    await page.evaluate(() => {
      document.documentElement.style.fontSize = "24px";
    });
    const done = await page.evaluate(() => window.__drums.finishNow());
    expect(done.phase).toBe("done");
    await expect(page.locator("#report")).toBeVisible();
    await expect(page.locator("#score-tts")).toBeVisible();
    const layout = await page.evaluate(() => {
      const report = document.getElementById("report");
      const pane = document.querySelector(".staff-pane");
      const pad = document.getElementById("pad");
      const tts = document.getElementById("score-tts");
      const next = document.getElementById("next");
      const rs = getComputedStyle(report);
      const ps = getComputedStyle(pane);
      const rb = report.getBoundingClientRect();
      const pb = pad.getBoundingClientRect();
      const words = (tts.textContent || "").trim().split(/\s+/).filter(Boolean);
      return {
        reportTop: rb.top,
        reportBottom: rb.bottom,
        padTop: pb.top,
        padBottom: pb.bottom,
        paneOverflow: ps.overflowY,
        reportOverflow: rs.overflowY,
        paneScrollable: pane.scrollHeight > pane.clientHeight + 1,
        reportScrollable: report.scrollHeight > report.clientHeight + 1,
        words: words.length,
        tts: tts.textContent,
        nextText: next ? next.textContent : "",
        nextVisible: !!(next && next.getClientRects().length),
        clippedTop: rb.top < -1,
        padOnScreen: pb.top >= 0 && pb.bottom <= window.innerHeight + 1,
        flavor: /The shed kept|Steady hands|You found the line/.test(report.textContent || "")
      };
    });
    expect(layout.clippedTop, JSON.stringify(layout)).toBe(false);
    expect(["auto", "scroll", "overlay"]).toContain(layout.paneOverflow);
    expect(layout.paneScrollable || layout.reportScrollable || layout.reportBottom <= layout.padTop + 2).toBe(true);
    expect(layout.padOnScreen).toBe(true);
    expect(layout.words).toBeLessThanOrEqual(28);
    expect(layout.tts).toMatch(/Score \d+ percent/);
    expect(layout.flavor).toBe(false);
    expect(layout.nextVisible).toBe(true);
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("drums live HUD shows timing and volume at once while a note sounds", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    const live = await page.evaluate(() => window.__drums.probeLive({
      dynamic: "ff",
      vel: "pp",
      hand: "R",
      accent: true
    }));
    expect(live.timing).toMatch(/Perfect|Good/);
    expect(live.dyn).toBe("soft");
    expect(live.timingLabel).toMatch(/Note/);
    expect(live.dynLabel).toBe("Too soft");
    expect(live.timing).not.toBe(live.dyn);

    await page.evaluate(() => {
      window.__drums.setLoop("off");
      window.__drums.setCountIn(false);
      window.__drums.setBpm(100);
    });
    await page.locator("#start").click();
    await page.waitForFunction(() => window.__drums && window.__drums.playing());
    const painted = await page.evaluate(() => new Promise((resolve, reject) => {
      const started = performance.now();
      function step() {
        const api = window.__drums;
        const now = api.audioNow();
        const note = api.openNoteNear(now);
        if (note) {
          const pad = document.getElementById("pad-r");
          const rect = pad.getBoundingClientRect();
          pad.dispatchEvent(new PointerEvent("pointerdown", {
            bubbles: true,
            cancelable: true,
            pointerId: 77,
            pointerType: "touch",
            isPrimary: true,
            clientX: rect.left + rect.width * 0.6,
            clientY: rect.top + rect.height * 0.92,
            buttons: 1
          }));
          const hud = document.getElementById("live-hud");
          const timing = document.getElementById("live-timing");
          const dyn = document.getElementById("live-dyn");
          resolve({
            hidden: !!(hud && hud.hidden),
            timing: timing && timing.textContent,
            timingState: timing && timing.getAttribute("data-state"),
            dyn: dyn && dyn.textContent,
            dynState: dyn && dyn.getAttribute("data-state"),
            dynHidden: !!(dyn && dyn.hidden),
            liveTiming: api.liveTiming(),
            liveDyn: api.liveDyn()
          });
          return;
        }
        if (performance.now() - started > 12000) reject(new Error("no note window"));
        else requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }));
    expect(painted.hidden).toBe(false);
    expect(painted.dynHidden).toBe(false);
    expect(painted.timingState).toMatch(/perfect|good|hand|miss/);
    expect(painted.dynState).toMatch(/match|soft|loud/);
    expect(painted.liveTiming).toBeTruthy();
    expect(painted.liveDyn).toBeTruthy();
    expect(painted.timing).not.toEqual(painted.dyn);
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("drums composite score and 0-3 star thresholds render on the results card", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    const math = await page.evaluate(() => {
      const S = window.DrumScore;
      const rows = [
        { n: 39, stars: 0 },
        { n: 40, stars: 1 },
        { n: 69, stars: 1 },
        { n: 70, stars: 2 },
        { n: 84, stars: 2 },
        { n: 85, stars: 3 },
        { n: 100, stars: 3 }
      ];
      return {
        weights: { t: S.TIMING_WEIGHT, s: S.STICK_WEIGHT, d: S.DYN_WEIGHT },
        cuts: { three: S.STAR_THREE, two: S.STAR_TWO, one: S.STAR_ONE },
        table: rows.map(function (row) {
          return { n: row.n, got: S.starRating(row.n), want: row.stars };
        }),
        perfect: S.summarize([
          { rest: false, judge: "Perfect", offsetMs: 0, dynamic: "mf" },
          { rest: false, judge: "Perfect", offsetMs: 0, dynamic: "mf" }
        ], 0, 2)
      };
    });
    expect(math.weights).toEqual({ t: 50, s: 25, d: 25 });
    expect(math.cuts).toEqual({ three: 85, two: 70, one: 40 });
    math.table.forEach((row) => {
      expect(row.got, "stars for " + row.n).toBe(row.want);
    });
    expect(math.perfect.composite).toBe(100);
    expect(math.perfect.stars).toBe(3);

    await page.evaluate(() => window.__drums.finishNow());
    await expect(page.locator("#score-stars")).toBeVisible();
    await expect(page.locator("#score-composite")).toBeVisible();
    await expect(page.locator("#score-subs")).toBeVisible();
    const card = await page.evaluate(() => {
      const stars = document.getElementById("score-stars");
      return {
        n: Number(stars.getAttribute("data-stars")),
        label: stars.getAttribute("aria-label"),
        glyphs: stars.textContent,
        composite: document.getElementById("score-composite").textContent,
        notes: document.getElementById("score-notes").textContent
      };
    });
    expect(card.n).toBeGreaterThanOrEqual(0);
    expect(card.n).toBeLessThanOrEqual(3);
    expect(card.label).toMatch(/of 3 stars/);
    expect(card.glyphs).toMatch(/★|☆/);
    expect(card.composite).toMatch(/%/);
    expect(card.notes).toMatch(/\d+ \/ \d+ notes/);
    expect(errors).toEqual([]);
  });

  test("drums metronome stops on end and next vs sequence-complete is deterministic", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    expect(await page.evaluate(() => window.__drums.metro())).toBe(true);
    await finishPiece(page);
    expect(await page.evaluate(() => window.__drums.phase())).toBe("done");
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => window.__drums.phase())).toBe("done");
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);
    await expect(page.locator("#report")).toHaveAttribute("data-sequence", "next");
    await expect(page.locator("#next")).toContainText(/Next:/);
    await expect(page.locator("#next")).toContainText("Quiet Middle");
    await page.locator("#next").click();
    await page.waitForFunction(() => window.__drums && window.__drums.playing());
    await expect(page.locator("h1")).toContainText("Quiet Middle");
    expect(await page.evaluate(() => window.__drums.phase())).toBe("run");

    const last = await page.evaluate(() => {
      const list = window.DrumCatalog.forBand("upper");
      const ex = list[list.length - 1];
      window.__drums.choose(ex.id);
      return { id: ex.id, title: ex.title };
    });
    const ended = await page.evaluate(() => window.__drums.finishNow());
    expect(ended.sequence.status).toBe("complete");
    await expect(page.locator("#report")).toHaveAttribute("data-sequence", "complete");
    await expect(page.locator("#next")).toHaveText("Sequence complete");
    await expect(page.locator("h1")).toContainText(last.title);
    await page.locator("#next").click();
    await expect(page.locator("h1")).toContainText("Set list");
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("drums L/R pads mark accent, normal, and soft tap zones", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    await expect(page.locator("#pad-l .pad-zone-accent")).toHaveText(/Accent/i);
    await expect(page.locator("#pad-l .pad-zone-normal")).toHaveText(/Normal/i);
    await expect(page.locator("#pad-l .pad-zone-soft")).toHaveText(/Soft/i);
    await expect(page.locator("#pad-r .pad-zone[data-zone]")).toHaveCount(3);
    const zones = await page.evaluate(() => {
      function pack(id) {
        const pad = document.getElementById(id);
        const accent = pad.querySelector(".pad-zone-accent");
        const normal = pad.querySelector(".pad-zone-normal");
        const soft = pad.querySelector(".pad-zone-soft");
        const pr = pad.getBoundingClientRect();
        const a = accent.getBoundingClientRect();
        const n = normal.getBoundingClientRect();
        const s = soft.getBoundingClientRect();
        return {
          order: a.y < n.y && n.y < s.y,
          accentTop: (a.top - pr.top) / pr.height,
          softBottom: (pr.bottom - s.bottom) / pr.height,
          label: pad.getAttribute("aria-label")
        };
      }
      return { L: pack("pad-l"), R: pack("pad-r") };
    });
    expect(zones.L.order).toBe(true);
    expect(zones.R.order).toBe(true);
    expect(zones.L.accentTop).toBeLessThan(0.2);
    expect(zones.L.softBottom).toBeLessThan(0.45);
    expect(zones.L.label).toMatch(/top third for an accent/i);
    expect(zones.L.label).toMatch(/bottom third for a soft/i);
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
});
