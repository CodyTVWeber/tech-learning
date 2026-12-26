(function (global) {
  "use strict";

  /* Spoken rhythm counting planner for 4/4 Example playback.
     Pure: notes + totalBeats → { onset, syllable, kind } events.
     Beat numbers always speak; subdivisions speak only on hit starts. */

  var EPS = 0.02;
  var BEAT_NAMES = ["one", "two", "three", "four"];
  var COUNT_FILES = {
    one: "assets/audio/count/count-one.wav",
    two: "assets/audio/count/count-two.wav",
    three: "assets/audio/count/count-three.wav",
    four: "assets/audio/count/count-four.wav",
    e: "assets/audio/count/count-e.wav",
    and: "assets/audio/count/count-and.wav",
    a: "assets/audio/count/count-a.wav",
    trip: "assets/audio/count/count-trip.wav",
    let: "assets/audio/count/count-let.wav",
    ta: "assets/audio/count/count-ta.wav"
  };

  var GRID_MAP = {
    thirtysecond: [
      [0.125, "ta"],
      [0.25, "e"],
      [0.375, "ta"],
      [0.5, "and"],
      [0.625, "ta"],
      [0.75, "a"],
      [0.875, "ta"]
    ],
    sextuplet: [
      [1 / 6, "trip"],
      [2 / 6, "let"],
      [3 / 6, "and"],
      [4 / 6, "trip"],
      [5 / 6, "let"]
    ],
    triplet: [
      [1 / 3, "trip"],
      [2 / 3, "let"]
    ],
    sixteenth: [
      [0.25, "e"],
      [0.5, "and"],
      [0.75, "a"]
    ]
  };

  function near(a, b) {
    return Math.abs(Number(a) - Number(b)) <= EPS;
  }

  function beatSyllable(beatIndex) {
    var i = ((Math.floor(Number(beatIndex) || 0) % 4) + 4) % 4;
    return BEAT_NAMES[i];
  }

  function fracInBeat(onset) {
    var o = Number(onset) || 0;
    var beat = Math.floor(o + 1e-9);
    return o - beat;
  }

  function pickGrid(notesInBeat) {
    var i;
    var starts = [];
    var durs = [];
    for (i = 0; i < notesInBeat.length; i++) {
      starts.push(fracInBeat(notesInBeat[i].onset));
      durs.push(Number(notesInBeat[i].beats) || 0);
    }
    for (i = 0; i < starts.length; i++) {
      if (
        near(starts[i], 0.125) ||
        near(starts[i], 0.375) ||
        near(starts[i], 0.625) ||
        near(starts[i], 0.875)
      ) {
        return "thirtysecond";
      }
    }
    for (i = 0; i < durs.length; i++) {
      if (near(durs[i], 0.125)) return "thirtysecond";
    }
    for (i = 0; i < starts.length; i++) {
      if (near(starts[i], 1 / 6) || near(starts[i], 5 / 6)) return "sextuplet";
    }
    for (i = 0; i < durs.length; i++) {
      if (near(durs[i], 1 / 6)) return "sextuplet";
    }
    for (i = 0; i < durs.length; i++) {
      if (near(durs[i], 1 / 3)) return "triplet";
    }
    for (i = 0; i < starts.length; i++) {
      if (near(starts[i], 1 / 3) || near(starts[i], 2 / 3)) return "triplet";
    }
    return "sixteenth";
  }

  function notesStartingInBeat(notes, beat) {
    var out = [];
    var i;
    var o;
    for (i = 0; i < (notes || []).length; i++) {
      var n = notes[i];
      if (!n || n.rest) continue;
      /* Grace notes on flams/drags are not separate starts — only the primary onset. */
      o = Number(n.onset);
      if (!isFinite(o)) continue;
      if (o >= beat - EPS && o < beat + 1 - EPS) out.push(n);
    }
    return out;
  }

  function hasHitAt(notesInBeat, absoluteOnset) {
    var i;
    for (i = 0; i < notesInBeat.length; i++) {
      if (near(notesInBeat[i].onset, absoluteOnset)) return true;
    }
    return false;
  }

  function planRhythmCounts(notes, totalBeats) {
    var events = [];
    var beats = Math.max(0, Math.round(Number(totalBeats) || 0));
    var b;
    for (b = 0; b < beats; b++) {
      events.push({
        onset: b,
        syllable: beatSyllable(b),
        kind: "beat",
        beat: (b % 4) + 1
      });
      var inBeat = notesStartingInBeat(notes, b);
      var grid = pickGrid(inBeat);
      var map = GRID_MAP[grid] || GRID_MAP.sixteenth;
      var m;
      for (m = 0; m < map.length; m++) {
        var frac = map[m][0];
        var syl = map[m][1];
        var at = b + frac;
        if (hasHitAt(inBeat, at)) {
          events.push({
            onset: at,
            syllable: syl,
            kind: "sub",
            grid: grid
          });
        }
      }
    }
    return events;
  }

  global.DrumCount = {
    EPS: EPS,
    FILES: COUNT_FILES,
    GRID_MAP: GRID_MAP,
    beatSyllable: beatSyllable,
    pickGrid: pickGrid,
    planRhythmCounts: planRhythmCounts
  };
})(window);
