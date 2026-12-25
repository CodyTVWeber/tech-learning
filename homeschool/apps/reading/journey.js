(function (global) {
  "use strict";

  var XP_PER_BLOOM = 15;
  var XP_PER_BOOK = 20;
  var XP_PER_MINUTE = 2;

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function yesterdayStamp() {
    var d = new Date();
    d.setDate(d.getDate() - 1);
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
      skill: "",
      placed: {},
      history: [],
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
    if (n === 3 || n === 10) return n;
    return 5;
  }

  function cleanSkill(raw) {
    raw = String(raw || "");
    if (raw === "new" || raw === "played") return raw;
    return "";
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

  function cleanHistory(raw) {
    var out = [];
    var i;
    var row;
    if (!Array.isArray(raw)) return out;
    for (i = 0; i < raw.length && out.length < 40; i++) {
      row = raw[i];
      if (!row || typeof row !== "object") continue;
      out.push({
        at: String(row.at || "").slice(0, 40),
        kind: String(row.kind || "plot").slice(0, 24),
        id: cleanIdKey(row.id) || "item",
        title: String(row.title || "").slice(0, 80),
        xp: clampXp(row.xp),
      });
    }
    return out;
  }

  function read(progress) {
    var j = (progress && progress.journey) || {};
    var base = empty();
    base.xp = clampXp(j.xp != null ? j.xp : progress && progress.blooms ? progress.blooms * XP_PER_BLOOM : 0);
    base.streak = clampStreak(j.streak);
    base.lastDay = String(j.lastDay || "").slice(0, 16);
    base.onboarded = !!j.onboarded;
    base.introSeen = !!j.introSeen;
    base.dailyGoal = clampGoal(j.dailyGoal);
    base.skill = cleanSkill(j.skill);
    base.placed = cleanFlagMap(j.placed);
    base.history = cleanHistory(j.history);
    return base;
  }

  function writeInto(progress, journey) {
    progress = progress || {};
    progress.journey = {
      xp: clampXp(journey.xp),
      streak: clampStreak(journey.streak),
      lastDay: String(journey.lastDay || "").slice(0, 16),
      onboarded: !!journey.onboarded,
      introSeen: !!journey.introSeen,
      dailyGoal: clampGoal(journey.dailyGoal),
      skill: cleanSkill(journey.skill),
      placed: cleanFlagMap(journey.placed),
      history: cleanHistory(journey.history),
    };
    return progress;
  }

  function bumpDay(journey) {
    var today = todayStamp();
    var y = yesterdayStamp();
    if (journey.lastDay === today) return journey;
    if (journey.lastDay === y) journey.streak = clampStreak((journey.streak || 0) + 1);
    else journey.streak = 1;
    journey.lastDay = today;
    return journey;
  }

  function pushHistory(journey, entry) {
    var row = {
      at: new Date().toISOString(),
      kind: entry.kind || "plot",
      id: entry.id || "item",
      title: entry.title || "",
      xp: clampXp(entry.xp),
    };
    journey.history = [row].concat(cleanHistory(journey.history)).slice(0, 40);
    return journey;
  }

  function award(journey, xp, entry) {
    journey = bumpDay(journey);
    journey.xp = clampXp((journey.xp || 0) + clampXp(xp));
    if (entry) pushHistory(journey, Object.assign({ xp: xp }, entry));
    return journey;
  }

  function unitGroups(beds) {
    var groups = [];
    var soundish = [];
    var wordish = [];
    var bookish = [];
    var other = [];
    (beds || []).forEach(function (bed) {
      if (!bed || !bed.id) return;
      if (bed.kind === "sounds" || bed.id === "sounds") soundish.push(bed);
      else if (bed.kind === "books" || bed.kind === "timer" || bed.kind === "comprehend") bookish.push(bed);
      else if (
        bed.kind === "words" ||
        bed.kind === "helpers" ||
        bed.kind === "vocab" ||
        bed.id === "helpers" ||
        bed.id === "vocab" ||
        bed.id === "blends" ||
        bed.id === "cvc" ||
        bed.id === "digraphs" ||
        bed.id === "silent-e" ||
        bed.id === "teams" ||
        bed.id === "r-controlled" ||
        bed.id === "multisyllable"
      ) {
        wordish.push(bed);
      } else other.push(bed);
    });
    /* guest: optional ReadingMascot id (Great Horned Owl when empty). */
    if (soundish.length) groups.push({ id: 0, title: "Sound beds", tone: 0, beds: soundish, guest: "" });
    /* Hedgehog on word plots; Raven on books and bench. */
    if (wordish.length) {
      groups.push({ id: groups.length, title: "Word plots", tone: 1, beds: wordish, guest: "hedgehog" });
    }
    if (other.length) groups.push({ id: groups.length, title: "Garden path", tone: 2, beds: other, guest: "" });
    if (bookish.length) {
      groups.push({ id: groups.length, title: "Books and bench", tone: 3, beds: bookish, guest: "raven" });
    }
    if (!groups.length && (beds || []).length) {
      groups.push({ id: 0, title: "Garden path", tone: 0, beds: beds.slice(), guest: "" });
    }
    return groups;
  }

  function pathProgress(progress, beds) {
    var list = beds || [];
    var total = list.length;
    var done = 0;
    var bedsDone = (progress && progress.bedsDone) || {};
    var placed = read(progress).placed;
    list.forEach(function (bed) {
      if (bedsDone[bed.id] || placed[bed.id]) done += 1;
    });
    var endowed = false;
    if (total && done === 0) {
      done = 1;
      endowed = true;
    }
    var pct = total ? Math.round((done / total) * 100) : 0;
    if (pct > 100) pct = 100;
    return { done: done, total: total, pct: pct, endowed: endowed };
  }

  function nextOpenBed(progress, beds) {
    var bedsDone = (progress && progress.bedsDone) || {};
    var placed = read(progress).placed;
    var i;
    var bed;
    var need;
    for (i = 0; i < (beds || []).length; i++) {
      bed = beds[i];
      if (bedsDone[bed.id] || placed[bed.id]) continue;
      need = bed.requires;
      if (need && !bedsDone[need] && !placed[need]) continue;
      return bed;
    }
    return null;
  }

  function nodeState(bed, progress, activeId) {
    var bedsDone = (progress && progress.bedsDone) || {};
    var placed = read(progress).placed;
    var need = bed.requires;
    if (bedsDone[bed.id] || placed[bed.id]) return { state: "completed", done: true };
    if (need && !bedsDone[need] && !placed[need]) return { state: "locked", done: false };
    if (activeId && bed.id === activeId) return { state: "active", done: false };
    return { state: "open", done: false };
  }

  function statsLine(journey) {
    return "Streak " + (journey.streak || 0) + " · XP " + (journey.xp || 0) + " · Goal " + (journey.dailyGoal || 5) + " min";
  }

  global.ReadingJourney = {
    XP_PER_BLOOM: XP_PER_BLOOM,
    XP_PER_BOOK: XP_PER_BOOK,
    XP_PER_MINUTE: XP_PER_MINUTE,
    empty: empty,
    read: read,
    writeInto: writeInto,
    bumpDay: bumpDay,
    award: award,
    pushHistory: pushHistory,
    unitGroups: unitGroups,
    pathProgress: pathProgress,
    nextOpenBed: nextOpenBed,
    nodeState: nodeState,
    statsLine: statsLine,
    todayStamp: todayStamp,
  };
})(window);
