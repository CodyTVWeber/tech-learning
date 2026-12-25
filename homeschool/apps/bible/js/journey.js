(function (global) {
  "use strict";

  var UNITS = [
    { id: 0, title: "First steps", blurb: "Meet the hillside · gather your first sheep", kind: "welcome", tone: 0 },
    { id: 1, title: "Memory pasture", blurb: "Hide the word in your heart", kind: "memory", tone: 1 },
    { id: 2, title: "Story path", blurb: "Walk the tales in order", kind: "stories", tone: 2 },
    { id: 3, title: "Book fold", blurb: "Name the books of the Bible", kind: "books", tone: 3 },
    { id: 4, title: "Heart qualities", blurb: "Fruit of the Spirit and kind paths", kind: "character", tone: 0 }
  ];

  var XP = { memory: 12, stories: 15, books: 18, character: 18, welcome: 8 };
  var PASS_NEED = 1;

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
      placed: 0,
      cleared: {},
      reviewDone: ""
    };
  }

  function cleanIdKey(key) {
    key = String(key || "");
    if (!/^[a-z0-9][a-z0-9._-]{0,63}$/i.test(key)) return "";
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
      onboarded: !!j.onboarded,
      introSeen: !!j.introSeen,
      dailyGoal: [3, 5, 10].indexOf(Number(j.dailyGoal)) >= 0 ? Number(j.dailyGoal) : 5,
      placed: clampPlaced(j.placed),
      cleared: cleanFlagMap(j.cleared),
      reviewDone: /^\d{4}-\d{2}-\d{2}$/.test(String(j.reviewDone || "")) ? String(j.reviewDone) : ""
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
      placed: clampPlaced(journey.placed),
      cleared: cleanFlagMap(journey.cleared),
      reviewDone: journey.reviewDone || ""
    };
    return prog;
  }

  function okFor(item, b) {
    var bands = item.bands || (item.minBand
      ? ["baby", "toddler", "preschool", "early", "primary", "upper"].slice(
        ["baby", "toddler", "preschool", "early", "primary", "upper"].indexOf(item.minBand)
      )
      : ["baby", "toddler", "preschool", "early", "primary", "upper"]);
    return bands.indexOf(b) >= 0;
  }

  function bible() {
    return global.BIBLE || { verses: [], stories: [], books: [], qualities: [] };
  }

  function versesFor(b) {
    return (bible().verses || []).filter(function (v) { return okFor(v, b); });
  }

  function storiesFor(b) {
    return (bible().stories || []).filter(function (s) { return okFor(s, b); })
      .sort(function (a, c) { return a.order - c.order; });
  }

  function booksFor(b) {
    var books = bible().books || [];
    if (b === "baby") return books.filter(function (x) {
      return ["Genesis", "Matthew", "Psalms"].indexOf(x.name) >= 0;
    });
    if (b === "toddler") return books.filter(function (x) {
      return x.n <= 5 || ["Matthew", "Mark", "Luke", "John", "Psalms", "Proverbs"].indexOf(x.name) >= 0;
    });
    if (b === "preschool") return books.filter(function (x) {
      return x.n <= 5 || ["Matthew", "Mark", "Luke", "John", "Acts", "Psalms", "Proverbs"].indexOf(x.name) >= 0;
    });
    if (b === "early") {
      return books.filter(function (x) {
        return (x.testament === "OT" && (x.group === "Law" || x.group === "History")) ||
          x.group === "Gospels" ||
          ["Psalms", "Proverbs", "Acts"].indexOf(x.name) >= 0;
      });
    }
    return books;
  }

  function qualitiesFor(b) {
    return (bible().qualities || []).filter(function (q) { return okFor(q, b); });
  }

  function capList(list, max) {
    if (!list || list.length <= max) return list || [];
    return list.slice(0, max);
  }

  function itemsForUnit(unitId, band) {
    var unit = UNITS.filter(function (u) { return u.id === unitId; })[0];
    if (!unit) return [];
    if (unit.kind === "welcome") {
      return [{ id: "welcome-fold", title: "Meet the fold", kind: "welcome", unitId: 0 }];
    }
    if (unit.kind === "memory") {
      return capList(versesFor(band), band === "baby" ? 4 : (band === "toddler" ? 6 : 8)).map(function (v) {
        return {
          id: "mem-" + v.id,
          title: v.ref,
          kind: "memory",
          contentId: v.id,
          unitId: unit.id,
          img: v.img
        };
      });
    }
    if (unit.kind === "stories") {
      return capList(storiesFor(band), 8).map(function (s) {
        return {
          id: "story-" + s.id,
          title: s.title,
          kind: "stories",
          contentId: s.id,
          unitId: unit.id,
          img: s.img
        };
      });
    }
    if (unit.kind === "books") {
      var books = booksFor(band);
      var nodes = [];
      var i;
      var step = Math.max(1, Math.floor(books.length / 6));
      for (i = 0; i < books.length && nodes.length < 6; i += step) {
        nodes.push({
          id: "book-" + books[i].name.toLowerCase().replace(/\s+/g, "-"),
          title: books[i].name,
          kind: "books",
          contentId: books[i].name,
          unitId: unit.id
        });
      }
      if (books.length >= 4) {
        nodes.push({
          id: "book-quiz",
          title: "What comes next?",
          kind: "bookquiz",
          contentId: "quiz",
          unitId: unit.id,
          unitFinale: true
        });
      }
      return nodes;
    }
    if (unit.kind === "character") {
      return capList(qualitiesFor(band), 8).map(function (q) {
        return {
          id: "qual-" + q.id,
          title: q.name,
          kind: "character",
          contentId: q.id,
          unitId: unit.id
        };
      });
    }
    return [];
  }

  function unitsForBand(band) {
    return UNITS.filter(function (u) {
      return itemsForUnit(u.id, band).length > 0;
    });
  }

  function isCleared(journey, item, prog) {
    if (!item) return false;
    if (journey.cleared && journey.cleared[item.id]) return true;
    if (!prog || !prog.done) return false;
    if (item.kind === "welcome") return !!journey.introSeen;
    if (item.kind === "memory") return !!(prog.done.memory && prog.done.memory[item.contentId]);
    if (item.kind === "stories") return !!(prog.done.stories && prog.done.stories[item.contentId]);
    if (item.kind === "books") return !!(prog.done.books && prog.done.books[item.contentId]);
    if (item.kind === "bookquiz") {
      var books = booksFor((prog && prog._band) || "early");
      var stamped = 0;
      var i;
      for (i = 0; i < books.length; i++) {
        if (prog.done.books && prog.done.books[books[i].name]) stamped += 1;
      }
      return stamped >= Math.min(3, books.length);
    }
    if (item.kind === "character") return !!(prog.done.character && prog.done.character[item.contentId]);
    return false;
  }

  function unitTally(journey, unitId, band, prog) {
    var items = itemsForUnit(unitId, band);
    var done = 0;
    var i;
    for (i = 0; i < items.length; i++) {
      if (isCleared(journey, items[i], prog)) done += 1;
    }
    return { total: items.length, done: done, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
  }

  function unitComplete(journey, unitId, band, prog) {
    var tally = unitTally(journey, unitId, band, prog);
    if (!tally.total) return false;
    return tally.done >= Math.max(PASS_NEED, Math.ceil(tally.total * 0.5));
  }

  function unitUnlocked(journey, unitId, band, prog) {
    if (unitId <= 0) return true;
    if (journey.placed >= unitId) return true;
    var prev = unitId - 1;
    return unitComplete(journey, prev, band, prog);
  }

  function pathProgress(journey, band, prog) {
    var units = unitsForBand(band);
    var total = 0;
    var done = 0;
    var i;
    var tally;
    for (i = 0; i < units.length; i++) {
      tally = unitTally(journey, units[i].id, band, prog);
      total += tally.total;
      done += tally.done;
    }
    return {
      total: total,
      done: done,
      pct: total ? Math.round((done / total) * 100) : 0
    };
  }

  function nextRecommended(journey, band, prog) {
    var units = unitsForBand(band);
    var u;
    var items;
    var i;
    var item;
    for (u = 0; u < units.length; u++) {
      if (!unitUnlocked(journey, units[u].id, band, prog)) continue;
      items = itemsForUnit(units[u].id, band);
      for (i = 0; i < items.length; i++) {
        item = items[i];
        if (!isCleared(journey, item, prog)) {
          return { item: item, unit: units[u] };
        }
      }
    }
    return null;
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

  function markCleared(prog, item) {
    if (!prog || !item) return { xpGain: 0 };
    var journey = read(prog);
    var already = isCleared(journey, item, prog);
    var xpGain = 0;
    if (!already) {
      journey.cleared = journey.cleared || {};
      journey.cleared[item.id] = true;
      xpGain = XP[item.kind] || XP.welcome;
      journey.xp = clampXp((journey.xp || 0) + xpGain);
      bumpStreak(journey);
    }
    writeInto(prog, journey);
    return { xpGain: xpGain, journey: journey, unitFinished: unitComplete(journey, item.unitId, prog._band || "early", prog) ? UNITS[item.unitId] : null };
  }

  function placeOut(prog, unitId) {
    var journey = read(prog);
    journey.placed = Math.max(journey.placed, clampPlaced(unitId));
    writeInto(prog, journey);
    return journey;
  }

  function statsLine(journey) {
    return (journey.streak || 0) + " day streak · " + (journey.xp || 0) + " XP";
  }

  global.BibleJourney = {
    UNITS: UNITS,
    XP: XP,
    empty: empty,
    read: read,
    writeInto: writeInto,
    unitsForBand: unitsForBand,
    itemsForUnit: itemsForUnit,
    unitTally: unitTally,
    unitComplete: unitComplete,
    unitUnlocked: unitUnlocked,
    pathProgress: pathProgress,
    nextRecommended: nextRecommended,
    isCleared: isCleared,
    markCleared: markCleared,
    placeOut: placeOut,
    bumpStreak: bumpStreak,
    statsLine: statsLine,
    todayStamp: todayStamp
  };
})(window);
