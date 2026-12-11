(function (global) {
  "use strict";

  function esc(text) {
    return String(text == null ? "" : text).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }

  function banner() {
    return '<p class="untested-banner" role="note">Untested, awaiting parent test.</p>';
  }

  function appBar(ctx) {
    var pressed = ctx.muted ? "true" : "false";
    var mute = ctx.muted ? "Sound off" : "Sound on";
    var band = esc(ctx.bandLabels[ctx.state.band] || "Band");
    return '<header class="app-bar">' +
      '<p class="brand">Drum Line Shed</p>' +
      '<button type="button" id="mute" data-act="mute" aria-pressed="' + pressed + '">' + mute + "</button>" +
      '<button type="button" id="band" data-act="band">' + band + "</button>" +
      "</header>";
  }

  function drumPad() {
    return '<div class="pad-dock">' +
      '<div id="pad" class="pad" role="button" tabindex="0" aria-label="Snare drum pad">' +
      '<div class="drum" aria-hidden="true">' +
      '<span class="drum-lugs"></span>' +
      '<span class="drum-shell"></span>' +
      '<span class="drum-hoop"></span>' +
      '<span class="drum-head"><span class="drum-collar"></span></span>' +
      '<span class="drum-badge">Tap</span>' +
      "</div></div></div>";
  }

  function metroBar(ctx) {
    var s = ctx.state;
    var bpm = s.bpm || (s.exercise && s.exercise.bpm) || 80;
    var pulseClass = "metro-pulse";
    if (s.pulseOn) pulseClass += " is-on";
    if (s.pulseAccent) pulseClass += " is-accent";
    var running = s.phase === "run";
    var downDis = running ? " disabled" : "";
    var upDis = running ? " disabled" : "";
    return '<div class="metro-bar" role="group" aria-label="Metronome">' +
      '<span id="metro-pulse" class="' + pulseClass + '" aria-hidden="true"></span>' +
      '<button type="button" data-act="bpm-down" aria-label="Slower"' + downDis + ">−</button>" +
      '<span class="metro-bpm" id="metro-bpm">' + esc(bpm) + "</span>" +
      '<button type="button" data-act="bpm-up" aria-label="Faster"' + upDis + ">+</button>" +
      '<button type="button" id="metro" data-act="metro" aria-pressed="' +
      (s.metro ? "true" : "false") + '">' +
      (s.metro ? "Clicks on" : "Clicks off") + "</button>" +
      "</div>";
  }

  function reportBlock(s) {
    if (!s.report) return s.endText ? '<p class="end-line">' + esc(s.endText) + "</p>" : "";
    var r = s.report;
    var html = '<div class="report" id="report">';
    if (s.endText) html += '<p class="end-line">' + esc(s.endText) + "</p>";
    html += '<p class="hit-line">' + esc(r.landedLine) + "</p>";
    html += '<p class="mark-line">Shed mark: ' + esc(r.mark) + ". Timing: " + esc(r.lean) + ".</p>";
    if (r.streakLine) html += '<p class="hit-line">' + esc(r.streakLine) + "</p>";
    html += '<p class="tip">' + esc(r.tip) + "</p>";
    html += "</div>";
    return html;
  }

  function playStage(ctx) {
    var s = ctx.state;
    var ex = s.exercise;
    var startLabel = s.phase === "run" ? "Stop" : s.phase === "done" ? "Again" : "Start";
    var idx = ctx.lines.findIndex(function (item) { return item.id === ex.id; });
    var hasNext = idx >= 0 && idx < ctx.lines.length - 1;
    var streak = s.phase === "run" && s.streak ? '<p id="streak" class="streak">Streak ' + esc(s.streak) + "</p>" : '<p id="streak" class="streak" hidden></p>';
    var tools = '<div class="tools">';
    tools += '<button type="button" id="patterns" data-act="patterns">Patterns</button>';
    if (s.phase === "done") {
      tools += '<button type="button" class="btn-primary" id="start" data-act="start">' + startLabel + "</button>";
      if (hasNext) tools += '<button type="button" id="next" data-act="next">Next</button>';
    } else {
      tools += '<button type="button" class="btn-primary" id="start" data-act="start">' + startLabel + "</button>";
    }
    tools += "</div>";
    var kind = ex.kind ? ' data-kind="' + esc(ex.kind) + '"' : "";
    return '<div class="stage play-stage"' + kind + ">" +
      '<section class="staff-pane" aria-label="Snare chart">' +
      '<header class="chart-head">' +
      '<h1 class="chart-title"><span>' + esc(ex.title) + "</span><span>" + esc(s.bpm || ex.bpm) + " BPM</span></h1>" +
      (s.endText ? "" : '<p class="blurb">' + esc(ex.blurb) + "</p>") +
      streak +
      "</header>" +
      '<div class="staff-view">' +
      '<p id="count" class="count" aria-hidden="true"></p>' +
      '<div id="staff-host"></div></div>' +
      reportBlock(s) +
      metroBar(ctx) +
      tools +
      "</section>" +
      drumPad() +
      "</div>";
  }

  function pickStage() {
    var buttons = ["baby", "toddler", "preschool", "early", "primary", "upper"].map(function (band) {
      var label = { baby: "Baby", toddler: "Toddler", preschool: "Preschool", early: "Early", primary: "Primary", upper: "Upper" }[band];
      return '<button type="button" class="band-btn" data-act="pick-band" data-band="' + band + '">' +
        esc(label) + "</button>";
    }).join("");
    return '<div class="stage"><div class="sheet" id="bands">' +
      "<h1>Choose a band</h1>" +
      '<p class="lede">Pick who is playing. The drum line changes with the band.</p>' +
      buttons +
      "</div></div>";
  }

  function lineButtons(items, stamps, mastery) {
    mastery = mastery || {};
    return items.map(function (ex) {
      var stamp = stamps[ex.id] ? '<span class="stamp">Stamp</span>' : "";
      var mark = mastery[ex.id] && mastery[ex.id].mark
        ? '<span class="stamp stamp-mark">' + esc(mastery[ex.id].mark) + "</span>"
        : "";
      return '<button type="button" class="line-btn" data-act="pick-line" data-id="' + esc(ex.id) + '">' +
        "<strong>" + esc(ex.title) + "</strong>" + stamp + mark +
        "<small>" + esc(ex.bpm) + " BPM</small></button>";
    }).join("");
  }

  function section(title, items, stamps, mastery) {
    if (!items || !items.length) return "";
    return "<h2>" + esc(title) + "</h2>" + lineButtons(items, stamps, mastery);
  }

  function patternStage(ctx) {
    var stamps = ctx.stamps || {};
    var mastery = ctx.mastery || {};
    var g = ctx.groups || { line: ctx.lines, rudiment: [], lesson: [], song: [] };
    var load = '<div class="load-row">' +
      '<label class="file-btn">Load audio<input type="file" accept="audio/*" data-act="song-audio" class="sr-file"></label>' +
      '<label class="file-btn">Load chart<input type="file" accept="application/json,.json" data-act="song-chart" class="sr-file"></label>' +
      "</div>" +
      (ctx.state.importMsg ? '<p class="lede" id="import-msg">' + esc(ctx.state.importMsg) + "</p>" : "");
    return '<div class="stage"><div class="sheet">' +
      '<button type="button" id="back" data-act="back">Back to the drum</button>' +
      '<button type="button" data-act="lineup">Line up taps</button>' +
      "<h1>Set list</h1>" +
      section("Shed lines", g.line, stamps, mastery) +
      section("Rudiments", g.rudiment, stamps, mastery) +
      section("Song lessons", g.lesson, stamps, mastery) +
      section("Play-along", g.song, stamps, mastery) +
      "<h2>Load a song</h2>" +
      '<p class="lede">Audio and a chart stay on this phone. Nothing is sent away.</p>' +
      load +
      "<blockquote><p>Make a joyful noise unto the LORD, all ye lands.</p><cite>Psalm 100:1, KJV</cite></blockquote>" +
      "</div></div>";
  }

  function lineupStage(ctx) {
    var save = ctx.state.lineupMs == null ? "" :
      '<button type="button" class="btn-primary" data-act="save-lineup">Save lineup</button>';
    return '<div class="stage lineup-stage">' +
      '<div class="sheet">' +
      '<button type="button" id="back" data-act="back">Back to the drum</button>' +
      "<h1>Line up taps</h1>" +
      "<p class=\"lede\">You will hear eight clicks. Tap the pad with each click. We store the shift on this phone.</p>" +
      '<p class="end-line" id="lineup-msg">' + esc(ctx.state.lineupMsg) + "</p>" +
      '<button type="button" class="btn-primary" id="lineup-go" data-act="lineup-go">Hear the clicks</button>' +
      save +
      "</div>" +
      drumPad() +
      "</div>";
  }

  function html(ctx) {
    var s = ctx.state;
    var skip = s.screen === "pick" ? "#bands" : "#pad";
    var body = banner();
    body += '<a class="skip" href="' + skip + '">Skip to the drum</a>';
    body += '<p id="live" class="sr-only" aria-live="polite"></p>';
    body += '<div class="shell">';
    if (s.screen !== "pick") body += appBar(ctx);
    if (s.screen === "pick") body += pickStage();
    else if (s.screen === "patterns") body += patternStage(ctx);
    else if (s.screen === "lineup") body += lineupStage(ctx);
    else body += playStage(ctx);
    body += "</div>";
    return body;
  }

  function mountStaff(state) {
    var host = document.getElementById("staff-host");
    if (!host || !state.exercise) return;
    var raw = 0;
    if (state.t0 && state.beatDur && state.phase === "run") {
      raw = (global.DrumAudio.now() - state.t0) / state.beatDur;
    }
    var measures = global.DrumStaff.measureCount(state.totalBeats);
    host.className = measures > 4 ? "is-long" : "is-fit";
    host.innerHTML = global.DrumStaff.chartSVG(state.notes, state.totalBeats, raw, { showWords: true });
  }

  function movePlayhead(state, absBeat) {
    var pt = global.DrumStaff.playheadPoint(absBeat, state.totalBeats);
    var line = document.getElementById("playhead");
    if (line) {
      line.setAttribute("x1", String(pt.x));
      line.setAttribute("x2", String(pt.x));
      line.setAttribute("y1", String(pt.y1));
      line.setAttribute("y2", String(pt.y2));
    }
    var nodes = document.querySelectorAll("#staff .measure-bg");
    var i;
    for (i = 0; i < nodes.length; i++) {
      var on = nodes[i].getAttribute("data-m") === String(pt.measure);
      nodes[i].setAttribute("data-current", on ? "1" : "0");
      nodes[i].setAttribute("opacity", on ? "0.12" : "0");
    }
    var current = document.querySelector('#staff .measure[data-m="' + pt.measure + '"]');
    if (current && current.scrollIntoView) {
      current.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
  }

  function setMarker(i, word) {
    var text = document.querySelector('#app .marker[data-i="' + i + '"]');
    if (text) {
      text.textContent = word;
      var fill = word === "Perfect" ? "#2c6b4c" : word === "Good" ? "#8a4e12" : "#8a3333";
      text.setAttribute("fill", fill);
      text.setAttribute("data-judge", word);
    }
    var head = document.querySelector('#app .head[data-i="' + i + '"]');
    if (head && (word === "Perfect" || word === "Good")) {
      var hf = word === "Perfect" ? "#2c6b4c" : "#b56a24";
      head.setAttribute("fill", hf);
      head.setAttribute("stroke", hf);
    }
  }

  function setLive(text) {
    var el = document.getElementById("live");
    if (el && el.textContent !== text) el.textContent = text;
  }

  function setPulse(beat) {
    var el = document.getElementById("metro-pulse");
    if (!el) return;
    el.classList.remove("is-on", "is-accent");
    el.classList.add("is-on");
    if (beat === 0) el.classList.add("is-accent");
    if (el._pulseClear) clearTimeout(el._pulseClear);
    el._pulseClear = setTimeout(function () {
      el.classList.remove("is-on", "is-accent");
    }, 120);
  }

  function setStreak(n) {
    var el = document.getElementById("streak");
    if (!el) return;
    if (!n) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = "Streak " + n;
  }

  function updateHud(state, raw) {
    var el = document.getElementById("count");
    var view = document.querySelector("#app .staff-view");
    if (!el || state.phase !== "run") return;
    if (raw < 0) {
      var n = Math.floor(raw + 4) + 1;
      if (n < 1) n = 1;
      if (n > 4) n = 4;
      var num = String(n);
      el.textContent = num;
      el.className = "count is-num";
      if (view) view.classList.add("is-countin");
      if (num !== state.shownCount) {
        state.shownCount = num;
        setLive(num);
      }
      return;
    }
    if (view) view.classList.remove("is-countin");
    if (state.tapWord) {
      el.textContent = state.tapWord;
      el.className = "count is-word word-" + state.tapWord.toLowerCase();
    } else {
      el.textContent = "";
      el.className = "count";
    }
    setStreak(state.streak);
  }

  function refreshMuteButton() {
    var btn = document.getElementById("mute");
    if (!btn) return;
    var on = global.DrumAudio.muted();
    btn.textContent = on ? "Sound off" : "Sound on";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function refreshMetroButton(on) {
    var btn = document.getElementById("metro");
    if (!btn) return;
    btn.textContent = on ? "Clicks on" : "Clicks off";
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function refreshBpm(bpm) {
    var el = document.getElementById("metro-bpm");
    if (el) el.textContent = String(bpm);
    var title = document.querySelector("#app h1.chart-title span:last-child");
    if (title) title.textContent = bpm + " BPM";
  }

  global.DrumUI = {
    esc: esc,
    html: html,
    mountStaff: mountStaff,
    movePlayhead: movePlayhead,
    setMarker: setMarker,
    setLive: setLive,
    setPulse: setPulse,
    setStreak: setStreak,
    updateHud: updateHud,
    refreshMuteButton: refreshMuteButton,
    refreshMetroButton: refreshMetroButton,
    refreshBpm: refreshBpm
  };
})(window);
