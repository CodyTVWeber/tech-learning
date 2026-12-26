import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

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
  await enterPlayIfNeeded(page);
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
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
  await seedOnboarded(page);
});

test.describe("drums live dual indicators, score, and results UX", () => {
  test("drums results card is symbol-first with optional Details", async ({ page }) => {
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
    await expect(page.locator("#score-stars")).toBeVisible();
    await expect(page.locator("#score-timing .star-row")).toBeVisible();
    await expect(page.locator("#stick-line .star-row")).toBeVisible();
    await expect(page.locator("#dyn-line .star-row")).toBeVisible();
    await expect(page.locator("#score-notes")).toHaveText(/\d+\/\d+|—/);
    await expect(page.locator("#score-hits")).toBeVisible();
    await expect(page.locator("#score-tts")).toBeHidden();
    await expect(page.locator("#details-toggle")).toBeVisible();
    const compact = await page.evaluate(() => {
      const report = document.getElementById("report");
      const pane = document.querySelector(".staff-pane");
      const pad = document.getElementById("pad");
      const next = document.getElementById("next");
      const head = document.querySelector("#report .report-head");
      const cats = document.getElementById("score-subs");
      const visible = ((head && head.innerText) || "") + " " + ((cats && cats.innerText) || "");
      const rb = report.getBoundingClientRect();
      const pb = pad.getBoundingClientRect();
      return {
        visible: visible.replace(/\s+/g, " ").trim(),
        detailsOpen: document.getElementById("report-details").open,
        paneOverflow: getComputedStyle(pane).overflowY,
        clippedTop: rb.top < -1,
        padOnScreen: pb.top >= 0 && pb.bottom <= window.innerHeight + 1,
        nextVisible: !!(next && next.getClientRects().length),
        flavor: /The shed kept|Steady hands|You found the line/.test(visible)
      };
    });
    expect(compact.detailsOpen).toBe(false);
    expect(compact.flavor).toBe(false);
    expect(compact.visible).not.toMatch(/Score \d+ percent/);
    expect(["visible", "auto", "scroll", "overlay"]).toContain(compact.paneOverflow);
    expect(compact.clippedTop).toBe(false);
    /* Pads hide on Results so the document can scroll full-page. */
    expect(compact.nextVisible).toBe(true);
    await page.locator("#details-toggle").click();
    await expect(page.locator("#score-tts")).toBeVisible();
    await expect(page.locator("#score-tts")).toContainText(/Score \d+ percent/);
    await expect(page.locator("#app")).toHaveClass(/is-details-open/);
    const details = await page.evaluate(() => {
      const root = document.scrollingElement || document.documentElement;
      const body = document.getElementById("details-body");
      const report = document.getElementById("report");
      return {
        docScrollable: root.scrollHeight > root.clientHeight + 8,
        bodyH: body ? body.getBoundingClientRect().height : 0,
        reportOverflow: getComputedStyle(report).overflowY,
        open: document.getElementById("app").classList.contains("is-details-open"),
        resultsScroll: document.documentElement.classList.contains("is-results-scroll")
      };
    });
    expect(details.docScrollable).toBe(true);
    expect(details.bodyH).toBeGreaterThan(0);
    expect(details.open).toBe(true);
    expect(details.resultsScroll).toBe(true);
    expect(["visible", "auto", "scroll", "overlay"]).toContain(details.reportOverflow);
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
    const pair = await page.evaluate(() => {
      const el = document.getElementById("live-dyn");
      return {
        want: el && el.getAttribute("data-want"),
        got: el && el.getAttribute("data-got"),
        wantText: document.getElementById("live-dyn-want") && document.getElementById("live-dyn-want").textContent,
        gotText: document.getElementById("live-dyn-got") && document.getElementById("live-dyn-got").textContent
      };
    });
    expect(pair.want).toBeTruthy();
    expect(pair.got).toBeTruthy();
    expect(pair.wantText).toMatch(/pp|p|mp|mf|f|ff/);
    expect(pair.gotText).toMatch(/pp|p|mp|mf|f|ff/);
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
        { n: 74, stars: 0, grade: "" },
        { n: 75, stars: 1, grade: "C" },
        { n: 80, stars: 1, grade: "C+" },
        { n: 85, stars: 2, grade: "B" },
        { n: 89, stars: 2, grade: "B+" },
        { n: 92, stars: 3, grade: "A" },
        { n: 97, stars: 3, grade: "A+" },
        { n: 100, stars: 3, grade: "A+" }
      ];
      return {
        weights: { t: S.TIMING_WEIGHT, s: S.STICK_WEIGHT, d: S.DYN_WEIGHT },
        cuts: { three: S.STAR_THREE, two: S.STAR_TWO, one: S.STAR_ONE },
        table: rows.map(function (row) {
          return {
            n: row.n,
            got: S.starRating(row.n),
            want: row.stars,
            grade: S.letterGrade(row.n),
            wantGrade: row.grade
          };
        }),
        perfect: S.summarize([
          { rest: false, judge: "Perfect", offsetMs: 0, dynamic: "mf" },
          { rest: false, judge: "Perfect", offsetMs: 0, dynamic: "mf" }
        ], 0, 2)
      };
    });
    expect(math.weights).toEqual({ t: 50, s: 25, d: 25 });
    expect(math.cuts).toEqual({ three: 92, two: 85, one: 75 });
    math.table.forEach((row) => {
      expect(row.got, "stars for " + row.n).toBe(row.want);
      expect(row.grade, "grade for " + row.n).toBe(row.wantGrade);
    });
    expect(math.perfect.composite).toBe(100);
    expect(math.perfect.stars).toBe(3);
    expect(math.perfect.grade).toBe("A+");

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
    expect(card.notes).toMatch(/\d+\/\d+|—/);
    await expect(page.locator("#score-timing")).toHaveAttribute("data-cat", "timing");
    await expect(page.locator("#score-hits")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("drums results reveal earned stars and letter grade without animating the mascot", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const painted = await page.evaluate(() => {
      window.__drums.choose("four-steady");
      const notes = window.__drums.notes();
      notes.forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || "R";
        n.vel = n.dynamic || "mf";
      });
      return window.__drums.finishNow();
    });
    expect(painted.report.stars).toBe(3);
    expect(painted.report.grade).toBe("A+");
    await expect(page.locator("#report")).toHaveAttribute("data-stars", "3");
    await expect(page.locator("#report")).toHaveAttribute("data-grade", "A+");
    await expect(page.locator("#score-grade")).toContainText("A+");
    await expect(page.locator("#score-stars .star.is-on")).toHaveCount(3);
    await expect.poll(async () => {
      return page.locator("#score-grade").evaluate((el) => el.classList.contains("is-shown") ||
        document.getElementById("report").classList.contains("is-stars-done"));
    }).toBe(true);
    const mascotAnim = await page.locator(".drum-buddy").first()
      .evaluate((el) => getComputedStyle(el).animationName);
    expect(mascotAnim === "none" || !mascotAnim).toBeTruthy();
    await noHorizontalOverflow(page);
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
    await expect(page.locator("#pad-l .pad-zone-accent")).toBeVisible();
    await expect(page.locator("#pad-l .pad-zone-normal")).toBeVisible();
    await expect(page.locator("#pad-l .pad-zone-soft")).toBeVisible();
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
          label: pad.getAttribute("aria-label"),
          text: (accent.textContent + normal.textContent + soft.textContent).trim(),
          hand: (pad.querySelector(".pad-hand") || {}).textContent || ""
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
    expect(zones.L.text).toBe("");
    expect(zones.R.text).toBe("");
    expect(zones.L.hand).toBe("L");
    expect(zones.R.hand).toBe("R");
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("drums metronome stops on stop, back, and lesson switch", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    await page.locator("#start").click();
    await page.waitForFunction(() => window.__drums && window.__drums.playing());
    await page.locator("#start").click();
    expect(await page.evaluate(() => window.__drums.phase())).toBe("ready");
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);
    const afterStop = await page.evaluate(() => window.__drums.clickCount());
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__drums.clickCount())).toBe(afterStop);

    await page.locator("#start").click();
    await page.waitForFunction(() => window.__drums && window.__drums.playing());
    await page.locator("#menu").click();
    await page.locator("#patterns").click();
    await expect(page.locator("h1")).toContainText("Set list");
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);
    await page.locator("#back").click();
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);

    await page.evaluate(() => window.__drums.choose("quiet-middle"));
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);
    const afterSwitch = await page.evaluate(() => window.__drums.clickCount());
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => window.__drums.clickCount())).toBe(afterSwitch);
    expect(errors).toEqual([]);
  });

  test("drums target vs played dynamics are visually and audibly distinct", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    expect(await page.evaluate(() => window.__drums.choose("ghost-hall"))).toBe("ghost-hall");
    const visual = await page.evaluate(() => {
      const heads = Array.from(document.querySelectorAll("#staff ellipse.head[data-dyn]"));
      const labels = Array.from(document.querySelectorAll("#staff .dyn-label[data-dyn]"));
      function pack(dyn) {
        const el = heads.find((h) => h.getAttribute("data-dyn") === dyn);
        if (!el) return null;
        const rx = Number(el.getAttribute("rx")) || 0;
        const fill = el.getAttribute("fill") || "";
        return { rx: rx, fill: fill, dyn: dyn };
      }
      const live = window.__drums.probeLive({ dynamic: "ff", vel: "pp", hand: "R", accent: true });
      return {
        dyns: heads.map((h) => h.getAttribute("data-dyn")),
        labelDyns: labels.map((t) => t.getAttribute("data-dyn") || t.textContent),
        pp: pack("pp") || pack("p"),
        ff: pack("ff") || pack("f"),
        peaks: {
          pp: window.DrumAudio.peakFor("pp"),
          p: window.DrumAudio.peakFor("p"),
          mf: window.DrumAudio.peakFor("mf"),
          f: window.DrumAudio.peakFor("f"),
          ff: window.DrumAudio.peakFor("ff")
        },
        liveWant: live.liveWant,
        liveGot: live.liveGot,
        liveDyn: live.liveDyn
      };
    });
    expect(visual.dyns.length).toBeGreaterThan(0);
    expect(visual.labelDyns.join(" ")).toMatch(/pp|p|mf|f|ff/);
    expect(visual.pp).toBeTruthy();
    expect(visual.ff).toBeTruthy();
    expect(visual.ff.rx).toBeGreaterThan(visual.pp.rx + 1);
    expect(visual.pp.fill).not.toBe(visual.ff.fill);
    expect(visual.peaks.ff).toBeGreaterThan(visual.peaks.mf);
    expect(visual.peaks.mf).toBeGreaterThan(visual.peaks.p);
    expect(visual.peaks.p).toBeGreaterThan(visual.peaks.pp);
    expect(visual.peaks.ff / visual.peaks.pp).toBeGreaterThan(8);
    expect(visual.liveWant).toBe("ff");
    expect(visual.liveGot).toBe("pp");
    expect(visual.liveDyn).toBe("soft");
    await expect(page.locator("#pad-l .pad-zone-accent")).toHaveAttribute("data-dyn", "ff");
    await expect(page.locator("#pad-l .pad-zone-soft")).toHaveAttribute("data-dyn", "pp");
    expect(errors).toEqual([]);
  });
});

