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
  var BPM_MIN = 40;
  var BPM_MAX = 200;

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
    bpm: 80,
    lastJudge: "",
    tapWord: "",
    shownCount: "",
    endText: "",
    stampedThis: false,
    lineupClicks: [],
    lineupTaps: [],
    lineupMsg: "Tap the pad each time you hear a click.",
    lineupMs: null,
    extraTaps: 0,
    streak: 0,
    bestStreak: 0,
    lastPulseBeat: null,
    report: null,
    loopCount: 0,
    importBuffer: null,
    importChart: false,
    importMsg: "",
    pulseOn: false,
    pulseAccent: false
  };
  var downs = new Set();

  function young(band) {
    return band === "baby" || band === "toddler" || band === "preschool" || band === "early";
  }

  function linesFor(band) {
    if (global.DrumCatalog) return global.DrumCatalog.forBand(band);
    return (global.DRUM_LINES || []).filter(function (ex) {
      return ex.bands.indexOf(band) !== -1;
    });
  }

  function groupsFor(band) {
    if (global.DrumCatalog) return global.DrumCatalog.grouped(band);
    return { line: linesFor(band), rudiment: [], lesson: [], song: [] };
  }

  function windowsFor(band) {
    if (band === "upper") return { perfect: 0.06, good: 0.13 };
    if (band === "primary") return { perfect: 0.075, good: 0.15 };
    if (band === "early") return { perfect: 0.09, good: 0.18 };
    return { perfect: 0.1, good: 0.2 };
  }

  function clampBpm(n) {
    var bpm = Math.round(Number(n) || 80);
    if (bpm < BPM_MIN) bpm = BPM_MIN;
    if (bpm > BPM_MAX) bpm = BPM_MAX;
    return bpm;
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

  function onMetroPulse(beat) {
    state.pulseOn = true;
    state.pulseAccent = beat === 0;
    global.DrumUI.setPulse(beat);
  }

  function stopIdleMetro() {
    global.DrumAudio.stopFreeMetro();
    state.pulseOn = false;
    state.pulseAccent = false;
  }

  function startIdleMetro() {
    if (state.screen !== "play" || state.phase === "run") return;
    if (!state.metro) {
      stopIdleMetro();
      return;
    }
    global.DrumAudio.setMetro(state.metro);
    global.DrumAudio.setMetroBpm(state.bpm);
    global.DrumAudio.startFreeMetro(state.bpm, onMetroPulse);
  }

  function stopQuiet() {
    cancelFrame();
    stopIdleMetro();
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
        stick: n.stick || null,
        grace: n.grace || 0,
        accent: !!n.accent,
        onset: beat,
        time: null,
        judge: "",
        offsetMs: null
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
    state.extraTaps = 0;
    state.report = null;
    state.lastPulseBeat = null;
  }

  function adoptExercise(ex) {
    state.exercise = ex;
    state.bpm = clampBpm(ex.bpm);
    if (ex.id !== "import") {
      state.importBuffer = null;
      state.importChart = false;
    }
    prepare();
  }

  function adoptBand(band) {
    state.band = band;
    try {
      if (global.HS && typeof global.HS.setBand === "function") global.HS.setBand(band);
      else localStorage.setItem("hs.band", band);
    } catch (e) {}
    var list = linesFor(band);
    var saved = loadProgress().lastId;
    var found = list.filter(function (ex) { return ex.id === saved; })[0] || list[0];
    adoptExercise(found);
    state.phase = "ready";
    state.screen = "play";
  }

  function mark(i, word, offsetMs) {
    var note = state.notes[i];
    if (!note || note.judge) return;
    note.judge = word;
    note.offsetMs = offsetMs;
    state.lastJudge = word;
    if (word === "Perfect" || word === "Good") {
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    } else {
      state.streak = 0;
    }
    global.DrumUI.setMarker(i, word);
    global.DrumUI.setLive(word);
    global.DrumUI.setStreak(state.streak);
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
      state.streak = 0;
      state.extraTaps += 1;
      global.DrumUI.setLive("Miss");
      global.DrumUI.setStreak(state.streak);
      return "Miss";
    }
    var word = bestAbs <= win.perfect ? "Perfect" : "Good";
    mark(best.i, word, (adj - best.time) * 1000);
    state.tapWord = word;
    return word;
  }

  function sweep(now) {
    var win = windowsFor(state.band);
    var adj = now - latencySec();
    state.notes.forEach(function (n) {
      if (n.rest || n.judge || n.time == null) return;
      if (adj > n.time + win.good) mark(n.i, "Miss", (adj - n.time) * 1000);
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

  function pulsePlayhead(raw) {
    var beat;
    if (raw < 0) beat = Math.floor(raw + 4);
    else beat = Math.floor(raw);
    if (beat === state.lastPulseBeat) return;
    state.lastPulseBeat = beat;
    onMetroPulse(((raw < 0 ? beat : beat) % 4 + 4) % 4);
  }

  function frame() {
    if (state.phase !== "run") return;
    var now = global.DrumAudio.now();
    var raw = state.beatDur ? (now - state.t0) / state.beatDur : 0;
    global.DrumUI.movePlayhead(state, raw);
    global.DrumUI.updateHud(state, raw);
    pulsePlayhead(raw);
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
    stopIdleMetro();
    global.DrumAudio.stopAll();
    prepare();
    var ctx = global.DrumAudio.ensure();
    if (!ctx) {
      state.phase = "ready";
      state.endText = "This browser needs Web Audio so the line can keep time.";
      paint();
      return;
    }
    var beat = 60 / state.bpm;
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
    if (state.importBuffer) global.DrumAudio.playBuffer(state.importBuffer, t0);
    else if (state.exercise.backing === "rock") {
      global.DrumAudio.scheduleGroove(t0, beat, state.totalBeats);
    }
    state.phase = "run";
    state.screen = "play";
    if (state.exercise.id !== "import") {
      var prog = loadProgress();
      prog.lastId = state.exercise.id;
      prog.metroOn = state.metro;
      saveProgress(prog);
    }
    paint();
    state.raf = requestAnimationFrame(frame);
  }

  function writeMastery(summary) {
    var prog = loadProgress();
    var id = state.exercise.id;
    if (id === "import") return prog;
    prog.lastId = id;
    prog.stamps = prog.stamps || {};
    prog.mastery = prog.mastery || {};
    var prev = prog.mastery[id] || {};
    var bestRate = Math.max(prev.bestHitRate || 0, summary.hitRate);
    var bestStreak = Math.max(prev.bestStreak || 0, summary.bestStreak);
    prog.mastery[id] = {
      mark: global.DrumScore.markWord(bestRate),
      bestHitRate: bestRate,
      bestStreak: bestStreak,
      runs: (prev.runs || 0) + 1
    };
    prog.lastRun = {
      id: id,
      landed: summary.landed,
      need: summary.need,
      mark: summary.mark
    };
    prog.metroOn = state.metro;
    if (summary.landed > 0) {
      if (!prog.stamps[id]) prog.stamps[id] = new Date().toISOString();
      state.stampedThis = true;
    }
    saveProgress(prog);
    return prog;
  }

  function buildReport(summary) {
    return {
      landedLine: global.DrumScore.landedLine(summary),
      mark: summary.mark,
      lean: summary.lean,
      streakLine: summary.bestStreak ? "Best streak this run: " + summary.bestStreak + "." : "",
      tip: global.DrumScore.tip(summary, state.exercise)
    };
  }

  function finish() {
    if (state.phase !== "run") return;
    cancelFrame();
    global.DrumAudio.stopAll();
    var summary = global.DrumScore.summarize(state.notes, state.extraTaps, state.bestStreak);
    writeMastery(summary);
    var looping = state.exercise.kind === "rudiment";
    if (looping) {
      state.loopCount += 1;
      beginPiece();
      return;
    }
    state.phase = "done";
    var list = linesFor(state.band);
    var idx = Math.max(0, list.findIndex(function (ex) { return ex.id === state.exercise.id; }));
    if (summary.landed > 0) {
      state.endText = PRAISE[idx % PRAISE.length] + " " + global.DrumScore.praise(summary);
    } else {
      state.endText = KEEP[idx % KEEP.length];
    }
    state.report = buildReport(summary);
    paint();
    speak(state.endText + " " + state.report.tip);
    startIdleMetro();
  }

  function stopToReady() {
    stopQuiet();
    if (state.exercise) prepare();
    state.screen = "play";
    state.streak = 0;
    state.bestStreak = 0;
    state.loopCount = 0;
    paint();
    startIdleMetro();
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
    stopIdleMetro();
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
    var dyn = "mf";
    if (state.phase === "run" && state.t0) {
      var raw = (now - state.t0) / state.beatDur;
      var win = windowsFor(state.band);
      var near = global.__drums.openNoteNear(now);
      if (near && state.notes[near.i]) dyn = state.notes[near.i].dynamic || "mf";
      if (raw >= -((win.good / state.beatDur) + 0.02)) judge(now);
    }
    global.DrumAudio.playSnare(now, dyn);
  }

  function uiCtx() {
    var prog = loadProgress();
    return {
      state: state,
      lines: linesFor(state.band),
      groups: groupsFor(state.band),
      stamps: prog.stamps || {},
      mastery: prog.mastery || {},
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
    if (young(state.band) && state.exercise && state.loopCount === 0) speak(state.exercise.audioText);
    state.streak = 0;
    state.bestStreak = 0;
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
    startIdleMetro();
  }

  function chooseBand(band) {
    if (BANDS.indexOf(band) === -1) return;
    stopQuiet();
    adoptBand(band);
    paint();
    startIdleMetro();
  }

  function chooseLine(id) {
    var found = linesFor(state.band).filter(function (ex) { return ex.id === id; })[0];
    if (!found) return;
    stopQuiet();
    adoptExercise(found);
    state.screen = "play";
    state.phase = "ready";
    state.loopCount = 0;
    paint();
    startIdleMetro();
  }

  function goNext() {
    var list = linesFor(state.band);
    var idx = list.findIndex(function (ex) { return state.exercise && ex.id === state.exercise.id; });
    if (idx < 0 || idx >= list.length - 1) {
      openPatterns();
      return;
    }
    adoptExercise(list[idx + 1]);
    state.screen = "play";
    state.loopCount = 0;
    var ctx = global.DrumAudio.unlockSync();
    if (ctx && ctx.state !== "running") ctx.resume().then(beginPiece);
    else beginPiece();
  }

  function toggleMetro() {
    state.metro = !state.metro;
    global.DrumAudio.setMetro(state.metro);
    var prog = loadProgress();
    prog.metroOn = state.metro;
    saveProgress(prog);
    global.DrumUI.refreshMetroButton(state.metro);
    if (state.phase === "run") return;
    if (state.metro) startIdleMetro();
    else stopIdleMetro();
  }

  function nudgeBpm(delta) {
    if (state.phase === "run") return;
    state.bpm = clampBpm(state.bpm + delta);
    global.DrumAudio.setMetroBpm(state.bpm);
    global.DrumUI.refreshBpm(state.bpm);
    if (state.metro) startIdleMetro();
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

  function loadAudioFile(file) {
    if (!file) return;
    global.DrumAudio.unlockSync();
    file.arrayBuffer().then(function (buf) {
      return global.DrumAudio.decodeArrayBuffer(buf);
    }).then(function (audioBuf) {
      state.importBuffer = audioBuf;
      if (!state.importChart) {
        adoptExercise(global.DrumSongs.fromAudio(audioBuf.duration, state.bpm || 90));
      }
      state.importMsg = "Audio loaded on this phone.";
      state.screen = "play";
      state.phase = "ready";
      paint();
      startIdleMetro();
    }).catch(function () {
      state.importMsg = "That audio file could not be read on this phone.";
      paint();
    });
  }

  function loadChartFile(file) {
    if (!file) return;
    file.text().then(function (text) {
      var ex = global.DrumSongs.parseChart(text);
      state.importChart = true;
      if (state.importBuffer) ex.backing = false;
      adoptExercise(ex);
      state.importMsg = "Chart loaded on this phone.";
      state.screen = "play";
      state.phase = "ready";
      paint();
      startIdleMetro();
    }).catch(function () {
      state.importMsg = "That chart could not be read. Use a JSON chart with notes and bpm.";
      paint();
    });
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
    else if (act === "bpm-down") nudgeBpm(-2);
    else if (act === "bpm-up") nudgeBpm(2);
    else if (act === "start") onStart();
    else if (act === "back") backToPlay();
    else if (act === "lineup") { stopQuiet(); state.screen = "lineup"; state.phase = "ready"; paint(); }
    else if (act === "lineup-go") beginLineup();
    else if (act === "save-lineup") saveLineup();
    else if (act === "pick-band") chooseBand(btn.getAttribute("data-band"));
    else if (act === "pick-line") chooseLine(btn.getAttribute("data-id"));
    else if (act === "next") goNext();
  }

  function onChange(e) {
    var input = e.target;
    if (!input || input.tagName !== "INPUT" || input.type !== "file") return;
    var act = input.getAttribute("data-act");
    var file = input.files && input.files[0];
    if (act === "song-audio") loadAudioFile(file);
    else if (act === "song-chart") loadChartFile(file);
    input.value = "";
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
    if (global.DrumCatalog) global.DrumCatalog.checkAll();
    var saved = loadProgress();
    if (saved.metroOn === false) state.metro = false;
    var app = document.getElementById("app");
    app.addEventListener("click", onClick);
    app.addEventListener("change", onChange);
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
      stopIdleMetro();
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
    phase: function () { return state.phase; },
    bpm: function () { return state.bpm; },
    metro: function () { return state.metro; },
    report: function () { return state.report; },
    kind: function () { return state.exercise && state.exercise.kind; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
