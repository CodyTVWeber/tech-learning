(function (global) {
  "use strict";

  var H = global.DrumNotes.hit;
  var Rest = global.DrumNotes.rest;

  var FROM_PRIMARY = ["primary", "upper"];
  var ALL_PLAY = ["preschool", "early", "primary", "upper"];

  function backbeat(dyn) {
    return [Rest(1), H(1, dyn, "R"), Rest(1), H(1, dyn, "L")];
  }

  function verse() {
    return backbeat("mf").concat([
      Rest(1), H(1, "f", "R"), Rest(0.25), H(0.25, "pp", "L"), Rest(0.5), H(1, "f", "L")
    ]);
  }

  function verseLift() {
    return backbeat("f").concat([
      Rest(1), H(1, "ff", "R"), Rest(0.25), H(0.25, "p", "L"), Rest(0.5), H(1, "f", "L")
    ]);
  }

  function fillBar() {
    return [
      H(0.5, "f", "R"), H(0.5, "mp", "L"), H(0.5, "f", "R"), H(0.5, "mp", "L"),
      H(0.25, "f", "R"), H(0.25, "f", "L"), H(0.25, "ff", "R"), H(0.25, "ff", "L"),
      H(1, "ff", "R", { accent: true })
    ];
  }

  function chorus() {
    return backbeat("ff").concat(fillBar());
  }

  function turnaround() {
    return [
      Rest(1), H(1, "ff", "R", { accent: true }), Rest(1), H(1, "ff", "L", { accent: true })
    ];
  }

  function stopHit() {
    return [Rest(2), H(1, "ff", "R", { accent: true }), Rest(1)];
  }

  var SONGS = [
    {
      id: "yard-gate",
      kind: "song",
      title: "Yard Gate",
      blurb: "Sixteen original bars: verse, fill, chorus, turnaround, and a landing.",
      audioText: "Play the snare with the band. Two and four in the verse. Fill into the chorus.",
      bpm: 96,
      tempoLocked: false,
      tempoMin: 72,
      tempoMax: 128,
      backing: "rock",
      bands: FROM_PRIMARY,
      notes: verse()
        .concat(verse())
        .concat(verseLift())
        .concat(fillBar())
        .concat(turnaround())
        .concat(chorus())
        .concat(backbeat("f"))
        .concat(backbeat("ff").concat([
          Rest(1), H(1, "f", "R"), Rest(0.25), H(0.25, "pp", "L"), Rest(0.5), H(1, "ff", "L")
        ]))
        .concat(fillBar())
        .concat(stopHit())
        .concat(backbeat("ff"))
    },
    {
      id: "porch-light",
      kind: "song",
      title: "Porch Light",
      blurb: "Eight bars of groove, ghosts, a fill, and a porch-light ending.",
      audioText: "Two and four under the porch light. Ghosts, then a fill that lands.",
      bpm: 90,
      tempoLocked: false,
      tempoMin: 70,
      tempoMax: 120,
      backing: "rock",
      bands: FROM_PRIMARY,
      notes: backbeat("mf")
        .concat([
          Rest(1), H(1, "f", "R"), Rest(0.25), H(0.25, "pp", "L"), Rest(0.5), H(1, "f", "L")
        ])
        .concat(backbeat("f"))
        .concat(fillBar())
        .concat(backbeat("ff"))
        .concat([
          Rest(1), H(1, "f", "R"), Rest(0.25), H(0.25, "p", "L"), Rest(0.5), H(1, "ff", "L")
        ])
        .concat(fillBar())
        .concat(turnaround())
    }
  ];

  function parseChart(text) {
    var data = JSON.parse(text);
    if (!data || !Array.isArray(data.notes)) throw new Error("chart notes");
    var notes = data.notes.map(function (n) {
      if (n.rest) return Rest(Number(n.beats) || 1);
      return H(Number(n.beats) || 1, n.dynamic || "mf", (n.stick === "R" || n.stick === "L") ? n.stick : null, {
        grace: n.grace || 0,
        accent: !!n.accent
      });
    });
    var bpm = Number(data.bpm) || 90;
    if (bpm < 40) bpm = 40;
    if (bpm > 200) bpm = 200;
    return {
      id: "import",
      kind: "song",
      title: String(data.title || "Loaded song"),
      blurb: "A song loaded on this phone. It stays on this phone.",
      audioText: "Play the snare with the loaded song.",
      bpm: bpm,
      tempoLocked: false,
      tempoMin: 40,
      tempoMax: 200,
      backing: data.backing === "rock" ? "rock" : false,
      bands: ALL_PLAY,
      notes: notes
    };
  }

  function backbeatForDuration(seconds, bpm) {
    var beats = Math.floor((seconds * bpm) / 60);
    beats = Math.floor(beats / 4) * 4;
    if (beats < 8) beats = 8;
    if (beats > 128) beats = 128;
    var notes = [];
    var b;
    for (b = 0; b < beats; b++) {
      var inBar = b % 4;
      if (inBar === 1) notes.push(H(1, "f", "R"));
      else if (inBar === 3) notes.push(H(1, "f", "L"));
      else notes.push(Rest(1));
    }
    return notes;
  }

  function fromAudio(seconds, bpm) {
    return {
      id: "import",
      kind: "song",
      title: "Loaded song",
      blurb: "Snare on two and four with the audio on this phone.",
      audioText: "Tap two and four with the song.",
      bpm: bpm || 90,
      tempoLocked: false,
      tempoMin: 40,
      tempoMax: 200,
      backing: false,
      bands: ALL_PLAY,
      notes: backbeatForDuration(seconds, bpm || 90)
    };
  }

  global.DRUM_SONGS = SONGS;
  global.DrumSongs = {
    parseChart: parseChart,
    fromAudio: fromAudio
  };
})(window);
