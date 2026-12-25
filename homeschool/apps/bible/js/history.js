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
      at: Date.now()
    };
    if (!row.id) return hist;
    hist.recent.unshift(row);
    if (hist.recent.length > MAX) hist.recent.length = MAX;
    writeInto(prog, hist);
    return hist;
  }

  function focus(hist) {
    if (!hist || !hist.recent || !hist.recent.length) return null;
    return { run: hist.recent[0], reason: "Most recent hillside step — walk it again to lock it in." };
  }

  global.BibleHistory = {
    empty: empty,
    read: read,
    writeInto: writeInto,
    push: push,
    focus: focus
  };
})(window);
