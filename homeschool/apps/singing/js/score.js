(function (global) {
  "use strict";

  /* Shared music pass bar with drums: 1★ ≥75, 2★ ≥85, 3★ ≥92. */
  var STAR_THREE = 92;
  var STAR_TWO = 85;
  var STAR_ONE = 75;

  function starRating(score) {
    var n = Number(score);
    if (!isFinite(n)) n = 0;
    if (n >= STAR_THREE) return 3;
    if (n >= STAR_TWO) return 2;
    if (n >= STAR_ONE) return 1;
    return 0;
  }

  function letterGrade(score) {
    var n = Number(score);
    if (!isFinite(n)) n = 0;
    if (n >= 97) return "A+";
    if (n >= 92) return "A";
    if (n >= 89) return "B+";
    if (n >= 85) return "B";
    if (n >= 80) return "C+";
    if (n >= 75) return "C";
    return "";
  }

  function passed(score) {
    return starRating(score) >= 1;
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

  /**
   * Score a rhythm echo from expected vs tapped times (ms).
   * Returns { score, stars, grade, passed, hit, need }.
   */
  function scoreRhythm(expected, taps, tolMs) {
    var need = (expected || []).length;
    var tol = tolMs == null ? 280 : tolMs;
    if (!need) {
      return { score: 0, stars: 0, grade: "", passed: false, hit: 0, need: 0 };
    }
    if (!(taps || []).length) {
      return { score: 0, stars: 0, grade: "", passed: false, hit: 0, need: need };
    }
    var got = taps.slice(0, need);
    var g0 = got[0];
    var e0 = expected[0];
    var hit = 0;
    var i;
    var err;
    var errSum = 0;
    for (i = 0; i < need; i++) {
      if (got[i] == null) {
        errSum += tol;
        continue;
      }
      err = Math.abs((got[i] - g0) - (expected[i] - e0));
      errSum += Math.min(tol, err);
      if (err < tol) hit += 1;
    }
    /* Blend hit rate with timing tightness so near-perfect taps can reach 3★. */
    var hitPct = (hit / need) * 100;
    var tightPct = Math.max(0, 100 - (errSum / need / tol) * 100);
    var score = Math.round(hitPct * 0.7 + tightPct * 0.3);
    if (hit === need && tightPct >= 92) score = Math.max(score, 97);
    else if (hit === need && tightPct >= 85) score = Math.max(score, 92);
    else if (hit === need) score = Math.max(score, 85);
    if (score > 100) score = 100;
    if (score < 0) score = 0;
    return {
      score: score,
      stars: starRating(score),
      grade: letterGrade(score),
      passed: passed(score),
      hit: hit,
      need: need
    };
  }

  function fromScore(score) {
    var n = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    return {
      score: n,
      stars: starRating(n),
      grade: letterGrade(n),
      passed: passed(n)
    };
  }

  global.SingingScore = {
    starRating: starRating,
    letterGrade: letterGrade,
    passed: passed,
    starWord: starWord,
    tierFromStars: tierFromStars,
    scoreRhythm: scoreRhythm,
    fromScore: fromScore,
    STAR_THREE: STAR_THREE,
    STAR_TWO: STAR_TWO,
    STAR_ONE: STAR_ONE
  };
})(window);
