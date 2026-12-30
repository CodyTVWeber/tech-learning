(function (global) {
  "use strict";

  var MAX_RECENT = 40;
  var MAX_BEST = 80;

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
    if (!/^[a-z0-9][a-z0-9._:-]{0,63}$/i.test(id)) return "";
    return id;
  }

  function cleanTitle(title) {
    return String(title || "").replace(/\s+/g, " ").trim().slice(0, 80);
  }

  function cleanRun(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = cleanId(raw.id);
    if (!id) return null;
    var at = String(raw.at || "");
    if (!/^\d{4}-\d{2}-\d{2}T/.test(at)) at = new Date().toISOString();
    var day = String(raw.day || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) day = localDay(new Date(at));
    var need = clampInt(raw.need, 0, 999);
    var hit = clampInt(raw.hit, 0, 999);
    var score = clampInt(raw.score, 0, 100);
    if (!need && raw.score == null) score = 100;
    return {
      at: at.slice(0, 40),
      day: day,
      id: id,
      title: cleanTitle(raw.title) || id,
      kind: String(raw.kind || "visit").slice(0, 24),
      hit: hit,
      need: need,
      score: score,
      passed: !!raw.passed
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

  function record(prog, entry) {
    var now = new Date();
    var run = cleanRun({
      at: now.toISOString(),
      day: localDay(now),
      id: entry && entry.id,
      title: entry && entry.title,
      kind: entry && entry.kind,
      hit: entry && entry.hit,
      need: entry && entry.need,
      score: entry && entry.score,
      passed: entry && entry.passed
    });
    if (!run) return null;
    var hist = read(prog);
    hist.recent.unshift(run);
    if (hist.recent.length > MAX_RECENT) hist.recent.length = MAX_RECENT;
    var prevBest = hist.best[run.id];
    if (!prevBest || run.score > prevBest.score ||
      (run.score === prevBest.score && run.at >= prevBest.at)) {
      hist.best[run.id] = run;
    }
    writeInto(prog, hist);
    return run;
  }

  function focus(history) {
    var hist = history && history.recent ? history : read({ history: history });
    var recent = hist.recent || [];
    if (!recent.length) return null;
    var windowed = recent.slice(0, 12);
    var fails = windowed.filter(function (r) { return !r.passed || r.score < 70; });
    var pool = fails.length ? fails : windowed.slice();
    pool.sort(function (a, b) { return a.score - b.score; });
    var pick = pool[0] || recent[0];
    if (!pick) return null;
    return {
      run: pick,
      best: hist.best[pick.id] || null,
      count: fails.length,
      reason: fails.length
        ? ("Needs another look · " + fails.length + " of " + windowed.length)
        : "Lowest recent score"
    };
  }

  global.ScienceHistory = {
    MAX_RECENT: MAX_RECENT,
    empty: empty,
    read: read,
    writeInto: writeInto,
    sanitizeProg: sanitizeProg,
    record: record,
    focus: focus,
    localDay: localDay
  };
})(typeof window !== "undefined" ? window : globalThis);
