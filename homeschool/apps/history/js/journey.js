(function (global) {
  "use strict";

  /* Era map zones. Unit 0 is the endowed “All aboard” start. */
  var UNITS = [
    {
      id: 0,
      title: "All aboard",
      blurb: "Meet the Elephant · claim your first ticket",
      landmark: "depot",
      stations: ["aboard"]
    },
    {
      id: 1,
      title: "Crossing seas",
      blurb: "Ocean voyages and a new harbor",
      landmark: "ship",
      stations: ["columbus", "pilgrims"]
    },
    {
      id: 2,
      title: "Revolution",
      blurb: "Tea, independence, and the first president",
      landmark: "bell",
      stations: ["tea-party", "declaration", "washington"]
    },
    {
      id: 3,
      title: "Growing nation",
      blurb: "Rivers, doctrine, bargains, and westward rails",
      landmark: "river",
      stations: ["louisiana", "monroe", "missouri", "manifest"]
    },
    {
      id: 4,
      title: "Civil War era",
      blurb: "Split, war, Appomattox, and equal protection",
      landmark: "flag",
      stations: ["secession", "civil-war", "lee", "fourteenth"]
    },
    {
      id: 5,
      title: "Industry and wars",
      blurb: "Tycoons, neighbors, world wars, and the vote",
      landmark: "gear",
      stations: ["tycoons", "immigrants", "wwi", "nineteenth", "pearl", "nato"]
    },
    {
      id: 6,
      title: "Modern & documents",
      blurb: "Schoolhouse, moon, remembrance, and founding words",
      landmark: "scroll",
      stations: ["brown", "astronauts", "sept11", "preamble", "bill"]
    }
  ];

  var PASS_RANK = 1; /* stamped station counts as complete */
  var TIER_XP = { bronze: 5, silver: 15, gold: 25 };
  var VALID_TIERS = { bronze: 1, silver: 1, gold: 1 };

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
      tiers: {},
      introSeen: false,
      onboarded: false,
      dailyGoal: 5,
      skill: "",
      results: []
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

  function cleanIdKey(key) {
    key = String(key || "");
    if (!/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(key)) return "";
    return key;
  }

  function cleanTiers(raw) {
    var out = {};
    var key;
    var tier;
    if (!raw || typeof raw !== "object") return out;
    for (key in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
      if (!cleanIdKey(key)) continue;
      tier = String(raw[key] || "").toLowerCase();
      if (VALID_TIERS[tier]) out[key] = tier;
    }
    return out;
  }

  function cleanResults(raw) {
    var out = [];
    var i;
    var row;
    if (!Array.isArray(raw)) return out;
    for (i = 0; i < raw.length && out.length < 40; i++) {
      row = raw[i];
      if (!row || typeof row !== "object") continue;
      if (!cleanIdKey(row.id)) continue;
      out.push({
        id: String(row.id),
        title: String(row.title || row.id).slice(0, 80),
        day: /^\d{4}-\d{2}-\d{2}$/.test(String(row.day || "")) ? String(row.day) : todayStamp(),
        score: Math.max(0, Math.min(100, Math.floor(Number(row.score) || 0))),
        tier: VALID_TIERS[String(row.tier || "").toLowerCase()]
          ? String(row.tier).toLowerCase()
          : "bronze"
      });
    }
    return out;
  }

  function read(prog) {
    var j = (prog && prog.journey) || {};
    return {
      xp: clampXp(j.xp),
      streak: clampStreak(j.streak),
      lastDay: /^\d{4}-\d{2}-\d{2}$/.test(String(j.lastDay || "")) ? String(j.lastDay) : "",
      tiers: cleanTiers(j.tiers),
      introSeen: !!j.introSeen,
      onboarded: !!j.onboarded,
      dailyGoal: Math.max(3, Math.min(30, Math.floor(Number(j.dailyGoal) || 5))),
      skill: j.skill === "played" || j.skill === "new" ? j.skill : "",
      results: cleanResults(j.results)
    };
  }

  function writeInto(prog, journey) {
    prog.journey = {
      xp: clampXp(journey.xp),
      streak: clampStreak(journey.streak),
      lastDay: journey.lastDay || "",
      tiers: cleanTiers(journey.tiers),
      introSeen: !!journey.introSeen,
      onboarded: !!journey.onboarded,
      dailyGoal: Math.max(3, Math.min(30, Math.floor(Number(journey.dailyGoal) || 5))),
      skill: journey.skill === "played" || journey.skill === "new" ? journey.skill : "",
      results: cleanResults(journey.results)
    };
    return prog;
  }

  function stationMeta(id) {
    if (id === "aboard") {
      return {
        id: "aboard",
        sign: "All Aboard",
        topic: "Welcome",
        year: "Start",
        stamp: "Ticket",
        min: "baby",
        synthetic: true
      };
    }
    var list = global.HS_HISTORY_STATIONS || [];
    var i;
    for (i = 0; i < list.length; i++) {
      if (list[i].id === id) return list[i];
    }
    return null;
  }

  function bandAllows(station, band) {
    if (!station) return false;
    if (station.synthetic) return true;
    if (!global.hsBandAtLeast) return true;
    return global.hsBandAtLeast(band, station.min || "baby");
  }

  function unitsForBand(band) {
    return UNITS.map(function (unit) {
      var stations = unit.stations.filter(function (id) {
        return bandAllows(stationMeta(id), band);
      });
      return {
        id: unit.id,
        title: unit.title,
        blurb: unit.blurb,
        landmark: unit.landmark,
        stations: stations
      };
    }).filter(function (unit) {
      return unit.stations.length > 0;
    });
  }

  function itemsForUnit(unitId, band) {
    var units = unitsForBand(band);
    var i;
    var unit;
    for (i = 0; i < units.length; i++) {
      if (units[i].id === unitId) {
        unit = units[i];
        break;
      }
    }
    if (!unit) return [];
    return unit.stations.map(function (id) {
      var meta = stationMeta(id) || { id: id, sign: id, topic: id, year: "" };
      return {
        id: id,
        title: meta.sign || id,
        topic: meta.topic || "",
        year: meta.year || "",
        unitFinale: id === unit.stations[unit.stations.length - 1] ? unit.id : null,
        synthetic: !!meta.synthetic
      };
    });
  }

  function isDone(journey, id) {
    var tier = (journey.tiers && journey.tiers[id]) || "";
    return !!VALID_TIERS[tier];
  }

  function unitTally(journey, unitId, band) {
    var items = itemsForUnit(unitId, band);
    var done = 0;
    var i;
    for (i = 0; i < items.length; i++) {
      if (isDone(journey, items[i].id)) done += 1;
    }
    return { total: items.length, done: done, tried: done };
  }

  function unitComplete(journey, unitId, band) {
    var tally = unitTally(journey, unitId, band);
    return tally.total > 0 && tally.done >= tally.total;
  }

  function unitUnlocked(journey, unitId, band) {
    var units = unitsForBand(band);
    var i;
    var prev;
    if (unitId === 0) return true;
    for (i = 0; i < units.length; i++) {
      if (units[i].id === unitId) {
        if (i === 0) return true;
        prev = units[i - 1];
        return unitComplete(journey, prev.id, band);
      }
    }
    return false;
  }

  function isJourneyLocked(item, band, journey) {
    var units = unitsForBand(band);
    var u;
    var items;
    var i;
    var foundUnit = null;
    for (u = 0; u < units.length; u++) {
      items = itemsForUnit(units[u].id, band);
      for (i = 0; i < items.length; i++) {
        if (items[i].id === item.id) {
          foundUnit = units[u];
          break;
        }
      }
      if (foundUnit) break;
    }
    if (!foundUnit) return true;
    return !unitUnlocked(journey, foundUnit.id, band);
  }

  function pathProgress(journey, band) {
    var units = unitsForBand(band);
    var total = 0;
    var done = 0;
    var u;
    var tally;
    for (u = 0; u < units.length; u++) {
      tally = unitTally(journey, units[u].id, band);
      total += tally.total;
      done += tally.done;
    }
    var pct = total ? Math.round((done / total) * 100) : 0;
    var endowed = !!(journey.tiers && journey.tiers.aboard) && done <= 1;
    return { done: done, total: total, pct: pct, endowed: endowed };
  }

  function nextRecommended(journey, band) {
    var units = unitsForBand(band);
    var u;
    var items;
    var i;
    var ex;
    for (u = 0; u < units.length; u++) {
      if (!unitUnlocked(journey, units[u].id, band)) continue;
      items = itemsForUnit(units[u].id, band);
      for (i = 0; i < items.length; i++) {
        ex = items[i];
        if (!isDone(journey, ex.id)) {
          return {
            reason: units[u].id === 0 ? "Start here" : "Next stop",
            unit: units[u],
            exercise: ex,
            intro: ex.id === "aboard"
          };
        }
      }
    }
    return null;
  }

  function gateHint(unitId) {
    return "Stamp the stops in the unit before this to open the trail ahead.";
  }

  function bumpStreak(journey) {
    var today = todayStamp();
    if (journey.lastDay === today) return journey;
    var y = new Date();
    y.setDate(y.getDate() - 1);
    var yesterday = y.getFullYear() + "-" + pad2(y.getMonth() + 1) + "-" + pad2(y.getDate());
    if (journey.lastDay === yesterday) journey.streak = clampStreak((journey.streak || 0) + 1);
    else journey.streak = 1;
    journey.lastDay = today;
    return journey;
  }

  function markComplete(prog, stationId, opts) {
    opts = opts || {};
    var journey = read(prog);
    var prev = (journey.tiers && journey.tiers[stationId]) || "";
    var tier = opts.tier || "silver";
    if (!VALID_TIERS[tier]) tier = "silver";
    var rank = { "": 0, bronze: 1, silver: 2, gold: 3 };
    if ((rank[tier] || 0) > (rank[prev] || 0)) {
      journey.tiers[stationId] = tier;
      if (!prev) journey.xp = clampXp(journey.xp + (TIER_XP[tier] || 10));
      else journey.xp = clampXp(journey.xp + Math.max(0, (TIER_XP[tier] || 0) - (TIER_XP[prev] || 0)));
    }
    bumpStreak(journey);
    if (opts.title) {
      journey.results = [{
        id: stationId,
        title: opts.title,
        day: todayStamp(),
        score: opts.score != null ? opts.score : 100,
        tier: journey.tiers[stationId] || tier
      }].concat(journey.results || []).slice(0, 40);
    }
    writeInto(prog, journey);
    return {
      journey: journey,
      unitFinished: null,
      newly: !prev
    };
  }

  function markAboard(prog) {
    return markComplete(prog, "aboard", { tier: "silver", title: "All Aboard", score: 100 });
  }

  function syncFromStamps(prog) {
    var journey = read(prog);
    var stamps = (prog && prog.stamps) || {};
    var key;
    var changed = false;
    for (key in stamps) {
      if (!Object.prototype.hasOwnProperty.call(stamps, key)) continue;
      if (!stamps[key]) continue;
      if (!cleanIdKey(key)) continue;
      if (!journey.tiers[key]) {
        journey.tiers[key] = "silver";
        journey.xp = clampXp(journey.xp + TIER_XP.silver);
        changed = true;
      }
    }
    if (changed) writeInto(prog, journey);
    return journey;
  }

  function statsLine(journey) {
    return (journey.streak || 0) + " day streak · " + (journey.xp || 0) + " XP";
  }

  function testOutUnit(prog, unitId, band) {
    var journey = read(prog);
    var items = itemsForUnit(unitId, band);
    var i;
    for (i = 0; i < items.length; i++) {
      if (!journey.tiers[items[i].id]) {
        journey.tiers[items[i].id] = "bronze";
        journey.xp = clampXp(journey.xp + TIER_XP.bronze);
      }
    }
    bumpStreak(journey);
    writeInto(prog, journey);
    return journey;
  }

  global.HSHistoryJourney = {
    UNITS: UNITS,
    PASS_RANK: PASS_RANK,
    empty: empty,
    read: read,
    writeInto: writeInto,
    unitsForBand: unitsForBand,
    itemsForUnit: itemsForUnit,
    unitTally: unitTally,
    unitUnlocked: unitUnlocked,
    unitComplete: unitComplete,
    isJourneyLocked: isJourneyLocked,
    pathProgress: pathProgress,
    nextRecommended: nextRecommended,
    gateHint: gateHint,
    markComplete: markComplete,
    markAboard: markAboard,
    syncFromStamps: syncFromStamps,
    statsLine: statsLine,
    testOutUnit: testOutUnit,
    stationMeta: stationMeta,
    todayStamp: todayStamp
  };
})(window);