test.describe("drums small-phone layout", () => {
  const phones = [
    { w: 320, h: 568, scale: 1.25, px: 20 },
    { w: 320, h: 568, scale: 1.5, px: 24 },
    { w: 360, h: 640, scale: 1.25, px: 20 },
    { w: 360, h: 640, scale: 1.5, px: 24 }
  ];

  for (const phone of phones) {
    test("drums " + phone.w + "x" + phone.h + " at " + phone.scale + "x font scrolls without clipping", async ({ page }) => {
      const errors = [];
      onErrors(page, errors);
      await page.setViewportSize({ width: phone.w, height: phone.h });
      await openPlay(page, "upper");
      await page.evaluate((px) => {
        if (document.documentElement) document.documentElement.style.fontSize = px + "px";
      }, phone.px);
      const play = await page.evaluate((h) => {
        function box(id) {
          const el = document.getElementById(id);
          if (!el) return null;
          const b = el.getBoundingClientRect();
          return { t: b.top, b: b.bottom, l: b.left, r: b.right, w: b.width, h: b.height };
        }
        const pane = document.querySelector(".staff-pane");
        const start = box("start");
        const pad = box("pad");
        const menu = box("menu");
        const w = window.innerWidth;
        return {
          start: start,
          pad: pad,
          menu: menu,
          paneOverflow: pane ? getComputedStyle(pane).overflowY : "",
          paneScroll: pane ? pane.scrollHeight - pane.clientHeight : 0,
          startOn: start && start.t >= -1 && start.b <= h + 2 && start.h >= 48,
          padOn: pad && pad.t >= -1 && pad.b <= h + 2 && pad.h >= 96,
          menuOn: menu && menu.t >= -1 && menu.b <= h + 2 && menu.h >= 48,
          xClip: [start, pad, menu].some((b) => b && (b.l < -1 || b.r > w + 1)),
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth
        };
      }, phone.h);
      expect(play.startOn, JSON.stringify(play.start)).toBe(true);
      expect(play.padOn, JSON.stringify(play.pad)).toBe(true);
      expect(play.menuOn, JSON.stringify(play.menu)).toBe(true);
      expect(play.xClip).toBe(false);
      expect(["auto", "scroll", "overlay"]).toContain(play.paneOverflow);
      expect(play.sw).toBeLessThanOrEqual(play.cw + 1);

      await page.locator("#menu").click();
      const drawer = page.locator("#menu-drawer");
      await expect(drawer).toBeVisible();
      await page.locator("#menu-units > summary").click();
      const menuScroll = await page.evaluate(() => {
        const el = document.getElementById("menu-drawer");
        const cs = getComputedStyle(el);
        el.scrollTop = 80;
        const taps = Array.from(el.querySelectorAll("button, summary")).filter(function (n) {
          const b = n.getBoundingClientRect();
          return b.height > 0 && n.getClientRects().length;
        });
        return {
          overflow: cs.overflowY,
          scrollHeight: el.scrollHeight,
          clientHeight: el.clientHeight,
          moved: el.scrollTop >= 1,
          minTap: taps.length ? Math.min.apply(null, taps.map(function (n) { return n.getBoundingClientRect().height; })) : 0
        };
      });
      expect(["auto", "scroll", "overlay"]).toContain(menuScroll.overflow);
      expect(menuScroll.scrollHeight).toBeGreaterThan(menuScroll.clientHeight);
      expect(menuScroll.moved).toBe(true);
      expect(menuScroll.minTap).toBeGreaterThanOrEqual(48);
      await page.keyboard.press("Escape");

      await page.locator("#menu").click();
      await page.locator("#patterns").click();
      await expect(page.locator("h1")).toContainText("Set list");
      const list = await page.evaluate((h) => {
        const sheet = document.querySelector("#app .sheet");
        const cs = getComputedStyle(sheet);
        sheet.scrollTop = 80;
        const btn = document.querySelector("#app .line-btn");
        const bb = btn ? btn.getBoundingClientRect() : null;
        return {
          overflow: cs.overflowY,
          scrollHeight: sheet.scrollHeight,
          clientHeight: sheet.clientHeight,
          moved: sheet.scrollTop >= 1,
          btnH: bb ? bb.height : 0,
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          sheetBottom: sheet.getBoundingClientRect().bottom,
          viewH: h
        };
      }, phone.h);
      expect(["auto", "scroll", "overlay"]).toContain(list.overflow);
      expect(list.scrollHeight).toBeGreaterThan(list.clientHeight);
      expect(list.moved).toBe(true);
      expect(list.btnH).toBeGreaterThanOrEqual(48);
      expect(list.sw).toBeLessThanOrEqual(list.cw + 1);

      await page.locator("#back").click();
      await page.evaluate(() => window.__drums.finishNow());
      await expect(page.locator("#report")).toBeVisible();
      const done = await page.evaluate((h) => {
        const pad = document.getElementById("pad");
        const report = document.getElementById("report").getBoundingClientRect();
        const pane = document.querySelector(".staff-pane");
        const root = document.scrollingElement || document.documentElement;
        return {
          padHidden: !pad || getComputedStyle(pad).display === "none",
          reportTop: report.top,
          paneOverflow: getComputedStyle(pane).overflowY,
          docScrollable: root.scrollHeight > root.clientHeight,
          resultsScroll: document.documentElement.classList.contains("is-results-scroll"),
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth,
          viewH: h
        };
      }, phone.h);
      expect(done.padHidden).toBe(true);
      expect(done.reportTop).toBeGreaterThan(-2);
      expect(["visible", "auto", "scroll", "overlay"]).toContain(done.paneOverflow);
      expect(done.resultsScroll).toBe(true);
      expect(done.docScrollable).toBe(true);
      expect(done.sw).toBeLessThanOrEqual(done.cw + 1);
      await noHorizontalOverflow(page);
      expect(errors).toEqual([]);
    });
  }
});

