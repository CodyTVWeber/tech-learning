(function (global) {
  "use strict";

  /* Parade units — scenic map zones. Activities filter by band at runtime.
     guest: optional MovementMascot guest id under assets/mascot/guests/ (Cheetah if missing). */
  var UNITS = [
    /* Bounce / hop / rhythm — Kangaroo guest */
    { id: 0, title: "Warm-up ring", blurb: "Watch, bounce, settle in", landmark: "flag", acts: ["peek", "rhymes"], guest: "kangaroo" },
    /* Balance / freeze — Mountain Goat guest */
    { id: 1, title: "Parade trail", blurb: "March and freeze", landmark: "sign", acts: ["parade", "freeze"], guest: "mountain-goat" },
    /* Count / rhythm steps — Kangaroo guest */
    { id: 2, title: "Count call", blurb: "Steps and ringmaster", landmark: "flag", acts: ["count", "ringmaster"], guest: "kangaroo" },
    /* Arm reach / ballet coordination — Gibbon guest */
    { id: 3, title: "Style tracks", blurb: "Ballet, tap, street", landmark: "sign", acts: ["ballet", "tap", "street"], guest: "gibbon" },
    /* Climbing / strength practice — Mountain Goat guest */
    { id: 4, title: "Lead the show", blurb: "Build, practice, words", landmark: "flag", acts: ["builder", "practice", "glossary"], guest: "mountain-goat" },
    { id: 5, title: "Ribbon board", blurb: "Stamps and ribbons", landmark: "sign", acts: ["collection"], guest: "" }
  ];

  var DONE_PREFIX = {
    rhymes: "rhyme-",
    count: "count-",
    parade: "parade-all",
    ballet: "parade-ballet",
    tap: "parade-tap",
    street: "parade-street"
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
      onboarded: false,
      introSeen: false,
      dailyGoal: 5,
      skill: "new",
      history: [],
      testOut: {}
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

  function read(prog) {
    var j = (prog && prog.journey) || {};
    return {
      xp: clampXp(j.xp),
      streak: clampStreak(j.streak),
      lastDay: /^\d{4}-\d{2}-\d{2}$/.test(String(j.lastDay || "")) ? String(j.lastDay) : "",
      onboarded: !!j.onboarded,
      introSeen: !!j.introSeen,
      dailyGoal: [3, 5, 10].indexOf(Number(j.dailyGoal)) >= 0 ? Number(j.dailyGoal) : 5,
      skill: j.skill === "walked" ? "walked" : "new",
      history: Array.isArray(j.history) ? j.history.slice(0, 40) : [],
      testOut: j.testOut && typeof j.testOut === "object" ? j.testOut : {}
    };
  }

  function writeInto(prog, journey) {
    prog.journey = {
      xp: clampXp(journey.xp),
      streak: clampStreak(journey.streak),
      lastDay: journey.lastDay || "",
      onboarded: !!journey.onboarded,
      introSeen: !!journey.introSeen,
      dailyGoal: journey.dailyGoal || 5,
      skill: journey.skill === "walked" ? "walked" : "new",
      history: Array.isArray(journey.history) ? journey.history.slice(0, 40) : [],
      testOut: journey.testOut && typeof journey.testOut === "object" ? journey.testOut : {}
    };
    return prog;
  }

  function activitiesCatalog() {
    return (global.HSMovement && global.HSMovement.activities) || [];
  }

  function activityById(id) {
    var list = activitiesCatalog();
    for (var i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function activityOpenForBand(act, band) {
    var a = activityById(act);
    if (!a) return false;
    return (a.bands || []).indexOf(band) !== -1;
  }

  function unitsForBand(band) {
    return UNITS.filter(function (unit) {
      return unit.acts.some(function (act) {
        return activityOpenForBand(act, band);
      });
    });
  }

  function guestForUnit(unitId) {
    var meta = UNITS.find(function (u) { return u.id === unitId; });
    return (meta && meta.guest) || "";
  }

  function guestForItem(item) {
    if (!item) return "";
    if (item.guest) return item.guest;
    return guestForUnit(item.unit) || "";
  }

  function itemsForUnit(unitId, band) {
    var unit = UNITS.find(function (u) { return u.id === unitId; });
    if (!unit) return [];
    return unit.acts.filter(function (act) {
      return activityOpenForBand(act, band);
    }).map(function (act) {
      var a = activityById(act);
      return {
        id: act,
        title: a ? a.title : act,
        unit: unitId,
        guest: unit.guest || "",
        open: { act: "go", id: act }
      };
    });
  }

  function isActivityDone(prog, actId) {
    var done = (prog && prog.done) || {};
    var prefix = DONE_PREFIX[actId];
    if (prefix && prefix.indexOf("-") === prefix.length - 1) {
      for (var key in done) {
        if (Object.prototype.hasOwnProperty.call(done, key) && key.indexOf(prefix) === 0) return true;
      }
      return false;
    }
    if (prefix) return !!done[prefix];
    if (actId === "glossary") return !!done.glossary || Object.keys(done).length >= 2;
    if (actId === "collection") {
      return ((prog && prog.ribbons) || []).length > 0 || ((prog && prog.stamps) || []).length > 0;
    }
    return !!done[actId];
  }

  function unitUnlocked(journey, unitId, band, prog) {
    var units = unitsForBand(band);
    if (!units.length) return false;
    if (unitId === units[0].id) return true;
    if (journey && journey.testOut && journey.testOut[unitId]) return true;
    var prev = null;
    for (var i = 0; i < units.length; i++) {
      if (units[i].id === unitId) break;
      prev = units[i];
    }
    if (!prev) return true;
    var items = itemsForUnit(prev.id, band);
    if (!items.length) return true;
    return items.every(function (item) {
      return isActivityDone(prog, item.id);
    });
  }

  function isLocked(item, band, journey, prog) {
    return !unitUnlocked(journey, item.unit, band, prog);
  }

  function unitTally(journey, unitId, band, prog) {
    var items = itemsForUnit(unitId, band);
    var done = 0;
    items.forEach(function (item) {
      if (isActivityDone(prog, item.id)) done += 1;
    });
    return { total: items.length, done: done };
  }

  function pathProgress(journey, band, prog) {
    var units = unitsForBand(band);
    var total = 0;
    var done = 0;
    units.forEach(function (unit) {
      var t = unitTally(journey, unit.id, band, prog);
      total += t.total;
      done += t.done;
    });
    var pct = total ? Math.round((done / total) * 100) : 0;
    var endowed = done === 0 && total > 0;
    if (endowed) pct = Math.max(pct, 12);
    return { total: total, done: done, pct: pct, endowed: endowed };
  }

  function nextRecommended(journey, band, prog) {
    var units = unitsForBand(band);
    for (var i = 0; i < units.length; i++) {
      var unit = units[i];
      if (!unitUnlocked(journey, unit.id, band, prog)) continue;
      var items = itemsForUnit(unit.id, band);
      for (var j = 0; j < items.length; j++) {
        if (!isActivityDone(prog, items[j].id)) {
          return { unit: unit, item: items[j], reason: "Next stop" };
        }
      }
    }
    return { unit: units[units.length - 1] || null, item: null, reason: "Ribbon board" };
  }

  function gateHint(unitId) {
    return "Finish every stop in the unit before this to open Unit " + unitId;
  }

  function testOutChallenge(unitId, band) {
    var items = itemsForUnit(unitId, band);
    return items[0] || null;
  }

  function bumpDay(journey) {
    var today = todayStamp();
    if (journey.lastDay === today) return journey;
    if (journey.lastDay) {
      var last = new Date(journey.lastDay + "T12:00:00");
      var now = new Date(today + "T12:00:00");
      var diff = Math.round((now - last) / 86400000);
      journey.streak = diff === 1 ? clampStreak(journey.streak + 1) : 1;
    } else {
      journey.streak = 1;
    }
    journey.lastDay = today;
    return journey;
  }

  function markDone(prog, actId, opts) {
    opts = opts || {};
    var journey = read(prog);
    bumpDay(journey);
    journey.xp = clampXp(journey.xp + (opts.xp || 15));
    journey.introSeen = true;
    var entry = {
      id: actId,
      title: opts.title || actId,
      day: todayStamp(),
      score: opts.score != null ? opts.score : 100,
      passed: opts.passed !== false,
      kind: opts.kind || "drill"
    };
    journey.history = [entry].concat(journey.history || []).slice(0, 40);
    if (opts.testOutUnit != null) {
      journey.testOut = journey.testOut || {};
      journey.testOut[opts.testOutUnit] = true;
    }
    writeInto(prog, journey);
    var unitId = null;
    UNITS.some(function (u) {
      if (u.acts.indexOf(actId) >= 0) {
        unitId = u.id;
        return true;
      }
      return false;
    });
    var unitFinished = false;
    if (unitId != null) {
      var tally = unitTally(journey, unitId, opts.band, prog);
      unitFinished = tally.total > 0 && tally.done >= tally.total;
    }
    return {
      journey: journey,
      unitId: unitId,
      unitFinished: unitFinished,
      entry: entry
    };
  }

  function statsLine(journey) {
    return (
      (journey.streak || 0) + " day streak · XP " + (journey.xp || 0) +
      " · " + (journey.dailyGoal || 5) + " min goal"
    );
  }

  function findNode(id, band) {
    var units = unitsForBand(band);
    for (var i = 0; i < units.length; i++) {
      var items = itemsForUnit(units[i].id, band);
      for (var j = 0; j < items.length; j++) {
        if (items[j].id === id) return items[j];
      }
    }
    return null;
  }

  global.MovementJourney = {
    UNITS: UNITS,
    empty: empty,
    read: read,
    writeInto: writeInto,
    unitsForBand: unitsForBand,
    itemsForUnit: itemsForUnit,
    unitUnlocked: unitUnlocked,
    unitTally: unitTally,
    pathProgress: pathProgress,
    nextRecommended: nextRecommended,
    isLocked: isLocked,
    isActivityDone: isActivityDone,
    gateHint: gateHint,
    testOutChallenge: testOutChallenge,
    markDone: markDone,
    statsLine: statsLine,
    findNode: findNode,
    guestForUnit: guestForUnit,
    guestForItem: guestForItem
  };
})(window);
