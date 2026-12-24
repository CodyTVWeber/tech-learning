(function (global) {
  "use strict";

  var PEAK = { pp: 0.06, p: 0.14, mp: 0.32, mf: 0.52, f: 0.84, ff: 1 };
  var ctx = null;
  var master = null;
  var countBus = null;
  var metroBus = null;
  var metroOn = true;
  var nodes = [];
  var soundCount = 0;
  var clickCount = 0;
  var metroTimer = 0;
  var metroNext = 0;
  var metroBeat = 0;
  var metroBpm = 80;
  var metroPulse = null;
  var metroGen = 0;
  var freeMetroLive = false;
  var originT0 = 0;
  var originBeat = 1;
  var scheduledClicks = [];
  var scheduledSnares = [];
  var songSource = null;
  var unlocked = false;
  var primed = false;
  var silentBuf = null;
  var onStatus = null;
  var userGain = 1;

  function muted() {
    try {
      if (global.HS && typeof global.HS.muted === "function") return !!global.HS.muted();
      return global.localStorage.getItem("hs.mute") === "1";
    } catch (e) {
      return false;
    }
  }

  function liveGain() {
    if (muted()) return 0;
    var g = userGain;
    if (!isFinite(g)) g = 1;
    if (g < 0) g = 0;
    if (g > 1) g = 1;
    return g;
  }

  function setVolume(v) {
    var n = Number(v);
    if (!isFinite(n)) n = 1;
    if (n < 0) n = 0;
    if (n > 1) n = 1;
    userGain = n;
    applyMute();
    return userGain;
  }

  function setPlaybackSession() {
    try {
      var session = global.navigator && navigator.audioSession;
      if (session && session.type !== "playback") session.type = "playback";
    } catch (e) {}
  }

  function notify() {
    if (typeof onStatus === "function") {
      try { onStatus(status()); } catch (e) {}
    }
  }

  function prime(c) {
    if (!c) return;
    try {
      if (!silentBuf || silentBuf.sampleRate !== c.sampleRate) {
        silentBuf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * 0.05)), c.sampleRate);
      }
      var src = c.createBufferSource();
      src.buffer = silentBuf;
      var g = c.createGain();
      g.gain.value = 0.0001;
      src.connect(g);
      g.connect(c.destination);
      src.start(0);
    } catch (e) {}
    try {
      var o = c.createOscillator();
      var og = c.createGain();
      og.gain.value = 0.0001;
      o.connect(og);
      og.connect(c.destination);
      o.start(0);
      o.stop(c.currentTime + 0.04);
    } catch (e) {}
  }

  function ensure() {
    if (ctx) return ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    setPlaybackSession();
    try {
      ctx = new AC({ latencyHint: "interactive" });
    } catch (e) {
      ctx = new AC();
    }
    master = ctx.createGain();
    var g = liveGain();
    master.gain.value = g;
    master.connect(ctx.destination);
    countBus = ctx.createGain();
    countBus.gain.value = 1;
    countBus.connect(master);
    metroBus = ctx.createGain();
    metroBus.gain.value = metroOn ? 1 : 0;
    metroBus.connect(master);
    ctx.addEventListener("statechange", function () {
      if (ctx && ctx.state === "running") unlocked = true;
      notify();
    });
    return ctx;
  }

  function applyMute() {
    if (!ctx || !master) return;
    var g = liveGain();
    try {
      master.gain.cancelScheduledValues(ctx.currentTime);
    } catch (e) {}
    master.gain.setValueAtTime(g, ctx.currentTime);
    notify();
  }

  function setMetro(on) {
    metroOn = !!on;
    if (ctx && metroBus) {
      metroBus.gain.setValueAtTime(metroOn ? 1 : 0, ctx.currentTime);
    }
  }

  function unlockSync() {
    setPlaybackSession();
    var c = ensure();
    if (!c) return null;
    if (!primed || c.state !== "running") {
      prime(c);
      primed = true;
    }
    if (c.state === "suspended" || c.state === "interrupted") {
      try {
        var p = c.resume();
        if (p && typeof p.then === "function") {
          p.then(function () {
            unlocked = true;
            prime(c);
            applyMute();
            notify();
          }).catch(function () {});
        }
      } catch (e) {}
    }
    if (c.state === "running") unlocked = true;
    applyMute();
    notify();
    return c;
  }

  function env(at, attack, hold, release, peak) {
    var g = ctx.createGain();
    var a = Math.max(0.001, attack);
    var p = Math.max(0.0002, peak);
    var t = at;
    if (!isFinite(t)) t = ctx.currentTime;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(p, t + a);
    g.gain.setValueAtTime(p, t + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + release);
    return g;
  }

  function track(node) {
    nodes.push(node);
    if (nodes.length > 160) nodes = nodes.slice(-80);
  }

  function noiseBuffer(c, dur) {
    var buffer = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    var data = buffer.getChannelData(0);
    var i;
    for (i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function peakFor(dynamic) {
    return PEAK[dynamic] || PEAK.mf;
  }

  function playWhen(c, when) {
    var now = c.currentTime;
    if (when == null || !isFinite(when)) return now;
    return Math.max(now, when);
  }

  function playSnare(when, dynamic, opts) {
    var c = unlockSync();
    if (!c) return null;
    if (muted()) return null;
    opts = opts || {};
    var t;
    if (opts.exact && isFinite(when)) {
      t = when < c.currentTime + 0.0005 ? c.currentTime + 0.001 : when;
    } else {
      t = playWhen(c, when);
    }
    var peak = peakFor(dynamic);
    var snap = dynamic === "ff" || dynamic === "f" ? 1 : dynamic === "p" || dynamic === "pp" ? 0 : 0.5;
    var bodyHz = 132 + snap * 110;
    var noiseHz = 620 + snap * 1600;
    var rattleHz = 1600 + snap * 3400;
    var bodyDrop = 48 + snap * 28;
    var bodyDur = 0.1 + (1 - snap) * 0.16;

    var body = c.createOscillator();
    body.type = snap > 0.7 ? "triangle" : "sine";
    body.frequency.setValueAtTime(bodyHz, t);
    body.frequency.exponentialRampToValueAtTime(Math.max(40, bodyHz - bodyDrop), t + bodyDur);
    var bg = env(t, 0.002, 0.012 + snap * 0.008, bodyDur, peak);
    body.connect(bg);
    bg.connect(master);
    body.start(t);
    body.stop(t + 0.22);
    track(body);

    var noise = c.createBufferSource();
    noise.buffer = noiseBuffer(c, 0.1);
    var hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(noiseHz, t);
    var ng = env(t, 0.001, 0.008, 0.05 + snap * 0.05, peak * (0.35 + snap * 0.6));
    noise.connect(hp);
    hp.connect(ng);
    ng.connect(master);
    noise.start(t);
    noise.stop(t + 0.1);
    track(noise);

    var rattle = c.createBufferSource();
    rattle.buffer = noiseBuffer(c, 0.055);
    var hp2 = c.createBiquadFilter();
    hp2.type = "highpass";
    hp2.frequency.setValueAtTime(rattleHz, t);
    var rg = env(t, 0.001, 0.004 + snap * 0.004, 0.025 + snap * 0.03, peak * (0.08 + snap * 0.55));
    rattle.connect(hp2);
    hp2.connect(rg);
    rg.connect(master);
    rattle.start(t);
    rattle.stop(t + 0.055);
    track(rattle);
    soundCount += 1;
    var row = { when: t, dynamic: dynamic || "mf", role: opts.role || "stroke" };
    scheduledSnares.push(row);
    return row;
  }

  function flamLeadSec(graceCount, beatDur) {
    var n = graceCount >= 2 ? 2 : 1;
    var beat = beatDur || 0.5;
    if (n >= 2) return Math.min(0.11, beat * 0.2);
    return Math.min(0.055, beat * 0.14);
  }

  function playFlam(when, dynamic, graceCount, beatDur) {
    var c = unlockSync();
    if (!c) return [];
    graceCount = graceCount >= 2 ? 2 : 1;
    var t = playWhen(c, when);
    var lead = flamLeadSec(graceCount, beatDur);
    var out = [];
    var g;
    for (g = 0; g < graceCount; g++) {
      var gt = t - lead * ((g + 1) / graceCount);
      var grace = playSnare(gt, "p", { exact: true, role: "grace" });
      if (grace) out.push(grace);
    }
    var primary = playSnare(t, dynamic || "f", { exact: true, role: "primary" });
    if (primary) out.push(primary);
    return out;
  }

  function playKick(when) {
    var c = unlockSync();
    if (!c || muted()) return;
    var t = playWhen(c, when);
    var osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(98, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    var g = env(t, 0.004, 0.03, 0.16, 0.7);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.22);
    track(osc);
  }

  function playHat(when) {
    var c = unlockSync();
    if (!c || muted()) return;
    var t = playWhen(c, when);
    var noise = c.createBufferSource();
    noise.buffer = noiseBuffer(c, 0.04);
    var hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(5000, t);
    var g = env(t, 0.001, 0.008, 0.03, 0.22);
    noise.connect(hp);
    hp.connect(g);
    g.connect(master);
    noise.start(t);
    noise.stop(t + 0.04);
    track(noise);
  }

  function scheduleClick(when, bus) {
    var c = ctx || unlockSync();
    if (!c) return false;
    if (c.state !== "running") unlockSync();
    if (muted()) return false;
    var t = when;
    if (!isFinite(t)) return false;
    // Skip late events. Never retarget onto currentTime — that shifts the grid.
    if (t < c.currentTime - 0.02) return false;
    var osc = c.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(bus === "count" ? 1320 : 1040, t);
    var g = env(t, 0.002, 0.008, 0.04, bus === "count" ? 0.42 : 0.32);
    osc.connect(g);
    g.connect(bus === "metro" ? metroBus : countBus);
    osc.start(t);
    osc.stop(t + 0.06);
    track(osc);
    clickCount += 1;
    scheduledClicks.push({ when: t, bus: bus || "metro" });
    return true;
  }

  function scheduleGroove(t0, beatDur, totalBeats) {
    var b;
    var steps = Math.round(totalBeats * 2);
    for (b = 0; b < steps; b++) {
      var when = t0 + b * (beatDur / 2);
      playHat(when);
      if (b % 2 === 0 && (b / 2) % 4 === 0) playKick(when);
      if (b % 2 === 0 && (b / 2) % 4 === 2) playKick(when);
    }
  }

  function playPayoff(notes, bpm, bars) {
    var c = unlockSync();
    if (!c || muted()) return false;
    var beat = 60 / (Number(bpm) || 80);
    var t0 = c.currentTime + 0.08;
    var span = Math.max(1, Math.min(2, Number(bars) || 1)) * 4;
    scheduleGroove(t0, beat, span);
    (notes || []).forEach(function (n) {
      if (!n || n.rest || n.onset == null) return;
      if (n.onset >= span) return;
      if (n.judge !== "Perfect" && n.judge !== "Good") return;
      playSnare(t0 + n.onset * beat, n.vel || n.dynamic || "mf", { exact: true });
    });
    return true;
  }

  function pendingCount() {
    return nodes.length;
  }

  function playBuffer(buffer, when) {
    var c = unlockSync();
    if (!c || !buffer) return;
    if (muted()) return;
    stopSong();
    songSource = c.createBufferSource();
    songSource.buffer = buffer;
    songSource.connect(master);
    songSource.start(playWhen(c, when));
    track(songSource);
  }

  function stopSong() {
    if (!songSource) return;
    try { songSource.stop(); } catch (e) {}
    songSource = null;
  }

  function decodeArrayBuffer(buf) {
    var c = ensure();
    if (!c) return Promise.reject(new Error("audio"));
    return c.decodeAudioData(buf.slice(0));
  }

  function stopAll() {
    stopFreeMetro();
    stopSong();
    nodes.forEach(function (node) {
      try { node.stop(); } catch (e) {}
    });
    nodes = [];
    scheduledClicks = [];
    scheduledSnares = [];
  }

  function stopFreeMetro() {
    metroGen += 1;
    freeMetroLive = false;
    if (metroTimer) clearInterval(metroTimer);
    metroTimer = 0;
    metroPulse = null;
    metroNext = 0;
    metroBeat = 0;
  }

  function metroSched() {
    if (!freeMetroLive || !metroTimer) return;
    if (!ctx) return;
    var gen = metroGen;
    if (ctx.state !== "running") {
      try { ctx.resume(); } catch (e) {}
      return;
    }
    var horizon = ctx.currentTime + 0.12;
    var dur = 60 / metroBpm;
    while (metroNext < horizon) {
      if (!freeMetroLive || gen !== metroGen) return;
      var accent = metroBeat % 4 === 0;
      if (metroOn) scheduleClick(metroNext, accent ? "count" : "metro");
      (function (beat, t, token) {
        var delay = Math.max(0, (t - ctx.currentTime) * 1000);
        setTimeout(function () {
          if (!freeMetroLive || token !== metroGen) return;
          if (metroPulse) metroPulse(beat % 4);
        }, delay);
      }(metroBeat, metroNext, gen));
      metroBeat += 1;
      metroNext += dur;
    }
  }

  function startFreeMetro(bpm, onPulse) {
    var c = unlockSync();
    if (!c) return;
    stopFreeMetro();
    metroBpm = bpm;
    metroPulse = onPulse;
    metroBeat = 0;
    metroNext = c.currentTime + 0.05;
    freeMetroLive = true;
    metroTimer = setInterval(metroSched, 25);
    metroSched();
  }

  function setOrigin(t0, beatDur) {
    originT0 = t0;
    originBeat = beatDur;
  }

  function setMetroBpm(bpm) {
    metroBpm = bpm;
  }

  function status() {
    var masterG = master ? master.gain.value : null;
    var metroG = metroBus ? metroBus.gain.value : null;
    var countG = countBus ? countBus.gain.value : null;
    return {
      hasContext: !!ctx,
      state: ctx ? ctx.state : "none",
      unlocked: unlocked && !!(ctx && ctx.state === "running"),
      muted: muted(),
      masterGain: masterG,
      metroGain: metroG,
      countGain: countG,
      wired: !!(ctx && master && countBus && metroBus),
      sampleRate: ctx ? ctx.sampleRate : 0,
      label: muted() ? "Sound: Muted" : (unlocked && ctx && ctx.state === "running" ? "Audio: On" : "Tap to enable")
    };
  }

  global.addEventListener("hs-mute", function () {
    applyMute();
  });

  global.DrumAudio = {
    muted: muted,
    ensure: ensure,
    applyMute: applyMute,
    unlockSync: unlockSync,
    now: function () { return ctx ? ctx.currentTime : 0; },
    setOrigin: setOrigin,
    origin: function () { return { t0: originT0, beatDur: originBeat, now: ctx ? ctx.currentTime : 0 }; },
    scheduledClicks: function () { return scheduledClicks.slice(); },
    playSnare: playSnare,
    playFlam: playFlam,
    flamLeadSec: flamLeadSec,
    scheduledSnares: function () { return scheduledSnares.slice(); },
    scheduleClick: scheduleClick,
    scheduleGroove: scheduleGroove,
    playPayoff: playPayoff,
    playBuffer: playBuffer,
    decodeArrayBuffer: decodeArrayBuffer,
    setMetro: setMetro,
    metroOn: function () { return metroOn; },
    startFreeMetro: startFreeMetro,
    stopFreeMetro: stopFreeMetro,
    freeMetroOn: function () { return !!metroTimer || !!freeMetroLive; },
    pendingCount: pendingCount,
    setMetroBpm: setMetroBpm,
    stopAll: stopAll,
    soundCount: function () { return soundCount; },
    clickCount: function () { return clickCount; },
    status: status,
    onStatus: function (fn) { onStatus = fn; },
    setVolume: setVolume,
    volume: function () { return userGain; },
    peakFor: peakFor
  };
})(window);
