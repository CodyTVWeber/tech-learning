(function (global) {
  "use strict";

  var VW = 420;
  var MH = 118;
  var TOP = 6;
  var STAFF_Y = 48;
  var LEFT = 78;
  var RIGHT = 402;
  var BEATS = 4;
  var PAGE = 4;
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
    return { x: xForBeat(inBar), y1: y - 32, y2: y + 42, measure: m, inBar: inBar, slot: row };
  }

  function esc(text) {
    return String(text).replace(/[&<>]/g, function (c) {
      return c === "&" ? "&amp;" : c === "<" ? "&lt;" : "&gt;";
    });
  }

  function isGhost(note) {
    return note.dynamic === "pp" || note.dynamic === "p";
  }

  function isSixteenth(note) {
    return !note.rest && Math.abs(note.beats - 0.25) < 1e-6;
  }

  function isEighth(note) {
    return !note.rest && Math.abs(note.beats - 0.5) < 1e-6;
  }

  function headFill(note, hollow) {
    if (note.judge === "Perfect") return "#2c6b4c";
    if (note.judge === "Good") return "#b56a24";
    if (hollow) return "#f6f1e6";
    if (isGhost(note)) return "#6a6458";
    return INK;
  }

  function drawHead(x, y, note, scale) {
    var ghost = isGhost(note) ? 0.82 : 1;
    var rx = 10.5 * scale * ghost;
    var ry = 7.6 * scale * ghost;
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
    for (g = 0; g < count; g++) {
      var gx = x - (16 + g * 11) * scale;
      var gy = y - 10 * scale;
      var rx = 5.5 * scale;
      var ry = 4 * scale;
      html += '<ellipse cx="' + gx + '" cy="' + gy + '" rx="' + rx + '" ry="' + ry +
        '" fill="' + INK + '" transform="rotate(-26 ' + gx + " " + gy + ')"/>';
      html += '<line x1="' + (gx + 4 * scale) + '" y1="' + gy + '" x2="' + (gx + 4 * scale) +
        '" y2="' + (gy - 16 * scale) + '" stroke="' + INK + '" stroke-width="' + (1.4 * scale) + '"/>';
      if (g === 0) {
        html += '<line x1="' + (gx - 2 * scale) + '" y1="' + (gy - 4 * scale) + '" x2="' +
          (gx + 10 * scale) + '" y2="' + (gy - 12 * scale) + '" stroke="' + INK +
          '" stroke-width="' + (1.6 * scale) + '"/>';
      }
      html += '<text x="' + gx + '" y="' + (gy + 18 * scale) +
        '" text-anchor="middle" font-size="' + (8 * scale) +
        '" font-family="Trebuchet MS, Segoe UI, sans-serif" fill="' + INK + '" opacity="0.55">' +
        esc(otherStick(note.stick).toLowerCase()) + "</text>";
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
    return '<text class="stick" data-i="' + note.i + '" x="' + x + '" y="' + (y + 28 * scale) +
      '" text-anchor="middle" font-size="' + (12 * scale) +
      '" font-family="Trebuchet MS, Segoe UI, sans-serif" font-weight="700" fill="' + stickFill(note) + '">' +
      esc(note.stick) + "</text>";
  }

  function drawAccent(x, y, note, scale) {
    if (!note.accent) return "";
    return '<text x="' + x + '" y="' + (y - 44 * scale) +
      '" text-anchor="middle" font-size="' + (14 * scale) +
      '" font-family="Georgia, Palatino Linotype, serif" fill="' + INK + '">&gt;</text>';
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

  function ornaments(x, y, note, scale, showWords, place) {
    return drawGrace(x, y, note, scale) +
      drawStick(x, y, note, scale) +
      drawAccent(x, y, note, scale) +
      (showWords ? drawMarker(x, y, note, scale, place) : "");
  }

  function beamRun(run, xOf, yOf, scale, showWords, beams) {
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
    run.forEach(function (n, idx) {
      var x = xOf(n);
      var y = yOf(n);
      html += drawHead(x, y, n, scale) + drawStem(x, y, scale) +
        ornaments(x, y, n, scale, showWords, idx % 2 === 1 ? "below" : "above");
    });
    return html;
  }

  function drawNotes(notes, xOf, yOf, scale, showWords) {
    var html = "";
    var i = 0;
    while (i < notes.length) {
      var note = notes[i];
      if (isSixteenth(note)) {
        var six = [note];
        var j = i + 1;
        var beat = Math.floor(note.onset + 1e-6);
        while (j < notes.length && isSixteenth(notes[j]) && Math.floor(notes[j].onset + 1e-6) === beat) {
          six.push(notes[j]);
          j += 1;
        }
        if (six.length >= 2) html += beamRun(six, xOf, yOf, scale, showWords, 2);
        else {
          html += drawHead(xOf(note), yOf(note), note, scale) + drawStem(xOf(note), yOf(note), scale) +
            drawFlag(xOf(note), yOf(note), scale, false) + drawFlag(xOf(note), yOf(note), scale, true) +
            ornaments(xOf(note), yOf(note), note, scale, showWords, "below");
        }
        i = j;
      } else if (isEighth(note)) {
        var run = [note];
        var k = i + 1;
        var bar = Math.floor(note.onset + 1e-6);
        while (k < notes.length && isEighth(notes[k]) && Math.floor(notes[k].onset + 1e-6) === bar) {
          run.push(notes[k]);
          k += 1;
        }
        if (run.length >= 2) html += beamRun(run, xOf, yOf, scale, showWords, 1);
        else {
          html += drawHead(xOf(note), yOf(note), note, scale) + drawStem(xOf(note), yOf(note), scale) +
            drawFlag(xOf(note), yOf(note), scale, false) +
            ornaments(xOf(note), yOf(note), note, scale, showWords, "below");
        }
        i = k;
      } else {
        var nx = xOf(note);
        var ny = yOf(note);
        if (note.rest) html += drawRest(nx, ny, scale);
        else {
          html += drawHead(nx, ny, note, scale) + drawStem(nx, ny, scale) +
            ornaments(nx, ny, note, scale, showWords, "below");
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
        ticks += '<line x1="' + tx + '" y1="' + (y - 6) + '" x2="' + tx + '" y2="' + (y + 6) +
          '" stroke="' + INK + '" stroke-width="1" opacity="0.28"/>';
        ticks += '<text x="' + tx + '" y="' + (y0 + MH - 14) +
          '" text-anchor="middle" font-size="10" font-family="Trebuchet MS, Segoe UI, sans-serif" fill="' + INK +
          '" opacity="0.45">' + (b + 1) + "</text>";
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
    return '<g class="' + cls + '" data-m="' + m + '" data-slot="' + slotName + '" opacity="' + opacity + '">' +
      '<rect class="measure-bg" data-m="' + m + '" data-current="' + cur + '" x="10" y="' + y0 +
      '" width="400" height="' + (MH - 6) + '" rx="4" fill="' + ACCENT + '" opacity="' +
      (current === m ? "0.12" : isPeek ? "0.06" : "0") + '"/>' +
      '<text class="measure-num" x="16" y="' + (y0 + 16) + '" font-size="11" font-family="Trebuchet MS, Segoe UI, sans-serif" fill="' + INK +
      '" opacity="0.55">' + esc(num) + "</text>" +
      '<text class="measure-tag" x="' + (RIGHT - 4) + '" y="' + (y0 + 16) +
      '" text-anchor="end" font-size="10" font-family="Trebuchet MS, Segoe UI, sans-serif" fill="' + INK +
      '" opacity="0.5">' + esc(tag) + "</text>" +
      percussionClef(y) +
      '<line x1="14" y1="' + y + '" x2="' + RIGHT + '" y2="' + y + '" stroke="' + INK + '" stroke-width="2.1"/>' +
      '<line x1="' + RIGHT + '" y1="' + (y - 26) + '" x2="' + RIGHT + '" y2="' + (y + 26) +
      '" stroke="' + INK + '" stroke-width="2.1"/>' +
      ticks +
      "</g>";
  }

  function drawBarNotes(notes, m, slot, showWords) {
    var rowNotes = notesInBar(notes, m);
    var y = function () { return yStaff(slot); };
    return drawNotes(rowNotes, xOfNote, y, 1, showWords !== false);
  }

  function nextPageBar(current, total, looping) {
    total = Math.max(1, total || 1);
    current = Math.max(0, Math.min(current || 0, total - 1));
    if (total <= PAGE) {
      if (looping && total > 1) return 0;
      return -1;
    }
    var page = Math.floor(current / PAGE);
    var nextStart = (page + 1) * PAGE;
    if (nextStart < total) return nextStart;
    if (looping) return 0;
    return -1;
  }

  function pagePlan(current, total, looping) {
    total = Math.max(1, total || 1);
    current = Math.max(0, Math.min(current || 0, total - 1));
    var next = current + 1 < total ? current + 1 : (looping ? 0 : -1);
    var peek = nextPageBar(current, total, looping);
    if (total <= PAGE) {
      var all = [];
      var i;
      for (i = 0; i < total; i++) all.push(i);
      return { page: 0, slots: all, current: current, next: next, peek: peek, pageSize: PAGE };
    }
    var page = Math.floor(current / PAGE);
    var start = page * PAGE;
    var slots = [];
    var n;
    for (n = 0; n < PAGE && start + n < total; n++) slots.push(start + n);
    return { page: page, slots: slots, current: current, next: next, peek: peek, pageSize: PAGE };
  }

  function rollingSlots(opts) {
    var total = opts.total || 1;
    var current = opts.current == null ? 0 : opts.current;
    var looping = !!opts.looping;
    var plan = pagePlan(current, total, looping);
    var from = opts.from;
    var slots = plan.slots.slice();
    if (from != null && from !== current) {
      var fromPlan = pagePlan(from, total, looping);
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
      pageSize: PAGE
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
      '" viewBox="0 0 ' + VW + " " + vh +
      '" role="img" aria-label="' + label + '">' + body + "</svg>";
  }

  function previewSVG(notes, totalBeats, opts) {
    opts = opts || {};
    var total = measureCount(totalBeats);
    var peek = opts.peek != null ? opts.peek : nextPageBar(opts.current || 0, total, !!opts.looping);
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
    BEATS: BEATS,
    PAGE: PAGE,
    xForBeat: xForBeat,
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
    nextPageBar: nextPageBar
  };
})(window);
