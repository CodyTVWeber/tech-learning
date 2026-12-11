(function (global) {
  "use strict";

  function playable(notes) {
    return (notes || []).filter(function (n) { return !n.rest; });
  }

  function countJudge(notes, word) {
    return playable(notes).filter(function (n) { return n.judge === word; }).length;
  }

  function mean(values) {
    if (!values.length) return 0;
    var sum = 0;
    values.forEach(function (v) { sum += v; });
    return sum / values.length;
  }

  function leanWord(offsetMs) {
    if (offsetMs < -22) return "early";
    if (offsetMs > 22) return "late";
    return "steady";
  }

  function markWord(hitRate) {
    if (hitRate >= 0.85) return "locked";
    if (hitRate >= 0.5) return "steady";
    return "trying";
  }

  function velBucket(dynamic) {
    if (dynamic === "pp" || dynamic === "p") return "p";
    if (dynamic === "f" || dynamic === "ff") return "f";
    return "mf";
  }

  function summarize(notes, extras, bestStreak) {
    var need = playable(notes);
    var perfect = countJudge(notes, "Perfect");
    var good = countJudge(notes, "Good");
    var hand = countJudge(notes, "Hand");
    var miss = countJudge(notes, "Miss") + hand;
    var landed = perfect + good;
    var hitRate = need.length ? landed / need.length : 0;
    var offsets = need.filter(function (n) {
      return n.offsetMs != null && (n.judge === "Perfect" || n.judge === "Good");
    }).map(function (n) { return n.offsetMs; });
    var avg = mean(offsets);
    var stickNeed = need.filter(function (n) { return n.stick === "R" || n.stick === "L"; });
    var stickHit = stickNeed.filter(function (n) {
      return n.hand && n.hand === n.stick && (n.judge === "Perfect" || n.judge === "Good");
    }).length;
    var dynNeed = need.filter(function (n) {
      var bucket = velBucket(n.dynamic);
      return n.accent || bucket === "p" || bucket === "f";
    });
    var dynHit = dynNeed.filter(function (n) {
      if (!(n.judge === "Perfect" || n.judge === "Good")) return false;
      if (!n.vel) return false;
      return velBucket(n.vel) === velBucket(n.dynamic);
    }).length;
    return {
      need: need.length,
      perfect: perfect,
      good: good,
      miss: miss,
      handMiss: hand,
      extra: extras || 0,
      landed: landed,
      hitRate: hitRate,
      lean: leanWord(avg),
      avgMs: Math.round(avg),
      bestStreak: bestStreak || 0,
      mark: markWord(hitRate),
      stickNeed: stickNeed.length,
      stickHit: stickHit,
      dynNeed: dynNeed.length,
      dynHit: dynHit
    };
  }

  function tip(summary, exercise) {
    var kind = (exercise && exercise.kind) || "line";
    if (summary.need && summary.landed === 0) {
      return "Listen to the clicks once, then tap with the notes. The drum will wait.";
    }
    if (summary.extra >= 3) {
      return "Extra taps sat in the rests. Leave the quiet beats empty.";
    }
    if (summary.lean === "early" && summary.landed) {
      return "The taps arrived a little early. Ride the click and land with it.";
    }
    if (summary.lean === "late" && summary.landed) {
      return "The taps sat behind the click. Meet the beat on the nose.";
    }
    if (summary.miss >= 3 && kind === "rudiment") {
      return "Slow the clicks and say the sticking out loud, then tap.";
    }
    if (summary.handMiss || (summary.stickNeed && summary.stickHit < summary.stickNeed / 2)) {
      return "Watch the R and L under the notes. The left pad is L. The right pad is R. Wrong-hand taps count as misses.";
    }
    if (summary.dynNeed && summary.dynHit < summary.dynNeed / 2) {
      return "Center of each pad is an accent. The rim is a quiet ghost.";
    }
    if (summary.miss >= 3 && kind === "lesson") {
      return "Keep the backbeat on two and four. Ghost notes stay small.";
    }
    if (summary.hitRate >= 0.85) {
      return "The line stayed with you. Try a hair faster, or the next piece.";
    }
    return "Tap the bright notes again. Leave the rests and the late edges.";
  }

  function praise(summary) {
    if (summary.landed === 0) return "";
    if (summary.mark === "locked") return "The shed kept a locked mark.";
    if (summary.mark === "steady") return "A steady mark is saved.";
    return "A trying mark is saved. The line will wait.";
  }

  function landedLine(summary) {
    var line = "Landed " + summary.landed + " of " + summary.need + ".";
    if (summary.bestStreak) line += " Longest streak " + summary.bestStreak + ".";
    return line;
  }

  function stickLine(summary) {
    if (!summary || !summary.stickNeed) return "";
    var line = "Sticking: " + summary.stickHit + " of " + summary.stickNeed + " hands matched.";
    if (summary.handMiss) line += " " + summary.handMiss + " wrong-hand.";
    return line;
  }

  function dynLine(summary) {
    if (!summary || !summary.dynNeed) return "";
    return "Dynamics: " + summary.dynHit + " of " + summary.dynNeed + " accents and ghosts matched.";
  }

  global.DrumScore = {
    summarize: summarize,
    tip: tip,
    praise: praise,
    landedLine: landedLine,
    stickLine: stickLine,
    dynLine: dynLine,
    markWord: markWord,
    velBucket: velBucket
  };
})(window);
