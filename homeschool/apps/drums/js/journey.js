(function (global) {
  "use strict";

  var UNITS = [
    { id: 0, title: "Grip and strokes", blurb: "Matched grip first, then the four stroke types." },
    { id: 1, title: "Single strokes", blurb: "Even hands. Quarters into faster singles." },
    { id: 2, title: "Doubles and buzz", blurb: "Open doubles, then a press that sings." },
    { id: 3, title: "Flams", blurb: "A grace tap, then the main stroke." },
    { id: 4, title: "Drags and zones", blurb: "Ruffs, drags, and where the stick lands." },
    { id: 5, title: "Paradiddles", blurb: "Single, double, triple, inverted, diddle." },
    { id: 6, title: "Measured rolls", blurb: "Five through seventeen, counted clean." },
    { id: 7, title: "Compound and mastery", blurb: "Flams on diddles, ratamacues, accent grids." }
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

  function read(prog) {
    var j = (prog && prog.journey) || {};
    return {
      xp: Number(j.xp) || 0,
      streak: Number(j.streak) || 0,
      lastDay: String(j.lastDay || ""),
      tiers: j.tiers && typeof j.tiers === "object" ? j.tiers : {},
      bestBpm: j.bestBpm && typeof j.bestBpm === "object" ? j.bestBpm : {},
      dynBest: j.dynBest && typeof j.dynBest === "object" ? j.dynBest : {}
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

  function applyRun(prog, exercise, summary, bpm) {
    var journey = read(prog);
    bumpStreak(journey);
    if (!exercise || exercise.id === "import") {
      writeInto(prog, journey);
      return journey;
    }
    var id = exercise.id;
    var next = tierFor(summary, exercise, bpm);
    var prev = journey.tiers[id] || "";
    if (TIER_RANK[next] > TIER_RANK[prev]) {
      journey.xp += (TIER_XP[next] || 0) - (TIER_XP[prev] || 0);
      journey.tiers[id] = next;
    } else if (!prev && next) {
      journey.xp += TIER_XP[next] || 0;
      journey.tiers[id] = next;
    }
    var playedBpm = Number(bpm) || 0;
    journey.bestBpm[id] = Math.max(journey.bestBpm[id] || 0, playedBpm);
    if (summary && summary.dynNeed) {
      journey.dynBest[id] = Math.max(journey.dynBest[id] || 0, summary.dynHit);
    }
    writeInto(prog, journey);
    return journey;
  }

  function itemsForUnit(unit, band) {
    var list = global.DrumCatalog ? global.DrumCatalog.forBand(band) : [];
    return list.filter(function (ex) {
      return ex.unit === unit;
    });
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

  function statsLine(journey) {
    return "XP " + (journey.xp || 0) + " · Streak " + (journey.streak || 0);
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
          return { unit: UNITS[u], exercise: ex, reason: "Next recommended lesson" };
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
    unitTally: unitTally,
    nextRecommended: nextRecommended,
    statsLine: statsLine,
    todayStamp: todayStamp
  };
})(window);
