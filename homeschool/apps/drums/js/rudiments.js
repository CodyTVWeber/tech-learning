(function (global) {
  "use strict";

  var H = global.DrumNotes.hit;
  var R = global.DrumNotes.rest;
  var F = global.DrumNotes.flam;
  var D = global.DrumNotes.drag;

  var FROM_PRE = ["preschool", "early", "primary", "upper"];
  var FROM_EARLY = ["early", "primary", "upper"];
  var FROM_PRIMARY = ["primary", "upper"];
  var UPPER = ["upper"];

  function sixteenths(pairs) {
    return pairs.map(function (pair) {
      return H(0.25, pair[1] || "mf", pair[0]);
    });
  }

  function repeat(notes, times) {
    var out = [];
    var i;
    for (i = 0; i < times; i++) out = out.concat(notes);
    return out;
  }

  var paradiddle = sixteenths([
    ["R", "mf"], ["L", "mp"], ["R", "mf"], ["R", "p"],
    ["L", "mf"], ["R", "mp"], ["L", "mf"], ["L", "p"]
  ]);

  var RUDIMENTS = [
    {
      id: "single-stroke",
      kind: "rudiment",
      title: "Single Stroke",
      blurb: "Right, left, right, left. Even taps.",
      audioText: "Right left right left. Keep the taps even.",
      bpm: 72,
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
      id: "double-stroke",
      kind: "rudiment",
      title: "Double Stroke",
      blurb: "Two on the right, two on the left.",
      audioText: "Two right, two left. Bounce the second tap.",
      bpm: 70,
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
      id: "paradiddle",
      kind: "rudiment",
      title: "Paradiddle",
      blurb: "Right left right right, then the other side.",
      audioText: "Right left right right. Then left right left left.",
      bpm: 68,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 108,
      bands: FROM_EARLY,
      notes: repeat(paradiddle, 4)
    },
    {
      id: "flam",
      kind: "rudiment",
      title: "Flam",
      blurb: "A tiny tap just before the main stroke.",
      audioText: "A little tap, then the main tap. Right, then left.",
      bpm: 66,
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
      id: "drag",
      kind: "rudiment",
      title: "Drag",
      blurb: "Two soft bounces, then the main stroke.",
      audioText: "Two soft bounces, then the main tap.",
      bpm: 64,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 92,
      bands: FROM_EARLY,
      notes: [
        D(1, "f", "R"), D(1, "mf", "L"), D(1, "f", "R"), D(1, "mf", "L"),
        D(1, "ff", "R"), D(1, "f", "L"), R(1), D(1, "mf", "R")
      ]
    },
    {
      id: "five-stroke",
      kind: "rudiment",
      title: "Five Stroke",
      blurb: "Four bouncing taps and a landing.",
      audioText: "Four bouncing taps, then land.",
      bpm: 66,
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
      id: "flam-accent",
      kind: "rudiment",
      title: "Flam Accent",
      blurb: "Flam, tap, tap. Then the other side.",
      audioText: "Flam, tap, tap. Switch sides.",
      bpm: 70,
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
      id: "double-paradiddle",
      kind: "rudiment",
      title: "Double Paradiddle",
      blurb: "Six taps in the pattern, then the diddle.",
      audioText: "Right left right left right right. Then the other side.",
      bpm: 72,
      tempoLocked: false,
      tempoMin: 54,
      tempoMax: 108,
      bands: UPPER,
      notes: repeat(sixteenths([
        ["R", "mf"], ["L", "mp"], ["R", "mf"], ["L", "mp"], ["R", "f"], ["R", "p"],
        ["L", "mf"], ["R", "mp"], ["L", "mf"], ["R", "mp"], ["L", "f"], ["L", "p"],
        ["R", "mf"], ["L", "mf"], ["R", "p"], ["L", "p"]
      ]), 2)
    }
  ];

  global.DRUM_RUDIMENTS = RUDIMENTS;
})(window);
