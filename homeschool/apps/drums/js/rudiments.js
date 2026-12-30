(function (global) {
  "use strict";

  var H = global.DrumNotes.hit;
  var Rest = global.DrumNotes.rest;
  var F = global.DrumNotes.flam;
  var D = global.DrumNotes.drag;

  var FROM_PRE = ["preschool", "early", "primary", "upper"];
  var FROM_EARLY = ["early", "primary", "upper"];
  var FROM_PRIMARY = ["primary", "upper"];
  var UPPER = ["upper"];

  function sixteenths(pairs) {
    return pairs.map(function (pair) {
      return H(0.25, pair[1] || "mf", pair[0], pair[2] || {});
    });
  }

  function repeat(notes, times) {
    var out = [];
    var i;
    for (i = 0; i < times; i++) out = out.concat(notes);
    return out;
  }

  function other(hand) {
    return hand === "L" ? "R" : "L";
  }

  function measuredRoll(count, lead) {
    var sticks = [];
    var hand = lead || "R";
    var doubles = count - 1;
    var i;
    for (i = 0; i < doubles; i++) {
      sticks.push(hand);
      if (i % 2 === 1) hand = other(hand);
    }
    sticks.push(hand);
    var notes = [];
    for (i = 0; i < sticks.length; i++) {
      var last = i === sticks.length - 1;
      notes.push(H(last ? 1 : 0.25, last ? "f" : "mp", sticks[i], last ? { accent: true } : {}));
    }
    var beat = 0;
    notes.forEach(function (n) { beat += n.beats; });
    var remain = (4 - (beat % 4)) % 4;
    if (remain) notes.push(Rest(remain));
    return notes;
  }

  var paradiddle = sixteenths([
    ["R", "mf"], ["L", "mp"], ["R", "mf"], ["R", "p"],
    ["L", "mf"], ["R", "mp"], ["L", "mf"], ["L", "p"]
  ]);

  var RUDIMENTS = [
    {
      id: "single-stroke",
      kind: "rudiment",
      unit: 2,
      title: "Single Stroke Roll",
      blurb: "Right, left, right, left. Even taps. Plays once unless you turn loop on.",
      audioText: "Right left right left. Keep the taps even.",
      bpm: 72,
      bpmTarget: 96,
      tempoLocked: false,
      tempoMin: 52,
      tempoMax: 120,
      bands: FROM_PRE,
      notes: repeat(sixteenths([
        ["R", "mf"], ["L", "mf"], ["R", "mf"], ["L", "mf"],
        ["R", "f"], ["L", "mf"], ["R", "mf"], ["L", "mf"]
      ]), 4)
    },
    {
      id: "single-stroke-four",
      kind: "rudiment",
      unit: 2,
      title: "Single Stroke Four",
      blurb: "Four singles that land. Right left right left, then the other side.",
      audioText: "Four singles, then land. Switch the lead.",
      bpm: 70,
      bpmTarget: 92,
      tempoLocked: false,
      tempoMin: 52,
      tempoMax: 112,
      bands: FROM_EARLY,
      notes: repeat([
        H(0.25, "mf", "R"), H(0.25, "mf", "L"), H(0.25, "mf", "R"), H(1.25, "f", "L", { accent: true }),
        H(0.25, "mf", "L"), H(0.25, "mf", "R"), H(0.25, "mf", "L"), H(1.25, "f", "R", { accent: true })
      ], 2)
    },
    {
      id: "single-stroke-seven",
      kind: "rudiment",
      unit: 2,
      title: "Single Stroke Seven",
      blurb: "Seven singles that land on the beat.",
      audioText: "Seven singles, then land.",
      bpm: 68,
      bpmTarget: 88,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 104,
      bands: FROM_PRIMARY,
      notes: repeat([
        H(0.25, "mf", "R"), H(0.25, "mf", "L"), H(0.25, "mf", "R"), H(0.25, "mf", "L"),
        H(0.25, "mf", "R"), H(0.25, "mf", "L"), H(0.5, "f", "R", { accent: true }), Rest(2)
      ], 2)
    },
    {
      id: "double-stroke",
      kind: "rudiment",
      unit: 3,
      title: "Long Roll",
      blurb: "Two on the right, two on the left. The open double-stroke roll.",
      audioText: "Two right, two left. Bounce the second tap.",
      bpm: 70,
      bpmTarget: 96,
      tempoLocked: false,
      tempoMin: 52,
      tempoMax: 110,
      bands: FROM_EARLY,
      notes: repeat(sixteenths([
        ["R", "mf"], ["R", "mp"], ["L", "mf"], ["L", "mp"],
        ["R", "f"], ["R", "mp"], ["L", "f"], ["L", "mp"]
      ]), 4)
    },
    {
      id: "buzz-eights",
      kind: "rudiment",
      unit: 3,
      title: "Buzz Eights",
      blurb: "Press the stick into the head. Eight buzzing eights, then the other hand.",
      audioText: "Press and buzz. Eight on the right, eight on the left.",
      bpm: 60,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 96,
      bands: FROM_EARLY,
      notes: repeat([
        H(0.5, "p", "R"), H(0.5, "p", "R"), H(0.5, "mp", "R"), H(0.5, "mp", "R"),
        H(0.5, "p", "L"), H(0.5, "p", "L"), H(0.5, "mp", "L"), H(0.5, "mp", "L")
      ], 2)
    },
    {
      id: "spool-press",
      kind: "rudiment",
      unit: 3,
      title: "S-P-OO-L Press",
      blurb: "Stick, press, open, open, loose. A press-roll drill on each hand.",
      audioText: "Stick, press, open, open, loose.",
      bpm: 56,
      bpmTarget: 72,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 88,
      bands: FROM_PRIMARY,
      notes: repeat([
        H(0.5, "mf", "R"), H(0.5, "p", "R"), H(0.5, "mf", "R"), H(0.5, "f", "R"),
        H(0.5, "mf", "L"), H(0.5, "p", "L"), H(0.5, "mf", "L"), H(0.5, "f", "L")
      ], 2)
    },
    {
      id: "flam",
      kind: "rudiment",
      unit: 4,
      title: "Flam",
      blurb: "A tiny tap just before the main stroke.",
      audioText: "A little tap, then the main tap. Right, then left.",
      bpm: 66,
      bpmTarget: 84,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 96,
      bands: FROM_PRE,
      notes: [
        F(1, "f", "R"), F(1, "mf", "L"), F(1, "f", "R"), F(1, "mf", "L"),
        F(1, "ff", "R"), F(1, "f", "L"), F(1, "mf", "R"), F(1, "f", "L")
      ]
    },
    {
      id: "flam-accent",
      kind: "rudiment",
      unit: 4,
      title: "Flam Accent",
      blurb: "Flam, tap, tap. Then the other side.",
      audioText: "Flam, tap, tap. Switch sides.",
      bpm: 70,
      bpmTarget: 92,
      tempoLocked: false,
      tempoMin: 52,
      tempoMax: 104,
      bands: FROM_PRIMARY,
      notes: repeat([
        F(0.5, "f", "R"), H(0.5, "mp", "L"), H(0.5, "mp", "R"),
        F(0.5, "f", "L"), H(0.5, "mp", "R"), H(0.5, "mp", "L"),
        F(0.5, "ff", "R"), H(0.5, "p", "L")
      ], 2)
    },
    {
      id: "flam-tap",
      kind: "rudiment",
      unit: 4,
      title: "Flam Tap",
      blurb: "Flam, then a tap with the same hand.",
      audioText: "Flam, tap. Same hand on the tap.",
      bpm: 68,
      bpmTarget: 88,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 100,
      bands: FROM_PRIMARY,
      notes: repeat([
        F(0.5, "f", "R"), H(0.5, "mp", "R"),
        F(0.5, "f", "L"), H(0.5, "mp", "L"),
        F(0.5, "ff", "R"), H(0.5, "p", "R"),
        F(0.5, "f", "L"), H(0.5, "p", "L")
      ], 2)
    },
    {
      id: "flamacue",
      kind: "rudiment",
      unit: 4,
      title: "Flamacue",
      blurb: "Flam, tap, tap, flam. The second tap is the accent.",
      audioText: "Flam, tap, accent, flam.",
      bpm: 64,
      bpmTarget: 84,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 96,
      bands: FROM_PRIMARY,
      notes: repeat([
        F(0.5, "mf", "R"), H(0.5, "mp", "L"), H(0.5, "f", "R", { accent: true }), F(0.5, "mf", "L"),
        Rest(2)
      ], 2)
    },
    {
      id: "swiss-army",
      kind: "rudiment",
      unit: 8,
      family: "flam",
      title: "Swiss Army Triplet",
      blurb: "Capstone flam triplet. Flam, tap, tap — then the other side.",
      audioText: "Flam, tap, tap. In threes.",
      bpm: 66,
      bpmTarget: 88,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 100,
      bands: UPPER,
      notes: repeat([
        F(1 / 3, "f", "R"), H(1 / 3, "mp", "R"), H(1 / 3, "mp", "L"),
        F(1 / 3, "f", "L"), H(1 / 3, "mp", "L"), H(1 / 3, "mp", "R"),
        F(1 / 3, "ff", "R"), H(1 / 3, "p", "R"), H(1 / 3, "p", "L"),
        F(1 / 3, "f", "L"), H(1 / 3, "mp", "L"), H(1 / 3, "mp", "R")
      ], 1)
    },
    {
      id: "drag",
      kind: "rudiment",
      unit: 5,
      title: "Drag",
      blurb: "Two soft bounces, then the main stroke.",
      audioText: "Two soft bounces, then the main tap.",
      bpm: 64,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 92,
      bands: FROM_EARLY,
      notes: [
        D(1, "f", "R"), D(1, "mf", "L"), D(1, "f", "R"), D(1, "mf", "L"),
        D(1, "ff", "R"), D(1, "f", "L"), Rest(1), D(1, "mf", "R")
      ]
    },
    {
      id: "single-drag-tap",
      kind: "rudiment",
      unit: 5,
      title: "Single Drag Tap",
      blurb: "Drag, then a tap with the same hand.",
      audioText: "Drag, tap. Same hand on the tap.",
      bpm: 62,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 92,
      bands: FROM_PRIMARY,
      notes: repeat([
        D(0.5, "f", "R"), H(0.5, "mp", "R"),
        D(0.5, "f", "L"), H(0.5, "mp", "L"),
        D(0.5, "ff", "R"), H(0.5, "p", "R"),
        D(0.5, "f", "L"), H(0.5, "p", "L")
      ], 2)
    },
    {
      id: "double-drag-tap",
      kind: "rudiment",
      unit: 5,
      title: "Double Drag Tap",
      blurb: "Two drags, then a tap.",
      audioText: "Drag, drag, tap.",
      bpm: 60,
      bpmTarget: 76,
      tempoLocked: false,
      tempoMin: 46,
      tempoMax: 88,
      bands: FROM_PRIMARY,
      notes: repeat([
        D(0.5, "mf", "R"), D(0.5, "mf", "L"), H(1, "f", "R", { accent: true }),
        D(0.5, "mf", "L"), D(0.5, "mf", "R"), H(1, "f", "L", { accent: true })
      ], 2)
    },
    {
      id: "lesson-25",
      kind: "rudiment",
      unit: 5,
      family: "drag",
      title: "Drag Tap Tap",
      blurb: "Drag, tap, tap. A classic ruff lesson.",
      audioText: "Drag, tap, tap. Switch sides.",
      bpm: 62,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 92,
      bands: UPPER,
      notes: repeat([
        D(0.5, "f", "R"), H(0.5, "mp", "L"), H(1, "mf", "R"),
        D(0.5, "f", "L"), H(0.5, "mp", "R"), H(1, "mf", "L")
      ], 2)
    },
    {
      id: "snare-zones",
      kind: "rudiment",
      track: "demo",
      title: "Snare Zones",
      blurb: "Ear demo · center, edge, rim, cross. Zones are not scored on the pad.",
      audioText: "Center, edge, rim, cross. Four places on the drum.",
      bpm: 58,
      bpmTarget: 72,
      tempoLocked: false,
      tempoMin: 46,
      tempoMax: 84,
      bands: FROM_PRIMARY,
      notes: [
        H(1, "ff", "R", { accent: true, zone: "center" }),
        H(1, "p", "L", { zone: "edge" }),
        H(1, "f", "R", { accent: true, zone: "rim" }),
        H(1, "mp", "L", { zone: "cross" }),
        H(1, "ff", "L", { accent: true, zone: "center" }),
        H(1, "p", "R", { zone: "edge" }),
        H(1, "f", "L", { accent: true, zone: "rim" }),
        H(1, "mp", "R", { zone: "cross" })
      ]
    },
    {
      id: "paradiddle",
      kind: "rudiment",
      unit: 6,
      title: "Paradiddle",
      blurb: "Right left right right, then the other side.",
      audioText: "Right left right right. Then left right left left.",
      bpm: 68,
      bpmTarget: 96,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 108,
      bands: FROM_EARLY,
      notes: repeat(paradiddle, 4)
    },
    {
      id: "double-paradiddle",
      kind: "rudiment",
      unit: 6,
      title: "Double Paradiddle",
      blurb: "Six taps in the pattern, then the diddle.",
      audioText: "Right left right left right right. Then the other side.",
      bpm: 72,
      bpmTarget: 96,
      tempoLocked: false,
      tempoMin: 54,
      tempoMax: 108,
      bands: UPPER,
      notes: repeat(sixteenths([
        ["R", "mf"], ["L", "mp"], ["R", "mf"], ["L", "mp"], ["R", "f"], ["R", "p"],
        ["L", "mf"], ["R", "mp"], ["L", "mf"], ["R", "mp"], ["L", "f"], ["L", "p"],
        ["R", "mf"], ["L", "mf"], ["R", "p"], ["L", "p"]
      ]), 2)
    },
    {
      id: "triple-paradiddle",
      kind: "rudiment",
      unit: 6,
      title: "Triple Paradiddle",
      blurb: "Eight singles, then a diddle. Then the other side.",
      audioText: "Right left right left right left right right.",
      bpm: 70,
      bpmTarget: 92,
      tempoLocked: false,
      tempoMin: 52,
      tempoMax: 104,
      bands: UPPER,
      notes: repeat(sixteenths([
        ["R", "mf"], ["L", "mp"], ["R", "mf"], ["L", "mp"], ["R", "mf"], ["L", "mp"], ["R", "f"], ["R", "p"],
        ["L", "mf"], ["R", "mp"], ["L", "mf"], ["R", "mp"], ["L", "mf"], ["R", "mp"], ["L", "f"], ["L", "p"]
      ]), 2)
    },
    {
      id: "inverted-paradiddle",
      kind: "rudiment",
      unit: 6,
      title: "Inverted Paradiddle",
      blurb: "The diddle leads. Right right left right, then the other side.",
      audioText: "Right right left right. Then left left right left.",
      bpm: 68,
      bpmTarget: 92,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 104,
      bands: FROM_PRIMARY,
      notes: repeat(sixteenths([
        ["R", "f"], ["R", "p"], ["L", "mf"], ["R", "mf"],
        ["L", "f"], ["L", "p"], ["R", "mf"], ["L", "mf"]
      ]), 4)
    },
    {
      id: "paradiddle-diddle",
      kind: "rudiment",
      unit: 6,
      title: "Single Paradiddle-Diddle",
      blurb: "Para, diddle, diddle. Six notes that turn around.",
      audioText: "Right left right right left left.",
      bpm: 70,
      bpmTarget: 96,
      tempoLocked: false,
      tempoMin: 52,
      tempoMax: 108,
      bands: UPPER,
      notes: repeat(sixteenths([
        ["R", "mf"], ["L", "mp"], ["R", "f"], ["R", "p"], ["L", "mf"], ["L", "p"],
        ["R", "mf"], ["L", "mp"],
        ["L", "mf"], ["R", "mp"], ["L", "f"], ["L", "p"], ["R", "mf"], ["R", "p"],
        ["L", "mf"], ["R", "mp"]
      ]), 2)
    },
    {
      id: "five-stroke",
      kind: "rudiment",
      unit: 7,
      title: "Five Stroke",
      blurb: "Four bouncing taps and a landing.",
      audioText: "Four bouncing taps, then land.",
      bpm: 66,
      bpmTarget: 88,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 100,
      bands: FROM_PRIMARY,
      notes: repeat([
        H(0.25, "mp", "R"), H(0.25, "mp", "R"), H(0.25, "mp", "L"), H(0.25, "mp", "L"),
        H(1, "f", "R"),
        H(0.25, "mp", "L"), H(0.25, "mp", "L"), H(0.25, "mp", "R"), H(0.25, "mp", "R"),
        H(1, "f", "L")
      ], 2)
    },
    {
      id: "seven-stroke",
      kind: "rudiment",
      unit: 7,
      title: "Seven Stroke Roll",
      blurb: "Six bounces and a landing.",
      audioText: "Six bouncing taps, then land.",
      bpm: 64,
      bpmTarget: 84,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 96,
      bands: FROM_PRIMARY,
      notes: repeat(measuredRoll(7, "R").concat(measuredRoll(7, "L")), 1)
    },
    {
      id: "roll-groove-check",
      kind: "rudiment",
      unit: 7,
      family: "roll",
      title: "Roll Groove Check",
      blurb: "Checkpoint · five-stroke into two and four.",
      audioText: "Four bouncing taps, then land on two and four.",
      bpm: 72,
      bpmTarget: 88,
      tempoLocked: false,
      tempoMin: 56,
      tempoMax: 100,
      bands: UPPER,
      notes: [
        H(0.25, "mp", "R"), H(0.25, "mp", "R"), H(0.25, "mp", "L"), H(0.25, "mp", "L"),
        H(1, "f", "R", { accent: true }), Rest(2),
        Rest(1), H(1, "f", "L", { accent: true }), Rest(1), H(1, "f", "R", { accent: true }),
        H(0.25, "mp", "L"), H(0.25, "mp", "L"), H(0.25, "mp", "R"), H(0.25, "mp", "R"),
        H(1, "f", "L", { accent: true }), Rest(2),
        Rest(1), H(1, "f", "R", { accent: true }), Rest(1), H(1, "f", "L", { accent: true })
      ]
    },
    {
      id: "nine-stroke",
      kind: "rudiment",
      unit: 7,
      title: "Nine Stroke Roll",
      blurb: "Eight bounces and a landing.",
      audioText: "Eight bouncing taps, then land.",
      bpm: 64,
      bpmTarget: 84,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 96,
      bands: UPPER,
      notes: repeat(measuredRoll(9, "R"), 2)
    },
    {
      id: "ten-stroke",
      kind: "rudiment",
      optional: true,
      track: "side",
      title: "Ten Stroke Roll",
      blurb: "Side lesson · nine bounces and a landing.",
      audioText: "Nine bouncing taps, then land.",
      bpm: 62,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 92,
      bands: UPPER,
      notes: repeat(measuredRoll(10, "R"), 2)
    },
    {
      id: "eleven-stroke",
      kind: "rudiment",
      optional: true,
      track: "side",
      title: "Eleven Stroke Roll",
      blurb: "Side lesson · ten bounces and a landing.",
      audioText: "Ten bouncing taps, then land.",
      bpm: 62,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 46,
      tempoMax: 92,
      bands: UPPER,
      notes: repeat(measuredRoll(11, "R"), 2)
    },
    {
      id: "thirteen-stroke",
      kind: "rudiment",
      unit: 7,
      title: "Thirteen Stroke Roll",
      blurb: "Twelve bounces and a landing.",
      audioText: "Twelve bouncing taps, then land.",
      bpm: 60,
      bpmTarget: 76,
      tempoLocked: false,
      tempoMin: 46,
      tempoMax: 88,
      bands: UPPER,
      notes: repeat(measuredRoll(13, "R"), 1).concat(repeat(measuredRoll(13, "L"), 1))
    },
    {
      id: "fifteen-stroke",
      kind: "rudiment",
      optional: true,
      track: "side",
      title: "Fifteen Stroke Roll",
      blurb: "Side lesson · fourteen bounces and a landing.",
      audioText: "Fourteen bouncing taps, then land.",
      bpm: 58,
      bpmTarget: 74,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 84,
      bands: UPPER,
      notes: repeat(measuredRoll(15, "R"), 1).concat(repeat(measuredRoll(15, "L"), 1))
    },
    {
      id: "seventeen-stroke",
      kind: "rudiment",
      unit: 7,
      title: "Seventeen Stroke Roll",
      blurb: "Sixteen bounces and a landing. The long measured roll.",
      audioText: "Sixteen bouncing taps, then land.",
      bpm: 56,
      bpmTarget: 72,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 80,
      bands: UPPER,
      notes: repeat(measuredRoll(17, "R"), 1).concat(repeat(measuredRoll(17, "L"), 1))
    },
    {
      id: "flam-paradiddle",
      kind: "rudiment",
      unit: 8,
      title: "Flam Paradiddle",
      blurb: "A flam on the first note of the paradiddle.",
      audioText: "Flam, left, right, right. Then the other side.",
      bpm: 66,
      bpmTarget: 88,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 100,
      bands: UPPER,
      notes: repeat([
        F(0.25, "f", "R"), H(0.25, "mp", "L"), H(0.25, "mf", "R"), H(0.25, "p", "R"),
        F(0.25, "f", "L"), H(0.25, "mp", "R"), H(0.25, "mf", "L"), H(0.25, "p", "L")
      ], 4)
    },
    {
      id: "flam-paradiddle-diddle",
      kind: "rudiment",
      unit: 8,
      title: "Flam Paradiddle-Diddle",
      blurb: "A flam on a paradiddle-diddle.",
      audioText: "Flam, left, right right, left left.",
      bpm: 64,
      bpmTarget: 84,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 96,
      bands: UPPER,
      notes: repeat([
        F(0.25, "f", "R"), H(0.25, "mp", "L"), H(0.25, "mf", "R"), H(0.25, "p", "R"),
        H(0.25, "mf", "L"), H(0.25, "p", "L"),
        F(0.25, "f", "L"), H(0.25, "mp", "R"), H(0.25, "mf", "L"), H(0.25, "p", "L"),
        H(0.25, "mf", "R"), H(0.25, "p", "R"),
        Rest(1)
      ], 2)
    },
    {
      id: "drag-paradiddle",
      kind: "rudiment",
      unit: 8,
      title: "Single Drag Paradiddle",
      blurb: "A drag into a paradiddle.",
      audioText: "Drag, then the paradiddle.",
      bpm: 62,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 92,
      bands: UPPER,
      notes: repeat([
        D(0.25, "f", "R"), H(0.25, "mp", "L"), H(0.25, "mf", "R"), H(0.25, "p", "R"),
        D(0.25, "f", "L"), H(0.25, "mp", "R"), H(0.25, "mf", "L"), H(0.25, "p", "L")
      ], 4)
    },
    {
      id: "double-drag-paradiddle",
      kind: "rudiment",
      unit: 8,
      title: "Double Drag Paradiddle",
      blurb: "Two drags, then the paradiddle.",
      audioText: "Drag, drag, then the paradiddle.",
      bpm: 60,
      bpmTarget: 76,
      tempoLocked: false,
      tempoMin: 46,
      tempoMax: 88,
      bands: UPPER,
      notes: repeat([
        D(0.25, "mf", "R"), D(0.25, "mf", "L"),
        H(0.25, "f", "R"), H(0.25, "mp", "L"), H(0.25, "mf", "R"), H(0.25, "p", "R"),
        D(0.25, "mf", "L"), D(0.25, "mf", "R"),
        H(0.25, "f", "L"), H(0.25, "mp", "R"), H(0.25, "mf", "L"), H(0.25, "p", "L"),
        Rest(1)
      ], 2)
    },
    {
      id: "single-ratamacue",
      kind: "rudiment",
      unit: 8,
      title: "Single Ratamacue",
      blurb: "Drag, tap, tap, flam.",
      audioText: "Drag, tap, tap, flam.",
      bpm: 62,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 92,
      bands: UPPER,
      notes: repeat([
        D(0.5, "mf", "R"), H(0.5, "mp", "L"), H(0.5, "mf", "R"), F(0.5, "f", "L"),
        D(0.5, "mf", "L"), H(0.5, "mp", "R"), H(0.5, "mf", "L"), F(0.5, "f", "R")
      ], 2)
    },
    {
      id: "double-ratamacue",
      kind: "rudiment",
      unit: 8,
      title: "Double Ratamacue",
      blurb: "Two drags, then tap, tap, flam.",
      audioText: "Drag, drag, tap, tap, flam.",
      bpm: 58,
      bpmTarget: 74,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 84,
      bands: UPPER,
      notes: repeat([
        D(0.5, "mf", "R"), D(0.5, "mf", "L"), H(0.5, "mp", "R"), H(0.5, "mf", "L"), F(1, "f", "R"), Rest(1),
        D(0.5, "mf", "L"), D(0.5, "mf", "R"), H(0.5, "mp", "L"), H(0.5, "mf", "R"), F(1, "f", "L"), Rest(1)
      ], 1)
    },
    {
      id: "triple-ratamacue",
      kind: "rudiment",
      unit: 8,
      title: "Triple Ratamacue",
      blurb: "Three drags, then tap, tap, flam.",
      audioText: "Drag, drag, drag, tap, tap, flam.",
      bpm: 56,
      bpmTarget: 72,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 80,
      bands: UPPER,
      notes: repeat([
        D(0.5, "mp", "R"), D(0.5, "mp", "L"), D(0.5, "mf", "R"),
        H(0.5, "mf", "L"), H(0.5, "mf", "R"), F(1.5, "f", "L"),
        D(0.5, "mp", "L"), D(0.5, "mp", "R"), D(0.5, "mf", "L"),
        H(0.5, "mf", "R"), H(0.5, "mf", "L"), F(1.5, "f", "R")
      ], 1)
    },
    {
      id: "accent-grid",
      kind: "rudiment",
      unit: 8,
      title: "Sixteenth Accent Grid",
      blurb: "Accents walk across four sixteenths. Dynamics from pp to ff.",
      audioText: "Accent the first, then the second, then the third, then the fourth.",
      bpm: 68,
      bpmTarget: 92,
      tempoLocked: false,
      tempoMin: 52,
      tempoMax: 108,
      bands: UPPER,
      notes: sixteenths([
        ["R", "ff", { accent: true }], ["L", "pp"], ["R", "pp"], ["L", "pp"],
        ["R", "pp"], ["L", "ff", { accent: true }], ["R", "pp"], ["L", "pp"],
        ["R", "pp"], ["L", "pp"], ["R", "ff", { accent: true }], ["L", "pp"],
        ["R", "pp"], ["L", "pp"], ["R", "pp"], ["L", "ff", { accent: true }],
        ["L", "ff", { accent: true }], ["R", "pp"], ["L", "pp"], ["R", "pp"],
        ["L", "pp"], ["R", "ff", { accent: true }], ["L", "pp"], ["R", "pp"],
        ["L", "pp"], ["R", "pp"], ["L", "ff", { accent: true }], ["R", "pp"],
        ["L", "pp"], ["R", "pp"], ["L", "pp"], ["R", "ff", { accent: true }]
      ])
    }
  ];

  function padBars(notes) {
    var beat = 0;
    notes.forEach(function (n) { beat += n.beats; });
    var remain = (4 - (beat % 4)) % 4;
    if (remain > 1e-6) return notes.concat([Rest(remain)]);
    return notes;
  }

  RUDIMENTS.forEach(function (ex) {
    ex.notes = padBars(ex.notes || []);
  });

  global.DRUM_RUDIMENTS = RUDIMENTS;
})(window);
