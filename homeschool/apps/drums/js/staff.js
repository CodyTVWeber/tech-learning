(function (global) {
  "use strict";

  var VW = 420;
  var MH = 126;
  var TOP = 4;
  var STAFF_Y = 70;
  var TAG_H = 18;
  /* Fixed pill width = longest live label ("Next page") so measure switches
     never resize or slide the badge lane (right-aligned variable widths caused CLS). */
  var TAG_W = 68;
  var LEFT = 78;
  var RIGHT = 402;
  var PAPER_X = 10;
  var PAPER_W = 400;
  var BEATS = 4;
  var PAGE = 4;
  var PAGE_MAX = 12;
  var INK = "#141210";
  var ACCENT = "#b45a16";
  var NOW = "#c2410c";
  var PAPER = "#fbf6ea";
  var END = "#2c3640";
  var EPS = 1e-6;

  function measureCount(totalBeats) {
    var beats = Number(totalBeats) || 0;
    var bars = beats / BEATS;
    if (Math.abs(bars - Math.round(bars)) < 1e-3) return Math.max(1, Math.round(bars));
    return Math.max(1, Math.ceil(bars));
  }

  function beatInBar(onset) {
    return onset - Math.floor(onset / BEATS) * BEATS;
  }

  function xForBeat(beatInPage) {
    var b = Math.max(0, Math.min(BEATS, beatInPage));
    return LEFT + (b / BEATS) * (RIGHT - LEFT);
  }

  function yStaff(slot) {
    return TOP + slot * MH + STAFF_Y;
  }

  function playheadPoint(absBeat, totalBeats, slot) {
    var measures = measureCount(totalBeats);
    var beat = Math.max(0, absBeat);
    var m = Math.floor(beat / BEATS);
    if (m >= measures) m = measures - 1;
    if (m < 0) m = 0;
    var inBar = Math.min(BEATS - 0.001, beat - m * BEATS);
    var row = slot == null ? 0 : slot;
    var y = yStaff(row);
    return { x: xForBeat(inBar), y: y, y1: y - 32, y2: y + 42, measure: m, inBar: inBar, slot: row };
  }

  function esc(text) {
    return String(text).replace(/[&<>]/g, function (c) {
      return c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;";
    });
  }

  function isGhost(note) {
    return note.dynamic === "pp" || note.dynamic === "p";
  }

  function isLoud(note) {
    return note.dynamic === "f" || note.dynamic === "ff" || !!note.accent;
  }

  function dynScale(note) {
    var d = note && note.dynamic;
    if (d === "pp") return 0.58;
    if (d === "p") return 0.7;
    if (d === "mp") return 0.86;
    if (d === "f") return 1.22;
    if (d === "ff") return 1.42;
    return 1;
  }

  function dynInk(note) {
    var d = note && note.dynamic;
    if (d === "pp" || d === "p") return "#1d4f93";
    if (d === "f" || d === "ff") return "#9b1c12";
    return INK;
  }

  function noteBase(beats) {
    var b = Number(beats) || 0;
    if (Math.abs(b - 3) < 0.05) return { base: 2, dots: 1 };
    if (Math.abs(b - 1.5) < 0.05) return { base: 1, dots: 1 };
    if (Math.abs(b - 0.75) < 0.04) return { base: 0.5, dots: 1 };
    if (Math.abs(b - 0.375) < 0.03) return { base: 0.25, dots: 1 };
    return { base: b, dots: 0 };
  }

  function isSixteenth(note) {
    return !note.rest && Math.abs(noteBase(note.beats).base - 0.25) < EPS;
  }

  function isEighth(note) {
    return !note.rest && Math.abs(noteBase(note.beats).base - 0.5) < EPS;
  }

  function isThirtySecond(note) {
    return !note.rest && Math.abs(note.beats - 0.125) < 0.02;
  }

  function isTriplet(note) {
    return !note.rest && Math.abs(note.beats - 1 / 3) < 0.02;
  }

  function isSextuplet(note) {
    return !note.rest && Math.abs(note.beats - 1 / 6) < 0.02;
  }

  function aligned(onset, grid) {
    var q = onset / grid;
    return Math.abs(q - Math.round(q)) < 1e-4;
  }

  function restKind(beats) {
    var b = Number(beats) || 0;
    if (Math.abs(b - 4) < 0.12) return "whole";
    if (Math.abs(b - 2) < 0.12) return "half";
    if (Math.abs(b - 1) < 0.12) return "quarter";
    if (Math.abs(b - 0.5) < 0.08) return "eighth";
    if (Math.abs(b - 0.25) < 0.06) return "sixteenth";
    if (Math.abs(b - 0.125) < 0.04) return "thirtysecond";
    if (Math.abs(b - 3) < 0.12) return "half";
    if (Math.abs(b - 1.5) < 0.12) return "quarter";
    if (Math.abs(b - 0.75) < 0.08) return "eighth";
    return "quarter";
  }

  function nextRestValue(onset, left) {
    var vals = [4, 2, 1, 0.5, 0.25, 0.125];
    var i;
    var pos = onset - Math.floor(onset / BEATS + EPS) * BEATS;
    if (pos < 0) pos += BEATS;
    for (i = 0; i < vals.length; i++) {
      var v = vals[i];
      if (v > left + 1e-4) continue;
      if (v >= 4 - EPS) {
        if (pos < 1e-4) return 4;
        continue;
      }
      if (v >= 2 - EPS) {
        if (pos < 1e-4 || Math.abs(pos - 2) < 1e-4) return 2;
        continue;
      }
      if (aligned(onset, v)) return v;
    }
    return Math.min(left, 0.125);
  }

  function splitRest(onset, beats) {
    var out = [];
    var t = Number(onset) || 0;
    var left = Number(beats) || 0;
    var guard = 0;
    while (left > 1e-6 && guard < 32) {
      var take = nextRestValue(t, left);
      if (take < 1e-6) break;
      out.push({ onset: t, beats: take });
      t += take;
      left -= take;
      guard += 1;
    }
    return out;
  }

  function headFill(note, hollow) {
    if (note.judge === "Perfect") return "#2c6b4c";
    if (note.judge === "Good") return "#b56a24";
    if (hollow) return "#f6f1e6";
    return dynInk(note);
  }

  function drawHead(x, y, note, scale) {
    var ds = dynScale(note);
    var rx = 10.5 * scale * ds;
    var ry = 7.6 * scale * ds;
    var hollow = note.beats >= 2 && note.judge !== "Perfect" && note.judge !== "Good";
    var fill = headFill(note, hollow);
    var stroke = hollow ? dynInk(note) : fill;
    var lit = note.judge === "Perfect" || note.judge === "Good";
    var dyn = note.dynamic || "mf";
    var ring = lit
      ? '<circle cx="' + x + '" cy="' + y + '" r="' + (15.5 * scale * Math.max(1, ds)) +
        '" fill="none" stroke="' + fill + '" stroke-width="' + (1.8 * scale) + '"/>'
      : "";
    var sw = hollow ? 2 * scale : (isLoud(note) ? 2.2 * scale : (isGhost(note) ? 1.6 * scale : 0));
    return ring +
      '<ellipse class="head" data-i="' + note.i + '" data-dyn="' + esc(dyn) +
      '" cx="' + x + '" cy="' + y +
      '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '" stroke="' + stroke +
      '" stroke-width="' + sw +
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

  function drawFlag(x, y, scale, extra) {
    var sx = stemX(x, scale);
    var top = stemTop(y, scale) + (extra ? 8 * scale : 0);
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

  function otherStick(stick) {
    return stick === "L" ? "R" : "L";
  }

  function drawGrace(x, y, note, scale) {
    var count = note.grace || 0;
    if (!count) return "";
    var html = "";
    var g;
    var graceHand = otherStick(note.stick);
    for (g = 0; g < count; g++) {
      var gx = x - (22 + g * 12) * scale;
      var gy = y;
      var rx = 5.2 * scale;
      var ry = 3.7 * scale;
      var sx = gx + 4.2 * scale;
      html += '<g class="grace" data-grace="' + (g + 1) + '" data-stick="' + esc(graceHand) + '">';
      html += '<ellipse class="grace-head" cx="' + gx + '" cy="' + gy + '" rx="' + rx + '" ry="' + ry +
        '" fill="' + INK + '" transform="rotate(-26 ' + gx + " " + gy + ')"/>';
      html += '<line class="grace-stem" x1="' + sx + '" y1="' + gy + '" x2="' + sx +
        '" y2="' + (gy - 18 * scale) + '" stroke="' + INK + '" stroke-width="' + (1.35 * scale) + '"/>';
      if (g === 0) {
        html += '<line class="grace-slash" x1="' + (sx - 6 * scale) + '" y1="' + (gy - 4 * scale) +
          '" x2="' + (sx + 7 * scale) + '" y2="' + (gy - 14 * scale) + '" stroke="' + INK +
          '" stroke-width="' + (1.7 * scale) + '" stroke-linecap="round"/>';
      }
      html += '<text class="grace-stick" x="' + gx + '" y="' + (gy + 16 * scale) +
        '" text-anchor="middle" font-size="' + (8 * scale) +
        '" font-family="Trebuchet MS, Segoe UI, sans-serif" fill="' + INK + '" opacity="0.7">' +
        esc(graceHand.toLowerCase()) + "</text>";
      html += "</g>";
    }
    return html;
  }

  function stickFill(note) {
    if (note.hand && note.stick && note.hand !== note.stick) return "#8a3333";
    if (note.hand && note.stick && note.hand === note.stick) return "#2c6b4c";
    return INK;
  }

  function drawStick(x, y, note, scale) {
    if (!note.stick) return "";
    return '<text class="stick" data-i="' + note.i + '" data-stick="' + esc(note.stick) + '" x="' + x + '" y="' + (y + 30 * scale) +
      '" text-anchor="middle" font-size="' + (15 * scale) +
      '" font-family="Trebuchet MS, Segoe UI, sans-serif" font-weight="800" fill="' + stickFill(note) +
      '" stroke="#fbf6ea" stroke-width="' + (3 * scale) + '" paint-order="stroke fill">' +
      esc(note.stick) + "</text>";
  }

  function drawAccent(x, y, note, scale) {
    if (!note.accent && !isLoud(note)) return "";
    return '<text class="accent-mark" data-dyn="' + esc(note.dynamic || "f") +
      '" x="' + x + '" y="' + (y - 44 * scale) +
      '" text-anchor="middle" font-size="' + (16 * scale) +
      '" font-family="Georgia, Palatino Linotype, serif" font-weight="700" fill="' +
      dynInk(note) + '">&gt;</text>';
  }

  function drawDynLabel(x, y, note, scale) {
    if (!note.dynamic) return "";
    var loud = isLoud(note);
    var ghost = isGhost(note);
    var size = (loud ? 13 : ghost ? 9 : 11) * scale;
    var grace = note.grace || 0;
    var tx = grace ? x + 16 * scale : x - 18 * scale;
    var anchor = grace ? "start" : "end";
    return '<text class="dyn-label" data-dyn="' + esc(note.dynamic) +
      '" x="' + tx + '" y="' + (y + 5 * scale) +
      '" text-anchor="' + anchor + '" font-size="' + size +
      '" font-family="Georgia, Palatino Linotype, serif" font-style="italic" font-weight="' +
      (loud ? "800" : "600") + '" fill="' + dynInk(note) + '">' +
      esc(note.dynamic) + "</text>";
  }

  function drawDot(x, y, scale, extra) {
    var n = extra || 1;
    var html = "";
    var d;
    for (d = 0; d < n; d++) {
      html += '<circle class="dot" cx="' + (x + (15 + d * 6) * scale) + '" cy="' + (y + 3 * scale) +
        '" r="' + (2.5 * scale) + '" fill="' + INK + '"/>';
    }
    return html;
  }

  function restAttrs(kind, beats) {
    return 'class="rest" data-rest="' + kind + '" data-beats="' + beats + '"';
  }

  function drawEighthRest(x, y, scale, hooks) {
    var s = scale;
    var html = "";
    var h;
    for (h = 0; h < hooks; h++) {
      var cy = y - 10 * s + h * 9 * s;
      var cx = x + 1 * s;
      html += '<path d="M' + cx.toFixed(1) + " " + cy.toFixed(1) +
        " c " + (10 * s).toFixed(1) + " " + (-2 * s).toFixed(1) +
        " " + (14 * s).toFixed(1) + " " + (8 * s).toFixed(1) +
        " " + (2 * s).toFixed(1) + " " + (12 * s).toFixed(1) +
        " c " + (8 * s).toFixed(1) + " " + (-6 * s).toFixed(1) +
        " " + (4 * s).toFixed(1) + " " + (-14 * s).toFixed(1) +
        " " + (-2 * s).toFixed(1) + " " + (-12 * s).toFixed(1) + 'z" fill="' + INK + '"/>';
    }
    html += '<line x1="' + (x + 3 * s).toFixed(1) + '" y1="' + (y - 12 * s).toFixed(1) +
      '" x2="' + (x - 6 * s).toFixed(1) + '" y2="' + (y + 22 * s).toFixed(1) +
      '" stroke="' + INK + '" stroke-width="' + (2.2 * s).toFixed(2) + '" stroke-linecap="round"/>';
    return html;
  }

  function drawRest(x, y, scale, beats) {
    var kind = restKind(beats);
    var s = scale;
    var body = "";
    if (kind === "whole") {
      body = '<rect x="' + (x - 10 * s).toFixed(1) + '" y="' + (y + 2 * s).toFixed(1) +
        '" width="' + (20 * s).toFixed(1) + '" height="' + (8 * s).toFixed(1) +
        '" rx="0.5" fill="' + INK + '"/>';
    } else if (kind === "half") {
      body = '<rect x="' + (x - 10 * s).toFixed(1) + '" y="' + (y - 10 * s).toFixed(1) +
        '" width="' + (20 * s).toFixed(1) + '" height="' + (8 * s).toFixed(1) +
        '" rx="0.5" fill="' + INK + '"/>';
    } else if (kind === "eighth") {
      body = drawEighthRest(x, y, s, 1);
    } else if (kind === "sixteenth") {
      body = drawEighthRest(x, y, s, 2);
    } else if (kind === "thirtysecond") {
      body = drawEighthRest(x, y, s, 3);
    } else {
      var q = s * 0.52;
      function P(tx, ty) {
        return (x + (tx - 56) * q).toFixed(1) + " " + (y + (ty - 75) * q).toFixed(1);
      }
      var d = "M" + P(64, 22) +
        "C" + P(52, 20) + " " + P(44, 30) + " " + P(54, 36) +
        "C" + P(64, 42) + " " + P(72, 46) + " " + P(62, 56) +
        "L" + P(46, 74) +
        "C" + P(40, 82) + " " + P(48, 90) + " " + P(58, 86) +
        "C" + P(70, 82) + " " + P(66, 98) + " " + P(52, 104) +
        "C" + P(42, 108) + " " + P(40, 100) + " " + P(48, 96);
      body = '<path d="' + d + '" fill="none" stroke="' + INK + '" stroke-width="' +
        (5.6 * q).toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    return "<g " + restAttrs(kind, beats) + ">" + body + "</g>";
  }

  function percussionClef(y) {
    return '<rect x="18" y="' + (y - 22) + '" width="6" height="44" rx="0.5" fill="' + INK + '"/>' +
      '<rect x="28" y="' + (y - 22) + '" width="6" height="44" rx="0.5" fill="' + INK + '"/>' +
      '<text x="46" y="' + (y - 5) + '" font-size="18" font-family="Georgia, Palatino Linotype, serif" font-weight="700" fill="' + INK + '">4</text>' +
      '<text x="46" y="' + (y + 15) + '" font-size="18" font-family="Georgia, Palatino Linotype, serif" font-weight="700" fill="' + INK + '">4</text>';
  }

  function tagWidth() {
    return TAG_W;
  }

  function tagFill(opts) {
    if (opts && opts.endSlot) return "#3a4450";
    if (opts && opts.isNow) return NOW;
    return "#2a241c";
  }

  function tagInk(opts) {
    if (opts && opts.endSlot) return "#f4ead6";
    if (opts && opts.isNow) return "#fff7ec";
    return PAPER;
  }

  function drawMeasureTag(tag, y0, opts) {
    opts = opts || {};
    var t = String(tag || "");
    var w = TAG_W;
    var h = 14;
    var x = PAPER_X + PAPER_W - 8 - w;
    var y = y0 + 3;
    var show = t ? "1" : "0";
    return '<g class="measure-tag-lane" data-has="' + show + '" pointer-events="none">' +
      '<rect class="measure-tag-pill" x="' + x.toFixed(1) + '" y="' + y + '" width="' + w + '" height="' + h +
      '" rx="7" fill="' + tagFill(opts) + '" opacity="' + (t ? "1" : "0") + '"/>' +
      '<text class="measure-tag" x="' + (x + w / 2).toFixed(1) + '" y="' + (y + 10.5) +
      '" text-anchor="middle" font-size="9" font-family="Trebuchet MS, Segoe UI, sans-serif" font-weight="700" fill="' +
      tagInk(opts) + '" opacity="' + (t ? "1" : "0") + '">' + esc(t) + "</text>" +
      "</g>";
  }

  function applyMeasureTag(el, tag, opts) {
    if (!el) return;
    opts = opts || {};
    var tagEl = el.querySelector(".measure-tag");
    var pill = el.querySelector(".measure-tag-pill");
    var lane = el.querySelector(".measure-tag-lane");
    var bg = el.querySelector(".measure-bg");
    if (!tagEl || !pill) return;
    var t = String(tag || "");
    var y0 = bg ? Number(bg.getAttribute("y")) || 0 : 0;
    var w = TAG_W;
    var h = 14;
    var x = PAPER_X + PAPER_W - 8 - w;
    var y = y0 + 3;
    tagEl.textContent = t;
    tagEl.setAttribute("x", (x + w / 2).toFixed(1));
    tagEl.setAttribute("y", String(y + 10.5));
    tagEl.setAttribute("fill", tagInk(opts));
    tagEl.setAttribute("opacity", t ? "1" : "0");
    pill.setAttribute("x", x.toFixed(1));
    pill.setAttribute("y", String(y));
    pill.setAttribute("width", String(w));
    pill.setAttribute("height", String(h));
    pill.setAttribute("fill", tagFill(opts));
    pill.setAttribute("opacity", t ? "1" : "0");
    if (lane) lane.setAttribute("data-has", t ? "1" : "0");
  }

  function ornaments(x, y, note, scale, showWords, place) {
    return drawGrace(x, y, note, scale) +
      drawStick(x, y, note, scale) +
      drawAccent(x, y, note, scale) +
      drawDynLabel(x, y, note, scale) +
      (showWords ? drawMarker(x, y, note, scale, place) : "");
  }

  function beamRun(run, xOf, yOf, scale, showWords, beams, tuplet) {
    var html = "";
    var first = run[0];
    var last = run[run.length - 1];
    var k;
    for (k = 0; k < beams; k++) {
      var drop = k * 7 * scale;
      html += '<line x1="' + stemX(xOf(first), scale) + '" y1="' + (stemTop(yOf(first), scale) + drop) +
        '" x2="' + stemX(xOf(last), scale) + '" y2="' + (stemTop(yOf(last), scale) + drop) +
        '" stroke="' + INK + '" stroke-width="' + (4.2 * scale) + '" stroke-linecap="butt"/>';
    }
    if (tuplet) {
      var tx1 = xOf(first);
      var tx2 = xOf(last);
      var ty = stemTop(yOf(first), scale) - 10 * scale;
      html += '<line x1="' + tx1 + '" y1="' + ty + '" x2="' + tx2 + '" y2="' + ty +
        '" stroke="' + INK + '" stroke-width="' + (1.4 * scale) + '"/>';
      html += '<text class="tuplet" data-tuplet="' + tuplet + '" x="' + ((tx1 + tx2) / 2) + '" y="' + (ty - 4 * scale) +
        '" text-anchor="middle" font-size="' + (11 * scale) +
        '" font-family="Trebuchet MS, Segoe UI, sans-serif" font-weight="700" fill="' + INK + '">' +
        tuplet + "</text>";
    }
    run.forEach(function (n, idx) {
      var x = xOf(n);
      var y = yOf(n);
      var dots = noteBase(n.beats).dots;
      html += drawHead(x, y, n, scale) + drawStem(x, y, scale) +
        (dots ? drawDot(x, y, scale, dots) : "") +
        ornaments(x, y, n, scale, showWords, idx % 2 === 1 ? "below" : "above");
    });
    return html;
  }

  function collectRun(notes, i, pred) {
    var run = [notes[i]];
    var j = i + 1;
    var beat = Math.floor(notes[i].onset + EPS);
    while (j < notes.length && pred(notes[j]) && Math.floor(notes[j].onset + EPS) === beat) {
      run.push(notes[j]);
      j += 1;
    }
    return { run: run, next: j };
  }

  function drawOneNote(note, xOf, yOf, scale, showWords, flags) {
    var x = xOf(note);
    var y = yOf(note);
    var dots = noteBase(note.beats).dots;
    var html = drawHead(x, y, note, scale) + drawStem(x, y, scale);
    var f;
    for (f = 0; f < (flags || 0); f++) html += drawFlag(x, y, scale, f > 0);
    if (dots) html += drawDot(x, y, scale, dots);
    html += ornaments(x, y, note, scale, showWords, "below");
    return html;
  }

  function expandRests(notes) {
    var out = [];
    (notes || []).forEach(function (n) {
      if (!n.rest) {
        out.push(n);
        return;
      }
      if (n.beats <= 1e-6) return;
      var parts = splitRest(n.onset, n.beats);
      parts.forEach(function (p) {
        out.push({
          i: n.i,
          rest: true,
          beats: p.beats,
          onset: p.onset,
          judge: n.judge,
          stick: null,
          accent: false,
          grace: 0
        });
      });
    });
    return out;
  }

  function drawNotes(notes, xOf, yOf, scale, showWords) {
    var html = "";
    var list = expandRests(notes);
    var i = 0;
    while (i < list.length) {
      var note = list[i];
      if (note.rest) {
        html += drawRest(xOf(note), yOf(note), scale, note.beats);
        i += 1;
      } else if (isThirtySecond(note)) {
        var th = collectRun(list, i, isThirtySecond);
        if (th.run.length >= 2) html += beamRun(th.run, xOf, yOf, scale, showWords, 3);
        else html += drawOneNote(note, xOf, yOf, scale, showWords, 3);
        i = th.next;
      } else if (isSextuplet(note)) {
        var sx = collectRun(list, i, isSextuplet);
        if (sx.run.length >= 2) html += beamRun(sx.run, xOf, yOf, scale, showWords, 2, 6);
        else html += drawOneNote(note, xOf, yOf, scale, showWords, 2);
        i = sx.next;
      } else if (isSixteenth(note)) {
        var six = collectRun(list, i, isSixteenth);
        if (six.run.length >= 2) html += beamRun(six.run, xOf, yOf, scale, showWords, 2);
        else html += drawOneNote(note, xOf, yOf, scale, showWords, 2);
        i = six.next;
      } else if (isTriplet(note)) {
        var tr = collectRun(list, i, isTriplet);
        if (tr.run.length >= 2) html += beamRun(tr.run, xOf, yOf, scale, showWords, 1, 3);
        else html += drawOneNote(note, xOf, yOf, scale, showWords, 1);
        i = tr.next;
      } else if (isEighth(note)) {
        var run = collectRun(list, i, isEighth);
        if (run.run.length >= 2) html += beamRun(run.run, xOf, yOf, scale, showWords, 1);
        else html += drawOneNote(note, xOf, yOf, scale, showWords, 1);
        i = run.next;
      } else {
        html += drawOneNote(note, xOf, yOf, scale, showWords, 0);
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

  function hasSticking(notes, m) {
    return (notes || []).some(function (n) {
      return Math.floor(n.onset / BEATS) === m && (n.stick || n.judge);
    });
  }

  function notesInBar(notes, m) {
    return (notes || []).filter(function (n) {
      return Math.floor(n.onset / BEATS) === m;
    });
  }

  function measureLayer(m, current, notes, slot, nextM, peekM) {
    var row = slot == null ? m : slot;
    var y0 = TOP + row * MH;
    var y = yStaff(row);
    var cur = current === m ? "1" : "0";
    var ticks = "";
    var b;
    var endSlot = m < 0;
    if (!endSlot && !hasSticking(notes, m)) {
      for (b = 0; b < BEATS; b++) {
        var tx = xForBeat(b);
        ticks += '<line class="beat-tick" x1="' + tx + '" y1="' + (y - 5) + '" x2="' + tx + '" y2="' + (y + 5) +
          '" stroke="' + INK + '" stroke-width="1.1" opacity="0.32"/>';
        ticks += '<text class="beat-num" data-beat="' + (b + 1) + '" x="' + tx + '" y="' + (y + 40) +
          '" text-anchor="middle" font-size="9.5" font-family="Trebuchet MS, Segoe UI, sans-serif" font-weight="700" fill="' + INK +
          '" opacity="0.5">' + (b + 1) + "</text>";
      }
    }
    var isNow = current === m;
    var isPeek = !endSlot && peekM != null && m === peekM;
    var isNext = !endSlot && !isNow && !isPeek && m === nextM;
    var tag = endSlot ? "End" : (isNow ? "Now" : (isPeek ? "Next page" : (isNext ? "On deck" : "")));
    var num = endSlot ? "" : String(m + 1);
    var cls = "measure" + (endSlot ? " is-end" : isNow ? " is-now" : isPeek ? " is-peek" : isNext ? " is-next" : " is-from");
    var slotName = endSlot ? "end" : (isNow ? "current" : (isPeek ? "peek" : (isNext ? "next" : "from")));
    var opacity = "1";
    var bgFill = endSlot ? END : (isNow ? NOW : ACCENT);
    var bgOp = endSlot ? "0.94" : (isNow ? "0.22" : isPeek ? "0.1" : "0.05");
    var line = endSlot ? "#d7cbb3" : INK;
    /* Always reserve the now-rail geometry; toggle opacity only (no insert/remove CLS). */
    var rail = endSlot
      ? ""
      : '<rect class="now-rail" x="' + PAPER_X + '" y="' + y0 + '" width="7" height="' + (MH - 6) +
        '" rx="3" fill="' + NOW + '" opacity="' + (isNow ? "1" : "0") + '"/>';
    var paper = endSlot
      ? ""
      : '<rect class="measure-paper" x="' + PAPER_X + '" y="' + y0 + '" width="' + PAPER_W + '" height="' + (MH - 6) +
        '" rx="4" fill="' + PAPER + '"/>';
    return '<g class="' + cls + '" data-m="' + m + '" data-slot="' + slotName + '" opacity="' + opacity + '">' +
      paper +
      '<rect class="measure-bg" data-m="' + m + '" data-current="' + cur + '" x="' + PAPER_X + '" y="' + y0 +
      '" width="' + PAPER_W + '" height="' + (MH - 6) + '" rx="4" fill="' + bgFill + '" opacity="' + bgOp + '"/>' +
      rail +
      '<text class="measure-num" x="18" y="' + (y0 + 13.5) + '" font-size="10" font-family="Trebuchet MS, Segoe UI, sans-serif" font-weight="700" fill="' +
      (endSlot ? "#f4ead6" : INK) +
      '" opacity="' + (endSlot ? "0.9" : "0.55") + '">' + esc(num) + "</text>" +
      drawMeasureTag(tag, y0, { isNow: isNow, endSlot: endSlot }) +
      (endSlot ? "" : percussionClef(y)) +
      '<line class="staff-line" x1="14" y1="' + y + '" x2="' + RIGHT + '" y2="' + y + '" stroke="' + line + '" stroke-width="' +
      (endSlot ? "1.2" : "2.2") + '"/>' +
      '<line x1="' + RIGHT + '" y1="' + (y - 24) + '" x2="' + RIGHT + '" y2="' + (y + 24) +
      '" stroke="' + line + '" stroke-width="' + (endSlot ? "1.2" : "2.2") + '"/>' +
      (endSlot ? "" : ticks) +
      "</g>";
  }

  function drawBarNotes(notes, m, slot, showWords) {
    var rowNotes = notesInBar(expandRests(notes), m);
    var y = function () { return yStaff(slot); };
    return drawNotes(rowNotes, xOfNote, y, 1, showWords !== false);
  }

  function resolvePageSize(pageSize) {
    var n = Number(pageSize);
    if (!isFinite(n) || n < 1) n = PAGE;
    return Math.max(1, Math.min(PAGE_MAX, Math.floor(n)));
  }

  /* True sheet-music pages: each page holds `ps` playable measures that stay
     stationary while the playhead walks them. Page turns advance by `ps`
     (`pageStart = floor(active / ps) * ps`). A full-size look-ahead row shows
     the first measure of the next page (`pageStart + ps`), or an End pad on
     the final page so row count (and CLS) stays locked at `ps + 1`. */
  function pageStep(pageSize) {
    return Math.max(1, resolvePageSize(pageSize));
  }

  function lastPageStart(total, pageSize) {
    var ps = resolvePageSize(pageSize);
    total = Math.max(1, total || 1);
    if (total <= ps || ps <= 1) return 0;
    return Math.floor((total - 1) / ps) * ps;
  }

  function pageStartFor(current, total, pageSize) {
    var ps = resolvePageSize(pageSize);
    total = Math.max(1, total || 1);
    current = Math.max(0, Math.min(current || 0, total - 1));
    if (total <= ps) return 0;
    if (ps <= 1) return current;
    var last = lastPageStart(total, ps);
    var start = Math.floor(current / ps) * ps;
    if (start > last) start = last;
    return start;
  }

  function nextPageBar(current, total, looping, pageSize) {
    var ps = resolvePageSize(pageSize);
    total = Math.max(1, total || 1);
    current = Math.max(0, Math.min(current || 0, total - 1));
    /* Everything fits on one page — no look-ahead row or footer peek. */
    if (total <= ps) return -1;
    if (ps <= 1) {
      if (current + 1 < total) return current + 1;
      if (looping) return 0;
      return -1;
    }
    var start = pageStartFor(current, total, ps);
    var peek = start + ps;
    if (peek < total) return peek;
    if (looping) return 0;
    return -1;
  }

  function pagePlan(current, total, looping, pageSize) {
    var ps = resolvePageSize(pageSize);
    total = Math.max(1, total || 1);
    current = Math.max(0, Math.min(current || 0, total - 1));
    var step = pageStep(ps);
    var next = current + 1 < total ? current + 1 : (looping ? 0 : -1);
    var peek = nextPageBar(current, total, looping, ps);
    if (total <= ps) {
      var all = [];
      var i;
      for (i = 0; i < total; i++) all.push(i);
      return { page: 0, slots: all, current: current, next: next, peek: peek, pageSize: ps, step: step };
    }
    if (ps <= 1) {
      var onePeek = peek;
      var oneSlots = [current];
      /* Keep a stable second row (peek or End) so 1-bar pages do not jump. */
      oneSlots.push(onePeek >= 0 ? onePeek : -1);
      return {
        page: current,
        slots: oneSlots,
        current: current,
        next: next,
        peek: onePeek,
        pageSize: ps,
        step: 1
      };
    }
    var start = pageStartFor(current, total, ps);
    var last = lastPageStart(total, ps);
    var slots = [];
    var n;
    if (start >= last) {
      for (n = start; n < total; n++) slots.push(n);
      /* Pad with End placeholders so the final page keeps `ps` playable rows —
         SVG viewBox / measure scale must not jump when remaining bars < pageSize. */
      while (slots.length < ps) slots.push(-1);
    } else {
      for (n = 0; n < ps; n++) slots.push(start + n);
    }
    /* Multi-page charts always reserve one look-ahead / End row (CLS lock). */
    slots.push(peek >= 0 ? peek : -1);
    return {
      page: start,
      slots: slots,
      current: current,
      next: next,
      peek: peek,
      pageSize: ps,
      step: step
    };
  }

  function rollingSlots(opts) {
    var total = opts.total || 1;
    var current = opts.current == null ? 0 : opts.current;
    var looping = !!opts.looping;
    var ps = resolvePageSize(opts.pageSize);
    var plan = pagePlan(current, total, looping, ps);
    var from = opts.from;
    var slots = plan.slots.slice();
    if (from != null && from !== current) {
      var fromPlan = pagePlan(from, total, looping, ps);
      if (fromPlan.page !== plan.page) {
        var merged = fromPlan.slots.slice();
        plan.slots.forEach(function (m) {
          if (merged.indexOf(m) === -1) merged.push(m);
        });
        slots = merged;
      }
    }
    return {
      current: plan.current,
      next: opts.next != null ? opts.next : plan.next,
      peek: plan.peek,
      slots: slots,
      page: plan.page,
      pageSize: ps,
      step: plan.step
    };
  }

  function rollingSVG(notes, totalBeats, opts) {
    opts = opts || {};
    opts.total = measureCount(totalBeats);
    var plan = rollingSlots(opts);
    var vh = TOP + plan.slots.length * MH + 6;
    var body = "";
    var s;
    for (s = 0; s < plan.slots.length; s++) {
      body += measureLayer(plan.slots[s], plan.current, notes, s, plan.next, plan.peek);
      if (plan.slots[s] >= 0) body += drawBarNotes(notes, plan.slots[s], s, opts.showWords !== false);
    }
    var rows = plan.slots.length;
    var label = "Snare staff, " + rows + " measures on this page";
    return '<svg id="staff" data-rows="' + rows + '" data-page="' + plan.page +
      '" data-page-size="' + plan.pageSize +
      '" data-page-step="' + plan.step +
      '" data-peek="' + (plan.peek == null ? -1 : plan.peek) +
      '" viewBox="0 0 ' + VW + " " + vh +
      '" role="img" aria-label="' + label + '">' + body + "</svg>";
  }

  /* Footer strip no longer mounts a clipped SVG; peek lives in rollingSVG.
     Keep previewSVG for callers/tests that still ask for a one-bar peek draw. */
  function previewSVG(notes, totalBeats, opts) {
    opts = opts || {};
    var total = measureCount(totalBeats);
    var ps = resolvePageSize(opts.pageSize);
    var peek = opts.peek != null ? opts.peek : nextPageBar(opts.current || 0, total, !!opts.looping, ps);
    var vh = TOP + MH + 6;
    if (peek < 0) {
      return '<svg id="preview-staff" class="preview-staff is-empty" data-rows="1" data-peek="-1" viewBox="0 0 ' +
        VW + " " + vh + '" role="img" aria-label="Last page of the chart">' +
        measureLayer(-1, -1, notes, 0, -1, null) +
        "</svg>";
    }
    var body = measureLayer(peek, -1, notes, 0, peek, peek);
    body += drawBarNotes(notes, peek, 0, opts.showWords !== false);
    return '<svg id="preview-staff" class="preview-staff" data-rows="1" data-peek="' + peek +
      '" viewBox="0 0 ' + VW + " " + vh +
      '" role="img" aria-label="Next page preview, bar ' + (peek + 1) + ', including rests">' +
      body + "</svg>";
  }

  function chartSVG(notes, totalBeats, playheadBeat, opts) {
    opts = opts || {};
    var measures = measureCount(totalBeats);
    var vh = TOP + measures * MH + 6;
    var pt = playheadPoint(playheadBeat, totalBeats);
    var body = "";
    var m;
    for (m = 0; m < measures; m++) body += measureLayer(m, pt.measure, notes, m, pt.measure + 1);
    body += drawNotes(notes || [], xOfNote, yOfNote, 1, opts.showWords !== false);
    body += '<line id="playhead-line" x1="' + pt.x + '" y1="' + pt.y1 + '" x2="' + pt.x + '" y2="' + pt.y2 +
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

  function nextBar(current, total, looping, loopStart, loopBars) {
    if (loopBars && loopBars > 0) {
      var start = loopStart || 0;
      var next = current + 1;
      if (next >= start + loopBars) next = start;
      return next;
    }
    if (current + 1 < total) return current + 1;
    if (looping && total > 0) return 0;
    return -1;
  }

  global.DrumStaff = {
    VW: VW,
    MH: MH,
    TOP: TOP,
    STAFF_Y: STAFF_Y,
    TAG_H: TAG_H,
    TAG_W: TAG_W,
    BEATS: BEATS,
    PAGE: PAGE,
    PAGE_MAX: PAGE_MAX,
    resolvePageSize: resolvePageSize,
    pageStep: pageStep,
    lastPageStart: lastPageStart,
    pageStartFor: pageStartFor,
    xForBeat: xForBeat,
    applyMeasureTag: applyMeasureTag,
    measureCount: measureCount,
    playheadPoint: playheadPoint,
    pagePlan: pagePlan,
    rollingSlots: rollingSlots,
    chartSVG: chartSVG,
    rollingSVG: rollingSVG,
    previewSVG: previewSVG,
    pageSVG: pageSVG,
    summarySVG: summarySVG,
    nextBar: nextBar,
    nextPageBar: nextPageBar,
    splitRest: splitRest,
    restKind: restKind,
    expandRests: expandRests
  };
})(window);
