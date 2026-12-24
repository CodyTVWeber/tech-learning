(function (global) {
  "use strict";

  var UNITS = [
    { id: 0, title: "Grip and strokes", blurb: "Start here · grip, then four stroke types" },
    { id: 1, title: "Single strokes", blurb: "Builds on grip · even hands, then speed" },
    { id: 2, title: "Doubles and buzz", blurb: "Builds on singles · open doubles, then press" },
    { id: 3, title: "Flams", blurb: "Builds on doubles · grace tap, then main stroke" },
    { id: 4, title: "Drags and zones", blurb: "Builds on flams · ruffs, drags, stick zones" },
    { id: 5, title: "Paradiddles", blurb: "Builds on drags · single through inverted" },
    { id: 6, title: "Measured rolls", blurb: "Builds on diddles · five through seventeen" },
    { id: 7, title: "Compound and mastery", blurb: "Capstone · flams on diddles, accent grids" }
  ];

  var TIER_XP = { bronze: 10, silver: 25, gold: 50 };
  var TIER_RANK = { "": 0, bronze: 1, silver: 2, gold: 3 };

  function todayStamp() {
    var d = new Date();
    var m = d.getUTCMonth() + 1;
    var day = d.getUTCDate();
    return d.getUTCFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }

  function empty() {
    return {
      xp: 0,
      streak: 0,
      lastDay: "",
      tiers: {},
      bestBpm: {},
      dynBest: {}
    };
  }

  function copyMap(obj) {
    var out = {};
    var key;
    if (!obj || typeof obj !== "object") return out;
    for (key in obj) {
      if (Object.prototype.hasOwnProperty.call(obj, key)) out[key] = obj[key];
    }
    return out;
  }

  function read(prog) {
    var j = (prog && prog.journey) || {};
    return {
      xp: Number(j.xp) || 0,
      streak: Number(j.streak) || 0,
      lastDay: String(j.lastDay || ""),
      tiers: copyMap(j.tiers),
      bestBpm: copyMap(j.bestBpm),
      dynBest: copyMap(j.dynBest)
    };
  }

  function writeInto(prog, journey) {
    prog.journey = {
      xp: journey.xp,
      streak: journey.streak,
      lastDay: journey.lastDay,
      tiers: journey.tiers,
      bestBpm: journey.bestBpm,
      dynBest: journey.dynBest
    };
    return prog;
  }

  function bumpStreak(journey) {
    var today = todayStamp();
    if (journey.lastDay === today) return journey;
    if (!journey.lastDay) {
      journey.streak = 1;
    } else {
      var prev = new Date(journey.lastDay + "T00:00:00Z");
      var now = new Date(today + "T00:00:00Z");
      var diff = Math.round((now - prev) / 86400000);
      journey.streak = diff === 1 ? (journey.streak || 0) + 1 : 1;
    }
    journey.lastDay = today;
    return journey;
  }

  function tierFor(summary, exercise, bpm) {
    if (!summary || !summary.need || summary.landed <= 0) return "";
    var target = (exercise && (exercise.bpmTarget || exercise.bpm)) || 60;
    var bpmOk = (Number(bpm) || 0) >= target * 0.9;
    var dynNeed = summary.dynNeed || 0;
    var dynOk = !dynNeed || summary.dynHit >= dynNeed * 0.6;
    if (summary.hitRate >= 0.85 && bpmOk && dynOk) return "gold";
    if (summary.hitRate >= 0.7 && bpmOk) return "silver";
    return "bronze";
  }

  function unitMeta(unitId) {
    var i;
    for (i = 0; i < UNITS.length; i++) {
      if (UNITS[i].id === unitId) return UNITS[i];
    }
    return null;
  }

  function itemsForUnit(unit, band) {
    var list = global.DrumCatalog ? global.DrumCatalog.forBand(band) : [];
    return list.filter(function (ex) {
      return ex.unit === unit;
    });
  }

  function warmUpItems(band) {
    var list = global.DrumCatalog ? global.DrumCatalog.forBand(band) : [];
    return list.filter(function (ex) {
      return (ex.unit == null || ex.unit === "") && !ex.kind;
    });
  }

  function pathMeta(exercise, band) {
    if (!exercise) return null;
    if (exercise.unit != null && exercise.unit !== "") {
      var unit = Number(exercise.unit);
      var items = itemsForUnit(unit, band);
      var idx = items.findIndex(function (ex) { return ex.id === exercise.id; });
      var meta = unitMeta(unit);
      return {
        kind: "unit",
        unit: unit,
        index: idx < 0 ? 0 : idx,
        total: items.length,
        title: meta ? meta.title : "Unit " + unit,
        label: "Unit " + unit + " · " + (idx < 0 ? 1 : idx + 1) + " of " + items.length
      };
    }
    if (!exercise.kind) {
      var warm = warmUpItems(band);
      var wi = warm.findIndex(function (ex) { return ex.id === exercise.id; });
      if (wi >= 0) {
        return {
          kind: "warmup",
          unit: null,
          index: wi,
          total: warm.length,
          title: "Warm-up",
          label: "Warm-up · " + (wi + 1) + " of " + warm.length
        };
      }
    }
    if (exercise.kind === "lesson") {
      return { kind: "lesson", unit: null, index: 0, total: 1, title: "Song lesson", label: "Song lesson" };
    }
    if (exercise.kind === "song") {
      return { kind: "song", unit: null, index: 0, total: 1, title: "Play-along", label: "Play-along" };
    }
    return null;
  }

  function nextInUnit(exercise, band, journey) {
    if (!exercise || exercise.unit == null || exercise.unit === "") return null;
    var unit = Number(exercise.unit);
    var items = itemsForUnit(unit, band);
    var i = items.findIndex(function (ex) { return ex.id === exercise.id; });
    if (i < 0) return null;
    var j;
    for (j = i + 1; j < items.length; j++) {
      return items[j];
    }
    var nextUnit = unit + 1;
    if (nextUnit >= UNITS.length) return null;
    if (!unitUnlocked(journey, nextUnit, band)) return null;
    var nextItems = itemsForUnit(nextUnit, band);
    return nextItems[0] || null;
  }

  function firstOpenInUnit(unit, band, journey) {
    var items = itemsForUnit(unit, band);
    var i;
    var tier;
    for (i = 0; i < items.length; i++) {
      tier = (journey.tiers && journey.tiers[items[i].id]) || "";
      if (!tier) return items[i];
    }
    for (i = 0; i < items.length; i++) {
      tier = (journey.tiers && journey.tiers[items[i].id]) || "";
      if (tier !== "gold") return items[i];
    }
    return items[0] || null;
  }

  function applyRun(prog, exercise, summary, bpm) {
    var before = read(prog);
    var journey = read(prog);
    bumpStreak(journey);
    var reward = {
      tier: "",
      prevTier: "",
      xpGain: 0,
      unlockedUnit: null,
      path: pathMeta(exercise, prog && prog.band)
    };
    if (!exercise || exercise.id === "import") {
      writeInto(prog, journey);
      return { journey: journey, reward: reward };
    }
    var id = exercise.id;
    var next = tierFor(summary, exercise, bpm);
    var prev = journey.tiers[id] || "";
    reward.tier = next;
    reward.prevTier = prev;
    if (TIER_RANK[next] > TIER_RANK[prev]) {
      reward.xpGain = (TIER_XP[next] || 0) - (TIER_XP[prev] || 0);
      journey.xp += reward.xpGain;
      journey.tiers[id] = next;
    } else if (!prev && next) {
      reward.xpGain = TIER_XP[next] || 0;
      journey.xp += reward.xpGain;
      journey.tiers[id] = next;
    }
    var playedBpm = Number(bpm) || 0;
    journey.bestBpm[id] = Math.max(journey.bestBpm[id] || 0, playedBpm);
    if (summary && summary.dynNeed) {
      journey.dynBest[id] = Math.max(journey.dynBest[id] || 0, summary.dynHit);
    }
    if (exercise.unit != null && exercise.unit !== "") {
      var u = Number(exercise.unit);
      var wasLocked = !unitUnlocked(before, u + 1, prog && prog.band);
      var nowOpen = unitUnlocked(journey, u + 1, prog && prog.band);
      if (wasLocked && nowOpen && u + 1 < UNITS.length) {
        reward.unlockedUnit = unitMeta(u + 1);
      }
    }
    writeInto(prog, journey);
    return { journey: journey, reward: reward };
  }

  function unitComplete(journey, unit, band) {
    var items = itemsForUnit(unit, band);
    if (!items.length) return true;
    return items.every(function (ex) {
      return TIER_RANK[journey.tiers[ex.id] || ""] >= 1;
    });
  }

  function unitUnlocked(journey, unit, band) {
    if (unit <= 0) return true;
    if ((journey.xp || 0) >= unit * 40 && (journey.streak || 0) >= 1) return true;
    return unitComplete(journey, unit - 1, band);
  }

  function gateHint(unit) {
    if (unit <= 0) return "Open";
    return "Finish Unit " + (unit - 1) + ", or earn " + (unit * 40) + " XP with a day streak";
  }

  function statsLine(journey) {
    return "XP " + (journey.xp || 0) + " · Day streak " + (journey.streak || 0);
  }

  function unitTally(journey, unit, band) {
    var items = itemsForUnit(unit, band);
    var t = { total: items.length, bronze: 0, silver: 0, gold: 0, done: 0 };
    items.forEach(function (ex) {
      var tier = (journey.tiers && journey.tiers[ex.id]) || "";
      if (tier) t.done += 1;
      if (tier === "bronze") t.bronze += 1;
      if (tier === "silver") t.silver += 1;
      if (tier === "gold") t.gold += 1;
    });
    return t;
  }

  function nextRecommended(journey, band) {
    var u;
    var i;
    var items;
    var ex;
    var tier;
    for (u = 0; u < UNITS.length; u++) {
      if (!unitUnlocked(journey, UNITS[u].id, band)) continue;
      items = itemsForUnit(UNITS[u].id, band);
      for (i = 0; i < items.length; i++) {
        ex = items[i];
        tier = (journey.tiers && journey.tiers[ex.id]) || "";
        if (!tier) {
          return { unit: UNITS[u], exercise: ex, reason: "Next on the path" };
        }
      }
    }
    for (u = 0; u < UNITS.length; u++) {
      items = itemsForUnit(UNITS[u].id, band);
      for (i = 0; i < items.length; i++) {
        ex = items[i];
        tier = (journey.tiers && journey.tiers[ex.id]) || "";
        if (tier !== "gold") {
          return { unit: UNITS[u], exercise: ex, reason: "Polish this mark" };
        }
      }
    }
    items = itemsForUnit(0, band);
    if (items[0]) {
      return { unit: UNITS[0], exercise: items[0], reason: "Replay the path" };
    }
    return null;
  }

  global.DrumJourney = {
    UNITS: UNITS,
    TIER_XP: TIER_XP,
    empty: empty,
    read: read,
    applyRun: applyRun,
    tierFor: tierFor,
    unitUnlocked: unitUnlocked,
    unitComplete: unitComplete,
    itemsForUnit: itemsForUnit,
    warmUpItems: warmUpItems,
    unitTally: unitTally,
    nextRecommended: nextRecommended,
    nextInUnit: nextInUnit,
    firstOpenInUnit: firstOpenInUnit,
    pathMeta: pathMeta,
    gateHint: gateHint,
    statsLine: statsLine,
    todayStamp: todayStamp
  };
})(window);
