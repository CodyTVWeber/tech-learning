(function (global) {
  "use strict";

  var H = global.DrumNotes.hit;
  var Rest = global.DrumNotes.rest;

  var FROM_PRE = ["preschool", "early", "primary", "upper"];
  var FROM_EARLY = ["early", "primary", "upper"];
  var FROM_PRIMARY = ["primary", "upper"];
  var UPPER = ["upper"];

  function fillBar(notes) {
    var beat = 0;
    notes.forEach(function (n) { beat += n.beats; });
    var remain = (4 - (beat % 4)) % 4;
    if (remain > 1e-6 && remain < 4 - 1e-3) notes = notes.concat([Rest(remain)]);
    return notes;
  }

  function repeat(notes, times) {
    var out = [];
    var i;
    for (i = 0; i < times; i++) out = out.concat(notes);
    return out;
  }

  function alt(beats, count, dyn, lead) {
    var notes = [];
    var hand = lead || "R";
    var i;
    for (i = 0; i < count; i++) {
      notes.push(H(beats, dyn, hand, i % 2 === 0 ? { accent: dyn === "f" || dyn === "ff" } : {}));
      hand = hand === "R" ? "L" : "R";
    }
    return notes;
  }

  var STROKES = [
    {
      id: "how-to-hands",
      kind: "lesson",
      unit: 0,
      title: "Left and Right",
      blurb: "Tap the L pad, then the R pad. Hands match the chart.",
      audioText: "Left pad, right pad. Match the letters under the notes.",
      bpm: 52,
      bpmTarget: 60,
      tempoLocked: false,
      tempoMin: 40,
      tempoMax: 72,
      bands: FROM_PRE,
      notes: repeat([
        H(1, "mf", "L"), H(1, "mf", "R"),
        H(1, "mf", "L"), H(1, "mf", "R")
      ], 2)
    },
    {
      id: "how-to-dynamics",
      kind: "lesson",
      unit: 0,
      title: "Soft to Loud",
      blurb: "Bottom of the pad is quiet. Top is loud. Climb the ladder.",
      audioText: "Soft at the bottom. Loud at the top. Match each mark.",
      bpm: 50,
      bpmTarget: 58,
      tempoLocked: false,
      tempoMin: 40,
      tempoMax: 66,
      bands: FROM_PRE,
      notes: repeat([
        H(1, "pp", "R"), H(1, "p", "L"),
        H(1, "mf", "R"), H(1, "ff", "L", { accent: true })
      ], 2)
    },
    {
      id: "how-to-ready",
      kind: "lesson",
      unit: 0,
      title: "Ready to Play",
      blurb: "Four even taps. You are ready for Unit 1 grip and strokes.",
      audioText: "Four steady taps. Then the journey opens Unit 1.",
      bpm: 56,
      bpmTarget: 64,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 72,
      bands: FROM_PRE,
      notes: repeat(alt(1, 4, "mf", "R"), 2)
    },
    {
      id: "grip-matched",
      kind: "lesson",
      unit: 1,
      title: "Matched Grip",
      blurb: "Both hands match. Sticks sit on the pad like two quiet rails.",
      audioText: "Hold the sticks the same in both hands. Tap slow and even.",
      bpm: 52,
      bpmTarget: 60,
      tempoLocked: false,
      tempoMin: 40,
      tempoMax: 72,
      bands: FROM_PRE,
      notes: repeat(alt(1, 4, "mf", "R"), 2)
    },
    {
      id: "grip-traditional",
      kind: "lesson",
      optional: true,
      track: "side",
      title: "Traditional Left",
      blurb: "Optional left-hand track. The right hand stays matched.",
      audioText: "Left hand turns. Right hand stays matched. Slow taps.",
      bpm: 50,
      bpmTarget: 58,
      tempoLocked: false,
      tempoMin: 40,
      tempoMax: 70,
      bands: FROM_EARLY,
      notes: repeat(alt(1, 4, "mp", "L"), 2)
    },
    {
      id: "stroke-full",
      kind: "lesson",
      unit: 1,
      title: "Full Stroke",
      blurb: "Start high, tap, and let the stick rebound to the same height.",
      audioText: "Full strokes. Up, tap, back up.",
      bpm: 54,
      bpmTarget: 66,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 80,
      bands: FROM_PRE,
      notes: repeat([
        H(1, "f", "R", { accent: true }), H(1, "f", "L", { accent: true }),
        H(1, "f", "R", { accent: true }), H(1, "f", "L", { accent: true })
      ], 2)
    },
    {
      id: "stroke-down",
      kind: "lesson",
      unit: 1,
      title: "Down Stroke",
      blurb: "Tap from high and stop the stick low for the next tap.",
      audioText: "Down strokes. Land and stay low.",
      bpm: 54,
      bpmTarget: 66,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 80,
      bands: FROM_PRE,
      notes: repeat([
        H(1, "f", "R", { accent: true }), H(1, "p", "R"),
        H(1, "f", "L", { accent: true }), H(1, "p", "L")
      ], 2)
    },
    {
      id: "stroke-up",
      kind: "lesson",
      unit: 1,
      title: "Up Stroke",
      blurb: "A quiet tap from low that lifts the stick for the accent.",
      audioText: "Up strokes. Soft, then rise.",
      bpm: 54,
      bpmTarget: 66,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 80,
      bands: FROM_PRE,
      notes: repeat([
        H(1, "p", "R"), H(1, "f", "R", { accent: true }),
        H(1, "p", "L"), H(1, "f", "L", { accent: true })
      ], 2)
    },
    {
      id: "stroke-tap",
      kind: "lesson",
      unit: 1,
      title: "Tap Stroke",
      blurb: "Stay low. Small taps, even hands, no bounce show.",
      audioText: "Tap strokes. Keep them small and even.",
      bpm: 58,
      bpmTarget: 72,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 88,
      bands: FROM_PRE,
      notes: repeat(alt(1, 4, "p", "R"), 2)
    },
    {
      id: "bucks",
      kind: "lesson",
      unitFinale: 1,
      title: "Bucks",
      blurb: "Unit 1 finale · accent, tap. The loud tap trains the down and up.",
      audioText: "Loud, quiet. Loud, quiet. Right, then left.",
      bpm: 60,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 96,
      bands: FROM_PRE,
      notes: repeat([
        H(0.5, "f", "R", { accent: true }), H(0.5, "p", "R"),
        H(0.5, "f", "L", { accent: true }), H(0.5, "p", "L"),
        H(0.5, "f", "R", { accent: true }), H(0.5, "p", "R"),
        H(0.5, "f", "L", { accent: true }), H(0.5, "p", "L")
      ], 2)
    },
    {
      id: "time-quarters",
      kind: "lesson",
      track: "time",
      title: "Table of Time: Quarters",
      blurb: "One tap per beat. The pyramid starts here.",
      audioText: "Quarter notes. One tap on each click.",
      bpm: 60,
      bpmTarget: 72,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 96,
      bands: FROM_PRE,
      notes: repeat(alt(1, 4, "mf", "R"), 2)
    },
    {
      id: "time-eighths",
      kind: "lesson",
      track: "time",
      title: "Table of Time: Eighths",
      blurb: "Two taps per beat. Keep the weak hand as honest as the strong.",
      audioText: "Eighth notes. Two even taps on each beat.",
      bpm: 66,
      bpmTarget: 88,
      tempoLocked: false,
      tempoMin: 52,
      tempoMax: 110,
      bands: FROM_PRE,
      notes: repeat(alt(0.5, 8, "mf", "R"), 2)
    },
    {
      id: "time-weak-lead",
      kind: "lesson",
      unit: 2,
      family: "singles",
      title: "Weak-Hand Lead",
      blurb: "Start every group on the left. The weak hand learns to lead.",
      audioText: "Left first. Keep the left as even as the right.",
      bpm: 64,
      bpmTarget: 84,
      tempoLocked: false,
      tempoMin: 50,
      tempoMax: 100,
      bands: FROM_EARLY,
      notes: repeat(alt(0.5, 8, "mf", "L"), 2)
    },
    {
      id: "time-triplets",
      kind: "lesson",
      track: "time",
      title: "Table of Time: Triplets",
      blurb: "Three even taps in the space of one beat.",
      audioText: "Triplets. One, trip, let. Hands stay even.",
      bpm: 62,
      bpmTarget: 80,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 96,
      bands: FROM_EARLY,
      notes: fillBar(repeat(alt(1 / 3, 3, "mf", "R"), 4)).concat(fillBar(repeat(alt(1 / 3, 3, "mf", "L"), 4)))
    },
    {
      id: "time-sixteenths",
      kind: "lesson",
      track: "time",
      title: "Table of Time: Sixteenths",
      blurb: "Four taps per beat. Count one-e-and-a.",
      audioText: "Sixteenth notes. Four even taps on each beat.",
      bpm: 60,
      bpmTarget: 84,
      tempoLocked: false,
      tempoMin: 48,
      tempoMax: 100,
      bands: FROM_EARLY,
      notes: repeat(alt(0.25, 16, "mf", "R"), 1).concat(repeat(alt(0.25, 16, "mf", "L"), 1))
    },
    {
      id: "time-sextuplets",
      kind: "lesson",
      track: "time",
      title: "Table of Time: Sextuplets",
      blurb: "Six taps per beat. Two triplets, or three pairs.",
      audioText: "Sextuplets. Six even taps on each beat.",
      bpm: 52,
      bpmTarget: 72,
      tempoLocked: false,
      tempoMin: 44,
      tempoMax: 88,
      bands: FROM_PRIMARY,
      notes: repeat(alt(1 / 6, 6, "mf", "R"), 4).concat(repeat(alt(1 / 6, 6, "mf", "L"), 4))
    },
    {
      id: "time-32nds",
      kind: "lesson",
      track: "time",
      title: "Table of Time: Thirty-Seconds",
      blurb: "Eight taps per beat. Stay loose. The pyramid’s top step.",
      audioText: "Thirty-second notes. Small taps, even hands.",
      bpm: 44,
      bpmTarget: 60,
      tempoLocked: false,
      tempoMin: 40,
      tempoMax: 72,
      bands: UPPER,
      notes: alt(0.125, 32, "mp", "R")
    }
  ];

  STROKES.forEach(function (ex) {
    ex.notes = fillBar(ex.notes || []);
  });

  global.DRUM_STROKES = STROKES;
})(window);