function assertBeatSync(probe, label) {
  expect(probe.phase, label + " phase").toBe("run");
  expect(probe.sharedOrigin, label + " shared origin").toBe(true);
  expect(probe.freeMetro, label + " idle metro").toBe(false);
  expect(probe.clickCount, label + " clicks").toBeGreaterThan(0);
  expect(probe.noteCount, label + " notes").toBeGreaterThan(0);
  expect(probe.maxAbsOffset, label + " click-vs-note " + JSON.stringify(probe.grid.slice(0, 4))).toBeLessThan(0.002);
  probe.grid.forEach((row) => {
    const onBeat = Math.abs(row.onset - Math.round(row.onset)) < 1e-4;
    if (!onBeat) return;
    expect(row.clickTime, label + " note " + row.onset + " has a click").not.toBeNull();
    expect(Math.abs(row.offset), label + " note " + row.onset).toBeLessThan(0.002);
  });
}

async function startAlignedRun(page) {
  await page.evaluate(() => {
    window.__drums.setLoop("off");
    window.__drums.setCountIn(false);
    window.__drums.setBpm(80);
  });
  await page.locator("#start").click();
  await page.waitForFunction(() => window.__drums && window.__drums.playing());
  await page.waitForFunction(() => {
    const p = window.__drums.timingProbe && window.__drums.timingProbe();
    return p && p.clickCount > 0 && p.noteCount > 0;
  });
  return page.evaluate(() => window.__drums.timingProbe());
}

