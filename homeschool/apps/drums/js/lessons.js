(function (global) {
  "use strict";

  var H = global.DrumNotes.hit;
  var Rest = global.DrumNotes.rest;

  var FROM_EARLY = ["early", "primary", "upper"];
  var FROM_PRIMARY = ["primary", "upper"];
  var UPPER = ["upper"];

  function backbeat(dynR, dynL) {
    return [Rest(1), H(1, dynR || "f", "R"), Rest(1), H(1, dynL || "f", "L")];
  }

  function ghostBar() {
    return [
      Rest(1),
      H(1, "f", "R"),
      Rest(0.25),
      H(0.25, "pp", "L"),
      Rest(0.5),
      H(1, "f", "L")
    ];
  }

  function fillBar() {
    return [
      H(0.5, "mf", "R"), H(0.5, "mp", "L"),
      H(0.5, "mf", "R"), H(0.5, "mp", "L"),
      H(0.25, "f", "R"), H(0.25, "f", "L"), H(0.25, "ff", "R"), H(0.25, "ff", "L"),
      H(1, "ff", "R", { accent: true })
    ];
  }

  function turnaround() {
    return [
      Rest(1), H(1, "ff", "R", { accent: true }), Rest(1), H(1, "ff", "L", { accent: true })
    ];
  }

  function verseSoft() {
    return backbeat("p", "p");
  }

  var LESSONS = [
    {
      id: "backbeat-door",
      kind: "lesson",
      unitFinale: 2,
      title: "Backbeat Door",
      blurb: "Unit 2 finale · groove, a ghost, a fill, then a turnaround.",
      audioText: "Tap on two and four. Leave one and three quiet. Fill in bar seven.",
      bpm: 80,
      bpmTarget: 96,
      tempoLocked: false,
      tempoMin: 60,
      tempoMax: 110,
      backing: "rock",
      bands: FROM_EARLY,
      notes: backbeat("mf", "mf")
        .concat(backbeat("f", "mf"))
        .concat(backbeat("mf", "f"))
        .concat(backbeat("f", "f"))
        .concat(ghostBar())
        .concat(backbeat("f", "ff"))
        .concat(fillBar())
        .concat(turnaround())
    },
    {
      id: "ghost-hall",
      kind: "lesson",
      unitFinale: 3,
      title: "Ghost Hall",
      blurb: "Unit 3 finale · keep two and four, whisper ghosts, then fill.",
      audioText: "Two and four stay strong. Quiet taps hide after three. Fill, then turn around.",
      bpm: 84,
      bpmTarget: 100,
      tempoLocked: false,
      tempoMin: 64,
      tempoMax: 112,
      backing: "rock",
      bands: FROM_EARLY,
      notes: ghostBar()
        .concat(ghostBar())
        .concat(backbeat("f", "f"))
        .concat(ghostBar())
        .concat(ghostBar())
        .concat(backbeat("ff", "f"))
        .concat(fillBar())
        .concat(turnaround())
    },
    {
      id: "four-bar-house",
      kind: "lesson",
      unitFinale: 4,
      title: "Four-Bar House",
      blurb: "Unit 4 finale · two four-bar phrases, then a fill that lands.",
      audioText: "Groove, groove, groove, then a short fill. Then do it again.",
      bpm: 88,
      bpmTarget: 104,
      tempoLocked: false,
      tempoMin: 68,
      tempoMax: 116,
      backing: "rock",
      bands: FROM_PRIMARY,
      notes: backbeat("mf", "f")
        .concat(ghostBar())
        .concat(backbeat("f", "f"))
        .concat(fillBar())
        .concat(backbeat("f", "ff"))
        .concat(ghostBar())
        .concat(backbeat("mf", "f"))
        .concat(fillBar())
    },
    {
      id: "soft-then-loud",
      kind: "lesson",
      unitFinale: 5,
      title: "Soft Then Loud",
      blurb: "Unit 5 finale · quiet verse, chorus lift, fill home.",
      audioText: "Play the first half soft. Then lift for the chorus.",
      bpm: 90,
      bpmTarget: 108,
      tempoLocked: false,
      tempoMin: 70,
      tempoMax: 118,
      backing: "rock",
      bands: FROM_PRIMARY,
      notes: verseSoft()
        .concat(ghostBar())
        .concat(backbeat("mp", "p"))
        .concat(backbeat("mp", "mp"))
        .concat(backbeat("f", "f"))
        .concat(backbeat("ff", "f"))
        .concat(backbeat("f", "ff"))
        .concat(fillBar())
    },
    {
      id: "stop-and-punch",
      kind: "lesson",
      unitFinale: 6,
      title: "Stop and Punch",
      blurb: "Unit 6 finale · holds, punches, groove, landing.",
      audioText: "Wait through the rest. Then punch the snare. Groove, then land.",
      bpm: 86,
      bpmTarget: 102,
      tempoLocked: false,
      tempoMin: 66,
      tempoMax: 112,
      backing: "rock",
      bands: FROM_PRIMARY,
      notes: [
        Rest(2), H(1, "ff", "R", { accent: true }), Rest(1),
        Rest(2), H(1, "ff", "L", { accent: true }), Rest(1),
        Rest(1), H(1, "f", "R"), Rest(1), H(1, "f", "L"),
        H(0.5, "f", "R"), Rest(0.5), H(0.5, "f", "L"), Rest(0.5),
        H(1, "ff", "R", { accent: true }), Rest(1)
      ].concat(backbeat("f", "f"))
        .concat(ghostBar())
        .concat(fillBar())
        .concat(turnaround())
    },
    {
      id: "two-then-four",
      kind: "lesson",
      unitFinale: 7,
      title: "Two Then Four",
      blurb: "Unit 7 finale · half-time, then two and four, fill, turnaround.",
      audioText: "First the slow two-feel. Then the four-feel backbeat.",
      bpm: 92,
      bpmTarget: 110,
      tempoLocked: false,
      tempoMin: 72,
      tempoMax: 120,
      backing: "rock",
      bands: UPPER,
      notes: [
        Rest(2), H(2, "f", "R"),
        Rest(2), H(2, "f", "L"),
        Rest(2), H(2, "ff", "R"),
        Rest(2), H(1, "f", "L"), Rest(1)
      ].concat(backbeat("f", "f"))
        .concat(ghostBar())
        .concat(backbeat("ff", "f"))
        .concat(fillBar())
    }
  ];

  global.DRUM_LESSONS = LESSONS;
})(window);
