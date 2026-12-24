(function (global) {
  "use strict";

  var DYN = ["pp", "p", "mp", "mf", "f", "ff"];
  var KINDS = ["line", "rudiment", "lesson", "song"];

  function hit(beats, dynamic, stick, extra) {
    extra = extra || {};
    return {
      beats: beats,
      rest: false,
      dynamic: dynamic || "mf",
      stick: stick || null,
      grace: extra.grace || 0,
      accent: !!extra.accent,
      zone: extra.zone || null
    };
  }

  function rest(beats) {
    return { beats: beats, rest: true, dynamic: null, stick: null, grace: 0, accent: false };
  }

  function flam(beats, dynamic, stick) {
    return hit(beats, dynamic, stick, { grace: 1, accent: true });
  }

  function drag(beats, dynamic, stick) {
    return hit(beats, dynamic, stick, { grace: 2 });
  }

  function list() {
    var out = [];
    function add(arr) {
      (arr || []).forEach(function (ex) { out.push(ex); });
    }
    add(global.DRUM_LINES);
    add(global.DRUM_STROKES);
    add(global.DRUM_RUDIMENTS);
    add(global.DRUM_LESSONS);
    add(global.DRUM_SONGS);
    return out;
  }

  function forBand(band) {
    return list().filter(function (ex) {
      return ex.bands && ex.bands.indexOf(band) !== -1;
    });
  }

  function byId(id) {
    return list().filter(function (ex) { return ex.id === id; })[0] || null;
  }

  function grouped(band) {
    var groups = { line: [], rudiment: [], lesson: [], song: [], units: [[], [], [], [], [], [], [], [], []] };
    forBand(band).forEach(function (ex) {
      var kind = ex.kind || "line";
      if (groups[kind]) groups[kind].push(ex);
      if (ex.unit != null && groups.units[ex.unit]) groups.units[ex.unit].push(ex);
      if (ex.unitFinale != null && groups.units[ex.unitFinale]) groups.units[ex.unitFinale].push(ex);
    });
    return groups;
  }

  function checkItem(ex) {
    var beat = 0;
    if (KINDS.indexOf(ex.kind) === -1) throw new Error(ex.id + " kind");
    if (ex.bpm < 40 || ex.bpm > 200) throw new Error(ex.id + " bpm");
    var needStick = ex.kind === "rudiment" || ex.unit === 0 || ex.unit === 1;
    ex.notes.forEach(function (note) {
      beat += note.beats;
      if (note.rest) return;
      if (DYN.indexOf(note.dynamic) === -1) throw new Error(ex.id + " dynamic");
      if (needStick && note.stick !== "R" && note.stick !== "L") {
        throw new Error(ex.id + " stick");
      }
    });
    if (beat < 4 - 1e-3 || Math.min(Math.abs(beat % 4), Math.abs(4 - (beat % 4))) > 1e-3) {
      throw new Error(ex.id + " bars " + beat);
    }
  }

  function checkAll() {
    var errs = [];
    list().forEach(function (ex) {
      try {
        if (!ex.kind) ex.kind = "line";
        if (ex.kind !== "line") checkItem(ex);
      } catch (e) {
        errs.push(e.message);
      }
    });
    if (errs.length) throw new Error(errs.join("; "));
  }

  global.DrumNotes = { hit: hit, rest: rest, flam: flam, drag: drag };
  global.DrumCatalog = {
    list: list,
    forBand: forBand,
    byId: byId,
    grouped: grouped,
    checkAll: checkAll
  };
})(window);