test.describe("drums beat-sync, HUD slot, and decluttered pads", () => {
  test("drums metronome clicks stay on the note grid across start, again, switch, and restart", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    const first = await startAlignedRun(page);
    assertBeatSync(first, "first run");

    await page.locator("#start").click();
    expect(await page.evaluate(() => window.__drums.phase())).toBe("ready");
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);
    const again = await startAlignedRun(page);
    assertBeatSync(again, "again");

    await page.evaluate(() => window.__drums.choose("quiet-middle"));
    expect(await page.evaluate(() => window.__drums.phase())).toBe("ready");
    expect(await page.evaluate(() => window.__drums.freeMetro())).toBe(false);
    const switched = await startAlignedRun(page);
    assertBeatSync(switched, "lesson switch");
    expect(await page.evaluate(() => document.querySelector("h1").textContent)).toMatch(/Quiet Middle/);

    await page.locator("#start").click();
    await page.waitForFunction(() => window.__drums && window.__drums.phase() === "ready");
    await page.locator("#start").click();
    await page.waitForFunction(() => window.__drums && window.__drums.playing());
    const restarted = await page.evaluate(() => window.__drums.timingProbe());
    assertBeatSync(restarted, "restart");
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });

  test("drums live HUD never overlaps noteheads or staff lines on small phones", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    const phones = [
      { w: 320, h: 568, scale: 1, px: 16 },
      { w: 320, h: 568, scale: 1.25, px: 20 },
      { w: 320, h: 568, scale: 1.5, px: 24 },
      { w: 360, h: 640, scale: 1, px: 16 },
      { w: 360, h: 640, scale: 1.25, px: 20 },
      { w: 360, h: 640, scale: 1.5, px: 24 },
      { w: 390, h: 844, scale: 1, px: 16 },
      { w: 390, h: 844, scale: 1.25, px: 20 },
      { w: 390, h: 844, scale: 1.5, px: 24 }
    ];

    for (const phone of phones) {
      await page.setViewportSize({ width: phone.w, height: phone.h });
      await openPlay(page, "upper");
      await page.evaluate((px) => {
        document.documentElement.style.fontSize = px + "px";
      }, phone.px);
      await page.evaluate(() => {
        window.__drums.probeLive({ dynamic: "ff", vel: "pp", hand: "R", accent: true });
        window.DrumUI.setLivePair("Perfect", "soft", "ff", "pp");
      });
      await page.evaluate(() => {
        window.__drums.setLoop("off");
        window.__drums.setCountIn(false);
        window.__drums.setBpm(100);
      });
      await page.locator("#start").click();
      await page.waitForFunction(() => window.__drums && window.__drums.playing());
      await page.waitForFunction(() => {
        const p = window.__drums.timingProbe();
        return p && p.phase === "run" && p.playheadBeat >= 0;
      });
      await page.evaluate(() => {
        window.DrumUI.setLivePair("Perfect", "soft", "ff", "pp");
      });
      const check = await page.evaluate(() => {
        function box(el) {
          const b = el.getBoundingClientRect();
          return { x: b.x, y: b.y, r: b.right, b: b.bottom, w: b.width, h: b.height };
        }
        function hit(a, b) {
          return !(a.r < b.x + 0.5 || a.x > b.r - 0.5 || a.b < b.y + 0.5 || a.y > b.b - 0.5);
        }
        const hud = document.getElementById("live-hud");
        const strip = document.getElementById("live-strip");
        const staff = document.getElementById("staff");
        const view = document.querySelector(".staff-view");
        if (!hud || hud.hidden) return { ok: false, reason: "hud hidden" };
        const hb = box(hud);
        const heads = Array.from(document.querySelectorAll("#staff ellipse.head")).map(box);
        const lines = Array.from(document.querySelectorAll("#staff .staff-line")).map(box);
        const headHits = heads.filter((n) => hit(hb, n)).length;
        const lineHits = lines.filter((n) => hit(hb, n)).length;
        const viewBox = view ? box(view) : null;
        return {
          ok: headHits === 0 && lineHits === 0 && hb.w > 8 && hb.h > 8,
          headHits: headHits,
          lineHits: lineHits,
          inStrip: !!(strip && strip.contains(hud)),
          aboveStaff: viewBox ? hb.b <= viewBox.y + 1 : false,
          hud: hb,
          sw: document.documentElement.scrollWidth,
          cw: document.documentElement.clientWidth
        };
      });
      expect(check.ok, phone.w + "x" + phone.h + "@" + phone.scale + " " + JSON.stringify(check)).toBe(true);
      expect(check.inStrip, phone.w + " hud in strip").toBe(true);
      expect(check.aboveStaff, phone.w + " hud above staff").toBe(true);
      expect(check.sw).toBeLessThanOrEqual(check.cw + 1);
      await page.locator("#start").click();
    }
    expect(errors).toEqual([]);
  });

  test("drums L/R pads stay decluttered while tap zones still map loud, normal, and soft", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    await expect(page.locator("#pad-l .pad-hand")).toHaveText("L");
    await expect(page.locator("#pad-r .pad-hand")).toHaveText("R");
    await expect(page.locator("#pad-l .pad-rail .pad-mark")).toHaveCount(6);
    await expect(page.locator("#pad-r .pad-rail .pad-mark")).toHaveCount(6);
    await expect(page.locator("#pad .pad-keys")).toHaveCount(0);
    await expect(page.locator("#pad .pad-ramp")).toHaveCount(0);
    const face = await page.evaluate(() => {
      function pack(id) {
        const pad = document.getElementById(id);
        const text = pad.innerText.replace(/\s+/g, " ").trim();
        const marks = Array.from(pad.querySelectorAll(".pad-mark")).map((z) => z.textContent.trim());
        const zones = Array.from(pad.querySelectorAll(".pad-zone")).map((z) => z.getAttribute("data-zone"));
        return { text: text, marks: marks, zones: zones, label: pad.getAttribute("aria-label") };
      }
      return { L: pack("pad-l"), R: pack("pad-r") };
    });
    const loud = await page.evaluate(() => {
      const left = document.getElementById("pad-l");
      const lr = left.getBoundingClientRect();
      left.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true, cancelable: true, pointerId: 401, pointerType: "touch", isPrimary: true,
        clientX: lr.left + lr.width * 0.55, clientY: lr.top + lr.height * 0.08, buttons: 1
      }));
      return window.__drums.vel();
    });
    await page.waitForTimeout(350);
    const mid = await page.evaluate(() => {
      const left = document.getElementById("pad-l");
      const lr = left.getBoundingClientRect();
      left.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true, cancelable: true, pointerId: 402, pointerType: "touch", isPrimary: true,
        clientX: lr.left + lr.width * 0.55, clientY: lr.top + lr.height * 0.5, buttons: 1
      }));
      return window.__drums.vel();
    });
    await page.waitForTimeout(350);
    const soft = await page.evaluate(() => {
      const left = document.getElementById("pad-l");
      const lr = left.getBoundingClientRect();
      left.dispatchEvent(new PointerEvent("pointerdown", {
        bubbles: true, cancelable: true, pointerId: 403, pointerType: "touch", isPrimary: true,
        clientX: lr.left + lr.width * 0.55, clientY: lr.top + lr.height * 0.92, buttons: 1
      }));
      return window.__drums.vel();
    });
    expect(face.L.zones).toEqual(["accent", "normal", "soft"]);
    expect(face.R.zones).toEqual(["accent", "normal", "soft"]);
    expect(face.L.marks).toEqual(["ff", "f", "mf", "mp", "p", "pp"]);
    expect(face.R.marks).toEqual(["ff", "f", "mf", "mp", "p", "pp"]);
    expect(face.L.text).toMatch(/\bL\b/);
    expect(face.R.text).toMatch(/\bR\b/);
    expect(face.L.text).not.toMatch(/Accent|Normal|Soft/);
    expect(face.R.text).not.toMatch(/Accent|Normal|Soft/);
    expect(["f", "ff"]).toContain(loud);
    expect(["mp", "mf"]).toContain(mid);
    expect(["pp", "p"]).toContain(soft);
    await noHorizontalOverflow(page);
    expect(errors).toEqual([]);
  });
});

