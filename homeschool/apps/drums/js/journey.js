(function (global) {
  "use strict";

  /* guest: optional DrumMascot id under assets/mascot/guests/ (Woodpecker if missing).
     pose: distinct Woodpecker journey pose per unit (assets/mascot/<pose>.png). */
  var UNITS = [
    { id: 0, title: "How to play", blurb: "Start here · pads, hands, soft to loud", finaleId: null, guest: "", pose: "woodpecker-listening" },
    { id: 1, title: "Grip and strokes", blurb: "Basic playing · grip, then four stroke types", finaleId: "bucks", guest: "palm-cockatoo", pose: "woodpecker-stick-trick" },
    { id: 2, title: "Single strokes", blurb: "Builds on grip · even hands, then speed", finaleId: "backbeat-door", guest: "kangaroo-rat", pose: "woodpecker-quiet-tap" },
    { id: 3, title: "Doubles and buzz", blurb: "Builds on singles · open doubles, then press", finaleId: "ghost-hall", guest: "palm-cockatoo", pose: "woodpecker-brushes" },
    { id: 4, title: "Flams", blurb: "Builds on doubles · grace tap, then main stroke", finaleId: "four-bar-house", guest: "palm-cockatoo", pose: "woodpecker-rimshot" },
    { id: 5, title: "Drags", blurb: "Builds on flams · ruffs and drags", finaleId: "soft-then-loud", guest: "palm-cockatoo", pose: "woodpecker-rudiment" },
    { id: 6, title: "Paradiddles", blurb: "Builds on drags · single through inverted", finaleId: "stop-and-punch", guest: "palm-cockatoo", pose: "woodpecker-practice-pad" },
    { id: 7, title: "Measured rolls", blurb: "Builds on diddles · five through seventeen", finaleId: "two-then-four", guest: "kangaroo-rat", pose: "woodpecker-metronome" },
    { id: 8, title: "Compound and mastery", blurb: "Capstone · flams on diddles, accent grids", finaleId: null, guest: "kangaroo-rat", pose: "woodpecker-cymbal-crash" }
  ];

  var TIER_XP = { bronze: 10, silver: 25, gold: 50 };
  var TIER_RANK = { "": 0, bronze: 1, silver: 2, gold: 3 };
  var PASS_RANK = 1; /* Bronze / 1★ (≥75%) counts toward unit unlock */
  var REVIEW_GAPS = [1, 3, 7];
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
      bestBpm: {},
      dynBest: {},
      playedAt: {},
      rewards: {},
      reviewDone: "",
      introSeen: false,
      placed: 0,
      exampleHeard: {},
      passNeed: {},
      passCount: {},
      reviewCount: {},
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

  function cleanCountMap(raw, max) {
    var out = {};
    var key;
    var n;
    if (!raw || typeof raw !== "object") return out;
    for (key in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
      if (!cleanIdKey(key)) continue;
      n = Number(raw[key]);
      if (!isFinite(n) || n < 0) continue;
      out[key] = Math.min(max, Math.floor(n));
    }
    return out;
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

  function cleanTiers(raw) {
    var out = {};
    var key;
    var tier;
    if (!raw || typeof raw !== "object") return out;
    for (key in raw) {
      if (!Object.prototype.hasOwnProperty.call(raw, key)) continue;
      tier = String(raw[key] || "").toLowerCase();
      if (VALID_TIERS[tier]) out[key] = tier;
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
      val = String(raw[key] || "");
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) out[key] = val;
    }
    return out;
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
      tiers: cleanTiers(j.tiers),
      bestBpm: copyMap(j.bestBpm),
      dynBest: copyMap(j.dynBest),
      playedAt: cleanDateMap(j.playedAt),
      rewards: copyMap(j.rewards),
      reviewDone: /^\d{4}-\d{2}-\d{2}$/.test(String(j.reviewDone || "")) ? String(j.reviewDone) : "",
      introSeen: !!j.introSeen,
      placed: clampPlaced(j.placed),
      exampleHeard: cleanFlagMap(j.exampleHeard),
      passNeed: cleanCountMap(j.passNeed, 2),
      passCount: cleanCountMap(j.passCount, 2),
      reviewCount: cleanCountMap(j.reviewCount, 8),
      onboarded: !!j.onboarded,
      dailyGoal: clampGoal(j.dailyGoal),
      skill: cleanSkill(j.skill)
    };
  }

  function writeInto(prog, journey) {
    prog.journey = {
      xp: clampXp(journey.xp),
      streak: clampStreak(journey.streak),
      lastDay: journey.lastDay || "",
      tiers: cleanTiers(journey.tiers),
      bestBpm: copyMap(journey.bestBpm),
      dynBest: copyMap(journey.dynBest),
      playedAt: cleanDateMap(journey.playedAt),
      rewards: copyMap(journey.rewards),
      reviewDone: journey.reviewDone || "",
      introSeen: !!journey.introSeen,
      placed: clampPlaced(journey.placed),
      exampleHeard: cleanFlagMap(journey.exampleHeard),
      passNeed: cleanCountMap(journey.passNeed, 2),
      passCount: cleanCountMap(journey.passCount, 2),
      reviewCount: cleanCountMap(journey.reviewCount, 8),
      onboarded: !!journey.onboarded,
      dailyGoal: clampGoal(journey.dailyGoal),
      skill: cleanSkill(journey.skill)
    };
    return prog;
  }

  function markExampleHeard(prog, exercise) {
    if (!prog || !exercise || exercise.id === "import") return null;
    var journey = read(prog);
    var id = exercise.id;
    if (TIER_RANK[journey.tiers[id] || ""] >= PASS_RANK) {
      writeInto(prog, journey);
      return passStatus(journey, id);
    }
    journey.exampleHeard = journey.exampleHeard || {};
    journey.passNeed = journey.passNeed || {};
    journey.passCount = journey.passCount || {};
    journey.exampleHeard[id] = true;
    journey.passNeed[id] = 2;
    if (journey.passCount[id] == null) journey.passCount[id] = 0;
    writeInto(prog, journey);
    return passStatus(journey, id);
  }

  function passStatus(journey, id) {
    if (!journey || !id) return null;
    if (TIER_RANK[(journey.tiers && journey.tiers[id]) || ""] >= PASS_RANK) return null;
    var need = Number(journey.passNeed && journey.passNeed[id]) || 0;
    if (need < 2) return null;
    var have = Number(journey.passCount && journey.passCount[id]) || 0;
    return {
      id: id,
      need: 2,
      have: have,
      heard: !!(journey.exampleHeard && journey.exampleHeard[id]),
      label: have <= 0
        ? "Heard example · 2 passes needed"
        : (have + " of 2 done — one more to lock it in")
    };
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

  function tierFor(summary, exercise, bpm) {
    if (!summary || !summary.need || summary.landed <= 0) return "";
    var stars = summary.stars;
    if (stars == null) {
      var score = summary.composite != null
        ? summary.composite
        : Math.round((summary.hitRate || 0) * 100);
      stars = global.DrumScore && global.DrumScore.starRating
        ? global.DrumScore.starRating(score)
        : (score >= 92 ? 3 : score >= 85 ? 2 : score >= 75 ? 1 : 0);
    }
    if (global.DrumScore && global.DrumScore.tierFromStars) {
      return global.DrumScore.tierFromStars(stars);
    }
    if (stars >= 3) return "gold";
    if (stars >= 2) return "silver";
    if (stars >= 1) return "bronze";
    return "";
  }

  function goldBpm(exercise) {
    return Number(exercise && (exercise.bpmTarget || exercise.bpm)) || 60;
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
    var core = [];
    var finales = [];
    list.forEach(function (ex) {
      if (ex.optional || ex.track === "time" || ex.track === "demo") return;
      if (ex.unitFinale === unit) finales.push(ex);
      else if (ex.unit === unit) core.push(ex);
    });
    return core.concat(finales);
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

  function warmUpItems(band) {
    var list = global.DrumCatalog ? global.DrumCatalog.forBand(band) : [];
    return list.filter(function (ex) {
      return (ex.unit == null || ex.unit === "") && !ex.kind && !ex.track;
    });
  }

  function trackItems(band, track) {
    var list = global.DrumCatalog ? global.DrumCatalog.forBand(band) : [];
    return list.filter(function (ex) {
      return ex.track === track;
    });
  }

  function pathMeta(exercise, band) {
    if (!exercise) return null;
    if (exercise.unitFinale != null && exercise.unitFinale !== "") {
      var fu = Number(exercise.unitFinale);
      var fItems = itemsForUnit(fu, band);
      var fi = fItems.findIndex(function (ex) { return ex.id === exercise.id; });
      var fMeta = unitMeta(fu);
      return {
        kind: "finale",
        unit: fu,
        index: fi < 0 ? 0 : fi,
        total: fItems.length,
        title: fMeta ? fMeta.title : "Unit " + fu,
        label: "Unit " + fu + " finale · " + (exercise.title || "Groove")
      };
    }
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
    if (exercise.track === "time") {
      var time = trackItems(band, "time");
      var ti = time.findIndex(function (ex) { return ex.id === exercise.id; });
      return {
        kind: "time",
        unit: null,
        index: ti < 0 ? 0 : ti,
        total: time.length,
        title: "Table of Time",
        label: "Table of Time · " + (ti < 0 ? 1 : ti + 1) + " of " + time.length
      };
    }
    if (exercise.optional || exercise.track === "demo") {
      return {
        kind: "side",
        unit: null,
        index: 0,
        total: 1,
        title: "Side lesson",
        label: "Side lesson"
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

  function lessonUnit(exercise) {
    if (!exercise) return null;
    if (exercise.unitFinale != null && exercise.unitFinale !== "") return Number(exercise.unitFinale);
    if (exercise.unit != null && exercise.unit !== "") return Number(exercise.unit);
    return null;
  }

  function nextInUnit(exercise, band, journey) {
    var unit = lessonUnit(exercise);
    if (unit == null) return null;
    var items = itemsForUnit(unit, band);
    var i = items.findIndex(function (ex) { return ex.id === exercise.id; });
    if (i < 0) return null;
    if (i + 1 < items.length) return items[i + 1];
    var nextUnit = unit + 1;
    while (nextUnit < UNITS.length && !unitHasContent(nextUnit, band)) nextUnit += 1;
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
      if (TIER_RANK[tier] < PASS_RANK) return items[i];
    }
    for (i = 0; i < items.length; i++) {
      tier = (journey.tiers && journey.tiers[items[i].id]) || "";
      if (tier !== "gold") return items[i];
    }
    return items[0] || null;
  }

  function daysBetween(a, b) {
    if (!a || !b) return 9999;
    var prev = new Date(a + "T12:00:00");
    var now = new Date(b + "T12:00:00");
    return Math.round((now - prev) / 86400000);
  }

  function reviewGapFor(journey, id) {
    var n = Number(journey.reviewCount && journey.reviewCount[id]) || 0;
    return REVIEW_GAPS[Math.min(n, REVIEW_GAPS.length - 1)];
  }

  function grooveCheck(journey, band) {
    var today = todayStamp();
    if (journey.reviewDone === today) return null;
    var list = global.DrumCatalog ? global.DrumCatalog.forBand(band) : [];
    var scored = list.filter(function (ex) {
      var tier = (journey.tiers && journey.tiers[ex.id]) || "";
      return TIER_RANK[tier] >= 1 && !ex.optional && ex.track !== "demo";
    });
    var due = [];
    scored.forEach(function (ex) {
      var last = (journey.playedAt && journey.playedAt[ex.id]) || "";
      var age = daysBetween(last, today);
      var gap = reviewGapFor(journey, ex.id);
      if (age >= gap) due.push({ exercise: ex, age: age, tier: journey.tiers[ex.id], gap: gap });
    });
    due.sort(function (a, b) { return b.age - a.age; });
    if (due.length < 2) return null;
    var picks = [];
    var seen = {};
    var i;
    var family;
    for (i = 0; i < due.length && picks.length < 3; i++) {
      family = (due[i].exercise.family || due[i].exercise.kind || "x") + ":" + (due[i].exercise.unit || "");
      if (seen[family] && picks.length) continue;
      seen[family] = 1;
      picks.push(due[i].exercise);
    }
    if (picks.length < 2) picks = due.slice(0, 3).map(function (d) { return d.exercise; });
    if (picks.length < 2) return null;
    return { reason: "Groove check", exercises: picks.slice(0, 3) };
  }

  function markReviewDone(journey) {
    journey.reviewDone = todayStamp();
    return journey;
  }

  function applyRun(prog, exercise, summary, bpm, opts) {
    opts = opts || {};
    var before = read(prog);
    var journey = read(prog);
    var reward = {
      tier: "",
      prevTier: "",
      xpGain: 0,
      unlockedUnit: null,
      unlockedReward: null,
      unitFinished: null,
      path: pathMeta(exercise, prog && prog.band),
      payoff: false,
      placedUnlock: false,
      deferred: false,
      passProgress: null
    };
    if (!exercise || exercise.id === "import") {
      writeInto(prog, journey);
      return { journey: journey, reward: reward };
    }
    if (lessonUnit(exercise) === 0) journey.introSeen = true;
    var id = exercise.id;
    var next = tierFor(summary, exercise, bpm);
    var prev = journey.tiers[id] || "";
    reward.tier = next;
    reward.prevTier = prev;
    var needTwo = Number(journey.passNeed && journey.passNeed[id]) >= 2 &&
      TIER_RANK[prev] < PASS_RANK;
    if (next) {
      bumpStreak(journey);
      /* Expanding spaced return: each pass (1★+) replay after the first bumps 1 → 3 → 7. */
      if (TIER_RANK[prev] >= PASS_RANK && TIER_RANK[next] >= PASS_RANK) {
        journey.reviewCount = journey.reviewCount || {};
        journey.reviewCount[id] = Math.min(8, (Number(journey.reviewCount[id]) || 0) + 1);
      }
      journey.playedAt[id] = todayStamp();
      reward.payoff = true;
    }
    if (needTwo && TIER_RANK[next] >= PASS_RANK) {
      journey.passCount = journey.passCount || {};
      journey.passCount[id] = (Number(journey.passCount[id]) || 0) + 1;
      reward.passProgress = {
        need: 2,
        have: journey.passCount[id],
        label: journey.passCount[id] < 2
          ? (journey.passCount[id] + " of 2 done — one more to lock it in")
          : "2 of 2 locked in"
      };
      if (journey.passCount[id] < 2) {
        reward.deferred = true;
        /* Show the earned tier on Results, but hold progression until pass 2. */
      } else {
        if (TIER_RANK[next] > TIER_RANK[prev]) {
          reward.xpGain = (TIER_XP[next] || 0) - (TIER_XP[prev] || 0);
          journey.xp += reward.xpGain;
          journey.tiers[id] = next;
        } else if (!prev && next) {
          reward.xpGain = TIER_XP[next] || 0;
          journey.xp += reward.xpGain;
          journey.tiers[id] = next;
        }
        delete journey.passNeed[id];
        delete journey.passCount[id];
      }
    } else if (TIER_RANK[next] > TIER_RANK[prev]) {
      reward.xpGain = (TIER_XP[next] || 0) - (TIER_XP[prev] || 0);
      journey.xp += reward.xpGain;
      journey.tiers[id] = next;
    } else if (!prev && next) {
      reward.xpGain = TIER_XP[next] || 0;
      journey.xp += reward.xpGain;
      journey.tiers[id] = next;
    }
    var playedBpm = Number(bpm) || 0;
    journey.bestBpm[id] = Math.max(Number(journey.bestBpm[id]) || 0, playedBpm);
    if (summary && summary.dynNeed) {
      journey.dynBest[id] = Math.max(Number(journey.dynBest[id]) || 0, summary.dynHit);
    }
    var testOut = opts.testOutUnit != null ? Number(opts.testOutUnit) : null;
    if (testOut != null && isFinite(testOut) && testOut >= 1 && TIER_RANK[next] >= PASS_RANK) {
      var beforePlaced = clampPlaced(before.placed);
      journey.placed = Math.max(clampPlaced(journey.placed), testOut);
      reward.placedUnlock = journey.placed > beforePlaced;
      if (reward.placedUnlock) {
        reward.unlockedUnit = unitMeta(testOut);
        journey.rewards = journey.rewards || {};
        journey.rewards["place-" + testOut] = "groove";
        reward.unlockedReward = "Rock groove";
      }
    }
    var u = lessonUnit(exercise);
    var band = prog && prog.band;
    if (u != null && TIER_RANK[next] >= PASS_RANK) {
      var wasDone = unitComplete(before, u, band);
      var nowDone = unitComplete(journey, u, band);
      if (!wasDone && nowDone) reward.unitFinished = unitMeta(u);
    }
    if (u != null && !reward.placedUnlock) {
      var nextU = u + 1;
      while (nextU < UNITS.length && !unitHasContent(nextU, band)) nextU += 1;
      if (nextU < UNITS.length) {
        var wasLocked = !unitUnlocked(before, nextU, band);
        var nowOpen = unitUnlocked(journey, nextU, band);
        if (wasLocked && nowOpen) {
          reward.unlockedUnit = unitMeta(nextU);
          journey.rewards = journey.rewards || {};
          journey.rewards["unit-" + nextU] = "groove";
          reward.unlockedReward = "Rock groove";
        }
      }
    }
    writeInto(prog, journey);
    return { journey: journey, reward: reward };
  }

  function unitComplete(journey, unit, band) {
    var items = itemsForUnit(unit, band);
    if (!items.length) return false;
    return items.every(function (ex) {
      return TIER_RANK[journey.tiers[ex.id] || ""] >= PASS_RANK;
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

  function testOutChallenge(unit, band) {
    if (unit < 1) return null;
    var items = itemsForUnit(unit, band);
    if (!items.length) return null;
    var i;
    for (i = 0; i < items.length; i++) {
      if (!items[i].unitFinale) return items[i];
    }
    return items[0];
  }

  function gateHint(unit) {
    if (unit <= 0) return "Open";
    var prev = unit - 1;
    return "Earn a pass (1★ / 75%+) on every lesson in Unit " + prev;
  }

  function statsLine(journey) {
    var xp = journey.xp || 0;
    var streak = journey.streak || 0;
    if (!xp && !streak) {
      return journey.introSeen
        ? "Pads ready · first pass (1★) starts the streak"
        : "Welcome · try the pads for a free start";
    }
    return "XP " + xp + " · Day streak " + streak;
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
    /* Endowed Progress: credit one free stamp before the first pass. */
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

  function unitTally(journey, unit, band) {
    var items = itemsForUnit(unit, band);
    var t = { total: items.length, bronze: 0, silver: 0, gold: 0, done: 0, tried: 0 };
    items.forEach(function (ex) {
      var tier = (journey.tiers && journey.tiers[ex.id]) || "";
      if (TIER_RANK[tier] >= PASS_RANK) t.done += 1;
      else if (tier) t.tried += 1;
      if (tier === "bronze") t.bronze += 1;
      if (tier === "silver") t.silver += 1;
      if (tier === "gold") t.gold += 1;
    });
    return t;
  }

  function nextRecommended(journey, band) {
    var units = unitsForBand(band);
    var u;
    var i;
    var items;
    var ex;
    var tier;
    if (!journey.introSeen || !unitComplete(journey, 0, band)) {
      var howtoItems = itemsForUnit(0, band);
      var howtoPick = null;
      var hi;
      for (hi = 0; hi < howtoItems.length; hi++) {
        if (TIER_RANK[(journey.tiers && journey.tiers[howtoItems[hi].id]) || ""] < PASS_RANK) {
          howtoPick = howtoItems[hi];
          break;
        }
      }
      if (!howtoPick) howtoPick = howtoItems[0] || null;
      if (howtoPick) {
        return {
          unit: UNITS[0],
          exercise: howtoPick,
          reason: journey.introSeen ? "How to play" : "Welcome · How to play",
          intro: !journey.introSeen
        };
      }
    }
    var review = grooveCheck(journey, band);
    if (review && review.exercises && review.exercises[0]) {
      var first = review.exercises[0];
      var lu = lessonUnit(first);
      return {
        unit: lu != null ? unitMeta(lu) || UNITS[0] : UNITS[0],
        exercise: first,
        reason: "Groove check",
        review: review
      };
    }
    for (u = 0; u < units.length; u++) {
      if (!unitUnlocked(journey, units[u].id, band)) continue;
      items = itemsForUnit(units[u].id, band);
      for (i = 0; i < items.length; i++) {
        ex = items[i];
        tier = (journey.tiers && journey.tiers[ex.id]) || "";
        if (TIER_RANK[tier] < PASS_RANK) {
          return { unit: units[u], exercise: ex, reason: "Next on the path" };
        }
      }
    }
    for (u = 0; u < units.length; u++) {
      items = itemsForUnit(units[u].id, band);
      for (i = 0; i < items.length; i++) {
        ex = items[i];
        tier = (journey.tiers && journey.tiers[ex.id]) || "";
        if (tier !== "gold") {
          return { unit: units[u], exercise: ex, reason: "Polish this mark" };
        }
      }
    }
    items = itemsForUnit(0, band);
    if (items[0]) {
      return { unit: UNITS[0], exercise: items[0], reason: "Replay the path" };
    }
    return null;
  }

  function isJourneyLocked(exercise, band, journey) {
    var u = lessonUnit(exercise);
    if (u == null) return false;
    return !unitUnlocked(journey, u, band);
  }

  function guestForUnit(unitId) {
    var unit = UNITS.filter(function (u) { return u.id === unitId; })[0];
    return (unit && unit.guest) || "";
  }

  function poseForUnit(unitId) {
    var unit = UNITS.filter(function (u) { return u.id === unitId; })[0];
    return (unit && unit.pose) || "woodpecker-listening";
  }

  function guestForItem(item) {
    var u;
    if (!item) return "";
    if (item.guest) return String(item.guest);
    u = item.unitId != null ? item.unitId : lessonUnit(item);
    return guestForUnit(u);
  }

  global.DrumJourney = {
    UNITS: UNITS,
    TIER_XP: TIER_XP,
    PASS_RANK: PASS_RANK,
    empty: empty,
    read: read,
    writeInto: writeInto,
    sanitizeProg: sanitizeProg,
    applyRun: applyRun,
    markExampleHeard: markExampleHeard,
    passStatus: passStatus,
    tierFor: tierFor,
    goldBpm: goldBpm,
    unitUnlocked: unitUnlocked,
    unitComplete: unitComplete,
    unitHasContent: unitHasContent,
    unitsForBand: unitsForBand,
    itemsForUnit: itemsForUnit,
    warmUpItems: warmUpItems,
    trackItems: trackItems,
    unitTally: unitTally,
    pathProgress: pathProgress,
    nextRecommended: nextRecommended,
    nextInUnit: nextInUnit,
    firstOpenInUnit: firstOpenInUnit,
    pathMeta: pathMeta,
    lessonUnit: lessonUnit,
    gateHint: gateHint,
    statsLine: statsLine,
    todayStamp: todayStamp,
    grooveCheck: grooveCheck,
    markReviewDone: markReviewDone,
    isJourneyLocked: isJourneyLocked,
    testOutChallenge: testOutChallenge,
    guestForUnit: guestForUnit,
    poseForUnit: poseForUnit,
    guestForItem: guestForItem
  };
})(window);
