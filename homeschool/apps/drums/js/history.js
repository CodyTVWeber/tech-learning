(function (global) {
  "use strict";

  var MAX_RECENT = 40;
  var MAX_BEST = 80;
  var AREAS = ["timing", "sticking", "dynamics"];
  var AREA_LABEL = { timing: "Timing", sticking: "Sticking", dynamics: "Dynamics" };

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function localDay(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function clampInt(n, lo, hi) {
    n = Number(n);
    if (!isFinite(n)) return lo;
    n = Math.floor(n);
    if (n < lo) return lo;
    if (n > hi) return hi;
    return n;
  }

  function cleanId(id) {
    id = String(id || "").slice(0, 64);
    if (!/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(id)) return "";
    return id;
  }

  function cleanTitle(title) {
    title = String(title || "").replace(/\s+/g, " ").trim().slice(0, 80);
    return title;
  }

  function cleanTier(tier) {
    tier = String(tier || "").toLowerCase();
    if (tier === "bronze" || tier === "silver" || tier === "gold") return tier;
    return "";
  }

  function cleanArea(area) {
    area = String(area || "").toLowerCase();
    return AREAS.indexOf(area) >= 0 ? area : "";
  }

  function cleanLeg(raw) {
    if (!raw || typeof raw !== "object") return null;
    var need = clampInt(raw.need, 0, 999);
    if (!need) return null;
    return {
      stars: raw.stars == null ? null : clampInt(raw.stars, 0, 3),
      hit: clampInt(raw.hit, 0, 999),
      need: need,
      rate: Math.max(0, Math.min(1, Number(raw.rate) || 0))
    };
  }

  function cleanRun(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = cleanId(raw.id);
    if (!id) return null;
    var at = String(raw.at || "");
    if (!/^\d{4}-\d{2}-\d{2}T/.test(at)) at = new Date().toISOString();
    var day = String(raw.day || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) day = localDay(new Date(at));
    return {
      at: at.slice(0, 40),
      day: day,
      id: id,
      title: cleanTitle(raw.title) || id,
      bpm: clampInt(raw.bpm, 40, 200),
      composite: clampInt(raw.composite, 0, 100),
      stars: clampInt(raw.stars, 0, 3),
      tier: cleanTier(raw.tier),
      timing: cleanLeg(raw.timing) || { stars: 0, hit: 0, need: 1, rate: 0 },
      sticking: cleanLeg(raw.sticking),
      dynamics: cleanLeg(raw.dynamics),
      weak: cleanArea(raw.weak)
    };
  }

  function empty() {
    return { recent: [], best: {} };
  }

  function read(prog) {
    var hist = prog && prog.history;
    if (!hist || typeof hist !== "object") return empty();
    var recent = Array.isArray(hist.recent) ? hist.recent : [];
    var best = hist.best && typeof hist.best === "object" ? hist.best : {};
    var out = empty();
    var i;
    var run;
    for (i = 0; i < recent.length && out.recent.length < MAX_RECENT; i++) {
      run = cleanRun(recent[i]);
      if (run) out.recent.push(run);
    }
    Object.keys(best).forEach(function (key) {
      if (Object.keys(out.best).length >= MAX_BEST) return;
      run = cleanRun(best[key]);
      if (run) out.best[run.id] = run;
    });
    return out;
  }

  function writeInto(prog, history) {
    if (!prog || typeof prog !== "object") return;
    prog.history = read({ history: history || empty() });
  }

  function sanitizeProg(prog) {
    if (!prog || typeof prog !== "object") return;
    if (prog.history == null) return;
    prog.history = read(prog);
  }

  function weakArea(summary) {
    if (!summary) return "";
    var legs = [];
    if (summary.need > 0) {
      legs.push({ key: "timing", rate: Number(summary.timingRate) || 0 });
    }
    if (summary.stickNeed > 0) {
      legs.push({ key: "sticking", rate: Number(summary.stickRate) || 0 });
    }
    if (summary.dynNeed > 0) {
      legs.push({ key: "dynamics", rate: Number(summary.dynRate) || 0 });
    }
    if (!legs.length) return "";
    legs.sort(function (a, b) { return a.rate - b.rate; });
    if (legs[0].rate >= 0.999) return "";
    return legs[0].key;
  }

  function fromSummary(exercise, summary, bpm, tier) {
    if (!exercise || !summary || exercise.id === "import") return null;
    var now = new Date();
    return cleanRun({
      at: now.toISOString(),
      day: localDay(now),
      id: exercise.id,
      title: exercise.title || exercise.id,
      bpm: bpm,
      composite: summary.composite,
      stars: summary.stars,
      tier: tier || summary.tier || "",
      timing: {
        stars: summary.timingStars,
        hit: summary.landed,
        need: summary.need,
        rate: summary.timingRate
      },
      sticking: summary.stickNeed
        ? {
          stars: summary.stickStars,
          hit: summary.stickHit,
          need: summary.stickNeed,
          rate: summary.stickRate
        }
        : null,
      dynamics: summary.dynNeed
        ? {
          stars: summary.dynStars,
          hit: summary.dynHit,
          need: summary.dynNeed,
          rate: summary.dynRate
        }
        : null,
      weak: weakArea(summary)
    });
  }

  function record(prog, exercise, summary, bpm, tier) {
    var run = fromSummary(exercise, summary, bpm, tier);
    if (!run) return null;
    var hist = read(prog);
    hist.recent.unshift(run);
    if (hist.recent.length > MAX_RECENT) hist.recent.length = MAX_RECENT;
    var prevBest = hist.best[run.id];
    if (!prevBest || run.composite > prevBest.composite ||
      (run.composite === prevBest.composite && run.at >= prevBest.at)) {
      hist.best[run.id] = run;
    }
    writeInto(prog, hist);
    return run;
  }

  function areaLabel(area) {
    return AREA_LABEL[cleanArea(area)] || "";
  }

  function focus(history) {
    var hist = history && history.recent ? history : read({ history: history });
    var recent = hist.recent || [];
    if (!recent.length) return null;
    var window = recent.slice(0, 12);
    var counts = { timing: 0, sticking: 0, dynamics: 0 };
    window.forEach(function (r) {
      if (r.weak) counts[r.weak] += 1;
    });
    var area = "";
    var max = 0;
    AREAS.forEach(function (k) {
      if (counts[k] > max) {
        max = counts[k];
        area = k;
      }
    });
    var pool = area
      ? window.filter(function (r) { return r.weak === area; })
      : window.slice();
    pool.sort(function (a, b) { return a.composite - b.composite; });
    var pick = pool[0] || recent[0];
    if (!pick) return null;
    if (!area) area = pick.weak || "timing";
    return {
      area: area,
      label: areaLabel(area),
      run: pick,
      best: hist.best[pick.id] || null,
      count: max,
      reason: max
        ? ("Weakest across recent runs · " + max + " of " + window.length)
        : "Lowest recent score"
    };
  }

  function trend(history, id) {
    var hist = history && history.recent ? history : read({ history: history });
    var rows = (hist.recent || []).filter(function (r) { return r.id === id; }).slice(0, 5);
    if (rows.length < 2) return { delta: 0, label: "—" };
    var newer = rows[0].composite;
    var older = rows[rows.length - 1].composite;
    var delta = newer - older;
    if (delta > 0) return { delta: delta, label: "+" + delta };
    if (delta < 0) return { delta: delta, label: String(delta) };
    return { delta: 0, label: "same" };
  }

  function forLesson(history, id) {
    id = cleanId(id);
    var hist = history && history.recent ? history : read({ history: history });
    if (!id) return { recent: (hist.recent || []).slice(), best: Object.assign({}, hist.best || {}) };
    var out = empty();
    (hist.recent || []).forEach(function (run) {
      if (run && run.id === id) out.recent.push(run);
    });
    if (hist.best && hist.best[id]) out.best[id] = hist.best[id];
    return out;
  }

  function countForLesson(history, id) {
    return forLesson(history, id).recent.length;
  }

  function focusForLesson(history, id) {
    return focus(forLesson(history, id));
  }

  global.DrumHistory = {
    MAX_RECENT: MAX_RECENT,
    AREAS: AREAS,
    empty: empty,
    read: read,
    writeInto: writeInto,
    sanitizeProg: sanitizeProg,
    weakArea: weakArea,
    fromSummary: fromSummary,
    record: record,
    focus: focus,
    forLesson: forLesson,
    countForLesson: countForLesson,
    focusForLesson: focusForLesson,
    trend: trend,
    areaLabel: areaLabel,
    localDay: localDay
  };
})(typeof window !== "undefined" ? window : globalThis);
