(function (global) {
  "use strict";

  var BANDS = ["baby", "toddler", "preschool", "early", "primary", "upper"];
  var BAND_LABEL = {
    baby: "Baby",
    toddler: "Toddler",
    preschool: "Preschool",
    early: "Early",
    primary: "Primary",
    upper: "Upper"
  };
  var PRAISE = [
    "You found the line. The bright notes are the ones your hands met.",
    "Steady hands. Those lit notes stayed with the pattern.",
    "The shed kept your good taps. They are the notes still shining."
  ];
  var KEEP = [
    "The clicks are still here. Listen once, then tap with them.",
    "Leave the rests quiet, and tap when a note arrives.",
    "Try the line again. The drum will wait for your hands."
  ];

  var state = {
    band: "",
    screen: "pick",
    exercise: null,
    phase: "ready",
    notes: [],
    totalBeats: 0,
    t0: 0,
    beatDur: 1,
    raf: 0,
    metro: true,
    lastJudge: "",
    tapWord: "",
    shownCount: "",
    endText: "",
    stampedThis: false,
    lineupClicks: [],
    lineupTaps: [],
    lineupMsg: "Tap the pad each time you hear a click.",
    lineupMs: null
  };
  var downs = new Set();

  function young(band) {
    return band === "baby" || band === "toddler" || band === "preschool" || band === "early";
  }

  function linesFor(band) {
    return (global.DRUM_LINES || []).filter(function (ex) {
      return ex.bands.indexOf(band) !== -1;
    });
  }

  function windowsFor(band) {
    if (band === "upper") return { perfect: 0.06, good: 0.13 };
    if (band === "primary") return { perfect: 0.075, good: 0.15 };
    if (band === "early") return { perfect: 0.09, good: 0.18 };
    return { perfect: 0.1, good: 0.2 };
  }

  function latencySec() {
    var ms = 0;
    try { ms = Number(localStorage.getItem("hs.drums.latencyMs")) || 0; } catch (e) { ms = 0; }
    if (!isFinite(ms)) ms = 0;
    if (ms > 250) ms = 250;
    if (ms < -250) ms = -250;
    return ms / 1000;
  }

  function loadProgress() {
    try {
      if (global.HS && typeof global.HS.readProgress === "function") return global.HS.readProgress("drums") || {};
      return JSON.parse(localStorage.getItem("hs.progress.drums") || "{}");
    } catch (e) {
      return {};
    }
  }

  function saveProgress(data) {
    if (global.HS && typeof global.HS.writeProgress === "function") global.HS.writeProgress("drums", data);
    else {
      data.updatedAt = new Date().toISOString();
      try { localStorage.setItem("hs.progress.drums", JSON.stringify(data)); } catch (e) {}
    }
  }

  function readBand() {
    var q = new URLSearchParams(global.location.search).get("band");
    if (BANDS.indexOf(q) !== -1) return q;
    try {
      var stored = localStorage.getItem("hs.band");
      if (BANDS.indexOf(stored) !== -1) return stored;
    } catch (e) {}
    return "";
  }

  function speak(text) {
    if (!text || global.DrumAudio.muted()) return;
    try {
      if (global.HS && typeof global.HS.speak === "function") global.HS.speak(text);
      else if (global.speechSynthesis && global.SpeechSynthesisUtterance) {
        var u = new global.SpeechSynthesisUtterance(text);
        u.rate = 0.92;
        global.speechSynthesis.cancel();
        global.speechSynthesis.speak(u);
      }
    } catch (e) {}
  }

  function cancelSpeech() {
    try {
      if (global.HS && typeof global.HS.silence === "function") global.HS.silence();
      else if (global.speechSynthesis) global.speechSynthesis.cancel();
    } catch (e) {}
  }

  function cancelFrame() {
    if (state.raf) cancelAnimationFrame(state.raf);
    state.raf = 0;
  }

  function stopQuiet() {
    cancelFrame();
    global.DrumAudio.stopAll();
    cancelSpeech();
    state.phase = "ready";
  }

  function prepare() {
    var beat = 0;
    var notes = (state.exercise && state.exercise.notes) || [];
    state.notes = notes.map(function (n, i) {
      var row = {
        i: i,
        beats: n.beats,
        rest: !!n.rest,
        dynamic: n.rest ? null : n.dynamic,
        onset: beat,
        time: null,
        judge: ""
      };
      beat += n.beats;
      return row;
    });
    state.totalBeats = beat;
    state.t0 = 0;
    state.tapWord = "";
    state.shownCount = "";
    state.endText = "";
    state.stampedThis = false;
    state.lastJudge = "";
  }

  function adoptBand(band) {
    state.band = band;
    try {
      if (global.HS && typeof global.HS.setBand === "function") global.HS.setBand(band);
      else localStorage.setItem("hs.band", band);
    } catch (e) {}
    var list = linesFor(band);
    var saved = loadProgress().lastId;
    state.exercise = list.filter(function (ex) { return ex.id === saved; })[0] || list[0];
    prepare();
    state.phase = "ready";
    state.screen = "play";
  }

  function mark(i, word) {
    var note = state.notes[i];
    if (!note || note.judge) return;
    note.judge = word;
    state.lastJudge = word;
    global.DrumUI.setMarker(i, word);
    global.DrumUI.setLive(word);
  }

  function judge(now) {
    var win = windowsFor(state.band);
    var adj = now - latencySec();
    var best = null;
    var bestAbs = Infinity;
    state.notes.forEach(function (n) {
      if (n.rest || n.judge || n.time == null) return;
      var ad = Math.abs(adj - n.time);
      if (ad < bestAbs) { bestAbs = ad; best = n; }
    });
    if (!best || bestAbs > win.good) {
      state.lastJudge = "Miss";
      state.tapWord = "Miss";
      global.DrumUI.setLive("Miss");
      return "Miss";
    }
    var word = bestAbs <= win.perfect ? "Perfect" : "Good";
    mark(best.i, word);
    state.tapWord = word;
    return word;
  }

  function sweep(now) {
    var win = windowsFor(state.band);
    var adj = now - latencySec();
    state.notes.forEach(function (n) {
      if (n.rest || n.judge || n.time == null) return;
      if (adj > n.time + win.good) mark(n.i, "Miss");
    });
  }

  function pieceOver(now) {
    if (!state.t0 || !state.notes.length) return false;
    var win = windowsFor(state.band);
    var last = state.t0;
    state.notes.forEach(function (n) {
      if (!n.rest && n.time != null && n.time > last) last = n.time;
    });
    var end = Math.max(last + win.good, state.t0 + state.totalBeats * state.beatDur);
    return now > end + 0.02;
  }

  function frame() {
    if (state.phase !== "run") return;
    var now = global.DrumAudio.now();
    var raw = state.beatDur ? (now - state.t0) / state.beatDur : 0;
    global.DrumUI.movePlayhead(state, raw);
    global.DrumUI.updateHud(state, raw);
    sweep(now);
    if (pieceOver(now)) {
      finish();
      return;
    }
    state.raf = requestAnimationFrame(frame);
  }

  function beginPiece() {
    if (!state.exercise) return;
    cancelFrame();
    global.DrumAudio.stopAll();
    prepare();
    var ctx = global.DrumAudio.ensure();
    if (!ctx) {
      state.phase = "ready";
      state.endText = "This browser needs Web Audio so the line can keep time.";
      paint();
      return;
    }
    var beat = 60 / state.exercise.bpm;
    var first = ctx.currentTime + 0.08;
    var t0 = first + 4 * beat;
    state.beatDur = beat;
    state.t0 = t0;
    state.notes.forEach(function (n) { n.time = t0 + n.onset * beat; });
    var c;
    for (c = 0; c < 4; c++) global.DrumAudio.scheduleClick(first + c * beat, "count");
    var clicks = Math.round(state.totalBeats);
    var b;
    for (b = 0; b < clicks; b++) global.DrumAudio.scheduleClick(t0 + b * beat, "metro");
    global.DrumAudio.setMetro(state.metro);
    state.phase = "run";
    state.screen = "play";
    var prog = loadProgress();
    prog.lastId = state.exercise.id;
    saveProgress(prog);
    paint();
    state.raf = requestAnimationFrame(frame);
  }

  function finish() {
    if (state.phase !== "run") return;
    cancelFrame();
    global.DrumAudio.stopAll();
    state.phase = "done";
    var hits = state.notes.filter(function (n) {
      return n.judge === "Perfect" || n.judge === "Good";
    });
    var list = linesFor(state.band);
    var idx = Math.max(0, list.findIndex(function (ex) { return ex.id === state.exercise.id; }));
    state.stampedThis = hits.length > 0;
    var prog = loadProgress();
    prog.lastId = state.exercise.id;
    prog.stamps = prog.stamps || {};
    if (hits.length > 0) {
      if (!prog.stamps[state.exercise.id]) prog.stamps[state.exercise.id] = new Date().toISOString();
      state.endText = PRAISE[idx % PRAISE.length] + " A shed stamp is saved.";
    } else {
      state.endText = KEEP[idx % KEEP.length];
    }
    saveProgress(prog);
    paint();
    speak(state.endText);
  }

  function stopToReady() {
    stopQuiet();
    if (state.exercise) prepare();
    state.screen = "play";
    paint();
  }

  function lineupFrame() {
    if (state.phase !== "lineup") return;
    var last = state.lineupClicks[state.lineupClicks.length - 1] || 0;
    if (global.DrumAudio.now() > last + 0.7) {
      finishLineup();
      return;
    }
    state.raf = requestAnimationFrame(lineupFrame);
  }

  function median(values) {
    var copy = values.slice().sort(function (a, b) { return a - b; });
    var mid = Math.floor(copy.length / 2);
    if (copy.length % 2) return copy[mid];
    return (copy[mid - 1] + copy[mid]) / 2;
  }

  function pairOffsets(clicks, taps) {
    var used = {};
    var offsets = [];
    taps.forEach(function (tap) {
      var best = -1;
      var bestD = 0.35;
      clicks.forEach(function (click, i) {
        if (used[i]) return;
        var d = Math.abs(tap - click);
        if (d < bestD) { bestD = d; best = i; }
      });
      if (best >= 0) {
        used[best] = true;
        offsets.push((tap - clicks[best]) * 1000);
      }
    });
    return offsets;
  }

  function beginLineup() {
    cancelFrame();
    global.DrumAudio.stopAll();
    var ctx = global.DrumAudio.unlockSync();
    var start = function () {
      var audio = global.DrumAudio.ensure();
      if (!audio) {
        state.lineupMsg = "This browser needs Web Audio to line up taps.";
        state.phase = "ready";
        paint();
        return;
      }
      var beat = 60 / 72;
      var first = audio.currentTime + 0.12;
      state.lineupClicks = [];
      var i;
      for (i = 0; i < 8; i++) state.lineupClicks.push(first + i * beat);
      state.lineupTaps = [];
      state.lineupMs = null;
      state.lineupMsg = "Tap with each click.";
      state.phase = "lineup";
      state.lineupClicks.forEach(function (t) { global.DrumAudio.scheduleClick(t, "count"); });
      paint();
      state.raf = requestAnimationFrame(lineupFrame);
    };
    if (ctx && ctx.state !== "running") ctx.resume().then(start);
    else start();
  }

  function finishLineup() {
    cancelFrame();
    global.DrumAudio.stopAll();
    state.phase = "ready";
    var offsets = pairOffsets(state.lineupClicks, state.lineupTaps);
    if (offsets.length < 4) {
      state.lineupMs = null;
      state.lineupMsg = "Tap along with more of the clicks, then try the lineup again.";
    } else {
      var ms = Math.max(-250, Math.min(250, Math.round(median(offsets))));
      state.lineupMs = ms;
      state.lineupMsg = "The lineup shift is " + ms + " milliseconds. Save it if the clicks and your taps felt together.";
    }
    paint();
  }

  function saveLineup() {
    if (state.lineupMs == null) return;
    try { localStorage.setItem("hs.drums.latencyMs", String(state.lineupMs)); } catch (e) {}
    var prog = loadProgress();
    prog.latencyMs = state.lineupMs;
    saveProgress(prog);
    state.lineupMsg = "Saved on this phone. The drum line will meet your taps.";
    paint();
  }

  function onPad(now) {
    if (state.phase === "lineup") {
      state.lineupTaps.push(now);
      global.DrumAudio.playSnare(now);
      return;
    }
    if (state.phase === "run" && state.t0) {
      var raw = (now - state.t0) / state.beatDur;
      var win = windowsFor(state.band);
      if (raw >= -((win.good / state.beatDur) + 0.02)) judge(now);
    }
    global.DrumAudio.playSnare(now);
  }

  function uiCtx() {
    return {
      state: state,
      lines: linesFor(state.band),
      stamps: (loadProgress().stamps) || {},
      muted: global.DrumAudio.muted(),
      bandLabels: BAND_LABEL
    };
  }

  function paint() {
    try { global.scrollTo(0, 0); } catch (e) {}
    var app = document.getElementById("app");
    if (!app) return;
    app.className = "band-" + (state.band || "none");
    app.setAttribute("data-screen", state.screen);
    app.setAttribute("data-phase", state.phase);
    app.innerHTML = global.DrumUI.html(uiCtx());
    if (state.screen === "play") global.DrumUI.mountStaff(state);
  }

  function onStart() {
    if (state.phase === "run") {
      stopToReady();
      return;
    }
    if (young(state.band) && state.exercise) speak(state.exercise.audioText);
    var ctx = global.DrumAudio.unlockSync();
    if (ctx && ctx.state !== "running") ctx.resume().then(beginPiece);
    else beginPiece();
  }

  function openPatterns() {
    stopQuiet();
    if (state.exercise) prepare();
    state.screen = "patterns";
    paint();
  }

  function backToPlay() {
    stopQuiet();
    if (state.exercise) prepare();
    state.screen = "play";
    state.phase = "ready";
    paint();
  }

  function chooseBand(band) {
    if (BANDS.indexOf(band) === -1) return;
    stopQuiet();
    adoptBand(band);
    paint();
  }

  function chooseLine(id) {
    var found = linesFor(state.band).filter(function (ex) { return ex.id === id; })[0];
    if (!found) return;
    stopQuiet();
    state.exercise = found;
    prepare();
    state.screen = "play";
    state.phase = "ready";
    paint();
  }

  function goNext() {
    var list = linesFor(state.band);
    var idx = list.findIndex(function (ex) { return state.exercise && ex.id === state.exercise.id; });
    if (idx < 0 || idx >= list.length - 1) {
      openPatterns();
      return;
    }
    state.exercise = list[idx + 1];
    prepare();
    state.screen = "play";
    var ctx = global.DrumAudio.unlockSync();
    if (ctx && ctx.state !== "running") ctx.resume().then(beginPiece);
    else beginPiece();
  }

  function toggleMetro() {
    state.metro = !state.metro;
    global.DrumAudio.setMetro(state.metro);
    var btn = document.getElementById("metro");
    if (!btn) return;
    btn.textContent = state.metro ? "Clicks on" : "Clicks off";
    btn.setAttribute("aria-pressed", state.metro ? "true" : "false");
  }

  function toggleMute() {
    var next = !global.DrumAudio.muted();
    if (global.HS && typeof global.HS.setMuted === "function") global.HS.setMuted(next);
    else {
      try { localStorage.setItem("hs.mute", next ? "1" : "0"); } catch (e) {}
      global.DrumAudio.applyMute();
      document.documentElement.dataset.appQuiet = next ? "1" : "0";
      global.DrumUI.refreshMuteButton();
      if (next) cancelSpeech();
    }
  }

  function onClick(e) {
    var btn = e.target.closest && e.target.closest("button");
    var app = document.getElementById("app");
    if (!btn || !app || !app.contains(btn)) return;
    var act = btn.getAttribute("data-act");
    if (act === "mute") toggleMute();
    else if (act === "band") { stopQuiet(); state.screen = "pick"; paint(); }
    else if (act === "patterns") openPatterns();
    else if (act === "metro") toggleMetro();
    else if (act === "start") onStart();
    else if (act === "back") backToPlay();
    else if (act === "lineup") { stopQuiet(); state.screen = "lineup"; state.phase = "ready"; paint(); }
    else if (act === "lineup-go") beginLineup();
    else if (act === "save-lineup") saveLineup();
    else if (act === "pick-band") chooseBand(btn.getAttribute("data-band"));
    else if (act === "pick-line") chooseLine(btn.getAttribute("data-id"));
    else if (act === "next") goNext();
  }

  function onPointerDown(e) {
    var pad = e.target.closest && e.target.closest("#pad");
    if (!pad) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    global.DrumAudio.unlockSync();
    downs.add(e.pointerId);
    pad.classList.add("is-hit");
    try { pad.setPointerCapture(e.pointerId); } catch (err) {}
    onPad(global.DrumAudio.now());
  }

  function onPointerUp(e) {
    if (!downs.has(e.pointerId)) return;
    downs.delete(e.pointerId);
    var pad = document.getElementById("pad");
    if (pad && downs.size === 0) pad.classList.remove("is-hit");
  }

  function onKey(e) {
    var pad = e.target.closest && e.target.closest("#pad");
    if (!pad) return;
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat) return;
    global.DrumAudio.unlockSync();
    pad.classList.add("is-hit");
    onPad(global.DrumAudio.now());
  }

  function onKeyUp(e) {
    if (e.key !== " " && e.key !== "Enter") return;
    var pad = document.getElementById("pad");
    if (pad) pad.classList.remove("is-hit");
  }

  function registerSW() {
    if (document.documentElement.dataset.runner === "1") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("./sw.js").catch(function () {});
  }

  function onMuteEvent() {
    global.DrumAudio.applyMute();
    global.DrumUI.refreshMuteButton();
    if (global.DrumAudio.muted()) cancelSpeech();
  }

  function boot() {
    var app = document.getElementById("app");
    app.addEventListener("click", onClick);
    app.addEventListener("pointerdown", onPointerDown);
    app.addEventListener("pointerup", onPointerUp);
    app.addEventListener("pointercancel", onPointerUp);
    app.addEventListener("keydown", onKey);
    app.addEventListener("keyup", onKeyUp);
    global.addEventListener("hs-mute", onMuteEvent);
    if (global.HS && typeof global.HS.followMute === "function") {
      global.HS.followMute(function (on) {
        global.DrumAudio.applyMute();
        if (on) {
          global.DrumAudio.stopAll();
          cancelSpeech();
        }
      });
    } else {
      document.documentElement.dataset.appQuiet = global.DrumAudio.muted() ? "1" : "0";
    }
    global.addEventListener("pagehide", function () {
      cancelFrame();
      global.DrumAudio.stopAll();
      cancelSpeech();
    });
    var band = readBand();
    if (band) adoptBand(band);
    else state.screen = "pick";
    paint();
    registerSW();
    global.__drumsReady = true;
  }

  global.__drums = {
    playing: function () { return state.phase === "run"; },
    audioNow: function () { return global.DrumAudio.now(); },
    latencySec: latencySec,
    openNoteNear: function (now) {
      if (state.phase !== "run") return null;
      var win = windowsFor(state.band);
      var adj = now - latencySec();
      var best = null;
      var bestAbs = Infinity;
      state.notes.forEach(function (n) {
        if (n.rest || n.judge || n.time == null) return;
        var ad = Math.abs(adj - n.time);
        if (ad < bestAbs) { bestAbs = ad; best = n; }
      });
      if (!best || bestAbs > win.good - 0.008) return null;
      return { i: best.i, time: best.time };
    },
    lastJudge: function () { return state.lastJudge; },
    soundCount: function () { return global.DrumAudio.soundCount(); },
    phase: function () { return state.phase; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
