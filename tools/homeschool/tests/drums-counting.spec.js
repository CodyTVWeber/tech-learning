import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";

const COUNT_WAVS = [
  "assets/audio/count/count-one.wav",
  "assets/audio/count/count-two.wav",
  "assets/audio/count/count-three.wav",
  "assets/audio/count/count-four.wav",
  "assets/audio/count/count-e.wav",
  "assets/audio/count/count-and.wav",
  "assets/audio/count/count-a.wav",
  "assets/audio/count/count-trip.wav",
  "assets/audio/count/count-let.wav",
  "assets/audio/count/count-ta.wav"
];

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

async function openSettings(page) {
  const drawer = page.locator("#menu-drawer");
  if (!(await drawer.isVisible().catch(() => false))) {
    await page.locator("#menu").click();
    await expect(drawer).toBeVisible();
  }
  const tray = page.locator("#practice-tray");
  if (!(await tray.isVisible().catch(() => false))) {
    await page.locator("#menu-settings > summary").click();
  }
  await expect(tray).toBeVisible();
  await expect(page.locator(".metro-bar #pulse-voice")).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      /* Clear once per tab so reload can verify persistence. */
      if (!sessionStorage.getItem("hs.drums.test.storage")) {
        localStorage.clear();
        sessionStorage.setItem("hs.drums.test.storage", "1");
      }
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
  await seedOnboarded(page);
});

