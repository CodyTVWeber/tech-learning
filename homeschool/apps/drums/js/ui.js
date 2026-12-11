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

  function audioStatusButton() {
    var st = global.DrumAudio && global.DrumAudio.status ? global.DrumAudio.status() : { label: "Tap to enable", muted: false, unlocked: false };
    var kind = st.muted ? "muted" : (st.unlocked ? "on" : "locked");
    return '<button type="button" id="audio-status" class="audio-status is-' + kind +
      '" data-act="audio-status" aria-pressed="' + (st.muted ? "true" : "false") + '">' +
      esc(st.label) + "</button>";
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
      '<div id="pad" class="pad" role="button" tabindex="0" aria-label="Snare drum pad. Left half left hand, right half right hand. Center is accent, edge is ghost.">' +
      '<div class="drum" aria-hidden="true">' +
      '<span class="drum-lugs"></span>' +
      '<span class="drum-shell"></span>' +
      '<span class="drum-hoop"></span>' +
      '<span class="drum-head">' +
      '<span class="zone-ring zone-edge"></span>' +
      '<span class="zone-ring zone-mid"></span>' +
      '<span class="zone-ring zone-center"></span>' +
      '<span class="hand-split"></span>' +
      '<span class="hand-flash hand-flash-L"></span>' +
      '<span class="hand-flash hand-flash-R"></span>' +
      '<span class="drum-collar"></span>' +
      '<span class="hand-label hand-label-L">L</span>' +
      '<span class="hand-label hand-label-R">R</span>' +
      "</span>" +
      '<span class="drum-badge">Tap</span>' +
      '<span id="ripple" class="ripple" hidden></span>' +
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

  function speedLabel(speed) {
    return Math.round((Number(speed) || 1) * 100) + "%";
  }

  function loopLabel(mode) {
    if (mode === "bar") return "Loop bar";
    if (mode === "phrase") return "Loop 2 bars";
    return "Loop off";
  }

  function practiceTray(ctx) {
    var s = ctx.state;
    if (!s.practiceOpen || s.phase === "done") return "";
    var running = s.phase === "run";
    var spdDis = running ? " disabled" : "";
    var lat = s.lineupMs != null ? s.lineupMs : Math.round((s.latencyMs || 0));
    if (lat == null || !isFinite(lat)) lat = 0;
    return '<div class="practice-tray" id="practice-tray">' +
      '<button type="button" id="count-in" data-act="count-in" aria-pressed="' +
      (s.countIn ? "true" : "false") + '">' + (s.countIn ? "Count-in on" : "Count-in off") + "</button>" +
      '<button type="button" data-act="speed-down" aria-label="Slower practice"' + spdDis + ">−</button>" +
      '<span class="practice-speed" id="practice-speed">' + esc(speedLabel(s.speed)) + "</span>" +
      '<button type="button" data-act="speed-up" aria-label="Faster practice"' + spdDis + ">+</button>" +
      '<button type="button" id="loop-mode" data-act="loop-mode" aria-pressed="' +
      (s.loopMode === "off" ? "false" : "true") + '">' + esc(loopLabel(s.loopMode)) + "</button>" +
      '<button type="button" data-act="latency-down" aria-label="Less offset">−</button>' +
      '<span class="practice-ms" id="latency-ms">' + esc(lat) + " ms</span>" +
      '<button type="button" data-act="latency-up" aria-label="More offset">+</button>' +
      "</div>";
  }

  function reportBlock(s) {
    if (!s.report) return s.endText ? '<p class="end-line">' + esc(s.endText) + "</p>" : "";
    var r = s.report;
    var html = '<div class="report" id="report">';
    if (s.endText) html += '<p class="end-line">' + esc(s.endText) + "</p>";
    html += '<p class="hit-line">' + esc(r.landedLine) + "</p>";
    if (r.stickLine) html += '<p class="hit-line" id="stick-line">' + esc(r.stickLine) + "</p>";
    if (r.dynLine) html += '<p class="hit-line" id="dyn-line">' + esc(r.dynLine) + "</p>";
    html += '<p class="mark-line">Shed mark: ' + esc(r.mark) + ". Timing: " + esc(r.lean) + ".</p>";
    if (r.streakLine) html += '<p class="hit-line">' + esc(r.streakLine) + "</p>";
    html += '<p class="tip">' + esc(r.tip) + "</p>";
    html += "</div>";
    return html;
  }

  function barText(s) {
    var total = global.DrumStaff.measureCount(s.totalBeats);
    var bar = (s.page || 0) + 1;
    if (bar > total) bar = total;
    if (bar < 1) bar = 1;
    return "Bar " + bar + " / " + total;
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
      tools += '<button type="button" id="practice" data-act="practice" aria-pressed="' +
        (s.practiceOpen ? "true" : "false") + '">Practice</button>';
    }
    tools += "</div>";
    var kind = ex.kind ? ' data-kind="' + esc(ex.kind) + '"' : "";
    return '<div class="stage play-stage"' + kind + ">" +
      '<section class="staff-pane" aria-label="Snare chart">' +
      '<header class="chart-head">' +
      '<h1 class="chart-title"><span>' + esc(ex.title) + "</span><span>" + esc(s.bpm || ex.bpm) + " BPM</span></h1>" +
      '<div class="chart-status">' + audioStatusButton() +
      '<p id="bar-indicator" class="bar-indicator">' + esc(barText(s)) + "</p></div>" +
      (s.endText ? "" : '<p class="blurb">' + esc(ex.blurb) + "</p>") +
      streak +
      "</header>" +
      '<div class="staff-view">' +
      '<p id="count" class="count" aria-hidden="true"></p>' +
      '<div id="staff-host"></div></div>' +
      reportBlock(s) +
      metroBar(ctx) +
      practiceTray(ctx) +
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
      audioStatusButton() +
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
      audioStatusButton() +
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
    var lat = Number(ctx.state.latencyMs) || 0;
    var motion = ctx.state.motionBoost ? "true" : "false";
    return '<div class="stage lineup-stage">' +
      '<div class="sheet">' +
      audioStatusButton() +
      '<button type="button" id="back" data-act="back">Back to the drum</button>' +
      "<h1>Line up taps</h1>" +
      "<p class=\"lede\">You will hear eight clicks. Tap the pad with each click. We store the shift on this phone.</p>" +
      '<p class="end-line" id="lineup-msg">' + esc(ctx.state.lineupMsg) + "</p>" +
      '<button type="button" class="btn-primary" id="lineup-go" data-act="lineup-go">Hear the clicks</button>' +
      save +
      '<h2>Offset</h2>' +
      '<p class="lede">Shift audio and the playhead for headphone or phone lag.</p>' +
      '<div class="latency-row">' +
      '<label for="latency-slider">Offset</label>' +
      '<input id="latency-slider" type="range" min="-250" max="250" step="5" value="' + esc(lat) +
      '" data-act="latency-slider" aria-valuemin="-250" aria-valuemax="250" aria-valuenow="' + esc(lat) + '">' +
      '<span id="latency-slider-ms">' + esc(lat) + " ms</span>" +
      "</div>" +
      '<button type="button" id="motion" data-act="motion" aria-pressed="' + motion + '">' +
      (ctx.state.motionBoost ? "Motion boost on" : "Motion boost off") + "</button>" +
      '<p class="lede">Motion boost uses this phone’s shake, if allowed. Rings still set the hit if motion is off.</p>' +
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

  function prefersReduce() {
    try {
      return !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
    } catch (e) {
      return false;
    }
  }

  function loopOpts(state) {
    var total = global.DrumStaff.measureCount(state.totalBeats);
    var looping = state.exercise && state.exercise.kind === "rudiment";
    var loopStart = 0;
    var loopBars = 0;
    if (state.loopMode === "bar") {
      loopStart = state.loopFrom != null ? state.loopFrom : (state.page || 0);
      loopBars = 1;
      looping = true;
    } else if (state.loopMode === "phrase") {
      loopStart = state.loopFrom != null ? state.loopFrom : ((state.page || 0) - ((state.page || 0) % 2));
      loopBars = 2;
      if (loopStart + loopBars > total) loopBars = Math.max(1, total - loopStart);
      looping = true;
    }
    return { looping: looping, loopStart: loopStart, loopBars: loopBars, total: total };
  }

  function nextFor(state, current) {
    var opts = loopOpts(state);
    return global.DrumStaff.nextBar(current, opts.total, opts.looping, opts.loopStart, opts.loopBars);
  }

  var staffFitHooked = false;

  function fitStaffWindow() {
    var host = document.getElementById("staff-host");
    var win = host && host.querySelector(".staff-window");
    if (!host || !win || !host.classList.contains("is-rolling")) return;
    var r = host.getBoundingClientRect();
    var aw = global.DrumStaff.VW;
    var ah = 248;
    var w = r.width;
    var h = r.height;
    if (w < 8 || h < 8) return;
    if (w / h > aw / ah) {
      win.style.height = h + "px";
      win.style.width = Math.max(8, Math.round(h * aw / ah)) + "px";
    } else {
      win.style.width = w + "px";
      win.style.height = Math.max(8, Math.round(w * ah / aw)) + "px";
    }
  }

  function hookStaffFit() {
    if (staffFitHooked) return;
    staffFitHooked = true;
    global.addEventListener("resize", fitStaffWindow);
  }

  function mountStaff(state, flags) {
    var host = document.getElementById("staff-host");
    if (!host || !state.exercise) return;
    flags = flags || {};
    if (state.phase === "done") {
      host.className = "is-long";
      host.innerHTML = global.DrumStaff.summarySVG(state.notes, state.totalBeats);
      return;
    }
    var current = state.page || 0;
    var next = nextFor(state, current);
    var from = flags.roll && state.prevPage != null && state.prevPage !== current ? state.prevPage : null;
    var reduce = prefersReduce();
    host.className = "is-rolling";
    function frameHtml(fromBar) {
      return '<div class="staff-window">' +
        '<div class="staff-roll" id="staff-roll">' +
        global.DrumStaff.rollingSVG(state.notes, state.totalBeats, {
          current: current,
          next: next,
          from: fromBar,
          showWords: true
        }) + "</div>" +
        '<div id="playhead" class="playhead" aria-hidden="true"></div></div>';
    }
    var raw = 0;
    if (state.t0 && state.beatDur && state.phase === "run") {
      raw = (global.DrumAudio.now() - state.t0) / state.beatDur;
    }
    var rollFrom = (!reduce && from != null) ? from : null;
    host.innerHTML = frameHtml(rollFrom);
    hookStaffFit();
    fitStaffWindow();
    requestAnimationFrame(fitStaffWindow);
    placePlayhead(state, raw);
    refreshBar(state);
    var roll = document.getElementById("staff-roll");
    if (roll && rollFrom != null) {
      roll.classList.add("is-roll");
      var done = function () {
        roll.removeEventListener("animationend", done);
        state.prevPage = current;
        host.innerHTML = frameHtml(null);
        fitStaffWindow();
        placePlayhead(state, raw);
      };
      roll.addEventListener("animationend", done);
    }
  }

  function placePlayhead(state, absBeat) {
    var lat = 0;
    try { lat = Number(localStorage.getItem("hs.drums.latencyMs")) || 0; } catch (e) { lat = 0; }
    var visual = absBeat;
    if (state.phase === "run" && state.beatDur) visual = absBeat - (lat / 1000) / state.beatDur;
    var pt = global.DrumStaff.playheadPoint(visual < 0 ? 0 : visual, state.totalBeats);
    var inBar = visual < 0 ? 0 : Math.min(3.999, visual - (state.page || 0) * 4);
    if (inBar < 0) inBar = 0;
    var x = global.DrumStaff.xForBeat(inBar);
    var pct = (x / global.DrumStaff.VW) * 100;
    var el = document.getElementById("playhead");
    if (el) el.style.left = pct + "%";
    return pt;
  }

  function refreshBar(state) {
    var el = document.getElementById("bar-indicator");
    if (!el) return;
    var total = global.DrumStaff.measureCount(state.totalBeats);
    var bar = (state.page || 0) + 1;
    if (bar > total) bar = total;
    el.textContent = "Bar " + bar + " / " + total;
  }

  function movePlayhead(state, absBeat) {
    var total = global.DrumStaff.measureCount(state.totalBeats);
    var beat = absBeat < 0 ? 0 : absBeat;
    var page = Math.floor(beat / 4);
    if (page >= total) page = total - 1;
    if (page < 0) page = 0;
    if (page !== state.page) {
      state.prevPage = state.page;
      state.page = page;
      mountStaff(state, { roll: true });
      return;
    }
    placePlayhead(state, absBeat);
    refreshBar(state);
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

  function setStick(i, ok) {
    var el = document.querySelector('#app .stick[data-i="' + i + '"]');
    if (!el) return;
    el.setAttribute("fill", ok ? "#2c6b4c" : "#8a3333");
    el.setAttribute("data-hand", ok ? "match" : "miss");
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

  function flashPad(hand, vel, x, y) {
    var pad = document.getElementById("pad");
    if (!pad) return;
    pad.classList.add("is-hit");
    if (hand === "L" || hand === "R") {
      pad.classList.add("hit-" + hand);
      setTimeout(function () { pad.classList.remove("hit-" + hand); }, 140);
    }
    if (vel) {
      pad.classList.add("hit-vel-" + vel);
      setTimeout(function () { pad.classList.remove("hit-vel-" + vel); }, 140);
    }
    var ripple = document.getElementById("ripple");
    var drum = pad.querySelector(".drum");
    if (ripple && drum && x != null && y != null) {
      var box = drum.getBoundingClientRect();
      var size = vel === "f" || vel === "ff" ? 72 : vel === "p" || vel === "pp" ? 36 : 52;
      ripple.hidden = false;
      ripple.style.width = size + "px";
      ripple.style.height = size + "px";
      ripple.style.left = (x - box.left - size / 2) + "px";
      ripple.style.top = (y - box.top - size / 2) + "px";
      ripple.classList.remove("is-pop");
      void ripple.offsetWidth;
      ripple.classList.add("is-pop");
    }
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

  function refreshAudioStatus() {
    var st = global.DrumAudio && global.DrumAudio.status ? global.DrumAudio.status() : null;
    if (!st) return;
    var nodes = document.querySelectorAll("#audio-status");
    var i;
    for (i = 0; i < nodes.length; i++) {
      var btn = nodes[i];
      btn.textContent = st.label;
      btn.setAttribute("aria-pressed", st.muted ? "true" : "false");
      btn.className = "audio-status is-" + (st.muted ? "muted" : (st.unlocked ? "on" : "locked"));
    }
    var muteBtn = document.getElementById("mute");
    if (muteBtn) {
      muteBtn.textContent = st.muted ? "Sound off" : "Sound on";
      muteBtn.setAttribute("aria-pressed", st.muted ? "true" : "false");
    }
  }

  function refreshMuteButton() {
    refreshAudioStatus();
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

  function refreshPractice(state) {
    var speed = document.getElementById("practice-speed");
    if (speed) speed.textContent = speedLabel(state.speed);
    var loop = document.getElementById("loop-mode");
    if (loop) {
      loop.textContent = loopLabel(state.loopMode);
      loop.setAttribute("aria-pressed", state.loopMode === "off" ? "false" : "true");
    }
    var cin = document.getElementById("count-in");
    if (cin) {
      cin.textContent = state.countIn ? "Count-in on" : "Count-in off";
      cin.setAttribute("aria-pressed", state.countIn ? "true" : "false");
    }
    var ms = document.getElementById("latency-ms");
    var shown = state.lineupMs != null ? state.lineupMs : Math.round(state.latencyMs || 0);
    if (ms) ms.textContent = shown + " ms";
    var slider = document.getElementById("latency-slider");
    if (slider) {
      slider.value = String(shown);
      slider.setAttribute("aria-valuenow", String(shown));
    }
    var sliderMs = document.getElementById("latency-slider-ms");
    if (sliderMs) sliderMs.textContent = shown + " ms";
  }

  global.DrumUI = {
    esc: esc,
    html: html,
    mountStaff: mountStaff,
    movePlayhead: movePlayhead,
    placePlayhead: placePlayhead,
    setMarker: setMarker,
    setStick: setStick,
    setLive: setLive,
    setPulse: setPulse,
    setStreak: setStreak,
    flashPad: flashPad,
    updateHud: updateHud,
    refreshMuteButton: refreshMuteButton,
    refreshAudioStatus: refreshAudioStatus,
    refreshMetroButton: refreshMetroButton,
    refreshBpm: refreshBpm,
    refreshPractice: refreshPractice,
    refreshBar: refreshBar,
    loopOpts: loopOpts,
    nextFor: nextFor,
    prefersReduce: prefersReduce
  };
})(window);
