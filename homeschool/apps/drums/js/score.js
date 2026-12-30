(function (global) {
  "use strict";

  var TIMING_WEIGHT = 50;
  var STICK_WEIGHT = 25;
  var DYN_WEIGHT = 25;
  /* Pass bar: 1★ ≥75, 2★ ≥85, 3★ ≥92. Below 75 does not pass. */
  var STAR_THREE = 92;
  var STAR_TWO = 85;
  var STAR_ONE = 75;
  var BUCKET_RANK = { p: 0, mf: 1, f: 2 };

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
    if (hitRate >= 0.92) return "mastered";
    if (hitRate >= 0.75) return "steady";
    return "trying";
  }

  function velBucket(dynamic) {
    if (dynamic === "pp" || dynamic === "p") return "p";
    if (dynamic === "f" || dynamic === "ff") return "f";
    return "mf";
  }

  function dynWord(want, got) {
    if (!want || !got) return "";
    var w = velBucket(want);
    var g = velBucket(got);
    if (w === g) return "match";
    if ((BUCKET_RANK[g] || 0) < (BUCKET_RANK[w] || 0)) return "soft";
    return "loud";
  }

  function dynLiveLabel(word) {
    if (word === "match") return "Volume good";
    if (word === "soft") return "Too soft";
    if (word === "loud") return "Too loud";
    return "";
  }

  function timingLiveLabel(word) {
    if (word === "Perfect") return "Note on time";
    if (word === "Good") return "Note close";
    if (word === "Hand") return "Wrong hand";
    if (word === "Miss") return "Missed note";
    return "";
  }

  function liveAria(timing, dyn, want, got) {
    var parts = [];
    var t = timingLiveLabel(timing) || timing;
    var d = dynLiveLabel(dyn);
    if (t) parts.push(t);
    if (d) parts.push(d);
    if (want && got) parts.push("Want " + want + ", played " + got);
    return parts.join(". ");
  }

  function rateOrNull(hit, need) {
    if (!need) return null;
    return hit / need;
  }

  function compositeScore(summary) {
    var t = summary && summary.need ? summary.landed / summary.need : 0;
    var hasStick = !!(summary && summary.stickNeed);
    var hasDyn = !!(summary && summary.dynNeed);
    var tw = TIMING_WEIGHT;
    var sw = hasStick ? STICK_WEIGHT : 0;
    var dw = hasDyn ? DYN_WEIGHT : 0;
    if (!hasStick) tw += STICK_WEIGHT;
    if (!hasDyn) tw += DYN_WEIGHT;
    var s = hasStick ? summary.stickHit / summary.stickNeed : 0;
    var d = hasDyn ? summary.dynHit / summary.dynNeed : 0;
    return Math.round((t * tw + s * sw + d * dw));
  }

  function starRating(composite) {
    var n = Number(composite);
    if (!isFinite(n)) n = 0;
    if (n >= STAR_THREE) return 3;
    if (n >= STAR_TWO) return 2;
    if (n >= STAR_ONE) return 1;
    return 0;
  }

  function letterGrade(composite) {
    var n = Number(composite);
    if (!isFinite(n)) n = 0;
    if (n >= 97) return "A+";
    if (n >= 92) return "A";
    if (n >= 89) return "B+";
    if (n >= 85) return "B";
    if (n >= 80) return "C+";
    if (n >= 75) return "C";
    return "";
  }

  function passed(composite) {
    return starRating(composite) >= 1;
  }

  function starWord(stars) {
    if (stars === 1) return "one star";
    if (stars === 2) return "two stars";
    if (stars === 3) return "three stars";
    return "zero stars";
  }

  function tierFromStars(stars) {
    if (stars >= 3) return "gold";
    if (stars >= 2) return "silver";
    if (stars >= 1) return "bronze";
    return "";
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
    var summary = {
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
      dynHit: dynHit,
      timingRate: hitRate,
      stickRate: rateOrNull(stickHit, stickNeed.length),
      dynRate: rateOrNull(dynHit, dynNeed.length)
    };
    summary.composite = compositeScore(summary);
    summary.stars = starRating(summary.composite);
    summary.grade = letterGrade(summary.composite);
    summary.passed = passed(summary.composite);
    summary.timingStars = starRating(Math.round((summary.timingRate || 0) * 100));
    summary.stickStars = summary.stickNeed ? starRating(Math.round((summary.stickRate || 0) * 100)) : null;
    summary.dynStars = summary.dynNeed ? starRating(Math.round((summary.dynRate || 0) * 100)) : null;
    return summary;
  }

  function tip(summary, exercise) {
    var kind = (exercise && exercise.kind) || "line";
    if (summary.need && summary.landed === 0) {
      return "Listen to the clicks once, then tap with the notes.";
    }
    if (summary.extra >= 3) {
      return "Extra taps sat in the rests. Leave the quiet beats empty.";
    }
    if (summary.lean === "early" && summary.landed) {
      return "A little early. Ride the click.";
    }
    if (summary.lean === "late" && summary.landed) {
      return "A little late. Meet the beat.";
    }
    if (summary.miss >= 3 && kind === "rudiment") {
      return "Slow the clicks and say the sticking out loud.";
    }
    if (summary.handMiss || (summary.stickNeed && summary.stickHit < summary.stickNeed / 2)) {
      return "Left pad is L. Right pad is R.";
    }
    if (summary.dynNeed && summary.dynHit < summary.dynNeed / 2) {
      return "Top of each pad is accent. Bottom is soft.";
    }
    if (summary.miss >= 3 && kind === "lesson") {
      return "Keep the backbeat on two and four.";
    }
    if (summary.hitRate >= 0.92) {
      return "Locked in. Try a hair faster, or the next piece.";
    }
    if (!summary.passed) {
      return "Aim for 75% or better to pass. Tap the bright notes again.";
    }
    return "Tap the bright notes again. Leave the rests.";
  }

  function praise(summary) {
    if (summary.landed === 0) return "";
    if (summary.mark === "locked") return "Locked mark saved.";
    if (summary.mark === "steady") return "Steady mark saved.";
    return "Trying mark saved.";
  }

  function landedLine(summary) {
    return (summary.landed || 0) + " / " + (summary.need || 0) + " notes";
  }

  function stickLine(summary) {
    if (!summary || !summary.stickNeed) return "";
    return summary.stickHit + " / " + summary.stickNeed + " hands";
  }

  function dynLine(summary) {
    if (!summary || !summary.dynNeed) return "";
    return summary.dynHit + " / " + summary.dynNeed + " volume";
  }

  function ttsSummary(summary, sequence) {
    var parts = [
      "Score " + (summary.composite || 0) + " percent.",
      starWord(summary.stars || 0) + "."
    ];
    if (summary.grade) parts.push("Grade " + summary.grade + ".");
    parts.push((summary.landed || 0) + " of " + (summary.need || 0) + " notes.");
    if (sequence && sequence.status === "next" && sequence.nextTitle) {
      parts.push("Next: " + sequence.nextTitle + ".");
    } else if (sequence && sequence.status === "complete") {
      parts.push("Sequence complete.");
    }
    return parts.join(" ");
  }

  global.DrumScore = {
    summarize: summarize,
    tip: tip,
    praise: praise,
    landedLine: landedLine,
    stickLine: stickLine,
    dynLine: dynLine,
    ttsSummary: ttsSummary,
    markWord: markWord,
    velBucket: velBucket,
    dynWord: dynWord,
    dynLiveLabel: dynLiveLabel,
    timingLiveLabel: timingLiveLabel,
    liveAria: liveAria,
    compositeScore: compositeScore,
    starRating: starRating,
    letterGrade: letterGrade,
    passed: passed,
    tierFromStars: tierFromStars,
    starWord: starWord,
    STAR_THREE: STAR_THREE,
    STAR_TWO: STAR_TWO,
    STAR_ONE: STAR_ONE,
    TIMING_WEIGHT: TIMING_WEIGHT,
    STICK_WEIGHT: STICK_WEIGHT,
    DYN_WEIGHT: DYN_WEIGHT
  };
})(window);
