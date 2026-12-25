(function (global) {
  "use strict";

  /* guest: optional SingingMascot guest id under assets/mascot/guests/ (Cardinal if missing). */
  var UNITS = [
    { id: 0, title: "Loft start", blurb: "Meet Cardinal · open the score", landmark: "sign", guest: "" },
    /* Echo / mimic — Mockingbird (Batch 4e) */
    { id: 1, title: "Pitch rail", blurb: "Match a call · find the tone", landmark: "flag", guest: "mockingbird" },
    /* Chorus / rhythm — Tree frog (Batch 4f) */
    { id: 2, title: "Pulse", blurb: "Keep the beat · tap the pad", landmark: "sign", guest: "tree-frog" },
    /* Sustained pitch climb — Humpback whale (Batch 4f) */
    { id: 3, title: "Solfege", blurb: "Climb Do–Re–Mi", landmark: "flag", guest: "humpback-whale" },
    /* Chorus / harmony — Tree frog (Batch 4f) */
    { id: 4, title: "Hymn shelf", blurb: "Public-domain hymns & songs", landmark: "sign", guest: "tree-frog" }
  ];

  var XP_NODE = 15;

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
      done: {},
      playedAt: {},
      introSeen: false,
      placed: 0,
      onboarded: false,
      dailyGoal: 5,
      skill: ""
    };
  }

  function clampGoal(n) {
    n = Number(n);
    if (n === 3 || n === 10) return n;
    return 5;
  }

  function cleanSkill(raw) {
    raw = String(raw || "");
    if (raw === "new" || raw === "sung") return raw;
    return "";
  }

  function cleanIdKey(key) {
    key = String(key || "");
    if (!/^[a-z0-9][a-z0-9._:-]{0,63}$/i.test(key)) return "";
    return key;
  }

  function cleanFlagMap(raw) {
    var out = {};
    var key;
    if (!raw || typeof raw !== "object") return out;
    for (key in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
      if (!cleanIdKey(key)) continue;
      if (raw[key]) out[key] = true;
    }
    return out;
  }

  function cleanDateMap(raw) {
    var out = {};
    var key;
    var val;
    if (!raw || typeof raw !== "object") return out;
    for (key in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
      if (!cleanIdKey(key)) continue;
      val = String(raw[key] || "");
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) out[key] = val;
    }
    return out;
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

  function clampPlaced(n) {
    n = Number(n);
    if (!isFinite(n) || n < 0) return 0;
    if (n > UNITS.length - 1) return UNITS.length - 1;
    return Math.floor(n);
  }

  function read(prog) {
    var j = (prog && prog.journey) || {};
    return {
      xp: clampXp(j.xp),
      streak: clampStreak(j.streak),
      lastDay: /^\d{4}-\d{2}-\d{2}$/.test(String(j.lastDay || "")) ? String(j.lastDay) : "",
      done: cleanFlagMap(j.done),
      playedAt: cleanDateMap(j.playedAt),
      introSeen: !!j.introSeen,
      placed: clampPlaced(j.placed),
      onboarded: !!j.onboarded,
      dailyGoal: clampGoal(j.dailyGoal),
      skill: cleanSkill(j.skill)
    };
  }

  function writeInto(prog, journey) {
    if (!prog || typeof prog !== "object") return prog;
    prog.journey = {
      xp: clampXp(journey.xp),
      streak: clampStreak(journey.streak),
      lastDay: journey.lastDay || "",
      done: cleanFlagMap(journey.done),
      playedAt: cleanDateMap(journey.playedAt),
      introSeen: !!journey.introSeen,
      placed: clampPlaced(journey.placed),
      onboarded: !!journey.onboarded,
      dailyGoal: clampGoal(journey.dailyGoal),
      skill: cleanSkill(journey.skill)
    };
    return prog;
  }

  function sanitizeProg(prog) {
    if (!prog || typeof prog !== "object") return {};
    writeInto(prog, read(prog));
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

  function data() {
    return global.SINGING || {};
  }

  function bandsFrom(min) {
    var all = ["baby", "toddler", "preschool", "early", "primary", "upper"];
    var i = all.indexOf(min || "baby");
    if (i < 0) i = 0;
    return all.slice(i);
  }

  function ok(item, band) {
    return bandsFrom(item.minBand || "baby").indexOf(band) !== -1;
  }

  function unitMeta(unitId) {
    var i;
    for (i = 0; i < UNITS.length; i++) {
      if (UNITS[i].id === unitId) return UNITS[i];
    }
    return null;
  }

  function node(id, title, unit, open, guest) {
    return { id: id, title: title, unit: unit, open: open, guest: guest || "" };
  }

  function guestForUnit(unitId) {
    var meta = unitMeta(unitId);
    return (meta && meta.guest) || "";
  }

  function guestForItem(item) {
    if (!item) return "";
    if (item.guest) return String(item.guest);
    return guestForUnit(item.unit);
  }

  function itemsForUnit(unit, band) {
    var D = data();
    var items = [];
    var list;
    var i;
    if (unit === 0) {
      items.push(node("loft-start", "Open the loft", 0, { act: "intro", id: "loft-start" }, guestForUnit(0)));
      return items;
    }
    if (unit === 1) {
      list = (D.pitches || []).filter(function (p) { return ok(p, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("pitch-" + list[i].id, list[i].label, 1, { act: "pitch", id: list[i].id }, guestForUnit(1)));
      }
      return items;
    }
    if (unit === 2) {
      list = (D.rhythm || []).filter(function (r) { return ok(r, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("rhythm-" + list[i].id, list[i].name, 2, { act: "rhythm", id: list[i].id }, guestForUnit(2)));
      }
      return items;
    }
    if (unit === 3) {
      items.push(node("solfege-scale", "Climb the scale", 3, { act: "solfege", id: "scale" }, guestForUnit(3)));
      return items;
    }
    if (unit === 4) {
      list = (D.songs || []).filter(function (s) { return ok(s, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("song-" + list[i].id, list[i].title, 4, { act: "song", id: list[i].id }, guestForUnit(4)));
      }
      return items;
    }
    return items;
  }

  function unitHasContent(unit, band) {
    return itemsForUnit(unit, band).length > 0;
  }

  function unitsForBand(band) {
    return UNITS.filter(function (unit) {
      return unitHasContent(unit.id, band);
    });
  }

  function priorContentUnit(unit, band) {
    var u;
    for (u = unit - 1; u >= 0; u--) {
      if (unitHasContent(u, band)) return u;
    }
    return -1;
  }

  function findNode(id, band) {
    var units = unitsForBand(band);
    var u;
    var items;
    var i;
    for (u = 0; u < units.length; u++) {
      items = itemsForUnit(units[u].id, band);
      for (i = 0; i < items.length; i++) {
        if (items[i].id === id) return items[i];
      }
    }
    return null;
  }

  function unitComplete(journey, unit, band) {
    var items = itemsForUnit(unit, band);
    if (!items.length) return false;
    return items.every(function (item) {
      return !!(journey.done && journey.done[item.id]);
    });
  }

  function unitUnlocked(journey, unit, band) {
    if (unit <= 0) return true;
    if (!unitHasContent(unit, band)) return false;
    if (clampPlaced(journey && journey.placed) >= unit) return true;
    var prev = priorContentUnit(unit, band);
    if (prev < 0) return true;
    return unitComplete(journey, prev, band);
  }

  function unitTally(journey, unit, band) {
    var items = itemsForUnit(unit, band);
    var t = { total: items.length, done: 0 };
    items.forEach(function (item) {
      if (journey.done && journey.done[item.id]) t.done += 1;
    });
    return t;
  }

  function pathProgress(journey, band) {
    var units = unitsForBand(band);
    var done = 0;
    var total = 0;
    var i;
    var tally;
    for (i = 0; i < units.length; i++) {
      tally = unitTally(journey, units[i].id, band);
      done += tally.done;
      total += tally.total;
    }
    var endowed = 0;
    if (done === 0 && total > 0) {
      endowed = 1;
      done = 1;
    }
    return {
      done: done,
      total: total,
      pct: total ? Math.round((done / total) * 100) : 0,
      endowed: endowed
    };
  }

  function nextRecommended(journey, band) {
    var units = unitsForBand(band);
    var u;
    var i;
    var items;
    var item;
    if (!journey.introSeen) {
      items = itemsForUnit(0, band);
      if (items[0]) {
        return { unit: UNITS[0], item: items[0], reason: "Welcome · Loft start", intro: true };
      }
    }
    for (u = 0; u < units.length; u++) {
      if (!unitUnlocked(journey, units[u].id, band)) continue;
      items = itemsForUnit(units[u].id, band);
      for (i = 0; i < items.length; i++) {
        item = items[i];
        if (!(journey.done && journey.done[item.id])) {
          return { unit: units[u], item: item, reason: "Next on the path" };
        }
      }
    }
    items = itemsForUnit(0, band);
    if (items[0]) return { unit: UNITS[0], item: items[0], reason: "Replay the loft" };
    return null;
  }

  function isLocked(item, band, journey) {
    if (!item) return false;
    return !unitUnlocked(journey, item.unit, band);
  }

  function gateHint(unit) {
    if (unit <= 0) return "Open";
    return "Finish every stop in Unit " + (unit - 1) + " to open this trail";
  }

  function statsLine(journey) {
    var xp = journey.xp || 0;
    var streak = journey.streak || 0;
    if (!xp && !streak) {
      return journey.introSeen
        ? "Loft ready · first song starts the streak"
        : "Welcome · Cardinal is ready for a first call";
    }
    return "XP " + xp + " · Day streak " + streak;
  }

  function syncFromLegacy(prog) {
    var journey = read(prog);
    var done = (prog && prog.done) || {};
    var key;
    if (done.pitch) {
      for (key in done.pitch) {
        if (done.pitch[key]) journey.done["pitch-" + key] = true;
      }
    }
    if (done.rhythm) {
      for (key in done.rhythm) {
        if (done.rhythm[key]) {
          var list = (data().rhythm || []);
          var idx = Number(key);
          if (isFinite(idx) && list[idx]) journey.done["rhythm-" + list[idx].id] = true;
          else journey.done["rhythm-" + key] = true;
        }
      }
    }
    if (done.solfege && done.solfege.scale) journey.done["solfege-scale"] = true;
    if (done.songs) {
      for (key in done.songs) {
        if (done.songs[key]) journey.done["song-" + key] = true;
      }
    }
    if (Object.keys(journey.done).length) journey.introSeen = true;
    writeInto(prog, journey);
    return journey;
  }

  function markDone(prog, item, opts) {
    opts = opts || {};
    var before = read(prog);
    var journey = read(prog);
    var reward = {
      xpGain: 0,
      first: false,
      unitFinished: null,
      unlockedUnit: null,
      placedUnlock: false,
      passed: opts.passed !== false
    };
    if (!item || !item.id) {
      writeInto(prog, journey);
      return { journey: journey, reward: reward };
    }
    if (item.unit === 0) journey.introSeen = true;
    var id = item.id;
    var already = !!(journey.done && journey.done[id]);
    if (opts.passed === false) {
      writeInto(prog, journey);
      return { journey: journey, reward: reward };
    }
    bumpStreak(journey);
    journey.playedAt[id] = todayStamp();
    if (!already) {
      journey.done[id] = true;
      journey.xp += XP_NODE;
      reward.xpGain = XP_NODE;
      reward.first = true;
    }
    var band = (prog && prog.band) || opts.band;
    var testOut = opts.testOutUnit != null ? Number(opts.testOutUnit) : null;
    if (testOut != null && isFinite(testOut) && testOut >= 1) {
      var beforePlaced = clampPlaced(before.placed);
      journey.placed = Math.max(clampPlaced(journey.placed), testOut);
      reward.placedUnlock = journey.placed > beforePlaced;
      if (reward.placedUnlock) reward.unlockedUnit = unitMeta(testOut);
    }
    var u = item.unit;
    if (u != null) {
      var wasDone = unitComplete(before, u, band);
      var nowDone = unitComplete(journey, u, band);
      if (!wasDone && nowDone) reward.unitFinished = unitMeta(u);
      var nextU = u + 1;
      while (nextU < UNITS.length && !unitHasContent(nextU, band)) nextU += 1;
      if (nextU < UNITS.length && !reward.placedUnlock) {
        var wasLocked = !unitUnlocked(before, nextU, band);
        var nowOpen = unitUnlocked(journey, nextU, band);
        if (wasLocked && nowOpen) reward.unlockedUnit = unitMeta(nextU);
      }
    }
    writeInto(prog, journey);
    return { journey: journey, reward: reward };
  }

  function testOutChallenge(unit, band) {
    if (unit < 1) return null;
    var items = itemsForUnit(unit, band);
    return items[0] || null;
  }

  function firstOpenInUnit(unit, band, journey) {
    var items = itemsForUnit(unit, band);
    var i;
    for (i = 0; i < items.length; i++) {
      if (!(journey.done && journey.done[items[i].id])) return items[i];
    }
    return items[0] || null;
  }

  global.SingingJourney = {
    UNITS: UNITS,
    XP_NODE: XP_NODE,
    empty: empty,
    read: read,
    writeInto: writeInto,
    sanitizeProg: sanitizeProg,
    syncFromLegacy: syncFromLegacy,
    unitMeta: unitMeta,
    itemsForUnit: itemsForUnit,
    unitHasContent: unitHasContent,
    unitsForBand: unitsForBand,
    unitComplete: unitComplete,
    unitUnlocked: unitUnlocked,
    unitTally: unitTally,
    pathProgress: pathProgress,
    nextRecommended: nextRecommended,
    isLocked: isLocked,
    findNode: findNode,
    markDone: markDone,
    gateHint: gateHint,
    statsLine: statsLine,
    todayStamp: todayStamp,
    testOutChallenge: testOutChallenge,
    firstOpenInUnit: firstOpenInUnit,
    guestForUnit: guestForUnit,
    guestForItem: guestForItem
  };
})(window);
