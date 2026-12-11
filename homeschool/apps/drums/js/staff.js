(function (global) {
  "use strict";

  var VW = 420;
  var MH = 104;
  var TOP = 8;
  var STAFF_Y = 46;
  var LEFT = 78;
  var RIGHT = 402;
  var BEATS = 4;
  var INK = "#1a1814";
  var ACCENT = "#c4923a";

  function measureCount(totalBeats) {
    return Math.max(1, Math.ceil((totalBeats || 0) / BEATS));
  }

  function beatInBar(onset) {
    return onset - Math.floor(onset / BEATS) * BEATS;
  }

  function xForBeat(beatInPage) {
    var b = Math.max(0, Math.min(BEATS, beatInPage));
    return LEFT + (b / BEATS) * (RIGHT - LEFT);
  }

  function yStaff(m) {
    return TOP + m * MH + STAFF_Y;
  }

  function playheadPoint(absBeat, totalBeats) {
    var measures = measureCount(totalBeats);
    var beat = Math.max(0, absBeat);
    var m = Math.floor(beat / BEATS);
    if (m >= measures) m = measures - 1;
    if (m < 0) m = 0;
    var inBar = Math.min(BEATS - 0.001, beat - m * BEATS);
    var y = yStaff(m);
    return { x: xForBeat(inBar), y1: y - 32, y2: y + 34, measure: m };
  }

  function esc(text) {
    return String(text).replace(/[&<>]/g, function (c) {
      return c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;";
    });
  }

  function headFill(note, hollow) {
    if (note.judge === "Perfect") return "#2c6b4c";
    if (note.judge === "Good") return "#b56a24";
    if (hollow) return "#f6f1e6";
    return INK;
  }

  function drawHead(x, y, note, scale) {
    var rx = 10.5 * scale;
    var ry = 7.6 * scale;
    var hollow = note.beats >= 2 && note.judge !== "Perfect" && note.judge !== "Good";
    var fill = headFill(note, hollow);
    var stroke = hollow ? INK : fill;
    var lit = note.judge === "Perfect" || note.judge === "Good";
    var ring = lit
      ? '<circle cx="' + x + '" cy="' + y + '" r="' + (15.5 * scale) +
        '" fill="none" stroke="' + fill + '" stroke-width="' + (1.8 * scale) + '"/>'
      : "";
    return ring +
      '<ellipse class="head" data-i="' + note.i + '" cx="' + x + '" cy="' + y +
      '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" stroke="' + stroke +
      '" stroke-width="' + (hollow ? 2 * scale : 0) +
      '" transform="rotate(-26 ' + x + " " + y + ')"/>';
  }

  function stemX(x, scale) {
    return x + 8.4 * scale;
  }

  function stemTop(y, scale) {
    return y - 38 * scale;
  }

  function drawStem(x, y, scale) {
    var sx = stemX(x, scale);
    return '<line x1="' + sx + '" y1="' + y + '" x2="' + sx + '" y2="' + stemTop(y, scale) +
      '" stroke="' + INK + '" stroke-width="' + (2.1 * scale) + '" stroke-linecap="round"/>';
  }

  function drawFlag(x, y, scale) {
    var sx = stemX(x, scale);
    var top = stemTop(y, scale);
    return '<path d="M' + sx + " " + top +
      " C " + (sx + 15 * scale) + " " + (top + 7 * scale) +
      ", " + (sx + 17 * scale) + " " + (top + 20 * scale) +
      ", " + (sx + 3 * scale) + " " + (top + 27 * scale) +
      '" fill="none" stroke="' + INK + '" stroke-width="' + (2.1 * scale) +
      '" stroke-linecap="round"/>';
  }

  function drawMarker(x, y, note, scale, place) {
    var word = note.judge || "";
    var fill = word === "Perfect" ? "#2c6b4c" : word === "Good" ? "#8a4e12" : word === "Miss" ? "#8a3333" : "transparent";
    var dy = (place === "above" ? -48 : 36) * scale;
    return '<text class="marker" data-i="' + note.i + '" x="' + x + '" y="' + (y + dy) +
      '" text-anchor="middle" font-size="' + (10.5 * scale) +
      '" font-family="Trebuchet MS, Segoe UI, sans-serif" font-weight="700" fill="' + fill + '">' +
      esc(word) + "</text>";
  }

  function drawRest(x, y, scale) {
    var s = scale * 0.52;
    function P(tx, ty) {
      return (x + (tx - 56) * s).toFixed(1) + " " + (y + (ty - 75) * s).toFixed(1);
    }
    var d = "M" + P(64, 22) +
      "C" + P(52, 20) + " " + P(44, 30) + " " + P(54, 36) +
      "C" + P(64, 42) + " " + P(72, 46) + " " + P(62, 56) +
      "L" + P(46, 74) +
      "C" + P(40, 82) + " " + P(48, 90) + " " + P(58, 86) +
      "C" + P(70, 82) + " " + P(66, 98) + " " + P(52, 104) +
      "C" + P(42, 108) + " " + P(40, 100) + " " + P(48, 96);
    return '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' +
      (5.6 * s).toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  }

  function percussionClef(y) {
    return '<rect x="18" y="' + (y - 22) + '" width="6" height="44" rx="0.5" fill="' + INK + '"/>' +
      '<rect x="28" y="' + (y - 22) + '" width="6" height="44" rx="0.5" fill="' + INK + '"/>' +
      '<text x="46" y="' + (y - 4) + '" font-size="20" font-family="Georgia, Palatino Linotype, serif" font-weight="700" fill="' + INK + '">4</text>' +
      '<text x="46" y="' + (y + 16) + '" font-size="20" font-family="Georgia, Palatino Linotype, serif" font-weight="700" fill="' + INK + '">4</text>';
  }

  function drawNotes(notes, xOf, yOf, scale, showWords) {
    var html = "";
    var i = 0;
    while (i < notes.length) {
      var note = notes[i];
      if (!note.rest && note.beats === 0.5) {
        var run = [note];
        var j = i + 1;
        var bar = Math.floor(note.onset + 1e-6);
        while (j < notes.length && !notes[j].rest && notes[j].beats === 0.5 &&
          Math.floor(notes[j].onset + 1e-6) === bar) {
          run.push(notes[j]);
          j += 1;
        }
        if (run.length >= 2) {
          var first = run[0];
          var last = run[run.length - 1];
          html += '<line x1="' + stemX(xOf(first), scale) + '" y1="' + stemTop(yOf(first), scale) +
            '" x2="' + stemX(xOf(last), scale) + '" y2="' + stemTop(yOf(last), scale) +
            '" stroke="' + INK + '" stroke-width="' + (4.2 * scale) + '" stroke-linecap="butt"/>';
          run.forEach(function (n, idx) {
            var x = xOf(n);
            var y = yOf(n);
            html += drawHead(x, y, n, scale) + drawStem(x, y, scale) +
              (showWords ? drawMarker(x, y, n, scale, idx % 2 === 1 ? "below" : "above") : "");
          });
        } else {
          var x = xOf(note);
          var y = yOf(note);
          html += drawHead(x, y, note, scale) + drawStem(x, y, scale) + drawFlag(x, y, scale) +
            (showWords ? drawMarker(x, y, note, scale, "below") : "");
        }
        i = j;
      } else {
        var nx = xOf(note);
        var ny = yOf(note);
        if (note.rest) html += drawRest(nx, ny, scale);
        else {
          html += drawHead(nx, ny, note, scale) + drawStem(nx, ny, scale);
          if (showWords) html += drawMarker(nx, ny, note, scale, "below");
        }
        i += 1;
      }
    }
    return html;
  }

  function xOfNote(n) {
    return xForBeat(beatInBar(n.onset));
  }

  function yOfNote(n) {
    return yStaff(Math.floor(n.onset / BEATS));
  }

  function measureLayer(m, current) {
    var y0 = TOP + m * MH;
    var y = yStaff(m);
    var cur = current === m ? "1" : "0";
    var ticks = "";
    var b;
    for (b = 0; b < BEATS; b++) {
      var tx = xForBeat(b);
      ticks += '<line x1="' + tx + '" y1="' + (y - 6) + '" x2="' + tx + '" y2="' + (y + 6) +
        '" stroke="' + INK + '" stroke-width="1" opacity="0.28"/>';
      ticks += '<text x="' + tx + '" y="' + (y0 + MH - 14) +
        '" text-anchor="middle" font-size="10" font-family="Trebuchet MS, Segoe UI, sans-serif" fill="' + INK +
        '" opacity="0.45">' + (b + 1) + "</text>";
    }
    return '<g class="measure" data-m="' + m + '">' +
      '<rect class="measure-bg" data-m="' + m + '" data-current="' + cur + '" x="10" y="' + y0 +
      '" width="400" height="' + (MH - 6) + '" rx="4" fill="' + ACCENT + '" opacity="' +
      (current === m ? "0.12" : "0") + '"/>' +
      '<text x="16" y="' + (y0 + 16) + '" font-size="11" font-family="Trebuchet MS, Segoe UI, sans-serif" fill="' + INK +
      '" opacity="0.5">' + (m + 1) + "</text>" +
      percussionClef(y) +
      '<line x1="14" y1="' + y + '" x2="' + RIGHT + '" y2="' + y + '" stroke="' + INK + '" stroke-width="2.1"/>' +
      '<line x1="' + RIGHT + '" y1="' + (y - 26) + '" x2="' + RIGHT + '" y2="' + (y + 26) +
      '" stroke="' + INK + '" stroke-width="2.1"/>' +
      ticks +
      "</g>";
  }

  function chartSVG(notes, totalBeats, playheadBeat, opts) {
    opts = opts || {};
    var measures = measureCount(totalBeats);
    var vh = TOP + measures * MH + 6;
    var pt = playheadPoint(playheadBeat, totalBeats);
    var body = "";
    var m;
    for (m = 0; m < measures; m++) body += measureLayer(m, pt.measure);
    body += drawNotes(notes || [], xOfNote, yOfNote, 1, opts.showWords !== false);
    body += '<line id="playhead" x1="' + pt.x + '" y1="' + pt.y1 + '" x2="' + pt.x + '" y2="' + pt.y2 +
      '" stroke="' + ACCENT + '" stroke-width="3" stroke-linecap="round"/>';
    return '<svg id="staff" viewBox="0 0 ' + VW + " " + vh +
      '" role="img" aria-label="Snare staff, ' + measures + ' measures">' + body + "</svg>";
  }

  function pageSVG(pageNotes, playheadBeat, turn) {
    var notes = pageNotes || [];
    var last = 0;
    notes.forEach(function (n) {
      var end = n.onset + n.beats;
      if (end > last) last = end;
    });
    return chartSVG(notes, Math.max(BEATS, last), playheadBeat, { showWords: true, turn: turn });
  }

  function summarySVG(notes, totalBeats) {
    return chartSVG(notes, totalBeats, 0, { showWords: true });
  }

  global.DrumStaff = {
    BEATS: BEATS,
    xForBeat: xForBeat,
    measureCount: measureCount,
    playheadPoint: playheadPoint,
    chartSVG: chartSVG,
    pageSVG: pageSVG,
    summarySVG: summarySVG
  };
})(window);
