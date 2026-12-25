(function (global) {
  "use strict";

  var MAX = 40;

  function empty() {
    return { recent: [] };
  }

  function read(prog) {
    var h = (prog && prog.history) || {};
    var recent = Array.isArray(h.recent) ? h.recent.slice(0, MAX) : [];
    return { recent: recent.filter(function (r) { return r && r.id && r.title; }) };
  }

  function writeInto(prog, hist) {
    prog.history = {
      recent: (hist.recent || []).slice(0, MAX)
    };
    return prog;
  }

  function push(prog, entry) {
    var hist = read(prog);
    var row = {
      id: String(entry.id || ""),
      title: String(entry.title || ""),
      kind: String(entry.kind || ""),
      day: String(entry.day || (global.BibleJourney && global.BibleJourney.todayStamp
        ? global.BibleJourney.todayStamp()
        : "")),
      xp: Number(entry.xp) || 0,
      at: Number(entry.at) || Date.now()
    };
    if (!row.id) return hist;
    hist.recent.unshift(row);
    if (hist.recent.length > MAX) hist.recent.length = MAX;
    writeInto(prog, hist);
    return hist;
  }

  function focus(hist, opts) {
    opts = opts || {};
    if (opts.dueItem) {
      return {
        run: {
          id: opts.dueItem.id,
          title: opts.dueItem.title,
          kind: opts.dueItem.kind,
          day: opts.dueDay || "",
          xp: 0
        },
        reason: opts.reason || "Due for a fold check — return after 1 · 3 · 7 days."
      };
    }
    if (!hist || !hist.recent || !hist.recent.length) return null;
    /* Prefer an older step, not the latest XP toast. */
    var today = global.BibleJourney && global.BibleJourney.todayStamp
      ? global.BibleJourney.todayStamp()
      : "";
    var i;
    var row;
    for (i = hist.recent.length - 1; i >= 0; i--) {
      row = hist.recent[i];
      if (row.day && today && row.day !== today) {
        return {
          run: row,
          reason: "An earlier hillside step — walk it again to lock Silver+ mastery."
        };
      }
    }
    if (hist.recent.length > 1) {
      return {
        run: hist.recent[hist.recent.length - 1],
        reason: "Mix an earlier verse back in — mastery grows with return."
      };
    }
    return {
      run: hist.recent[0],
      reason: "Practice again to lock Silver+ on this step."
    };
  }

  global.BibleHistory = {
    empty: empty,
    read: read,
    writeInto: writeInto,
    push: push,
    focus: focus
  };
})(window);