test.describe("drums spoken counting voice", () => {
  test("lesson auto-default is count early and metro later; override persists", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");

    const throughId = await page.evaluate(() => window.__drums.pulseVoiceCountThroughId());
    expect(throughId).toBe("stroke-full");

    const early = await page.evaluate(() => {
      window.__drums.clearPulseVoiceOverride();
      window.__drums.choose("how-to-hands");
      return {
        state: window.__drums.pulseVoice(),
        auto: window.__drums.autoPulseVoice(),
        override: window.__drums.pulseVoiceOverride()
      };
    });
    expect(early.auto).toBe("count");
    expect(early.state).toBe("count");
    expect(early.override).toBe(null);

    const through = await page.evaluate(() => {
      window.__drums.choose("stroke-full");
      return window.__drums.pulseVoice();
    });
    expect(through).toBe("count");

    const later = await page.evaluate(() => {
      window.__drums.choose("stroke-down");
      return {
        state: window.__drums.pulseVoice(),
        auto: window.__drums.autoPulseVoice(),
        override: window.__drums.pulseVoiceOverride()
      };
    });
    expect(later.auto).toBe("metro");
    expect(later.state).toBe("metro");
    expect(later.override).toBe(null);

    await openSettings(page);
    const voice = page.locator("#pulse-voice");
    await expect(voice).toBeVisible();
    await expect(voice).toHaveText("Metronome");
    await expect(voice).toHaveAttribute("aria-pressed", "false");
    await expect(page.locator(".metro-bar #metro")).toBeVisible();

    await voice.click();
    await expect(voice).toHaveText("Counting");
    const afterOverride = await page.evaluate(() => {
      const keys = Object.keys(localStorage).filter((k) => /progress.*drums/.test(k));
      const rows = keys.map((k) => {
        try { return { key: k, prog: JSON.parse(localStorage.getItem(k) || "{}") }; }
        catch (e) { return { key: k, prog: {} }; }
      });
      return {
        state: window.__drums.pulseVoice(),
        override: window.__drums.pulseVoiceOverride(),
        rows: rows
      };
    });
    expect(afterOverride.state).toBe("count");
    expect(afterOverride.override).toBe("count");
    expect(afterOverride.rows.some((r) => r.prog.pulseVoiceOverride === "count")).toBe(true);

    await page.reload({ waitUntil: "load" });
    await enterPlayIfNeeded(page);
    const restored = await page.evaluate(() => {
      window.__drums.choose("stroke-down");
      return {
        state: window.__drums.pulseVoice(),
        override: window.__drums.pulseVoiceOverride(),
        auto: window.__drums.autoPulseVoice()
      };
    });
    expect(restored.auto).toBe("metro");
    expect(restored.override).toBe("count");
    expect(restored.state).toBe("count");
    expect(errors.filter((e) => !/favicon/i.test(e))).toEqual([]);
  });

  test("example schedules counting voices while pulseVoice is metro", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openPlay(page, "upper");
    await page.evaluate(async () => {
      window.__drums.choose("time-eighths");
      window.__drums.setPulseVoice("metro");
      await window.DrumAudio.unlockSync();
      await window.__drums.ensureCountVoice();
    });
    await expect.poll(async () => page.evaluate(() => window.DrumAudio.countBuffersReady())).toBe(true);
    expect(await page.evaluate(() => window.__drums.pulseVoice())).toBe("metro");

    await page.locator("#hear-example").click();
    await expect.poll(async () => page.evaluate(() => window.__drums.phase())).toBe("demo");

    const scheduled = await page.evaluate(() => {
      const clicks = window.DrumAudio.scheduledClicks();
      const voices = clicks.filter((c) => c.bus === "voice");
      return {
        pulse: window.__drums.pulseVoice(),
        voiceCount: voices.length,
        syllables: voices.map((v) => v.syllable),
        hasBeat: voices.some((v) => !v.sub),
        hasSub: voices.some((v) => v.sub)
      };
    });
    expect(scheduled.pulse).toBe("metro");
    expect(scheduled.voiceCount).toBeGreaterThan(0);
    expect(scheduled.hasBeat).toBe(true);
    expect(scheduled.hasSub).toBe(true);
    expect(scheduled.syllables).toEqual(expect.arrayContaining(["one", "and"]));
    expect(errors.filter((e) => !/favicon/i.test(e))).toEqual([]);
  });

  test("latency look-ahead shifts cursor timing by reported + manual ms", async ({ page }) => {
    await openPlay(page, "upper");
    const result = await page.evaluate(() => {
      window.__drums.choose("how-to-hands");
      window.DrumAudio.unlockSync();
      window.DrumAudio.setReportedLatencySecForTest(0.1);
      window.__drums.setManualLatencyMs(50);
      window.__drums.refreshAudioLatency();
      return window.__drums.probeLookAhead({ beatDur: 0.5 });
    });

    expect(result.reportedMs).toBe(100);
    expect(result.manualMs).toBe(50);
    expect(result.lookAheadMs).toBe(150);
    expect(result.latencySec).toBeCloseTo(0.15, 5);
    expect(result.shiftBeats).toBeCloseTo(result.expectedShiftBeats, 5);
    expect(result.shiftBeats).toBeCloseTo(0.3, 5);
  });

  test("subdivision counting planner covers grids, rests, held notes, and grace", async ({ page }) => {
    await openPlay(page, "upper");
    const result = await page.evaluate(() => {
      const plan = window.DrumCount.planRhythmCounts;
      const hit = (onset, beats, extra) =>
        Object.assign({ onset: onset, beats: beats, rest: false, grace: 0 }, extra || {});
      const rest = (onset, beats) => ({ onset: onset, beats: beats, rest: true, grace: 0 });

      function syllables(events) {
        return events.map((e) => e.syllable + "@" + Number(e.onset.toFixed(3)) + ":" + e.kind);
      }

      const sixteenths = plan(
        [hit(0, 0.25), hit(0.25, 0.25), hit(0.5, 0.25), hit(0.75, 0.25)],
        1
      );
      const triplets = plan(
        [hit(0, 1 / 3), hit(1 / 3, 1 / 3), hit(2 / 3, 1 / 3)],
        1
      );
      const sextuplets = plan(
        [
          hit(0, 1 / 6),
          hit(1 / 6, 1 / 6),
          hit(2 / 6, 1 / 6),
          hit(3 / 6, 1 / 6),
          hit(4 / 6, 1 / 6),
          hit(5 / 6, 1 / 6)
        ],
        1
      );
      const thirtyseconds = plan(
        [
          hit(0, 0.125),
          hit(0.125, 0.125),
          hit(0.25, 0.125),
          hit(0.375, 0.125),
          hit(0.5, 0.125),
          hit(0.625, 0.125),
          hit(0.75, 0.125),
          hit(0.875, 0.125)
        ],
        1
      );
      const restsHeld = plan(
        [hit(0, 1), rest(1, 1), hit(2, 1), hit(3, 1)],
        4
      );
      const flam = plan([hit(0, 1, { grace: 1, stick: "R" }), hit(1, 1, { grace: 2 })], 2);

      const beatOnly = restsHeld.filter((e) => e.kind === "beat").map((e) => e.syllable);
      const subsOnRestsHeld = restsHeld.filter((e) => e.kind === "sub");
      const flamSubs = flam.filter((e) => e.kind === "sub");

      return {
        sixteenths: syllables(sixteenths),
        triplets: syllables(triplets),
        sextuplets: syllables(sextuplets),
        thirtyseconds: syllables(thirtyseconds),
        beatOnly: beatOnly,
        subsOnRestsHeld: syllables(subsOnRestsHeld),
        flamBeats: flam.filter((e) => e.kind === "beat").map((e) => e.syllable),
        flamSubs: syllables(flamSubs),
        pick32: window.DrumCount.pickGrid([hit(0.125, 0.125)]),
        pick6: window.DrumCount.pickGrid([hit(0, 1 / 6)]),
        pick3: window.DrumCount.pickGrid([hit(0, 1 / 3)]),
        pick16: window.DrumCount.pickGrid([hit(0, 0.25)])
      };
    });

    expect(result.pick32).toBe("thirtysecond");
    expect(result.pick6).toBe("sextuplet");
    expect(result.pick3).toBe("triplet");
    expect(result.pick16).toBe("sixteenth");

    expect(result.sixteenths).toEqual([
      "one@0:beat",
      "e@0.25:sub",
      "and@0.5:sub",
      "a@0.75:sub"
    ]);
    expect(result.triplets).toEqual([
      "one@0:beat",
      "trip@0.333:sub",
      "let@0.667:sub"
    ]);
    expect(result.sextuplets).toEqual([
      "one@0:beat",
      "trip@0.167:sub",
      "let@0.333:sub",
      "and@0.5:sub",
      "trip@0.667:sub",
      "let@0.833:sub"
    ]);
    expect(result.thirtyseconds).toEqual([
      "one@0:beat",
      "ta@0.125:sub",
      "e@0.25:sub",
      "ta@0.375:sub",
      "and@0.5:sub",
      "ta@0.625:sub",
      "a@0.75:sub",
      "ta@0.875:sub"
    ]);
    expect(result.beatOnly).toEqual(["one", "two", "three", "four"]);
    expect(result.subsOnRestsHeld).toEqual([]);
    expect(result.flamBeats).toEqual(["one", "two"]);
    expect(result.flamSubs).toEqual([]);
  });

  test("all ten count WAV assets load with 200", async ({ page }) => {
    await openPlay(page, "upper");
    const statuses = await page.evaluate(async (files) => {
      const out = [];
      for (let i = 0; i < files.length; i++) {
        const url = new URL(files[i], location.href).href;
        const res = await fetch(url);
        out.push({ file: files[i], status: res.status, ok: res.ok, type: res.headers.get("content-type") || "" });
      }
      return out;
    }, COUNT_WAVS);
    expect(statuses).toHaveLength(10);
    statuses.forEach((row) => {
      expect(row.ok, row.file + " status " + row.status).toBe(true);
      expect(row.status).toBe(200);
    });

    const listed = await page.evaluate(async () => {
      const assets = await (await fetch(new URL("./assets.json", location.href))).json();
      return assets.files || [];
    });
    COUNT_WAVS.forEach((f) => expect(listed, f + " in assets.json").toContain(f));
    expect(listed).toContain("js/count.js");

    await page.evaluate(() => window.DrumAudio.unlockSync());
    await page.evaluate(() => window.__drums.ensureCountVoice());
    await expect.poll(async () => page.evaluate(() => window.DrumAudio.countBuffersReady())).toBe(true);
  });

  test("runner resolves count WAVs via appBase without console errors", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.goto(BASE + "Joey/play.html?app=drums&band=upper", { waitUntil: "load" });
    await enterPlayIfNeeded(page);
    await page.evaluate(() => window.DrumAudio.unlockSync());
    await page.evaluate(() => window.__drums.ensureCountVoice());
    await expect.poll(async () => page.evaluate(() => window.DrumAudio.countBuffersReady())).toBe(true);
    const urls = await page.evaluate((files) => {
      const base = document.documentElement.dataset.appBase || location.href;
      return files.map((f) => new URL(f, base).href);
    }, COUNT_WAVS);
    urls.forEach((u) => expect(u).toMatch(/\/apps\/drums\/assets\/audio\/count\//));
    expect(errors.filter((e) => !/favicon/i.test(e))).toEqual([]);
  });
});
