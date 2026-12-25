(function (global) {
  "use strict";

  /* Map zones — flights grouped into scenic trail units.
   * guest: optional GeoMascot id under assets/mascot/guests/ (Peregrine Falcon if missing). */
  var UNITS = [
    { id: 0, title: "Atlantic coast", blurb: "New England to the Carolinas", tone: 0,
      flights: ["new-england", "mid-north", "mid-south", "gulf-east", "ohio-valley"],
      guest: "sea-turtle" },
    { id: 1, title: "Heartland west", blurb: "Prairies, plains, and Pacific rim", tone: 1,
      flights: ["midwest", "north-plains", "south-central", "far-west", "northwest"],
      guest: "monarch-butterfly" },
    { id: 2, title: "High country", blurb: "Mountains and Great Lakes", tone: 2,
      flights: ["n-appalachians", "s-appalachians", "west-mtns", "nw-mtns", "great-lakes"],
      guest: "" },
    { id: 3, title: "Waters and trails", blurb: "Bays, rivers, historic routes, canals", tone: 3,
      flights: ["bays", "rivers-east", "rivers-west", "trails", "canals"],
      guest: "monarch-butterfly" },
    { id: 4, title: "Landmark summit", blurb: "Regions, deserts, and famous features", tone: 0,
      flights: ["native-regions", "deserts", "features-a", "features-b"],
      guest: "camel" }
  ];

  var LANDMARKS = [
    { at: 0, kind: "compass", label: "Compass" },
    { at: 1, kind: "flag", label: "Trail flag" },
    { at: 2, kind: "peak", label: "Peak" },
    { at: 3, kind: "river", label: "River" },
    { at: 4, kind: "pin", label: "Pin" }
  ];

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }

  function todayStamp() {
    var d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }

  function emptyJourney() {
    return {
      xp: 0,
      streak: 0,
      lastDay: "",
      introSeen: false,
      onboarded: false,
      placed: {},
      dailyGoal: 5
    };
  }

  function readJourney(prog) {
    var j = (prog && prog.journey) || {};
    var out = emptyJourney();
    out.xp = Math.max(0, Math.floor(Number(j.xp) || 0));
    out.streak = Math.max(0, Math.floor(Number(j.streak) || 0));
    out.lastDay = String(j.lastDay || "");
    out.introSeen = !!j.introSeen;
    out.onboarded = !!j.onboarded;
    out.dailyGoal = Number(j.dailyGoal) === 3 || Number(j.dailyGoal) === 10 ? Number(j.dailyGoal) : 5;
    out.placed = {};
    if (j.placed && typeof j.placed === "object") {
      Object.keys(j.placed).forEach(function (k) {
        if (j.placed[k]) out.placed[String(k)] = true;
      });
    }
    return out;
  }

  function writeJourney(prog, journey) {
    prog = prog || {};
    prog.journey = readJourney({ journey: journey });
    return prog;
  }

  function flightById(id) {
    var list = global.HS_FLIGHTS || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }

  function flightsForBand(band) {
    return (global.HS_FLIGHTS || []).filter(function (f) {
      return global.hsBandAtLeast(band, f.min);
    });
  }

  function unitsForBand(band) {
    return UNITS.map(function (u) {
      var flights = u.flights.filter(function (id) {
        var fl = flightById(id);
        return fl && global.hsBandAtLeast(band, fl.min);
      }).map(flightById).filter(Boolean);
      return {
        id: u.id,
        title: u.title,
        blurb: u.blurb,
        tone: u.tone,
        guest: u.guest || "",
        flights: flights
      };
    }).filter(function (u) { return u.flights.length > 0; });
  }

  function isStamped(prog, flightId) {
    return !!(prog && prog.stamps && prog.stamps[flightId]);
  }

  function unitTally(prog, unit, band) {
    var u = typeof unit === "number"
      ? unitsForBand(band).filter(function (x) { return x.id === unit; })[0]
      : unit;
    if (!u) return { done: 0, total: 0 };
    var done = 0;
    u.flights.forEach(function (fl) {
      if (isStamped(prog, fl.id)) done += 1;
    });
    return { done: done, total: u.flights.length };
  }

  function unitComplete(prog, unit, band) {
    var t = unitTally(prog, unit, band);
    return t.total > 0 && t.done >= t.total;
  }

  function unitUnlocked(prog, journey, unitId, band) {
    var units = unitsForBand(band);
    var idx = -1;
    var i;
    for (i = 0; i < units.length; i++) if (units[i].id === unitId) { idx = i; break; }
    if (idx <= 0) return true;
    if (journey && journey.placed && journey.placed[unitId]) return true;
    return unitComplete(prog, units[idx - 1], band);
  }

  function flightUnlocked(prog, journey, flight, band) {
    if (!flight) return false;
    if (!global.hsBandAtLeast(band, flight.min)) return false;
    var units = unitsForBand(band);
    var u;
    var i;
    var j;
    var prev;
    for (i = 0; i < units.length; i++) {
      u = units[i];
      for (j = 0; j < u.flights.length; j++) {
        if (u.flights[j].id !== flight.id) continue;
        if (!unitUnlocked(prog, journey, u.id, band)) return false;
        if (j === 0) return true;
        prev = u.flights[j - 1];
        return isStamped(prog, prev.id);
      }
    }
    return true;
  }

  function pathProgress(prog, band) {
    var flights = flightsForBand(band);
    var total = flights.length;
    var done = 0;
    flights.forEach(function (fl) {
      if (isStamped(prog, fl.id)) done += 1;
    });
    var endowed = done === 0 && total > 0;
    var credited = endowed ? 1 : done;
    var pct = total ? Math.round((credited / total) * 100) : 0;
    return { done: credited, rawDone: done, total: total, pct: pct, endowed: endowed };
  }

  function nextRecommended(prog, journey, band) {
    var units = unitsForBand(band);
    var u;
    var i;
    var j;
    var fl;
    for (i = 0; i < units.length; i++) {
      u = units[i];
      if (!unitUnlocked(prog, journey, u.id, band)) continue;
      for (j = 0; j < u.flights.length; j++) {
        fl = u.flights[j];
        if (!isStamped(prog, fl.id)) return { flight: fl, unit: u };
      }
    }
    return null;
  }

  function unitForFlight(flightId, band) {
    var units = unitsForBand(band);
    var i;
    var j;
    for (i = 0; i < units.length; i++) {
      for (j = 0; j < units[i].flights.length; j++) {
        if (units[i].flights[j].id === flightId) return units[i];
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
    if (journey.lastDay === yesterday) journey.streak = (journey.streak || 0) + 1;
    else journey.streak = 1;
    journey.lastDay = today;
    return journey;
  }

  function onStamp(prog, flightId, band) {
    prog = prog || {};
    var journey = readJourney(prog);
    journey = bumpStreak(journey);
    journey.xp = (journey.xp || 0) + 25;
    journey.introSeen = true;
    journey.onboarded = true;
    writeJourney(prog, journey);
    var unit = unitForFlight(flightId, band);
    var justUnit = unit && unitComplete(prog, unit, band);
    return { prog: prog, journey: journey, unitComplete: justUnit, unit: unit };
  }

  function applyTestOut(prog, unitId) {
    prog = prog || {};
    var journey = readJourney(prog);
    journey.placed[String(unitId)] = true;
    journey.xp = (journey.xp || 0) + 15;
    journey = bumpStreak(journey);
    writeJourney(prog, journey);
    return journey;
  }

  function statsLine(journey) {
    if (!journey) return "Chart ready";
    if (!(journey.xp || journey.streak)) return "First pin awaits";
    return "XP " + (journey.xp || 0) + " · Day streak " + (journey.streak || 0);
  }

  global.GeoJourney = {
    UNITS: UNITS,
    LANDMARKS: LANDMARKS,
    empty: emptyJourney,
    read: readJourney,
    writeInto: writeJourney,
    unitsForBand: unitsForBand,
    flightsForBand: flightsForBand,
    unitTally: unitTally,
    unitComplete: unitComplete,
    unitUnlocked: unitUnlocked,
    flightUnlocked: flightUnlocked,
    pathProgress: pathProgress,
    nextRecommended: nextRecommended,
    unitForFlight: unitForFlight,
    onStamp: onStamp,
    applyTestOut: applyTestOut,
    statsLine: statsLine,
    todayStamp: todayStamp
  };
})(window);
