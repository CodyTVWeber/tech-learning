(function (global) {
  "use strict";

  /* Harbor map zones — each unit maps to studio activities (nodes). */
  var UNITS = [
    /* Color / display — Peacock may perch as a guest companion (Batch 4e) */
    { id: 0, title: "Color Dock", blurb: "Name the harbor colors", activities: ["colors"], landmark: "buoy", tone: 0, guest: "peacock" },
    { id: 1, title: "Shape Harbor", blurb: "Blocks, sails, crates", activities: ["shapes"], landmark: "blocks", tone: 1 },
    /* Collect / arrange — Bowerbird may perch as a guest companion (Batch 4d) */
    { id: 2, title: "Mix Pan", blurb: "Two make a third", activities: ["mix"], landmark: "palette", tone: 2, guest: "bowerbird" },
    /* Nature / line / looking — Belted Kingfisher may perch as a guest companion */
    { id: 3, title: "Pier Lessons", blurb: "Steps, then paper", activities: ["lesson"], landmark: "easel", tone: 3, guest: "kingfisher" },
    { id: 4, title: "Looking Wall", blurb: "Masters and makers", activities: ["looking", "artists"], landmark: "frame", tone: 0, guest: "kingfisher" },
    { id: 5, title: "Studio Challenges", blurb: "Mirror, line, value", activities: ["studio"], landmark: "pier", tone: 1, guest: "kingfisher" },
    /* Free play / collectibles — always open on the map */
    { id: 6, title: "Open Canvas", blurb: "Play paint in the studio", activities: ["canvas"], landmark: "sail", tone: 2, free: true, guest: "peacock" },
    { id: 7, title: "Postcard Rack", blurb: "Stamps and mail", activities: ["collection"], landmark: "rack", tone: 3, free: true, guest: "bowerbird" }
  ];

  var NODE_DONE = {
    colors: ["colors"],
    shapes: ["shapes"],
    mix: ["mix-postcard", "mix-orange", "mix-green", "mix-purple"],
    lesson: null, /* any lesson-* */
    looking: ["looking"],
    artists: ["artists"],
    studio: null, /* any ch-* */
    canvas: ["canvas"],
    collection: ["collection"]
  };

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function empty() {
    return {
      xp: 0,
      streak: 0,
      lastDay: "",
      doneNodes: {},
      testedOut: {},
      introSeen: false,
      onboarded: false,
      dailyGoal: 5,
      skill: "new",
      history: []
    };
  }

  function clampXp(n) {
    n = Number(n);
    if (!isFinite(n) || n < 0) return 0;
    if (n > 100000) return 100000;
    return Math.floor(n);
  }

  function clampStreak(n) {
    n = Number(n);
    if (!isFinite(n) || n < 0) return 0;
    if (n > 3650) return 3650;
    return Math.floor(n);
  }

  function clampGoal(n) {
    n = Number(n);
    if (n === 3 || n === 5 || n === 10) return n;
    return 5;
  }

  function cleanSkill(s) {
    s = String(s || "new");
    return s === "played" ? "played" : "new";
  }

  function cleanFlagMap(raw) {
    var out = {};
    var key;
    if (!raw || typeof raw !== "object") return out;
    for (key in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
      if (!/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(key)) continue;
      if (raw[key]) out[key] = true;
    }
    return out;
  }

  function cleanHistory(raw) {
    var out = [];
    var i;
    var row;
    if (!Array.isArray(raw)) return out;
    for (i = 0; i < raw.length && out.length < 40; i++) {
      row = raw[i];
      if (!row || typeof row !== "object") continue;
      out.push({
        id: String(row.id || "").slice(0, 64),
        title: String(row.title || "").slice(0, 80),
        day: /^\d{4}-\d{2}-\d{2}$/.test(String(row.day || "")) ? String(row.day) : todayStamp(),
        stars: clampXp(row.stars),
        kind: String(row.kind || "clear").slice(0, 24)
      });
    }
    return out;
  }

  function read(prog) {
    var j = (prog && prog.journey) || {};
    var base = empty();
    return {
      xp: clampXp(j.xp != null ? j.xp : (prog && prog.stars) || 0),
      streak: clampStreak(j.streak),
      lastDay: /^\d{4}-\d{2}-\d{2}$/.test(String(j.lastDay || "")) ? String(j.lastDay) : "",
      doneNodes: cleanFlagMap(j.doneNodes),
      testedOut: cleanFlagMap(j.testedOut),
      introSeen: !!j.introSeen,
      onboarded: !!j.onboarded,
      dailyGoal: clampGoal(j.dailyGoal),
      skill: cleanSkill(j.skill),
      history: cleanHistory(j.history)
    };
  }

  function writeInto(prog, journey) {
    if (!prog || typeof prog !== "object") prog = {};
    prog.journey = {
      xp: clampXp(journey.xp),
      streak: clampStreak(journey.streak),
      lastDay: journey.lastDay || "",
      doneNodes: cleanFlagMap(journey.doneNodes),
      testedOut: cleanFlagMap(journey.testedOut),
      introSeen: !!journey.introSeen,
      onboarded: !!journey.onboarded,
      dailyGoal: clampGoal(journey.dailyGoal),
      skill: cleanSkill(journey.skill),
      history: cleanHistory(journey.history)
    };
    return prog;
  }

  function bumpStreak(journey) {
    var today = todayStamp();
    if (journey.lastDay === today) return journey;
    if (!journey.lastDay) {
      journey.streak = 1;
    } else {
      var prev = new Date(journey.lastDay + "T12:00:00");
      var now = new Date(today + "T12:00:00");
      var diff = Math.round((now - prev) / 86400000);
      journey.streak = diff === 1 ? (journey.streak || 0) + 1 : 1;
    }
    journey.lastDay = today;
    return journey;
  }

  function activityMeta(id) {
    var list = (global.HSArt && global.HSArt.activities) || [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return { id: id, title: id, kicker: "", bands: [] };
  }

  function activityForBand(id, band) {
    var meta = activityMeta(id);
    return !band || (meta.bands && meta.bands.indexOf(band) !== -1);
  }

  function itemsForUnit(unitId, band) {
    var unit = UNITS[unitId];
    if (!unit) return [];
    return unit.activities.filter(function (id) {
      return activityForBand(id, band);
    }).map(function (id) {
      var meta = activityMeta(id);
      return {
        id: id,
        title: meta.title,
        kicker: meta.kicker,
        unit: unitId,
        img: meta.img,
        alt: meta.alt
      };
    });
  }

  function unitHasContent(unitId, band) {
    return itemsForUnit(unitId, band).length > 0;
  }

  function unitsForBand(band) {
    return UNITS.filter(function (unit) {
      return unitHasContent(unit.id, band);
    });
  }

  function isNodeDone(prog, nodeId) {
    var journey = read(prog);
    if (journey.doneNodes[nodeId]) return true;
    var done = (prog && prog.done) || {};
    var keys = NODE_DONE[nodeId];
    var k;
    if (keys === null) {
      if (nodeId === "lesson") {
        for (k in done) {
          if (Object.prototype.hasOwnProperty.call(done, k) && /^lesson-/.test(k) && done[k]) return true;
        }
        return false;
      }
      if (nodeId === "studio") {
        for (k in done) {
          if (Object.prototype.hasOwnProperty.call(done, k) && /^ch-/.test(k) && done[k]) return true;
        }
        return false;
      }
    }
    if (Array.isArray(keys)) {
      for (k = 0; k < keys.length; k++) {
        if (done[keys[k]]) return true;
      }
    }
    return !!done[nodeId];
  }

  function unitTally(prog, unitId, band) {
    var items = itemsForUnit(unitId, band);
    var done = 0;
    items.forEach(function (ex) {
      if (isNodeDone(prog, ex.id)) done += 1;
    });
    return { total: items.length, done: done };
  }

  function unitComplete(prog, unitId, band) {
    var journey = read(prog);
    if (journey.testedOut[String(unitId)]) return true;
    var tally = unitTally(prog, unitId, band);
    return tally.total > 0 && tally.done >= tally.total;
  }

  function priorContentUnit(unitId, band) {
    var u;
    for (u = unitId - 1; u >= 0; u--) {
      if (unitHasContent(u, band)) return u;
    }
    return -1;
  }

  function unitUnlocked(prog, unitId, band) {
    if (!unitHasContent(unitId, band)) return false;
    var meta = UNITS[unitId];
    if (meta && meta.free) return true;
    var journey = read(prog);
    if (journey.testedOut[String(unitId)]) return true;
    var prior = priorContentUnit(unitId, band);
    if (prior < 0) return true;
    return unitComplete(prog, prior, band);
  }

  function pathProgress(prog, band) {
    var units = unitsForBand(band);
    var total = 0;
    var done = 0;
    units.forEach(function (unit) {
      var tally = unitTally(prog, unit.id, band);
      total += tally.total;
      done += tally.done;
    });
    var pct = total ? Math.round((done / total) * 100) : 0;
    return { done: done, total: total, pct: pct };
  }

  function firstOpenInUnit(unitId, band, prog) {
    var items = itemsForUnit(unitId, band);
    var i;
    for (i = 0; i < items.length; i++) {
      if (!isNodeDone(prog, items[i].id)) return items[i];
    }
    return items[0] || null;
  }

  function nextRecommended(prog, band) {
    var units = unitsForBand(band);
    var u;
    var pick;
    for (u = 0; u < units.length; u++) {
      if (!unitUnlocked(prog, units[u].id, band)) continue;
      pick = firstOpenInUnit(units[u].id, band, prog);
      if (pick && !isNodeDone(prog, pick.id)) {
        return { exercise: pick, unit: units[u] };
      }
    }
    return null;
  }

  function markNodeDone(prog, nodeId, title, stars) {
    var journey = read(prog);
    bumpStreak(journey);
    journey.doneNodes[nodeId] = true;
    journey.xp = clampXp(journey.xp + (stars || 1) * 10);
    journey.history = [{
      id: nodeId,
      title: title || nodeId,
      day: todayStamp(),
      stars: stars || 1,
      kind: "clear"
    }].concat(journey.history || []).slice(0, 40);
    writeInto(prog, journey);
    return journey;
  }

  function testOutUnit(prog, unitId) {
    var journey = read(prog);
    bumpStreak(journey);
    journey.testedOut[String(unitId)] = true;
    journey.xp = clampXp(journey.xp + 25);
    journey.history = [{
      id: "unit-" + unitId,
      title: "Tested out of Unit " + unitId,
      day: todayStamp(),
      stars: 0,
      kind: "testout"
    }].concat(journey.history || []).slice(0, 40);
    writeInto(prog, journey);
    return journey;
  }

  function statsLine(journey) {
    return "Streak " + (journey.streak || 0) + " · XP " + (journey.xp || 0);
  }

  global.ArtJourney = {
    UNITS: UNITS,
    empty: empty,
    read: read,
    writeInto: writeInto,
    bumpStreak: bumpStreak,
    unitsForBand: unitsForBand,
    itemsForUnit: itemsForUnit,
    unitHasContent: unitHasContent,
    unitTally: unitTally,
    unitComplete: unitComplete,
    unitUnlocked: unitUnlocked,
    pathProgress: pathProgress,
    firstOpenInUnit: firstOpenInUnit,
    nextRecommended: nextRecommended,
    isNodeDone: isNodeDone,
    markNodeDone: markNodeDone,
    testOutUnit: testOutUnit,
    statsLine: statsLine,
    todayStamp: todayStamp
  };
})(window);
