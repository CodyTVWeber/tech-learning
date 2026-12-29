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
  var BPM_MIN = 40;
  var BPM_MAX = 200;
  var SPEEDS = [0.5, 0.6, 0.7, 0.75, 0.8, 0.9, 1, 1.1, 1.25];
  var LOOP_CYCLE = ["off", "bar", "phrase", "piece"];
  var DYN_LADDER = ["pp", "p", "mp", "mf", "f", "ff"];
  /* Auto spoken-counting through this inclusive lesson (Unit 0 + early Unit 1). */
  var PULSE_VOICE_COUNT_THROUGH_ID = "stroke-full";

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
    pulseVoice: "count",
    pulseVoiceOverride: null,
    audioDeviceKey: "default",
    bpm: 80,
    lastJudge: "",
    tapWord: "",
    shownCount: "",
    endText: "",
    stampedThis: false,
    lineupClicks: [],
    lineupTaps: [],
    lineupMsg: "Tap the pad each time you hear a click (~8 beats).",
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
    pulseAccent: false,
    page: 0,
    prevPage: 0,
    countIn: true,
    speed: 1,
    loopMode: "off",
    loopFrom: null,
    practiceOpen: false,
    motionBoost: false,
    latencyMs: 0,
    lastHand: "",
    lastVel: "",
    liveTiming: "",
    liveDyn: "",
    liveWant: "",
    liveGot: "",
    sequence: null,
    menuOpen: false,
    volume: 1,
    canInstall: false,
    unitOpen: 0,
    deferredPrompt: null,
    fsTip: "",
    gateHint: "",
    gateUnit: null,
    testOutUnit: null,
    onboardStep: 0,
    historyLessonId: ""
  };
  var downs = new Set();
  var motionMag = 0;
  var motionHooked = false;
  var lastTapAt = 0;
  var lastTapPos = null;
  var payoffTimer = 0;
  var DYN_NAME = {
    pp: "pianissimo",
    p: "piano",
    mp: "mezzo piano",
    mf: "mezzo forte",
    f: "forte",
    ff: "fortissimo"
  };
  var lastStrokeAt = 0;
  var lastStrokeX = 0;
  var lastStrokeY = 0;
  var lastStrokeId = "";
  var lastStrokeHand = "";
  var holdTimer = 0;
  var FLAM_CLUSTER = 0.09;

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
    return { line: linesFor(band), rudiment: [], lesson: [], song: [], units: [[], [], [], [], [], [], [], []] };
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

  function clampLatency(ms) {
    ms = Math.round(Number(ms) || 0);
    if (!isFinite(ms)) ms = 0;
    if (ms > 250) ms = 250;
    if (ms < -250) ms = -250;
    return ms;
  }

  function countDefaultLessonIds() {
    var ids = {};
    var list = global.DRUM_STROKES || [];
    var past = false;
    var i;
    var row;
    var u;
    for (i = 0; i < list.length; i++) {
      row = list[i];
      if (!row || row.track || row.optional) continue;
      if (row.unit != null && row.unit !== "") u = Number(row.unit);
      else if (row.unitFinale != null && row.unitFinale !== "") u = Number(row.unitFinale);
      else continue;
      if (u === 0) {
        ids[row.id] = true;
        continue;
      }
      if (u === 1) {
        if (past) continue;
        ids[row.id] = true;
        if (row.id === PULSE_VOICE_COUNT_THROUGH_ID) past = true;
      }
    }
    return ids;
  }

  function autoPulseVoiceFor(ex) {
    if (!ex || !ex.id) return "count";
    var ids = countDefaultLessonIds();
    return ids[ex.id] ? "count" : "metro";
  }

  function effectivePulseVoice() {
    if (state.pulseVoiceOverride === "count" || state.pulseVoiceOverride === "metro") {
      return state.pulseVoiceOverride;
    }
    return autoPulseVoiceFor(state.exercise);
  }

  function syncPulseVoice() {
    state.pulseVoice = effectivePulseVoice();
    if (global.DrumAudio && global.DrumAudio.setPulseVoice) {
      global.DrumAudio.setPulseVoice(state.pulseVoice);
    }
    return state.pulseVoice;
  }

  function refreshAudioLatency() {
    if (global.DrumAudio && global.DrumAudio.refreshOutputLatency) {
      global.DrumAudio.refreshOutputLatency();
    }
  }

  function reportedLatencySec() {
    if (global.DrumAudio && global.DrumAudio.reportedLatencySec) {
      var n = Number(global.DrumAudio.reportedLatencySec());
      if (isFinite(n) && n > 0) return n;
    }
    return 0;
  }

  function manualLatencySec() {
    return clampLatency(state.latencyMs) / 1000;
  }

  /* One lookAhead term: reported output latency + saved manual Audio delay. */
  function latencySec() {
    return manualLatencySec() + reportedLatencySec();
  }

  function lookAheadMs() {
    return Math.round(latencySec() * 1000);
  }

  function loadLatencyMap() {
    try {
      var raw = localStorage.getItem("hs.drums.audioDelayByDevice");
      if (!raw) return {};
      var map = JSON.parse(raw);
      return map && typeof map === "object" ? map : {};
    } catch (e) {
      return {};
    }
  }

  function saveLatencyMap(map) {
    try {
      localStorage.setItem("hs.drums.audioDelayByDevice", JSON.stringify(map || {}));
    } catch (e) {}
  }

  function deviceLatencyKey() {
    return state.audioDeviceKey || "default";
  }

  function readManualLatencyForDevice() {
    var map = loadLatencyMap();
    var key = deviceLatencyKey();
    if (map[key] != null && map[key] !== "") return clampLatency(map[key]);
    if (key !== "default" && map.default != null && map.default !== "") {
      return clampLatency(map.default);
    }
    try {
      var legacy = localStorage.getItem("hs.drums.latencyMs");
      if (legacy != null && legacy !== "") return clampLatency(legacy);
    } catch (e) {}
    return 0;
  }

  function resolveAudioDeviceKey() {
    var md = global.navigator && navigator.mediaDevices;
    if (!md || typeof md.enumerateDevices !== "function") {
      state.audioDeviceKey = "default";
      return Promise.resolve("default");
    }
    return md.enumerateDevices().then(function (list) {
      var outs = (list || []).filter(function (d) { return d && d.kind === "audiooutput"; });
      var preferred = outs.filter(function (d) {
        return d.deviceId && d.deviceId !== "default" && d.deviceId !== "communications";
      })[0];
      var key = (preferred && preferred.deviceId) || (outs[0] && outs[0].deviceId) || "default";
      state.audioDeviceKey = key || "default";
      return state.audioDeviceKey;
    }).catch(function () {
      state.audioDeviceKey = "default";
      return "default";
    });
  }

  function applyDeviceLatency() {
    state.latencyMs = readManualLatencyForDevice();
    state.lineupMs = state.latencyMs;
    refreshAudioLatency();
  }

  function loadProgress() {
    var prog = {};
    try {
      if (global.HS && typeof global.HS.readProgress === "function") prog = global.HS.readProgress("drums") || {};
      else prog = JSON.parse(localStorage.getItem("hs.progress.drums") || "{}");
    } catch (e) {
      prog = {};
    }
    if (global.DrumJourney && global.DrumJourney.sanitizeProg) global.DrumJourney.sanitizeProg(prog);
    if (global.DrumHistory && global.DrumHistory.sanitizeProg) global.DrumHistory.sanitizeProg(prog);
    return prog;
  }

  function saveProgress(data) {
    if (global.DrumJourney && global.DrumJourney.sanitizeProg) global.DrumJourney.sanitizeProg(data);
    if (global.DrumHistory && global.DrumHistory.sanitizeProg) global.DrumHistory.sanitizeProg(data);
    if (global.HS && typeof global.HS.writeProgress === "function") global.HS.writeProgress("drums", data);
    else {
      data.updatedAt = new Date().toISOString();
      try { localStorage.setItem("hs.progress.drums", JSON.stringify(data)); } catch (e) {}
    }
  }

  function showGate(text, unit) {
    state.gateHint = text || "";
    state.gateUnit = unit == null ? null : Number(unit);
    if (global.DrumUI && global.DrumUI.setLive) global.DrumUI.setLive(state.gateHint);
    showFsTip(state.gateHint);
    if (state.screen === "journey" || state.screen === "onboard" || state.menuOpen) paint();
  }

  function savePractice() {
    var prog = loadProgress();
    prog.metroOn = state.metro;
    prog.pulseVoice = state.pulseVoice === "metro" ? "metro" : "count";
    if (state.pulseVoiceOverride === "count" || state.pulseVoiceOverride === "metro") {
      prog.pulseVoiceOverride = state.pulseVoiceOverride;
    } else {
      delete prog.pulseVoiceOverride;
    }
    prog.countIn = state.countIn;
    prog.speed = state.speed;
    prog.loopMode = state.loopMode;
    prog.motionBoost = state.motionBoost;
    prog.latencyMs = clampLatency(state.latencyMs);
    saveProgress(prog);
    try { localStorage.setItem("hs.drums.latencyMs", String(prog.latencyMs)); } catch (e) {}
    var map = loadLatencyMap();
    map[deviceLatencyKey()] = prog.latencyMs;
    saveLatencyMap(map);
  }

  function applyPulseVoice(mode) {
    state.pulseVoiceOverride = mode === "metro" ? "metro" : "count";
    return syncPulseVoice();
  }

  function migratePulseVoice(saved) {
    if (saved.pulseVoiceOverride === "count" || saved.pulseVoiceOverride === "metro") {
      state.pulseVoiceOverride = saved.pulseVoiceOverride;
      return;
    }
    /* Old builds always defaulted to "count" and persisted it. Only an explicit
       metro choice is treated as a user override during migration. */
    if (saved.pulseVoice === "metro") state.pulseVoiceOverride = "metro";
    else state.pulseVoiceOverride = null;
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

  function speak() {
    /* Robotic TTS removed: score text stays in Details as #score-tts. */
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
    if (state.screen !== "play") return;
    if (state.phase === "run" || state.phase === "demo" || state.phase === "done" || state.phase === "lineup") return;
    if (!state.metro) {
      stopIdleMetro();
      return;
    }
    global.DrumAudio.setMetro(state.metro);
    global.DrumAudio.setPulseVoice(state.pulseVoice);
    global.DrumAudio.setMetroBpm(state.bpm);
    var kick = function () {
      global.DrumAudio.startFreeMetro(state.bpm, onMetroPulse);
    };
    if (state.pulseVoice === "count" && global.DrumAudio.ensureCountVoice) {
      global.DrumAudio.ensureCountVoice().then(kick).catch(kick);
      return;
    }
    kick();
  }

  function stopQuiet() {
    cancelFrame();
    clearPayoffTimer();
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
        graceTime: null,
        judge: "",
        offsetMs: null,
        hand: "",
        vel: "",
        graceHit: null,
        primaryHit: null,
        zone: n.zone || null
      };
      beat += n.beats;
      return row;
    });
    var snapped = Math.round(beat / 4) * 4;
    state.totalBeats = Math.abs(beat - snapped) < 1e-3 ? snapped : beat;
    state.t0 = null;
    state.page = 0;
    state.prevPage = 0;
    state.tapWord = "";
    state.shownCount = "";
    state.endText = "";
    state.stampedThis = false;
    state.lastJudge = "";
    state.extraTaps = 0;
    state.report = null;
    state.lastPulseBeat = null;
    state.lastHand = "";
    state.lastVel = "";
    state.liveTiming = "";
    state.liveDyn = "";
    state.liveWant = "";
    state.liveGot = "";
    state.sequence = null;
  }

  function adoptExercise(ex) {
    state.exercise = ex;
    state.bpm = clampBpm(ex.bpm);
    if (ex.id !== "import") {
      state.importBuffer = null;
      state.importChart = false;
    }
    prepare();
    syncPulseVoice();
    if (global.DrumUI && global.DrumUI.refreshPulseVoiceButton) {
      global.DrumUI.refreshPulseVoiceButton(state.pulseVoice);
    }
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
    landHome();
  }

  function landHome() {
    var journey = global.DrumJourney ? global.DrumJourney.read(loadProgress()) : null;
    if (journey && !journey.onboarded) {
      state.screen = "onboard";
      state.onboardStep = 0;
      return;
    }
    state.screen = "journey";
  }

  function saveJourneyPatch(patch) {
    if (!global.DrumJourney) return null;
    var prog = loadProgress();
    var journey = global.DrumJourney.read(prog);
    var key;
    for (key in patch) {
      if (Object.prototype.hasOwnProperty.call(patch, key)) journey[key] = patch[key];
    }
    global.DrumJourney.writeInto(prog, journey);
    saveProgress(prog);
    return journey;
  }

  function finishOnboard(skill) {
    skill = skill === "played" ? "played" : "new";
    saveJourneyPatch({ onboarded: true, skill: skill, introSeen: skill === "played" });
    state.menuOpen = false;
    if (skill === "played") {
      startTestOut(1);
      return;
    }
    startHowToPlay();
  }

  function skipOnboard() {
    saveJourneyPatch({ onboarded: true });
    state.screen = "journey";
    state.menuOpen = false;
    paint();
  }

  function specifiedStick(note) {
    return note && (note.stick === "R" || note.stick === "L") ? note.stick : "";
  }

  function otherHand(stick) {
    return stick === "L" ? "R" : stick === "R" ? "L" : "";
  }

  function graceStick(note) {
    if (!note || !note.grace) return "";
    return otherHand(specifiedStick(note));
  }

  function flamLeadFor(note) {
    var beat = state.beatDur || 0.5;
    if (global.DrumAudio && global.DrumAudio.flamLeadSec) {
      return global.DrumAudio.flamLeadSec(note && note.grace, beat);
    }
    return (note && note.grace >= 2) ? Math.min(0.11, beat * 0.2) : Math.min(0.055, beat * 0.14);
  }

  function paintLive(timing, dyn, want, got) {
    state.liveTiming = timing || "";
    state.liveDyn = dyn || "";
    state.liveWant = want || "";
    state.liveGot = got || "";
    if (global.DrumUI.setLivePair) {
      global.DrumUI.setLivePair(state.liveTiming, state.liveDyn, state.liveWant, state.liveGot);
    } else if (timing) global.DrumUI.setLive(timing);
  }

  function dynForHit(note, hit) {
    if (!note || !note.dynamic || !hit || !hit.vel) return "";
    return global.DrumScore.dynWord(note.dynamic, hit.vel);
  }

  function mark(i, word, offsetMs, hit, opts) {
    var note = null;
    var n;
    var dyn = "";
    for (n = 0; n < state.notes.length; n++) {
      if (state.notes[n].i === i) {
        note = state.notes[n];
        break;
      }
    }
    if (!note) note = state.notes[i];
    if (!note || note.judge) return;
    note.judge = word;
    note.offsetMs = offsetMs;
    state.lastJudge = word;
    if (hit) {
      note.hand = (hit.hand === "R" || hit.hand === "L") ? hit.hand : "";
      note.vel = hit.vel || "";
      dyn = dynForHit(note, hit);
      note.dynJudge = dyn;
      if (specifiedStick(note)) global.DrumUI.setStick(i, note.hand === note.stick);
    }
    if (word === "Perfect" || word === "Good") {
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
    } else {
      state.streak = 0;
    }
    /* Timing judge stays Perfect/Good; marker shows volume miss so Results match the board. */
    var markerWord = word;
    if ((word === "Perfect" || word === "Good") && (dyn === "soft" || dyn === "loud")) {
      markerWord = dyn === "soft" ? "Soft" : "Loud";
    }
    global.DrumUI.setMarker(i, markerWord);
    if (!(opts && opts.silentLive)) {
      paintLive(word, dyn, note && note.dynamic, hit && hit.vel);
    }
    global.DrumUI.setStreak(state.streak);
  }

  function finishFlam(note, win) {
    var primary = note.primaryHit;
    var grace = note.graceHit;
    if (!primary && !grace) return "";
    if (!primary) {
      mark(note.i, "Miss", (grace.time - note.time) * 1000, { hand: grace.hand, vel: grace.vel }, { silentLive: false });
      state.tapWord = "Miss";
      return "Miss";
    }
    var pAbs = Math.abs(primary.time - note.time);
    var word;
    if (pAbs > win.good) word = "Miss";
    else if (!grace) word = pAbs <= win.perfect ? "Good" : "Good";
    else word = pAbs <= win.perfect ? "Perfect" : "Good";
    var hit = { hand: primary.hand, vel: primary.vel };
    if (specifiedStick(note) && primary.hand && primary.hand !== note.stick && !(grace && grace.hand === note.stick)) {
      word = "Hand";
    }
    mark(note.i, word, (primary.time - note.time) * 1000, hit);
    state.tapWord = word;
    return word;
  }

  function judgeFlam(now, hit, note, adj, win) {
    var primaryStick = specifiedStick(note);
    var gStick = graceStick(note);
    var got = hit && (hit.hand === "R" || hit.hand === "L") ? hit.hand : "";
    var lead = flamLeadFor(note);
    var graceT = note.graceTime != null ? note.graceTime : note.time - lead;
    var cluster = Math.max(FLAM_CLUSTER, win.perfect);

    if (got && gStick && got === gStick) {
      if (!note.graceHit) note.graceHit = { time: adj, vel: hit.vel, hand: got };
      if (note.primaryHit) return finishFlam(note, win);
      state.lastJudge = "";
      state.tapWord = "";
      return "pending";
    }

    if (!got || !primaryStick || got === primaryStick) {
      if (!note.primaryHit) note.primaryHit = { time: adj, vel: hit.vel, hand: got || primaryStick };
      if (note.graceHit) return finishFlam(note, win);
      if (Math.abs(adj - note.time) <= cluster) {
        state.lastJudge = "";
        state.tapWord = "";
        return "pending";
      }
      return finishFlam(note, win);
    }

    if (Math.abs(adj - graceT) <= win.good && !note.graceHit) {
      note.graceHit = { time: adj, vel: hit.vel, hand: got };
      if (note.primaryHit) return finishFlam(note, win);
      return "pending";
    }

    mark(note.i, "Hand", (adj - note.time) * 1000, hit);
    state.tapWord = "Hand";
    return "Hand";
  }

  function judge(now, hit) {
    var win = windowsFor(state.band);
    var adj = now - latencySec();
    var best = null;
    var bestAbs = Infinity;
    state.notes.forEach(function (n) {
      if (n.rest || n.judge || n.time == null) return;
      var target = n.time;
      if (n.grace) {
        var gT = n.graceTime != null ? n.graceTime : n.time - flamLeadFor(n);
        var adG = Math.abs(adj - gT);
        var adP = Math.abs(adj - n.time);
        target = adG < adP ? gT : n.time;
      }
      var ad = Math.abs(adj - target);
      if (ad < bestAbs) { bestAbs = ad; best = n; }
    });
    if (!best || bestAbs > win.good + (best.grace ? FLAM_CLUSTER : 0)) {
      state.lastJudge = "Miss";
      state.tapWord = "Miss";
      state.streak = 0;
      state.extraTaps += 1;
      paintLive("Miss", "", "", hit && hit.vel);
      global.DrumUI.setStreak(state.streak);
      return "Miss";
    }
    if (best.grace) return judgeFlam(now, hit, best, adj, win);
    var want = specifiedStick(best);
    var got = hit && (hit.hand === "R" || hit.hand === "L") ? hit.hand : "";
    if (want && got !== want) {
      mark(best.i, "Hand", (adj - best.time) * 1000, hit);
      state.tapWord = "Hand";
      return "Hand";
    }
    var word = bestAbs <= win.perfect ? "Perfect" : "Good";
    mark(best.i, word, (adj - best.time) * 1000, hit);
    state.tapWord = word;
    return word;
  }

  function sweep(now) {
    var win = windowsFor(state.band);
    var adj = now - latencySec();
    state.notes.forEach(function (n) {
      if (n.rest || n.judge || n.time == null) return;
      if (adj <= n.time + win.good) return;
      if (n.grace && (n.primaryHit || n.graceHit)) {
        finishFlam(n, win);
        return;
      }
      mark(n.i, "Miss", (adj - n.time) * 1000, null, { silentLive: true });
    });
  }

  function pieceOver(now) {
    if (!state.t0 || !state.notes.length) return false;
    if (loopRegion()) return false;
    var win = windowsFor(state.band);
    var last = state.t0;
    state.notes.forEach(function (n) {
      if (!n.rest && n.time != null && n.time > last) last = n.time;
    });
    var end = Math.max(last + win.good, state.t0 + state.totalBeats * state.beatDur);
    return now > end + 0.02;
  }

  function loopRegion() {
    if (state.loopMode === "bar") {
      var bar = state.loopFrom != null ? state.loopFrom : (state.page || 0);
      return { start: bar * 4, beats: 4 };
    }
    if (state.loopMode === "phrase") {
      var startBar = state.loopFrom != null ? state.loopFrom : ((state.page || 0) - ((state.page || 0) % 2));
      var bars = 2;
      var total = global.DrumStaff.measureCount(state.totalBeats);
      if (startBar + bars > total) bars = Math.max(1, total - startBar);
      return { start: startBar * 4, beats: bars * 4 };
    }
    if (state.loopMode === "piece" || (state.exercise && state.exercise.repeat)) {
      return { start: 0, beats: state.totalBeats };
    }
    return null;
  }

  function scheduleRegion(t0, region) {
    var beat = state.beatDur;
    var startT = t0 + region.start * beat;
    var clicks = Math.round(region.beats);
    var b;
    for (b = 0; b < clicks; b++) {
      var beatIndex = region.start + b;
      global.DrumAudio.scheduleBeatPulse(startT + b * beat, beatIndex, {
        accent: (beatIndex % 4) === 0
      });
    }
    if (!state.importBuffer && grooveAllowed()) {
      global.DrumAudio.scheduleGroove(startT, beat, region.beats);
    }
  }

  function wrapIfNeeded(now) {
    var region = loopRegion();
    if (!region || !state.t0 || !state.beatDur) return;
    var raw = (now - state.t0) / state.beatDur;
    var end = region.start + region.beats;
    if (raw < end) return;
    var times = Math.floor((raw - region.start) / region.beats);
    if (times < 1) return;
    state.t0 += times * region.beats * state.beatDur;
    state.loopCount += times;
    if (global.DrumAudio.setOrigin) global.DrumAudio.setOrigin(state.t0, state.beatDur);
    state.notes.forEach(function (n) {
      if (n.onset >= region.start && n.onset < end) {
        n.judge = "";
        n.offsetMs = null;
        n.hand = "";
        n.vel = "";
        n.graceHit = null;
        n.primaryHit = null;
        n.time = state.t0 + n.onset * state.beatDur;
        if (n.grace) n.graceTime = n.time - flamLeadFor(n);
      }
    });
    scheduleRegion(state.t0, region);
  }

  function pulsePlayhead(raw) {
    var beat;
    if (raw < 0) beat = Math.floor(raw + 4);
    else beat = Math.floor(raw);
    if (beat === state.lastPulseBeat) return;
    state.lastPulseBeat = beat;
    onMetroPulse(((beat % 4) + 4) % 4);
  }

  function visualRaw(now) {
    if (state.t0 == null || !state.beatDur) return 0;
    return (now - state.t0 - latencySec()) / state.beatDur;
  }

  function frame() {
    if (state.phase !== "run") return;
    var now = global.DrumAudio.now();
    wrapIfNeeded(now);
    var vis = visualRaw(now);
    global.DrumUI.movePlayhead(state, vis);
    global.DrumUI.updateHud(state, vis);
    pulsePlayhead(vis);
    sweep(now);
    if (pieceOver(now)) {
      finish();
      return;
    }
    state.raf = requestAnimationFrame(frame);
  }

  function demoFrame() {
    if (state.phase !== "demo") return;
    var now = global.DrumAudio.now();
    var vis = visualRaw(now);
    global.DrumUI.movePlayhead(state, vis);
    pulsePlayhead(vis);
    if (pieceOver(now)) {
      cancelFrame();
      stopIdleMetro();
      global.DrumAudio.stopAll();
      state.phase = "ready";
      state.lastPulseBeat = null;
      state.pulseOn = false;
      paint();
      return;
    }
    state.raf = requestAnimationFrame(demoFrame);
  }

  function schedulePiece(t0, countBeats) {
    var beat = state.beatDur;
    var c;
    var first = t0 - countBeats * beat;
    for (c = 0; c < countBeats; c++) {
      global.DrumAudio.scheduleBeatPulse(first + c * beat, c, { accent: true });
    }
    var clicks = Math.round(state.totalBeats);
    var b;
    for (b = 0; b < clicks; b++) {
      global.DrumAudio.scheduleBeatPulse(t0 + b * beat, b, { accent: (b % 4) === 0 });
    }
    if (state.importBuffer) global.DrumAudio.playBuffer(state.importBuffer, t0);
    else if (grooveAllowed()) {
      global.DrumAudio.scheduleGroove(t0, beat, state.totalBeats);
    }
  }

  function scheduleDemo(t0) {
    var beat = state.beatDur;
    var clicks = Math.round(state.totalBeats);
    var b;
    /* Examples always speak rhythm counting, regardless of pulseVoice toggle/default. */
    var plan =
      global.DrumCount && global.DrumCount.planRhythmCounts
        ? global.DrumCount.planRhythmCounts(state.notes, state.totalBeats)
        : null;
    if (plan && plan.length) {
      plan.forEach(function (ev) {
        global.DrumAudio.scheduleCountSyllable(t0 + ev.onset * beat, ev.syllable, {
          sub: ev.kind === "sub"
        });
      });
    } else {
      for (b = 0; b < clicks; b++) {
        global.DrumAudio.scheduleBeatPulse(t0 + b * beat, b, { accent: (b % 4) === 0 });
      }
    }
    state.notes.forEach(function (n) {
      if (!n || n.rest || n.time == null) return;
      var dyn = n.dynamic || "mf";
      if (n.grace && global.DrumAudio.playFlam) {
        global.DrumAudio.playFlam(n.time, dyn, n.grace, beat);
      } else {
        global.DrumAudio.playSnare(n.time, dyn, { exact: true });
      }
    });
  }

  function beginExample() {
    if (!state.exercise || state.exercise.id === "import") return Promise.resolve(state.phase);
    if (state.screen !== "play") {
      state.screen = "play";
      if (state.exercise) prepare();
    }
    cancelFrame();
    clearPayoffTimer();
    stopIdleMetro();
    global.DrumAudio.stopAll();
    prepare();
    var ctx = global.DrumAudio.unlockSync() || global.DrumAudio.ensure();
    if (!ctx) {
      state.phase = "ready";
      state.endText = "This browser needs Web Audio so the example can play.";
      paint();
      return Promise.resolve(state.phase);
    }
    var start = function () {
      if (ctx.state !== "running") {
        try { ctx.resume(); } catch (e) {}
      }
      refreshAudioLatency();
      var bpm = clampBpm(state.bpm * (state.speed || 1));
      var beat = 60 / bpm;
      var t0 = ctx.currentTime + 0.12;
      state.beatDur = beat;
      state.t0 = t0;
      state.lastPulseBeat = null;
      state.page = 0;
      state.menuOpen = false;
      state.report = null;
      state.endText = "";
      if (global.DrumAudio.setOrigin) global.DrumAudio.setOrigin(t0, beat);
      state.notes.forEach(function (n) {
        n.time = t0 + n.onset * beat;
        n.judge = "";
        n.graceHit = null;
        n.primaryHit = null;
        if (n.grace) n.graceTime = n.time - flamLeadFor(n);
      });
      /* Keep pulseVoice for practice; example counting is scheduled separately. */
      global.DrumAudio.setPulseVoice(state.pulseVoice);
      global.DrumAudio.setMetro(true);
      scheduleDemo(t0);
      if (global.DrumJourney && global.DrumJourney.markExampleHeard) {
        var prog = loadProgress();
        global.DrumJourney.markExampleHeard(prog, state.exercise);
        saveProgress(prog);
      }
      state.phase = "demo";
      paint();
      state.raf = requestAnimationFrame(demoFrame);
      return state.phase;
    };
    var ready = global.DrumAudio.ensureCountVoice
      ? global.DrumAudio.ensureCountVoice()
      : Promise.resolve();
    return ready.then(function () {
      if (ctx.state !== "running") {
        try {
          var p = ctx.resume();
          if (p && typeof p.then === "function") return p.then(start);
        } catch (e) {}
      }
      return start();
    }).catch(function () {
      return start();
    });
  }

  function grooveAllowed() {
    if (state.exercise && state.exercise.backing === "rock") return true;
    if (!global.DrumJourney) return false;
    var j = global.DrumJourney.read(loadProgress());
    return !!(j.rewards && Object.keys(j.rewards).length);
  }

  function beginPiece() {
    if (!state.exercise) return;
    cancelFrame();
    stopIdleMetro();
    global.DrumAudio.stopAll();
    prepare();
    var ctx = global.DrumAudio.unlockSync() || global.DrumAudio.ensure();
    if (!ctx) {
      state.phase = "ready";
      state.endText = "This browser needs Web Audio so the line can keep time.";
      paint();
      return;
    }
    var start = function () {
      refreshAudioLatency();
      var bpm = clampBpm(state.bpm * (state.speed || 1));
      var beat = 60 / bpm;
      var first = ctx.currentTime + 0.12;
      var countBeats = state.countIn ? 4 : 0;
      var t0 = first + countBeats * beat;
      state.beatDur = beat;
      state.t0 = t0;
      if (global.DrumAudio.setOrigin) global.DrumAudio.setOrigin(t0, beat);
      state.notes.forEach(function (n) {
        n.time = t0 + n.onset * beat;
        n.graceHit = null;
        n.primaryHit = null;
        if (n.grace) n.graceTime = n.time - flamLeadFor(n);
      });
      syncPulseVoice();
      global.DrumAudio.setPulseVoice(state.pulseVoice);
      global.DrumAudio.setMetro(state.metro);
      schedulePiece(t0, countBeats);
      state.phase = "run";
      state.screen = "play";
      if (state.loopMode !== "off") state.loopFrom = 0;
      if (state.exercise.id !== "import") {
        var prog = loadProgress();
        prog.lastId = state.exercise.id;
        prog.metroOn = state.metro;
        prog.pulseVoice = state.pulseVoice;
        saveProgress(prog);
        savePractice();
      }
      paint();
      state.raf = requestAnimationFrame(frame);
    };
    var ready =
      state.pulseVoice === "count" && state.metro && global.DrumAudio.ensureCountVoice
        ? global.DrumAudio.ensureCountVoice()
        : Promise.resolve();
    ready.then(function () {
      if (ctx.state !== "running") {
        try {
          var p = ctx.resume();
          if (p && typeof p.then === "function") return p.then(start);
        } catch (e) {}
      }
      start();
    }).catch(start);
  }

  function writeMastery(summary) {
    var prog = loadProgress();
    var id = state.exercise.id;
    var reward = null;
    if (id === "import") return { prog: prog, reward: reward };
    prog.lastId = id;
    prog.band = state.band;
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
      mark: summary.mark,
      composite: summary.composite,
      stars: summary.stars
    };
    prog.metroOn = state.metro;
    if (summary.landed > 0) {
      if (!prog.stamps[id]) prog.stamps[id] = new Date().toISOString();
      state.stampedThis = true;
    }
    if (global.DrumJourney) {
      var applied = global.DrumJourney.applyRun(prog, state.exercise, summary, state.bpm, {
        testOutUnit: state.testOutUnit
      });
      reward = applied && applied.reward ? applied.reward : null;
      if (reward) reward.path = global.DrumJourney.pathMeta(state.exercise, state.band);
      if (reward && reward.placedUnlock) state.testOutUnit = null;
    }
    if (global.DrumHistory && global.DrumHistory.record) {
      global.DrumHistory.record(
        prog,
        state.exercise,
        summary,
        state.bpm,
        (reward && reward.tier) || summary.tier || ""
      );
    }
    saveProgress(prog);
    return { prog: prog, reward: reward };
  }

  function sequenceFor(exercise) {
    var journey = null;
    if (global.DrumJourney) {
      try {
        journey = global.DrumJourney.read(loadProgress());
      } catch (e) {
        journey = global.DrumJourney.empty();
      }
    }
    var unit = global.DrumJourney && global.DrumJourney.lessonUnit
      ? global.DrumJourney.lessonUnit(exercise)
      : (exercise && exercise.unit != null && exercise.unit !== "" ? Number(exercise.unit) : null);
    if (journey && unit != null && global.DrumJourney.nextInUnit) {
      var pathNext = global.DrumJourney.nextInUnit(exercise, state.band, journey);
      if (pathNext) {
        var nextUnit = global.DrumJourney.lessonUnit
          ? global.DrumJourney.lessonUnit(pathNext)
          : (pathNext.unit != null ? Number(pathNext.unit) : null);
        return {
          status: "next",
          nextId: pathNext.id,
          nextTitle: pathNext.title,
          nextUnit: nextUnit,
          opensUnit: nextUnit != null && nextUnit !== unit ? nextUnit : null
        };
      }
      return { status: "finale", nextId: "", nextTitle: "Unit complete" };
    }
    var list = linesFor(state.band);
    var idx = list.findIndex(function (ex) { return exercise && ex.id === exercise.id; });
    if (idx < 0 || idx >= list.length - 1) {
      return { status: "complete", nextId: "", nextTitle: "" };
    }
    return { status: "next", nextId: list[idx + 1].id, nextTitle: list[idx + 1].title, nextUnit: null, opensUnit: null };
  }

  function buildReport(summary, reward) {
    var sequence = sequenceFor(state.exercise);
    var path = reward && reward.path
      ? reward.path
      : (global.DrumJourney && global.DrumJourney.pathMeta
        ? global.DrumJourney.pathMeta(state.exercise, state.band)
        : null);
    var starsN = summary.stars != null
      ? summary.stars
      : (global.DrumScore ? global.DrumScore.starRating(summary.composite) : 0);
    var failed = !summary.landed || starsN < 1;
    var unlockUnit = reward && reward.unlockedUnit ? reward.unlockedUnit : null;
    var unitFinished = reward && reward.unitFinished ? reward.unitFinished : null;
    var opens = sequence.opensUnit;
    if (unlockUnit && (opens == null || opens !== unlockUnit.id)) {
      /* Prefer actual next lesson unit for CTA; keep unlock toast separate. */
      opens = null;
    }
    var unitProgress = null;
    if (global.DrumJourney && state.exercise) {
      var uId = global.DrumJourney.lessonUnit
        ? global.DrumJourney.lessonUnit(state.exercise)
        : (state.exercise.unit != null ? Number(state.exercise.unit) : null);
      if (uId != null) {
        var journey = global.DrumJourney.read(loadProgress());
        var tally = global.DrumJourney.unitTally(journey, uId, state.band);
        unitProgress = {
          unit: uId,
          done: tally.done,
          total: tally.total,
          pct: tally.total ? Math.round((tally.done / tally.total) * 100) : 0
        };
      }
    }
    return {
      landedLine: global.DrumScore.landedLine(summary),
      stickLine: global.DrumScore.stickLine(summary),
      dynLine: global.DrumScore.dynLine(summary),
      mark: summary.mark,
      lean: summary.lean,
      composite: summary.composite,
      stars: summary.stars,
      grade: summary.grade || (global.DrumScore && global.DrumScore.letterGrade
        ? global.DrumScore.letterGrade(summary.composite) : ""),
      timingStars: summary.timingStars,
      stickStars: summary.stickStars,
      dynStars: summary.dynStars,
      landed: summary.landed,
      need: summary.need,
      miss: summary.miss,
      extra: summary.extra,
      stickHit: summary.stickHit,
      stickNeed: summary.stickNeed,
      dynHit: summary.dynHit,
      dynNeed: summary.dynNeed,
      sequence: sequence,
      tts: global.DrumScore.ttsSummary(summary, sequence),
      tip: global.DrumScore.tip(summary, state.exercise),
      tier: (reward && reward.tier) || summary.tier || "",
      xpGain: (reward && reward.xpGain) || 0,
      unlockedUnit: unlockUnit,
      unlockedReward: reward && reward.unlockedReward ? reward.unlockedReward : "",
      unitFinished: unitFinished,
      unitProgress: unitProgress,
      pathLabel: path && path.label ? path.label : "",
      stamped: !!state.stampedThis,
      failed: failed,
      deferred: !!(reward && reward.deferred),
      passProgress: reward && reward.passProgress ? reward.passProgress : null,
      opensUnit: opens,
      goldBpm: global.DrumJourney && global.DrumJourney.goldBpm
        ? global.DrumJourney.goldBpm(state.exercise)
        : (state.exercise && (state.exercise.bpmTarget || state.exercise.bpm)) || state.bpm
    };
  }

  function clearPayoffTimer() {
    if (payoffTimer) {
      clearTimeout(payoffTimer);
      payoffTimer = 0;
    }
  }

  function silenceResultsAudio() {
    clearPayoffTimer();
    stopIdleMetro();
    global.DrumAudio.stopAll();
  }

  function finish() {
    if (state.phase !== "run") return;
    cancelFrame();
    silenceResultsAudio();
    var summary = global.DrumScore.summarize(state.notes, state.extraTaps, state.bestStreak);
    if (global.DrumJourney) summary.tier = global.DrumJourney.tierFor(summary, state.exercise, state.bpm);
    var mastery = writeMastery(summary);
    state.phase = "done";
    state.sequence = sequenceFor(state.exercise);
    state.endText = global.DrumScore.ttsSummary(summary, state.sequence);
    state.report = buildReport(summary, mastery && mastery.reward);
    if (mastery && mastery.reward && mastery.reward.payoff) {
      try {
        /* One-shot cue only — never leave a loop or metro on results. */
        if (mastery.reward.unitFinished && global.DrumAudio.playFanfare) {
          global.DrumAudio.playFanfare();
        } else if (global.DrumAudio.playPayoff) {
          global.DrumAudio.playPayoff(state.notes, state.bpm, 1);
        }
        var beat = 60 / Math.max(40, Number(state.bpm) || 80);
        var ms = Math.ceil((mastery.reward.unitFinished ? 1.2 : (4 * beat + 0.35)) * 1000);
        clearPayoffTimer();
        payoffTimer = setTimeout(function () {
          payoffTimer = 0;
          if (state.phase === "done") {
            stopIdleMetro();
            global.DrumAudio.stopAll();
          }
        }, ms);
      } catch (e) {}
    }
    paint();
    hookResultsChrome();
    if (global.DrumUI && global.DrumUI.revealResultStars) {
      global.DrumUI.revealResultStars();
    }
  }

  var resultsChromeBound = false;
  function hookResultsChrome() {
    var details = document.getElementById("report-details");
    var app = document.getElementById("app");
    if (!app) return;
    if (!resultsChromeBound) {
      resultsChromeBound = true;
      document.addEventListener("toggle", function (e) {
        if (!e.target || e.target.id !== "report-details") return;
        var el = document.getElementById("app");
        if (!el) return;
        el.classList.toggle("is-details-open", !!e.target.open);
        if (e.target.open) silenceResultsAudio();
      }, true);
    }
    app.classList.toggle("is-details-open", !!(details && details.open));
  }

  function stopToReady() {
    stopQuiet();
    if (state.exercise) prepare();
    state.screen = "play";
    state.streak = 0;
    state.bestStreak = 0;
    state.loopCount = 0;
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
    stopIdleMetro();
    global.DrumAudio.stopAll();
    var ctx = global.DrumAudio.unlockSync();
    var start = function () {
      var audio = global.DrumAudio.ensure();
      if (!audio) {
        state.lineupMsg = "This browser needs Web Audio to measure audio delay.";
        state.phase = "ready";
        paint();
        return;
      }
      refreshAudioLatency();
      var beat = 60 / 72;
      var first = audio.currentTime + 0.12;
      state.lineupClicks = [];
      var i;
      for (i = 0; i < 8; i++) state.lineupClicks.push(first + i * beat);
      state.lineupTaps = [];
      state.lineupMs = null;
      state.lineupMsg = "Tap with each click (~8 beats).";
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
      state.lineupMsg = "Tap along with more of the clicks, then try Audio delay again.";
    } else {
      var ms = clampLatency(median(offsets));
      state.lineupMs = ms;
      state.lineupMsg = "Manual audio delay is " + ms + " ms (median). Save it if the clicks and your taps felt together.";
    }
    paint();
  }

  function saveLineup() {
    if (state.lineupMs == null) return;
    setLatency(state.lineupMs);
    state.lineupMsg = "Saved for this output. Total look-ahead is " + lookAheadMs() + " ms.";
    paint();
  }

  function setLatency(ms) {
    state.latencyMs = clampLatency(ms);
    state.lineupMs = state.latencyMs;
    savePractice();
    if (global.DrumUI.refreshPractice) global.DrumUI.refreshPractice(state);
    if (state.screen === "lineup" && global.DrumUI.refreshLatencyReadout) {
      global.DrumUI.refreshLatencyReadout(state, {
        reportedMs: Math.round(reportedLatencySec() * 1000),
        manualMs: state.latencyMs,
        totalMs: lookAheadMs()
      });
    }
  }

  function resetAudioDelay() {
    setLatency(0);
    state.lineupMs = 0;
    state.lineupMsg = "Manual audio delay reset to 0 ms for this output.";
    if (state.screen === "lineup") paint();
    else if (global.DrumUI.refreshPractice) global.DrumUI.refreshPractice(state);
  }

  function applyMotion(vel) {
    if (!state.motionBoost) return vel;
    var mag = motionMag;
    motionMag *= 0.4;
    var i = DYN_LADDER.indexOf(vel);
    if (i < 0) i = 3;
    if (mag > 16) i = Math.min(5, i + 1);
    else if (mag > 0 && mag < 8.2) i = Math.max(0, i - 1);
    return DYN_LADDER[i];
  }

  function onDeviceMotion(e) {
    var a = e.accelerationIncludingGravity || e.acceleration;
    if (!a) return;
    var mag = Math.sqrt((a.x || 0) * (a.x || 0) + (a.y || 0) * (a.y || 0) + (a.z || 0) * (a.z || 0));
    if (mag > motionMag) motionMag = mag;
  }

  function hookMotion() {
    if (motionHooked) return;
    motionHooked = true;
    global.addEventListener("devicemotion", onDeviceMotion, true);
  }

  function enableMotion() {
    try {
      if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") {
        DeviceMotionEvent.requestPermission().then(function (res) {
          if (res === "granted") hookMotion();
        }).catch(function () {});
      } else hookMotion();
    } catch (e) {}
  }

  function attackBoost(clientX, clientY) {
    var now = (global.performance && performance.now) ? performance.now() : Date.now();
    var dt = now - lastTapAt;
    var speed = 0;
    if (lastTapPos) {
      var dx = clientX - lastTapPos.x;
      var dy = clientY - lastTapPos.y;
      speed = Math.sqrt(dx * dx + dy * dy) / Math.max(12, dt);
    }
    lastTapAt = now;
    lastTapPos = { x: clientX, y: clientY };
    var cadence = dt > 0 && dt < 140 ? 1 : dt < 280 ? 0 : -1;
    var swipe = speed > 1.1 ? 1 : 0;
    return cadence + swipe;
  }

  function velFromHeight(ny) {
    /* Top of pad = ff, bottom = pp. Equal sixths — no swipe/boost shift. */
    var y = Math.max(0, Math.min(0.999999, Number(ny) || 0));
    var idx = Math.min(5, Math.floor((1 - y) * 6));
    return DYN_LADDER[idx];
  }

  function padRectContains(el, clientX, clientY) {
    if (!el) return false;
    var r = el.getBoundingClientRect();
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  }

  function blockingControlAt(clientX, clientY) {
    if (state.menuOpen) return true;
    var stack;
    try {
      stack = document.elementsFromPoint(clientX, clientY) || [];
    } catch (e) {
      stack = [];
    }
    var i, el, hit;
    for (i = 0; i < stack.length; i++) {
      el = stack[i];
      if (!el || !el.closest) continue;
      hit = el.closest("#menu-drawer, .menu-backdrop, .play-chrome, .fs-tip, button, a, input, label, summary, .sheet");
      if (hit && !hit.closest("#pad")) return true;
      if (el.closest(".pad-rect") || el.id === "pad" || el.closest("#pad")) return false;
    }
    return false;
  }

  function padElFromPoint(clientX, clientY) {
    if (blockingControlAt(clientX, clientY)) return null;
    var left = document.getElementById("pad-l");
    var right = document.getElementById("pad-r");
    if (padRectContains(left, clientX, clientY)) return left;
    if (padRectContains(right, clientX, clientY)) return right;
    var dock = document.getElementById("pad");
    if (dock && padRectContains(dock, clientX, clientY)) {
      var dr = dock.getBoundingClientRect();
      if (clientX < dr.left + dr.width / 2) return left || dock;
      return right || dock;
    }
    return null;
  }

  function hitFromPoint(clientX, clientY, forcedHand) {
    var pad = padElFromPoint(clientX, clientY);
    if (!pad) {
      var dock = document.getElementById("pad");
      if (!dock) return { hand: forcedHand || "R", vel: "mf", x: clientX, y: clientY };
      pad = dock;
    }
    var rect = pad.getBoundingClientRect();
    var cx = rect.left + rect.width / 2;
    var hand = forcedHand || pad.getAttribute("data-hand") || (clientX < cx ? "L" : "R");
    var ny = (clientY - rect.top) / Math.max(1, rect.height);
    var vel = velFromHeight(ny);
    vel = applyMotion(vel);
    if (DYN_LADDER.indexOf(vel) < 0) vel = "mf";
    return { hand: hand, vel: vel, x: clientX, y: clientY, ny: ny };
  }

  function onPad(now, hit) {
    if (state.phase === "demo") return;
    hit = hit || { hand: "R", vel: "mf" };
    state.lastHand = hit.hand || "";
    state.lastVel = hit.vel || "";
    global.DrumUI.flashPad(hit.hand, hit.vel, hit.x, hit.y);
    if (state.phase === "lineup") {
      state.lineupTaps.push(now);
      global.DrumAudio.playSnare(now, hit.vel || "mf");
      return;
    }
    var dyn = hit.vel || "mf";
    if (state.phase === "run" && state.t0) {
      var raw = (now - state.t0) / state.beatDur;
      var win = windowsFor(state.band);
      var near = global.__drums.openNoteNear(now);
      if (near && state.notes[near.i] && !hit.vel) dyn = state.notes[near.i].dynamic || "mf";
      if (raw >= -((win.good / state.beatDur) + 0.02)) judge(now, hit);
    }
    global.DrumAudio.playSnare(now, dyn);
  }

  function uiCtx() {
    var prog = loadProgress();
    var historyAll = global.DrumHistory ? global.DrumHistory.read(prog) : { recent: [], best: {} };
    var historyLessonId = state.historyLessonId || "";
    var history = historyAll;
    var focus = null;
    if (historyLessonId && global.DrumHistory && global.DrumHistory.forLesson) {
      history = global.DrumHistory.forLesson(historyAll, historyLessonId);
      focus = global.DrumHistory.focusForLesson
        ? global.DrumHistory.focusForLesson(historyAll, historyLessonId)
        : (global.DrumHistory.focus ? global.DrumHistory.focus(history) : null);
    } else if (global.DrumHistory && global.DrumHistory.focus) {
      focus = global.DrumHistory.focus(historyAll);
    }
    var journey = global.DrumJourney ? global.DrumJourney.read(prog) : { xp: 0, streak: 0, tiers: {} };
    var passNote = null;
    if (global.DrumJourney && global.DrumJourney.passStatus && state.exercise) {
      passNote = global.DrumJourney.passStatus(journey, state.exercise.id);
    }
    return {
      state: state,
      lines: linesFor(state.band),
      groups: groupsFor(state.band),
      stamps: prog.stamps || {},
      mastery: prog.mastery || {},
      journey: journey,
      history: history,
      historyAll: historyAll,
      focus: focus,
      passNote: passNote,
      muted: global.DrumAudio.muted(),
      bandLabels: BAND_LABEL
    };
  }

  function syncResultsScroll() {
    var on = state.screen === "play" && state.phase === "done";
    try {
      document.documentElement.classList.toggle("is-results-scroll", on);
      if (document.body) document.body.classList.toggle("is-results-scroll", on);
    } catch (e) {}
  }

  function paint() {
    try { global.scrollTo(0, 0); } catch (e) {}
    var app = document.getElementById("app");
    if (!app) return;
    app.className = "band-" + (state.band || "none");
    app.setAttribute("data-screen", state.screen);
    app.setAttribute("data-phase", state.phase);
    app.classList.toggle("is-details-open", false);
    syncResultsScroll();
    app.innerHTML = global.DrumUI.html(uiCtx());
    if (state.screen === "play") global.DrumUI.mountStaff(state);
    if (state.phase === "done") hookResultsChrome();
    if (global.HsPwa && typeof global.HsPwa.fillSlots === "function") global.HsPwa.fillSlots();
    bindBuddyControls();
  }

  function bindBuddyControls() {
    var pickBtn = document.getElementById("drums-buddy-pick");
    if (pickBtn) {
      pickBtn.onclick = function () {
        toggleMenu(false);
        if (global.DrumUI.openBuddyPicker) global.DrumUI.openBuddyPicker();
      };
    }
    var greet = document.getElementById("drums-buddy-greet");
    if (greet) {
      greet.onclick = function () {
        if (global.DrumUI.openBuddyPicker) global.DrumUI.openBuddyPicker();
      };
    }
  }

  try {
    global.__HS_BUDDY_OPEN = function () {
      if (global.DrumUI && global.DrumUI.openBuddyPicker) global.DrumUI.openBuddyPicker();
    };
  } catch (e) {}

  function onStart() {
    if (state.phase === "run" || state.phase === "demo") {
      stopToReady();
      return;
    }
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
    state.historyLessonId = "";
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
    /* Set list and direct picks stay free practice. Journey nodes enforce gates. */
    stopQuiet();
    state.testOutUnit = null;
    adoptExercise(found);
    state.historyLessonId = "";
    state.screen = "play";
    state.phase = "ready";
    state.loopCount = 0;
    state.menuOpen = false;
    state.gateHint = "";
    paint();
  }

  function goNext() {
    var seq = state.sequence || sequenceFor(state.exercise);
    if (seq && seq.status === "finale") {
      openJourney();
      return;
    }
    if (!seq || seq.status !== "next" || !seq.nextId) {
      openPatterns();
      return;
    }
    var found = linesFor(state.band).filter(function (ex) { return ex.id === seq.nextId; })[0];
    if (!found || (state.exercise && found.id === state.exercise.id)) {
      openPatterns();
      return;
    }
    adoptExercise(found);
    state.screen = "play";
    state.loopCount = 0;
    var ctx = global.DrumAudio.unlockSync();
    if (ctx && ctx.state !== "running") ctx.resume().then(beginPiece);
    else beginPiece();
  }

  function toggleMetro() {
    state.metro = !state.metro;
    global.DrumAudio.setMetro(state.metro);
    savePractice();
    global.DrumUI.refreshMetroButton(state.metro);
    if (state.phase === "run" || state.phase === "done") {
      if (!state.metro) stopIdleMetro();
      return;
    }
    if (state.metro) startIdleMetro();
    else stopIdleMetro();
  }

  function togglePulseVoice() {
    var next = state.pulseVoice === "count" ? "metro" : "count";
    state.pulseVoiceOverride = next;
    syncPulseVoice();
    savePractice();
    if (global.DrumUI.refreshPulseVoiceButton) {
      global.DrumUI.refreshPulseVoiceButton(state.pulseVoice);
    } else {
      paint();
    }
    if (state.phase === "run" || state.phase === "demo" || state.phase === "done" || state.phase === "lineup") {
      return;
    }
    if (state.metro) startIdleMetro();
  }

  function nudgeBpm(delta) {
    if (state.phase === "run") return;
    state.bpm = clampBpm(state.bpm + delta);
    global.DrumAudio.setMetroBpm(state.bpm);
    global.DrumUI.refreshBpm(state.bpm);
    if (state.metro && global.DrumAudio.freeMetroOn && global.DrumAudio.freeMetroOn()) startIdleMetro();
  }

  function nudgeSpeed(dir) {
    if (state.phase === "run") return;
    var best = 0;
    var d = 99;
    SPEEDS.forEach(function (s, idx) {
      var ad = Math.abs(s - (state.speed || 1));
      if (ad < d) { d = ad; best = idx; }
    });
    var i = Math.max(0, Math.min(SPEEDS.length - 1, best + dir));
    state.speed = SPEEDS[i];
    savePractice();
    global.DrumUI.refreshPractice(state);
  }

  function toggleCountIn() {
    state.countIn = !state.countIn;
    savePractice();
    global.DrumUI.refreshPractice(state);
  }

  function cycleLoop() {
    var i = LOOP_CYCLE.indexOf(state.loopMode);
    if (i < 0) i = 0;
    state.loopMode = LOOP_CYCLE[(i + 1) % LOOP_CYCLE.length];
    if (state.loopMode === "off") state.loopFrom = null;
    else state.loopFrom = state.page || 0;
    savePractice();
    global.DrumUI.refreshPractice(state);
    if (state.screen === "play") global.DrumUI.mountStaff(state);
  }

  function togglePractice() {
    state.practiceOpen = !state.practiceOpen;
    state.menuOpen = true;
    paint();
  }

  function openJourney() {
    stopQuiet();
    if (state.exercise) prepare();
    state.menuOpen = false;
    state.historyLessonId = "";
    state.screen = "journey";
    state.phase = "ready";
    state.gateHint = "";
    state.gateUnit = null;
    paint();
  }

  function openHistory(lessonId) {
    stopQuiet();
    if (state.exercise) prepare();
    state.menuOpen = false;
    state.historyLessonId = lessonId ? String(lessonId) : "";
    state.screen = "history";
    state.phase = "ready";
    state.gateHint = "";
    paint();
  }

  function openLessonHistory() {
    var id = state.exercise && state.exercise.id;
    if (!id || id === "import") return;
    openHistory(id);
  }

  function markIntroSeen() {
    if (!global.DrumJourney) return;
    var prog = loadProgress();
    var journey = global.DrumJourney.read(prog);
    if (journey.introSeen) return;
    journey.introSeen = true;
    global.DrumJourney.writeInto(prog, journey);
    saveProgress(prog);
  }

  function startHowToPlay() {
    markIntroSeen();
    state.testOutUnit = null;
    var howto = linesFor(state.band).filter(function (ex) { return ex.id === "how-to-hands"; })[0]
      || (global.DrumJourney && global.DrumJourney.itemsForUnit
        ? global.DrumJourney.itemsForUnit(0, state.band)[0]
        : null);
    if (howto) {
      chooseLine(howto.id);
      return;
    }
    jumpUnit(0);
  }

  function startTestOut(id) {
    var unit = Number(id);
    if (!isFinite(unit) || unit < 1) return;
    if (!global.DrumJourney || !global.DrumJourney.unitHasContent(unit, state.band)) {
      showGate("No lessons in this band for Unit " + unit);
      return;
    }
    var challenge = global.DrumJourney.testOutChallenge
      ? global.DrumJourney.testOutChallenge(unit, state.band)
      : (global.DrumJourney.itemsForUnit(unit, state.band)[0] || null);
    if (!challenge) {
      showGate("No test-out chart for Unit " + unit);
      return;
    }
    state.testOutUnit = unit;
    state.gateHint = "";
    stopQuiet();
    adoptExercise(challenge);
    state.screen = "play";
    state.phase = "ready";
    state.loopCount = 0;
    state.menuOpen = false;
    paint();
  }

  function jumpUnit(id) {
    var unit = Number(id);
    if (!isFinite(unit) || unit < 0) return;
    var journey = global.DrumJourney ? global.DrumJourney.read(loadProgress()) : null;
    if (journey && global.DrumJourney.unitUnlocked && !global.DrumJourney.unitUnlocked(journey, unit, state.band)) {
      showGate(global.DrumJourney.gateHint(unit), unit);
      return;
    }
    if (journey && global.DrumJourney.unitHasContent && !global.DrumJourney.unitHasContent(unit, state.band)) {
      showGate("No lessons in this band for Unit " + unit);
      return;
    }
    state.testOutUnit = null;
    var pick = null;
    if (journey && global.DrumJourney.firstOpenInUnit) {
      pick = global.DrumJourney.firstOpenInUnit(unit, state.band, journey);
    }
    if (!pick && global.DrumJourney && global.DrumJourney.itemsForUnit) {
      var rec = global.DrumJourney.itemsForUnit(unit, state.band);
      pick = rec[0] || null;
    }
    if (pick) {
      chooseLine(pick.id);
      return;
    }
    state.unitOpen = unit;
    state.menuOpen = false;
    openPatterns();
  }

  function gateUnit(id) {
    var unit = Number(id);
    if (!isFinite(unit)) return;
    showGate(global.DrumJourney ? global.DrumJourney.gateHint(unit) : "Finish the unit before this", unit);
  }

  var fsTipTimer = 0;

  function showFsTip(text) {
    state.fsTip = text || "";
    var tip = document.getElementById("fs-tip");
    if (tip) {
      tip.textContent = state.fsTip;
      tip.hidden = !state.fsTip;
    }
    if (fsTipTimer) clearTimeout(fsTipTimer);
    if (state.fsTip) {
      fsTipTimer = setTimeout(function () {
        state.fsTip = "";
        var el = document.getElementById("fs-tip");
        if (el) {
          el.textContent = "";
          el.hidden = true;
        }
      }, 4200);
    }
  }

  function enterFullscreen() {
    var root = document.documentElement;
    var req = root.requestFullscreen || root.webkitRequestFullscreen || root.webkitRequestFullScreen;
    var finishFallback = function () {
      root.classList.add("is-fs-fallback");
      try { global.scrollTo(0, 1); } catch (e) {}
      if (global.DrumUI.refreshFsButton) global.DrumUI.refreshFsButton();
      showFsTip("This browser cannot hide the address bar. Add to Home Screen for a full screen.");
    };
    if (typeof req === "function") {
      try {
        var p = req.call(root);
        if (p && typeof p.then === "function") {
          p.then(function () {
            if (document.fullscreenElement || document.webkitFullscreenElement) {
              if (global.DrumUI.refreshFsButton) global.DrumUI.refreshFsButton();
            } else {
              finishFallback();
            }
          }).catch(function () {
            finishFallback();
          });
          return;
        }
        if (document.fullscreenElement || document.webkitFullscreenElement) {
          if (global.DrumUI.refreshFsButton) global.DrumUI.refreshFsButton();
        } else {
          finishFallback();
        }
        return;
      } catch (e) {
        finishFallback();
        return;
      }
    }
    finishFallback();
  }

  function exitFullscreen() {
    document.documentElement.classList.remove("is-fs-fallback");
    var exit = document.exitFullscreen || document.webkitExitFullscreen || document.webkitCancelFullScreen;
    if (typeof exit === "function") {
      try {
        var p = exit.call(document);
        if (p && typeof p.catch === "function") p.catch(function () {});
      } catch (e) {}
    }
    showFsTip("");
    if (global.DrumUI.refreshFsButton) global.DrumUI.refreshFsButton();
  }

  function toggleFullscreen() {
    if (global.DrumUI.isFullscreen && global.DrumUI.isFullscreen()) exitFullscreen();
    else enterFullscreen();
  }

  function toggleMenu(force) {
    state.menuOpen = force == null ? !state.menuOpen : !!force;
    var drawer = document.getElementById("menu-drawer");
    var btn = document.getElementById("menu");
    var back = document.querySelector(".menu-backdrop");
    if (!drawer) {
      paint();
      return;
    }
    drawer.hidden = !state.menuOpen;
    drawer.classList.toggle("is-open", state.menuOpen);
    if (back) back.hidden = !state.menuOpen;
    if (btn) btn.setAttribute("aria-expanded", state.menuOpen ? "true" : "false");
  }

  function setVolume(n) {
    var v = Number(n);
    if (!isFinite(v)) v = 1;
    if (v > 1 && v <= 100) v = v / 100;
    if (v < 0) v = 0;
    if (v > 1) v = 1;
    state.volume = v;
    if (global.DrumAudio.setVolume) global.DrumAudio.setVolume(v);
    var prog = loadProgress();
    prog.volume = v;
    saveProgress(prog);
    global.DrumUI.refreshPractice(state);
  }

  function promptInstall() {
    if (global.HsPwa && typeof global.HsPwa.promptInstall === "function") {
      global.HsPwa.promptInstall();
      return;
    }
    var ev = state.deferredPrompt;
    if (!ev || typeof ev.prompt !== "function") return;
    ev.prompt();
    state.deferredPrompt = null;
    state.canInstall = false;
  }

  function toggleMotion() {
    state.motionBoost = !state.motionBoost;
    if (state.motionBoost) enableMotion();
    savePractice();
    paint();
  }

  function toggleMute() {
    var next = !global.DrumAudio.muted();
    global.DrumAudio.unlockSync();
    if (global.HS && typeof global.HS.setMuted === "function") global.HS.setMuted(next);
    else {
      try { localStorage.setItem("hs.mute", next ? "1" : "0"); } catch (e) {}
      global.DrumAudio.applyMute();
      document.documentElement.dataset.appQuiet = next ? "1" : "0";
      global.DrumUI.refreshMuteButton();
      if (next) cancelSpeech();
    }
  }

  function enableAudio() {
    global.DrumAudio.unlockSync();
    if (global.DrumAudio.muted()) {
      if (global.HS && typeof global.HS.setMuted === "function") global.HS.setMuted(false);
      else {
        try { localStorage.setItem("hs.mute", "0"); } catch (e) {}
        global.DrumAudio.applyMute();
        document.documentElement.dataset.appQuiet = "0";
      }
    }
    global.DrumUI.refreshAudioStatus();
  }

  function loadAudioFile(file) {
    if (!file) return;
    global.DrumAudio.unlockSync();
    var load = (global.HS && HS.loading) || null;
    var token = load
      ? load.begin({ id: "drums-audio", label: "Reading audio…", timeoutMs: 60000 })
      : null;
    file.arrayBuffer().then(function (buf) {
      if (load && token) load.update(token, { label: "Decoding audio…" });
      return global.DrumAudio.decodeArrayBuffer(buf);
    }).then(function (audioBuf) {
      if (load && token) load.end(token);
      state.importBuffer = audioBuf;
      if (!state.importChart) {
        adoptExercise(global.DrumSongs.fromAudio(audioBuf.duration, state.bpm || 90));
      }
      state.importMsg = "Audio loaded on this phone.";
      state.screen = "play";
      state.phase = "ready";
      paint();
    }).catch(function () {
      if (load && token) load.end(token);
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
    if (act === "audio-status") enableAudio();
    else if (act === "mute") toggleMute();
    else if (act === "menu") toggleMenu();
    else if (act === "menu-close") toggleMenu(false);
    else if (act === "journey") openJourney();
    else if (act === "history") openHistory();
    else if (act === "lesson-history") openLessonHistory();
    else if (act === "hear-example") {
      if (state.phase === "demo") stopToReady();
      else beginExample();
    }
    else if (act === "fullscreen") toggleFullscreen();
    else if (act === "unit-jump") jumpUnit(btn.getAttribute("data-unit"));
    else if (act === "unit-gate") gateUnit(btn.getAttribute("data-unit"));
    else if (act === "lesson-gate") gateUnit(btn.getAttribute("data-unit"));
    else if (act === "unit-testout") startTestOut(btn.getAttribute("data-unit"));
    else if (act === "onboard-next") { state.onboardStep = 1; paint(); }
    else if (act === "onboard-skip") skipOnboard();
    else if (act === "onboard-goal") {
      saveJourneyPatch({ dailyGoal: Number(btn.getAttribute("data-goal")) || 5 });
      state.onboardStep = 2;
      paint();
    }
    else if (act === "onboard-skill") finishOnboard(btn.getAttribute("data-skill"));
    else if (act === "journey-howto") startHowToPlay();
    else if (act === "journey-intro-dismiss") { markIntroSeen(); paint(); }
    else if (act === "install") promptInstall();
    else if (act === "unit") {
      var unit = Number(btn.getAttribute("data-unit"));
      var j = global.DrumJourney ? global.DrumJourney.read(loadProgress()) : null;
      if (j && global.DrumJourney.unitUnlocked && !global.DrumJourney.unitUnlocked(j, unit, state.band)) {
        gateUnit(unit);
        return;
      }
      state.unitOpen = state.unitOpen === unit ? -1 : unit;
      state.menuOpen = true;
      paint();
    }
    else if (act === "band") { stopQuiet(); state.screen = "pick"; paint(); }
    else if (act === "patterns") { state.menuOpen = false; openPatterns(); }
    else if (act === "metro") toggleMetro();
    else if (act === "pulse-voice") togglePulseVoice();
    else if (act === "bpm-down") nudgeBpm(-2);
    else if (act === "bpm-up") nudgeBpm(2);
    else if (act === "start") onStart();
    else if (act === "back") backToPlay();
    else if (act === "lineup") {
      stopQuiet();
      refreshAudioLatency();
      resolveAudioDeviceKey().then(function () {
        applyDeviceLatency();
        state.screen = "lineup";
        state.phase = "ready";
        paint();
      });
    }
    else if (act === "lineup-go") beginLineup();
    else if (act === "save-lineup") saveLineup();
    else if (act === "reset-audio-delay") resetAudioDelay();
    else if (act === "pick-band") chooseBand(btn.getAttribute("data-band"));
    else if (act === "pick-line") chooseLine(btn.getAttribute("data-id"));
    else if (act === "next") goNext();
    else if (act === "pause-journey") openJourney();
    else if (act === "practice") togglePractice();
    else if (act === "count-in") toggleCountIn();
    else if (act === "speed-down") nudgeSpeed(-1);
    else if (act === "speed-up") nudgeSpeed(1);
    else if (act === "loop-mode") cycleLoop();
    else if (act === "latency-down") setLatency(state.latencyMs - 5);
    else if (act === "latency-up") setLatency(state.latencyMs + 5);
    else if (act === "motion") toggleMotion();
  }

  function onChange(e) {
    var input = e.target;
    if (!input || input.tagName !== "INPUT") return;
    var act = input.getAttribute("data-act");
    if (act === "latency-slider") {
      setLatency(input.value);
      return;
    }
    if (act === "volume") {
      setVolume(input.value);
      return;
    }
    if (input.type !== "file") return;
    var file = input.files && input.files[0];
    if (act === "song-audio") loadAudioFile(file);
    else if (act === "song-chart") loadChartFile(file);
    input.value = "";
  }

  function onInput(e) {
    var input = e.target;
    var act = input.getAttribute("data-act");
    if (act === "latency-slider") setLatency(input.value);
    else if (act === "volume") setVolume(input.value);
  }

  function sameStroke(id, x, y, now, hand) {
    if (id && id === lastStrokeId && now - lastStrokeAt < 90) return true;
    if (hand && lastStrokeHand && hand !== lastStrokeHand) return false;
    if (now - lastStrokeAt < 18) {
      var dx = x - lastStrokeX;
      var dy = y - lastStrokeY;
      if (dx * dx + dy * dy < 400) return true;
    }
    return false;
  }

  function clearHold() {
    if (holdTimer) {
      clearTimeout(holdTimer);
      holdTimer = 0;
    }
  }

  function showDynTip(vel, x, y) {
    var tip = document.getElementById("dyn-tip");
    var name = DYN_NAME[vel] || "";
    if (!tip || !name) return;
    tip.hidden = false;
    tip.textContent = vel + " · " + name;
    global.DrumUI.setLive(vel + ", " + name);
    if (x != null && y != null) {
      tip.style.left = Math.max(8, Math.min((global.innerWidth || 390) - 168, x - 72)) + "px";
      tip.style.top = Math.max(8, y - 52) + "px";
    }
    if (tip._hide) clearTimeout(tip._hide);
    tip._hide = setTimeout(function () {
      tip.hidden = true;
    }, 1400);
  }

  function strikePad(clientX, clientY, id) {
    var nowPerf = (global.performance && performance.now) ? performance.now() : Date.now();
    var padGuess = padElFromPoint(clientX, clientY);
    var handGuess = padGuess && padGuess.getAttribute("data-hand");
    if (sameStroke(id, clientX, clientY, nowPerf, handGuess || "")) return false;
    var pad = padGuess;
    if (!pad) return false;
    lastStrokeAt = nowPerf;
    lastStrokeX = clientX;
    lastStrokeY = clientY;
    lastStrokeId = id || "";
    lastStrokeHand = handGuess || "";
    global.DrumAudio.unlockSync();
    var forced = pad.getAttribute("data-hand") || "";
    var hit = hitFromPoint(clientX, clientY, forced || null);
    pad.classList.add("is-hit");
    onPad(global.DrumAudio.now(), hit);
    clearHold();
    holdTimer = setTimeout(function () {
      showDynTip(hit.vel, clientX, clientY);
    }, 480);
    return true;
  }

  function onPointerDown(e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (e.pointerType === "mouse" && lastStrokeId.charAt(0) === "t" &&
        ((global.performance && performance.now) ? performance.now() : Date.now()) - lastStrokeAt < 90) {
      return;
    }
    if (!padElFromPoint(e.clientX, e.clientY)) return;
    if (e.cancelable) e.preventDefault();
    try { e.stopPropagation(); } catch (err) {}
    downs.add(e.pointerId);
    strikePad(e.clientX, e.clientY, "p" + e.pointerId);
  }

  function onTouchStart(e) {
    if (!e.changedTouches) return;
    var used = false;
    var i, t;
    for (i = 0; i < e.changedTouches.length; i++) {
      t = e.changedTouches[i];
      if (padElFromPoint(t.clientX, t.clientY)) {
        used = true;
        strikePad(t.clientX, t.clientY, "t" + t.identifier);
      }
    }
    if (used && e.cancelable) e.preventDefault();
  }

  function releasePads() {
    var left = document.getElementById("pad-l");
    var right = document.getElementById("pad-r");
    var pad = document.getElementById("pad");
    if (left) left.classList.remove("is-hit");
    if (right) right.classList.remove("is-hit");
    if (pad) pad.classList.remove("is-hit");
  }

  function onPointerUp(e) {
    downs.delete(e.pointerId);
    clearHold();
    if (downs.size === 0) releasePads();
  }

  function onTouchEnd() {
    clearHold();
  }

  function onKey(e) {
    var pad = e.target.closest && (e.target.closest(".pad-rect") || e.target.closest("#pad"));
    if (!pad) return;
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (e.repeat) return;
    global.DrumAudio.unlockSync();
    pad.classList.add("is-hit");
    var hand = pad.getAttribute("data-hand") || "";
    onPad(global.DrumAudio.now(), { hand: hand, vel: "mf" });
  }

  function onKeyUp(e) {
    if (e.key !== " " && e.key !== "Enter") return;
    var pad = document.getElementById("pad");
    if (pad) pad.classList.remove("is-hit");
  }

  function onWindowKey(e) {
    if (e.repeat) return;
    var tag = e.target && e.target.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
    if (e.target && e.target.closest && e.target.closest("#pad") && (e.key === " " || e.key === "Enter")) return;
    var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    var hit = null;
    if (k === "d" || k === "f") hit = { hand: "L", vel: "mf" };
    else if (k === "j" || k === "k") hit = { hand: "R", vel: "mf" };
    else if ((e.key === " " || e.key === "Enter") && (state.phase === "run" || state.phase === "lineup")) {
      hit = { hand: "", vel: "mf" };
    }
    if (!hit) return;
    if (state.screen !== "play" && state.screen !== "lineup") return;
    if (!hit.hand && state.phase !== "run" && state.phase !== "lineup") return;
    e.preventDefault();
    global.DrumAudio.unlockSync();
    onPad(global.DrumAudio.now(), hit);
  }

  function registerSW() {
    if (document.documentElement.dataset.runner === "1") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register("./sw.js")
      .then(function () {
        return navigator.serviceWorker.ready;
      })
      .then(function () {
        var load = (window.HS && window.HS.loading) || null;

        if (load && typeof load.trackServiceWorkerFill === "function") {

          load.trackServiceWorkerFill({ label: "Caching offline assets…", type: "ensure-apps" });

          return;

        }

        var ctl = navigator.serviceWorker.controller;

        if (!ctl) return;

        var ch = new MessageChannel();

        ctl.postMessage({ type: "ensure-apps" }, [ch.port2]);
      })
      .catch(function () {});
  }

  function onMuteEvent() {
    global.DrumAudio.applyMute();
    global.DrumUI.refreshMuteButton();
    if (global.DrumAudio.muted()) cancelSpeech();
  }

  function boot() {
    try {
      if (global.DrumCatalog) global.DrumCatalog.checkAll();
    } catch (e) {
      try { console.error(e); } catch (err) {}
    }
    var saved = loadProgress();
    if (saved.metroOn === false) state.metro = false;
    migratePulseVoice(saved);
    syncPulseVoice();
    if (saved.countIn === false) state.countIn = false;
    if (typeof saved.speed === "number") state.speed = saved.speed;
    if (saved.loopMode === "bar" || saved.loopMode === "phrase" || saved.loopMode === "piece") state.loopMode = saved.loopMode;
    if (typeof saved.volume === "number") {
      state.volume = saved.volume;
      if (global.DrumAudio.setVolume) global.DrumAudio.setVolume(saved.volume);
    }
    if (saved.motionBoost) {
      state.motionBoost = true;
      enableMotion();
    }
    try {
      state.latencyMs = clampLatency(localStorage.getItem("hs.drums.latencyMs") || saved.latencyMs || 0);
    } catch (e) {
      state.latencyMs = clampLatency(saved.latencyMs || 0);
    }
    refreshAudioLatency();
    resolveAudioDeviceKey().then(function () {
      applyDeviceLatency();
      if (global.DrumUI.refreshPractice) global.DrumUI.refreshPractice(state);
    });
    try {
      var md = global.navigator && navigator.mediaDevices;
      if (md && typeof md.addEventListener === "function") {
        md.addEventListener("devicechange", function () {
          refreshAudioLatency();
          resolveAudioDeviceKey().then(function () {
            applyDeviceLatency();
            if (global.DrumUI.refreshPractice) global.DrumUI.refreshPractice(state);
            if (state.screen === "lineup") paint();
          });
        });
      }
    } catch (e) {}
    var app = document.getElementById("app");
    var unlock = function () { global.DrumAudio.unlockSync(); };
    app.addEventListener("pointerdown", onPointerDown, true);
    app.addEventListener("touchstart", onTouchStart, { capture: true, passive: false });
    app.addEventListener("click", unlock, true);
    app.addEventListener("keydown", unlock, true);
    app.addEventListener("click", onClick);
    app.addEventListener("change", onChange);
    app.addEventListener("input", onInput);
    app.addEventListener("pointerup", onPointerUp, true);
    app.addEventListener("pointercancel", onPointerUp, true);
    app.addEventListener("touchend", onTouchEnd, { capture: true, passive: true });
    app.addEventListener("touchcancel", onTouchEnd, { capture: true, passive: true });
    app.addEventListener("contextmenu", function (e) {
      if (padElFromPoint(e.clientX, e.clientY)) e.preventDefault();
    });
    app.addEventListener("keydown", onKey);
    app.addEventListener("keyup", onKeyUp);
    global.addEventListener("keydown", onWindowKey);
    global.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && state.menuOpen) toggleMenu(false);
    });
    ["fullscreenchange", "webkitfullscreenchange"].forEach(function (ev) {
      document.addEventListener(ev, function () {
        if (global.DrumUI.refreshFsButton) global.DrumUI.refreshFsButton();
      });
    });
    global.addEventListener("beforeinstallprompt", function (e) {
      state.deferredPrompt = e;
      state.canInstall = true;
    });
    global.addEventListener("hs-mute", onMuteEvent);
    if (global.DrumAudio.onStatus) {
      global.DrumAudio.onStatus(function () { global.DrumUI.refreshAudioStatus(); });
    }
    if (global.HS && typeof global.HS.followMute === "function") {
      global.HS.followMute(function (on) {
        global.DrumAudio.applyMute();
        global.DrumUI.refreshAudioStatus();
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
    if (global.DrumUI.setBuddyRedraw) global.DrumUI.setBuddyRedraw(paint);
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
        if (n.grace) {
          var gT = n.graceTime != null ? n.graceTime : n.time - flamLeadFor(n);
          ad = Math.min(ad, Math.abs(adj - gT));
        }
        if (ad < bestAbs) { bestAbs = ad; best = n; }
      });
      var slack = best && best.grace ? FLAM_CLUSTER : 0;
      if (!best || bestAbs > win.good + slack - 0.008) return null;
      return { i: best.i, time: best.time, stick: best.stick || "", grace: best.grace || 0 };
    },
    lastJudge: function () { return state.lastJudge; },
    extraTaps: function () { return state.extraTaps; },
    notes: function () { return state.notes; },
    playFlam: function (when, dynamic, graceCount) {
      return global.DrumAudio.playFlam(when, dynamic, graceCount, state.beatDur);
    },
    scheduledSnares: function () {
      return global.DrumAudio.scheduledSnares ? global.DrumAudio.scheduledSnares() : [];
    },
    probeFlam: function (opts) {
      opts = opts || {};
      var now = global.DrumAudio.now();
      var saved = {
        phase: state.phase,
        notes: state.notes,
        t0: state.t0,
        beatDur: state.beatDur,
        lastJudge: state.lastJudge,
        tapWord: state.tapWord,
        liveTiming: state.liveTiming,
        liveDyn: state.liveDyn,
        liveWant: state.liveWant,
        liveGot: state.liveGot,
        streak: state.streak,
        extraTaps: state.extraTaps
      };
      var stick = opts.stick === "L" ? "L" : "R";
      var lead = 0.05;
      state.phase = "run";
      state.beatDur = 0.5;
      state.t0 = now - 0.2;
      state.extraTaps = 0;
      state.notes = [{
        i: 8001,
        beats: 1,
        rest: false,
        stick: stick,
        dynamic: opts.dynamic || "f",
        accent: true,
        time: now,
        graceTime: now - lead,
        judge: "",
        hand: "",
        vel: "",
        onset: 0,
        grace: opts.grace >= 2 ? 2 : 1,
        graceHit: null,
        primaryHit: null,
        offsetMs: null
      }];
      var taps = opts.taps || [
        { hand: otherHand(stick), vel: "p", dt: -lead },
        { hand: stick, vel: opts.vel || "f", dt: 0 }
      ];
      var words = [];
      taps.forEach(function (tap) {
        words.push(judge(now + (tap.dt || 0), { hand: tap.hand, vel: tap.vel || "mf" }));
      });
      var note = state.notes[0];
      var result = {
        words: words,
        judge: note.judge,
        extraTaps: state.extraTaps,
        graceHit: !!note.graceHit,
        primaryHit: !!note.primaryHit,
        hand: note.hand,
        stick: note.stick,
        offsetMs: note.offsetMs
      };
      state.phase = saved.phase;
      state.notes = saved.notes;
      state.t0 = saved.t0;
      state.beatDur = saved.beatDur;
      state.lastJudge = saved.lastJudge;
      state.tapWord = saved.tapWord;
      state.liveTiming = saved.liveTiming;
      state.liveDyn = saved.liveDyn;
      state.liveWant = saved.liveWant;
      state.liveGot = saved.liveGot;
      state.streak = saved.streak;
      state.extraTaps = saved.extraTaps;
      if (global.DrumUI.setLivePair) {
        global.DrumUI.setLivePair(saved.liveTiming, saved.liveDyn, saved.liveWant, saved.liveGot);
      }
      return result;
    },
    probeStick: function (noteStick, hitHand) {
      var now = global.DrumAudio.now();
      var saved = {
        phase: state.phase,
        notes: state.notes,
        t0: state.t0,
        beatDur: state.beatDur,
        lastJudge: state.lastJudge,
        tapWord: state.tapWord,
        liveTiming: state.liveTiming,
        liveDyn: state.liveDyn,
        liveWant: state.liveWant,
        liveGot: state.liveGot,
        streak: state.streak,
        extraTaps: state.extraTaps
      };
      state.phase = "run";
      state.beatDur = 1;
      state.t0 = now - 0.01;
      state.notes = [{
        i: 9999,
        beats: 1,
        rest: false,
        stick: (noteStick === "R" || noteStick === "L") ? noteStick : null,
        dynamic: "mf",
        time: now,
        judge: "",
        hand: "",
        vel: "",
        onset: 0,
        grace: 0,
        accent: false,
        offsetMs: null
      }];
      var word = judge(now, { hand: hitHand, vel: "mf" });
      var note = state.notes[0];
      var result = {
        judge: word,
        hand: note.hand,
        stick: note.stick || "",
        match: !note.stick || note.hand === note.stick
      };
      state.phase = saved.phase;
      state.notes = saved.notes;
      state.t0 = saved.t0;
      state.beatDur = saved.beatDur;
      state.lastJudge = saved.lastJudge;
      state.tapWord = saved.tapWord;
      state.liveTiming = saved.liveTiming;
      state.liveDyn = saved.liveDyn;
      state.liveWant = saved.liveWant;
      state.liveGot = saved.liveGot;
      state.streak = saved.streak;
      state.extraTaps = saved.extraTaps;
      if (global.DrumUI.setLivePair) {
        global.DrumUI.setLivePair(saved.liveTiming, saved.liveDyn, saved.liveWant, saved.liveGot);
      }
      return result;
    },
    probeLive: function (opts) {
      opts = opts || {};
      var now = global.DrumAudio.now();
      var saved = {
        phase: state.phase,
        notes: state.notes,
        t0: state.t0,
        beatDur: state.beatDur,
        lastJudge: state.lastJudge,
        tapWord: state.tapWord,
        liveTiming: state.liveTiming,
        liveDyn: state.liveDyn,
        liveWant: state.liveWant,
        liveGot: state.liveGot,
        streak: state.streak,
        extraTaps: state.extraTaps
      };
      state.phase = "run";
      state.beatDur = 1;
      state.t0 = now - 0.01;
      state.notes = [{
        i: 9998,
        beats: 1,
        rest: false,
        stick: (opts.stick === "R" || opts.stick === "L") ? opts.stick : null,
        dynamic: opts.dynamic || "ff",
        accent: !!opts.accent,
        time: now,
        judge: "",
        hand: "",
        vel: "",
        dynJudge: "",
        onset: 0,
        grace: 0,
        offsetMs: null
      }];
      var word = judge(now, { hand: opts.hand || "R", vel: opts.vel || "pp" });
      var note = state.notes[0];
      var result = {
        timing: word,
        dyn: note.dynJudge || state.liveDyn,
        liveTiming: state.liveTiming,
        liveDyn: state.liveDyn,
        liveWant: state.liveWant,
        liveGot: state.liveGot,
        timingLabel: global.DrumScore.timingLiveLabel(state.liveTiming),
        dynLabel: global.DrumScore.dynLiveLabel(state.liveDyn)
      };
      state.phase = saved.phase;
      state.notes = saved.notes;
      state.t0 = saved.t0;
      state.beatDur = saved.beatDur;
      state.lastJudge = saved.lastJudge;
      state.tapWord = saved.tapWord;
      state.liveTiming = saved.liveTiming;
      state.liveDyn = saved.liveDyn;
      state.liveWant = saved.liveWant;
      state.liveGot = saved.liveGot;
      state.streak = saved.streak;
      state.extraTaps = saved.extraTaps;
      if (global.DrumUI.setLivePair) {
        global.DrumUI.setLivePair(saved.liveTiming, saved.liveDyn, saved.liveWant, saved.liveGot);
      }
      return result;
    },
    soundCount: function () { return global.DrumAudio.soundCount(); },
    phase: function () { return state.phase; },
    bpm: function () { return state.bpm; },
    metro: function () { return state.metro; },
    pulseVoice: function () { return state.pulseVoice; },
    pulseVoiceOverride: function () { return state.pulseVoiceOverride; },
    autoPulseVoice: function (ex) { return autoPulseVoiceFor(ex || state.exercise); },
    pulseVoiceCountThroughId: function () { return PULSE_VOICE_COUNT_THROUGH_ID; },
    clearPulseVoiceOverride: function () {
      state.pulseVoiceOverride = null;
      syncPulseVoice();
      savePractice();
      if (global.DrumUI.refreshPulseVoiceButton) {
        global.DrumUI.refreshPulseVoiceButton(state.pulseVoice);
      }
      return state.pulseVoice;
    },
    setPulseVoice: function (mode) {
      applyPulseVoice(mode);
      savePractice();
      if (global.DrumUI.refreshPulseVoiceButton) {
        global.DrumUI.refreshPulseVoiceButton(state.pulseVoice);
      }
      if (state.metro && state.phase !== "run" && state.phase !== "demo" && state.phase !== "lineup") {
        startIdleMetro();
      }
      return state.pulseVoice;
    },
    planRhythmCounts: function (notes, totalBeats) {
      if (!global.DrumCount || !global.DrumCount.planRhythmCounts) return [];
      return global.DrumCount.planRhythmCounts(notes, totalBeats);
    },
    ensureCountVoice: function () {
      return global.DrumAudio.ensureCountVoice
        ? global.DrumAudio.ensureCountVoice()
        : Promise.resolve(false);
    },
    report: function () { return state.report; },
    liveTiming: function () { return state.liveTiming; },
    liveDyn: function () { return state.liveDyn; },
    liveWant: function () { return state.liveWant; },
    liveGot: function () { return state.liveGot; },
    peakFor: function (dyn) {
      return global.DrumAudio.peakFor ? global.DrumAudio.peakFor(dyn) : 0;
    },
    sequence: function () { return state.sequence; },
    choose: function (id) { chooseLine(id); return state.exercise && state.exercise.id; },
    exerciseId: function () { return state.exercise && state.exercise.id; },
    jumpUnit: function (id) { jumpUnit(id); return state.exercise && state.exercise.id; },
    openJourney: function () { openJourney(); return state.screen; },
    screen: function () { return state.screen; },
    enterPlay: function () {
      if (state.exercise) {
        state.screen = "play";
        state.phase = "ready";
        paint();
      }
      return state.screen;
    },
    skipOnboard: function () { skipOnboard(); return state.screen; },
    openHistory: function (lessonId) { openHistory(lessonId); return state.screen; },
    openLessonHistory: function () { openLessonHistory(); return state.screen; },
    historyLessonId: function () { return state.historyLessonId || ""; },
    history: function () {
      return global.DrumHistory ? global.DrumHistory.read(loadProgress()) : { recent: [], best: {} };
    },
    historyFocus: function () {
      return global.DrumHistory && global.DrumHistory.focus
        ? global.DrumHistory.focus(global.DrumHistory.read(loadProgress()))
        : null;
    },
    startTestOut: function (id) { startTestOut(id); return { id: state.exercise && state.exercise.id, testOutUnit: state.testOutUnit }; },
    startHowToPlay: function () { startHowToPlay(); return state.exercise && state.exercise.id; },
    hearExample: function () {
      return Promise.resolve(beginExample()).then(function () { return state.phase; });
    },
    stopToReady: function () { stopToReady(); return state.phase; },
    probeLookAhead: function (opts) {
      opts = opts || {};
      refreshAudioLatency();
      global.DrumAudio.unlockSync();
      var now = global.DrumAudio.now();
      if (!isFinite(now) || now < 0.05) now = 1;
      var beat = Number(opts.beatDur);
      if (!isFinite(beat) || beat <= 0) beat = 0.5;
      var saved = { t0: state.t0, beatDur: state.beatDur, phase: state.phase };
      state.t0 = now;
      state.beatDur = beat;
      state.phase = "run";
      var vis = visualRaw(now);
      var raw = (now - state.t0) / state.beatDur;
      var out = {
        lookAheadMs: lookAheadMs(),
        reportedMs: Math.round(reportedLatencySec() * 1000),
        manualMs: clampLatency(state.latencyMs),
        latencySec: latencySec(),
        visualRaw: vis,
        rawNoLook: raw,
        shiftBeats: raw - vis,
        expectedShiftBeats: latencySec() / beat
      };
      state.t0 = saved.t0;
      state.beatDur = saved.beatDur;
      state.phase = saved.phase;
      return out;
    },
    passStatus: function () {
      if (!global.DrumJourney || !global.DrumJourney.passStatus || !state.exercise) return null;
      return global.DrumJourney.passStatus(global.DrumJourney.read(loadProgress()), state.exercise.id);
    },
    markIntroSeen: function () { markIntroSeen(); },
    silenceResults: function () { silenceResultsAudio(); },
    velFromHeight: function (ny) { return velFromHeight(ny); },
    hitAt: function (clientX, clientY, hand) { return hitFromPoint(clientX, clientY, hand); },
    freeMetro: function () { return global.DrumAudio.freeMetroOn ? global.DrumAudio.freeMetroOn() : false; },
    audioBusy: function () {
      return !!(global.DrumAudio.freeMetroOn && global.DrumAudio.freeMetroOn()) ||
        !!(global.DrumAudio.pendingCount && global.DrumAudio.pendingCount() > 0);
    },
    finishNow: function () {
      if (state.phase !== "run") state.phase = "run";
      finish();
      return { phase: state.phase, sequence: state.sequence, report: state.report };
    },
    kind: function () { return state.exercise && state.exercise.kind; },
    bar: function () { return (state.page || 0) + 1; },
    bars: function () { return global.DrumStaff.measureCount(state.totalBeats); },
    hand: function () { return state.lastHand; },
    vel: function () { return state.lastVel; },
    speed: function () { return state.speed; },
    countIn: function () { return state.countIn; },
    loopMode: function () { return state.loopMode; },
    latencyMs: function () { return state.latencyMs; },
    lookAheadMs: function () { return lookAheadMs(); },
    reportedLatencyMs: function () { return Math.round(reportedLatencySec() * 1000); },
    manualLatencyMs: function () { return clampLatency(state.latencyMs); },
    visualRaw: function (now) { return visualRaw(now == null ? global.DrumAudio.now() : now); },
    refreshAudioLatency: refreshAudioLatency,
    resetAudioDelay: resetAudioDelay,
    setManualLatencyMs: function (ms) {
      setLatency(ms);
      return state.latencyMs;
    },
    setBpm: function (n) {
      if (state.phase === "run") return state.bpm;
      state.bpm = clampBpm(n);
      global.DrumAudio.setMetroBpm(state.bpm);
      global.DrumUI.refreshBpm(state.bpm);
      return state.bpm;
    },
    setSpeed: function (n) {
      if (state.phase === "run") return state.speed;
      var x = Number(n);
      if (!isFinite(x)) x = 1;
      if (x < 0.5) x = 0.5;
      if (x > 1.25) x = 1.25;
      state.speed = x;
      global.DrumUI.refreshPractice(state);
      return state.speed;
    },
    setCountIn: function (on) {
      state.countIn = !!on;
      global.DrumUI.refreshPractice(state);
      return state.countIn;
    },
    setLoop: function (mode) {
      if (mode !== "bar" && mode !== "phrase" && mode !== "piece") mode = "off";
      state.loopMode = mode;
      state.loopFrom = mode === "off" ? null : (state.page || 0);
      if (state.screen === "play") global.DrumUI.mountStaff(state);
      return state.loopMode;
    },
    loopCount: function () { return state.loopCount; },
    looping: function () { return !!loopRegion(); },
    menuOpen: function () { return !!state.menuOpen; },
    visibleMeasures: function () {
      var ps = global.DrumUI.barsPerPage ? global.DrumUI.barsPerPage() : (global.DrumStaff.PAGE || 4);
      var plan = global.DrumStaff.pagePlan(
        state.page || 0,
        global.DrumStaff.measureCount(state.totalBeats),
        !!loopRegion(),
        ps
      );
      return plan.slots.slice();
    },
    barsPerPage: function () {
      return global.DrumUI.barsPerPage ? global.DrumUI.barsPerPage() : (global.DrumStaff.PAGE || 4);
    },
    nextBar: function () { return global.DrumUI.nextFor(state, state.page || 0); },
    advanceToBar: function (n) {
      var total = global.DrumStaff.measureCount(state.totalBeats);
      var page = Math.max(0, Math.min(total - 1, (Number(n) || 1) - 1));
      global.DrumUI.movePlayhead(state, page * 4 + 0.05);
      return (state.page || 0) + 1;
    },
    previewBar: function () {
      var ps = global.DrumUI.barsPerPage ? global.DrumUI.barsPerPage() : (global.DrumStaff.PAGE || 4);
      return global.DrumStaff.nextPageBar(
        state.page || 0,
        global.DrumStaff.measureCount(state.totalBeats),
        !!loopRegion(),
        ps
      );
    },
    fullscreen: function () {
      return !!(global.DrumUI.isFullscreen && global.DrumUI.isFullscreen());
    },
    audioProbe: function () { return global.DrumAudio.status(); },
    clickCount: function () { return global.DrumAudio.clickCount(); },
    timingProbe: function () {
      var now = global.DrumAudio.now();
      var clicks = (global.DrumAudio.scheduledClicks && global.DrumAudio.scheduledClicks()) || [];
      var t0 = state.t0;
      var beat = state.beatDur;
      var origin = global.DrumAudio.origin ? global.DrumAudio.origin() : { t0: t0, beatDur: beat, now: now };
      /* Include accent metro clicks (bus "count") and spoken pulses (bus "voice").
         Count-in pulses fall before t0 and are excluded by the time gate. */
      var pieceClicks = clicks.filter(function (c) {
        return t0 != null && c.when >= t0 - 0.0005;
      });
      var rows = [];
      var maxAbs = 0;
      (state.notes || []).forEach(function (n) {
        if (n.rest || n.time == null) return;
        var nearest = null;
        var best = Infinity;
        pieceClicks.forEach(function (c) {
          var d = Math.abs(c.when - n.time);
          if (d < best) { best = d; nearest = c; }
        });
        var offset = nearest ? nearest.when - n.time : null;
        if (offset != null && Math.abs(offset) > maxAbs) maxAbs = Math.abs(offset);
        rows.push({
          i: n.i,
          onset: n.onset,
          noteTime: n.time,
          clickTime: nearest ? nearest.when : null,
          offset: offset
        });
      });
      return {
        phase: state.phase,
        t0: t0,
        beatDur: beat,
        now: now,
        latencySec: latencySec(),
        originT0: origin.t0,
        originBeat: origin.beatDur,
        sharedOrigin: Math.abs((origin.t0 || 0) - (t0 || 0)) < 1e-9,
        freeMetro: !!(global.DrumAudio.freeMetroOn && global.DrumAudio.freeMetroOn()),
        clickCount: pieceClicks.length,
        noteCount: rows.length,
        grid: rows,
        maxAbsOffset: maxAbs,
        playheadBeat: beat ? (now - t0 - latencySec()) / beat : 0,
        audioBeat: beat ? (now - t0) / beat : 0
      };
    }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})(window);
