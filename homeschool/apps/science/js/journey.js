(function (global) {
  "use strict";

  /* guest: optional ScienceMascot guest id under assets/mascot/guests/ (Otter if missing). */
  var UNITS = [
    { id: 0, title: "Trail start", blurb: "Meet Otter · first steps on the path", landmark: "sign", guest: "" },
    { id: 1, title: "Habitats", blurb: "Walk a place · stamp a find", landmark: "flag", guest: "cuttlefish" },
    { id: 2, title: "Tin and lens", blurb: "Collect plates · look closer", landmark: "sign", guest: "cuttlefish" },
    { id: 3, title: "Lab tent", blurb: "Safe home experiments", landmark: "flag", guest: "bombardier-beetle" },
    { id: 4, title: "Body station", blurb: "Senses and inner workings", landmark: "sign", guest: "electric-eel" },
    { id: 5, title: "Machines", blurb: "Levers, ramps, and wheels", landmark: "flag", guest: "pistol-shrimp" },
    { id: 6, title: "Weather hill", blurb: "Sky notes and the water cycle", landmark: "sign", guest: "firefly" },
    { id: 7, title: "Sort table", blurb: "Kinds, parts, and pairs", landmark: "flag", guest: "" },
    { id: 8, title: "Lookout", blurb: "Creation notes and topic trails", landmark: "sign", guest: "" },
    { id: 9, title: "Journal", blurb: "Write what you saw", landmark: "flag", guest: "" }
  ];

  var XP_NODE = 15;
  var PASS_RANK = 1;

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
    if (raw === "new" || raw === "walked") return raw;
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
    return global.HSScienceData || {};
  }

  function inBand(item, band) {
    var D = data();
    if (D.inBand) return D.inBand(item, band);
    return !item.bands || item.bands.indexOf(band) !== -1;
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

  /* Map topic trails to guest creatures when the subject matches. */
  function topicGuest(topic) {
    var m;
    var id;
    if (!topic) return "";
    if (topic.guest) return String(topic.guest);
    id = String(topic.id || "");
    m = topic.marker;
    /* chemistry / reactions → bombardier-beetle */
    if (id === "matter" || id === "acid-base" || id.indexOf("element") === 0 || id === "atomic-number" || id === "atom-parts") {
      return "bombardier-beetle";
    }
    if (typeof m === "number" && m >= 13 && m <= 19) return "bombardier-beetle";
    /* light / energy → firefly */
    if (id === "heavens") return "firefly";
    /* biology / camouflage / oceans → cuttlefish */
    if (id === "selection" || id === "design" || id === "evolution-relies") return "cuttlefish";
    return "";
  }

  function guestForUnit(unitId) {
    var meta = unitMeta(unitId);
    return (meta && meta.guest) || "";
  }

  function guestForItem(item) {
    var unitGuest;
    if (!item) return "";
    if (item.guest) return item.guest;
    unitGuest = guestForUnit(item.unit);
    return unitGuest || "";
  }

  function itemsForUnit(unit, band) {
    var D = data();
    var items = [];
    var list;
    var i;
    if (band === "baby") return items;
    if (unit === 0) {
      items.push(node("trail-start", "Trail start", 0, { act: "nav", id: "habitats" }));
      return items;
    }
    if (unit === 1) {
      list = (D.habitats || []).filter(function (h) { return inBand(h, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("hab-" + list[i].id, list[i].name, 1, { act: "habitat", id: list[i].id }));
      }
      return items;
    }
    if (unit === 2) {
      items.push(node("tin", "Specimen tin", 2, { act: "nav", id: "tin" }));
      items.push(node("lens", "Hand lens", 2, { act: "nav", id: "magnify" }));
      return items;
    }
    if (unit === 3) {
      list = (D.experiments || []).filter(function (e) { return inBand(e, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("lab-" + list[i].id, list[i].title, 3, { act: "exp", id: list[i].id }));
      }
      return items;
    }
    if (unit === 4) {
      list = (D.senses || []).filter(function (s) { return inBand(s, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("sense-" + list[i].id, list[i].name, 4, { act: "speak-now", id: list[i].id }));
      }
      list = (D.topics || []).filter(function (t) { return inBand(t, band) && t.marker <= 12; });
      for (i = 0; i < list.length; i++) {
        items.push(node("trail-" + list[i].id, list[i].title, 4, { act: "trail", id: list[i].id }, topicGuest(list[i]) || "electric-eel"));
      }
      return items;
    }
    if (unit === 5) {
      list = (D.machines || []).filter(function (m) { return inBand(m, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("mach-" + list[i].id, list[i].name, 5, { act: "machine", id: list[i].id }));
      }
      return items;
    }
    if (unit === 6) {
      list = (D.weather || []).filter(function (w) { return inBand(w, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("wx-" + list[i].id, list[i].name, 6, { act: "weather", id: list[i].id }));
      }
      return items;
    }
    if (unit === 7) {
      list = (D.sorts || []).filter(function (s) { return inBand(s, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("sort-" + list[i].id, list[i].title, 7, { act: "sort", id: list[i].id }));
      }
      list = (D.matches || []).filter(function (m) { return inBand(m, band); });
      for (i = 0; i < list.length; i++) {
        items.push(node("match-" + list[i].id, list[i].title, 7, { act: "match", id: list[i].id }));
      }
      return items;
    }
    if (unit === 8) {
      var lookout = (D.posts || []).filter(function (p) { return p.id === "creation"; })[0];
      if (lookout && inBand(lookout, band)) {
        items.push(node("lookout", "Lookout", 8, { act: "nav", id: "creation" }));
      }
      list = (D.topics || []).filter(function (t) { return inBand(t, band); });
      for (i = 0; i < list.length; i++) {
        if (list[i].marker != null && list[i].marker <= 12) continue;
        items.push(node("trail-" + list[i].id, list[i].title, 8, { act: "trail", id: list[i].id }, topicGuest(list[i])));
      }
      return items;
    }
    if (unit === 9) {
      items.push(node("journal", "Field journal", 9, { act: "nav", id: "journal" }));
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

  function nodeForOpen(act, id, band) {
    var units = unitsForBand(band);
    var u;
    var items;
    var i;
    var open;
    for (u = 0; u < units.length; u++) {
      items = itemsForUnit(units[u].id, band);
      for (i = 0; i < items.length; i++) {
        open = items[i].open || {};
        if (open.act === act && String(open.id) === String(id)) return items[i];
      }
    }
    if (act === "nav" && id === "habitats") return findNode("trail-start", band);
    if (act === "nav" && id === "tin") return findNode("tin", band);
    if (act === "nav" && (id === "magnify" || id === "lens")) return findNode("lens", band);
    if (act === "nav" && id === "creation") return findNode("lookout", band);
    if (act === "nav" && id === "journal") return findNode("journal", band);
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
        return { unit: UNITS[0], item: items[0], reason: "Welcome · Trail start", intro: true };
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
    if (items[0]) return { unit: UNITS[0], item: items[0], reason: "Replay the path" };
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
        ? "Trail ready · first stamp starts the streak"
        : "Welcome · Otter is ready for a first walk";
    }
    return "XP " + xp + " · Day streak " + streak;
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

  global.ScienceJourney = {
    UNITS: UNITS,
    XP_NODE: XP_NODE,
    PASS_RANK: PASS_RANK,
    empty: empty,
    read: read,
    writeInto: writeInto,
    sanitizeProg: sanitizeProg,
    unitMeta: unitMeta,
    topicGuest: topicGuest,
    guestForUnit: guestForUnit,
    guestForItem: guestForItem,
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
    nodeForOpen: nodeForOpen,
    markDone: markDone,
    gateHint: gateHint,
    statsLine: statsLine,
    todayStamp: todayStamp,
    testOutChallenge: testOutChallenge,
    firstOpenInUnit: firstOpenInUnit
  };
})(window);
