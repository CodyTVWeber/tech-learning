(function (global) {
  "use strict";

  /* Peak curve leaves headroom so layered snare voices do not clip at ff. */
  var PEAK = { pp: 0.05, p: 0.12, mp: 0.26, mf: 0.42, f: 0.62, ff: 0.78 };
  var ctx = null;
  var master = null;
  var limiter = null;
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
  var pulseVoice = "count";
  var voiceBus = null;
  var countBuffers = {};
  var countLoadPromise = null;
  var activeVoice = null;
  var SUB_GAIN = Math.pow(10, -2 / 20);
  var VOICE_FADE_MS = 0.01;
  var VOICE_GAP_MS = 0.008;
  var reportedLatencySec = 0;
  var reportedLatencyOverride = null;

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
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-8, ctx.currentTime);
    limiter.knee.setValueAtTime(10, ctx.currentTime);
    limiter.ratio.setValueAtTime(3.5, ctx.currentTime);
    limiter.attack.setValueAtTime(0.003, ctx.currentTime);
    limiter.release.setValueAtTime(0.14, ctx.currentTime);
    master.connect(limiter);
    limiter.connect(ctx.destination);
    countBus = ctx.createGain();
    countBus.gain.value = 1;
    countBus.connect(master);
    metroBus = ctx.createGain();
    metroBus.gain.value = metroOn ? 1 : 0;
    metroBus.connect(master);
    voiceBus = ctx.createGain();
    voiceBus.gain.value = metroOn ? 1 : 0;
    voiceBus.connect(master);
    ctx.addEventListener("statechange", function () {
      if (ctx && ctx.state === "running") unlocked = true;
      refreshOutputLatency();
      notify();
    });
    refreshOutputLatency();
    return ctx;
  }

  function setPulseVoice(mode) {
    pulseVoice = mode === "metro" ? "metro" : "count";
    return pulseVoice;
  }

  function refreshOutputLatency() {
    if (reportedLatencyOverride != null && isFinite(reportedLatencyOverride)) {
      reportedLatencySec = Math.max(0, Number(reportedLatencyOverride));
      return reportedLatencySec;
    }
    if (!ctx) return reportedLatencySec;
    var out = Number(ctx.outputLatency);
    if (!isFinite(out) || out < 0) out = Number(ctx.baseLatency);
    if (!isFinite(out) || out < 0) out = 0;
    reportedLatencySec = out;
    return reportedLatencySec;
  }

  function countFileMap() {
    return (global.DrumCount && global.DrumCount.FILES) || {};
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function ensureCountVoice() {
    var files = countFileMap();
    var keys = Object.keys(files);
    if (!keys.length) return Promise.resolve(false);
    var ready = true;
    var i;
    for (i = 0; i < keys.length; i++) {
      if (!countBuffers[keys[i]]) {
        ready = false;
        break;
      }
    }
    if (ready) return Promise.resolve(true);
    if (countLoadPromise) return countLoadPromise;
    var c = ensure();
    if (!c) return Promise.reject(new Error("audio"));
    var work = function () {
      return Promise.all(
        keys.map(function (key) {
          if (countBuffers[key]) return Promise.resolve(countBuffers[key]);
          var url = new URL(files[key], assetBase()).href;
          return fetch(url)
            .then(function (res) {
              if (!res.ok) throw new Error("count " + key);
              return res.arrayBuffer();
            })
            .then(function (buf) {
              return decodeArrayBuffer(buf);
            })
            .then(function (decoded) {
              countBuffers[key] = decoded;
              return decoded;
            });
        })
      ).then(function () {
        return true;
      });
    };
    var load = global.HS && global.HS.loading;
    if (load && typeof load.run === "function") {
      countLoadPromise = load
        .run(work, { id: "drums-count-voice", label: "Loading count voice…", timeoutMs: 60000 })
        .then(function () {
          return true;
        })
        .catch(function (err) {
          countLoadPromise = null;
          throw err;
        });
    } else {
      countLoadPromise = work().catch(function (err) {
        countLoadPromise = null;
        throw err;
      });
    }
    return countLoadPromise;
  }

  function stopActiveVoice(at) {
    if (!activeVoice) return;
    var c = ctx;
    var t = isFinite(at) ? at : (c ? c.currentTime : 0);
    try {
      activeVoice.src.stop(t);
    } catch (e) {}
    activeVoice = null;
  }

  function fadeVoiceBefore(when) {
    if (!activeVoice || !ctx) return;
    var fadeEnd = Math.max(ctx.currentTime, when - VOICE_GAP_MS);
    var fadeStart = Math.max(ctx.currentTime, fadeEnd - VOICE_FADE_MS);
    if (activeVoice.endAt <= fadeStart) {
      activeVoice = null;
      return;
    }
    try {
      var g = activeVoice.gain.gain;
      var cur = g.value;
      g.cancelScheduledValues(fadeStart);
      g.setValueAtTime(Math.max(0.0001, cur), fadeStart);
      g.linearRampToValueAtTime(0.0001, fadeEnd);
      activeVoice.src.stop(fadeEnd + 0.002);
    } catch (e) {}
    activeVoice = null;
  }

  function scheduleCountSyllable(when, syllable, opts) {
    var c = ctx || unlockSync();
    if (!c) return false;
    if (c.state !== "running") unlockSync();
    if (muted()) return false;
    if (!metroOn) return false;
    opts = opts || {};
    var t = when;
    if (!isFinite(t)) return false;
    if (t < c.currentTime - 0.02) return false;
    var key = String(syllable || "");
    var buf = countBuffers[key];
    if (!buf) return false;
    if (!voiceBus) return false;
    fadeVoiceBefore(t);
    var src = c.createBufferSource();
    src.buffer = buf;
    var g = c.createGain();
    var peak = opts.sub ? SUB_GAIN : 1;
    g.gain.setValueAtTime(Math.max(0.0001, peak), t);
    src.connect(g);
    g.connect(voiceBus);
    src.start(t);
    track(src);
    activeVoice = { src: src, gain: g, endAt: t + (buf.duration || 0) };
    clickCount += 1;
    scheduledClicks.push({
      when: t,
      bus: "voice",
      accent: !opts.sub,
      syllable: key,
      sub: !!opts.sub
    });
    return true;
  }

  function scheduleBeatPulse(when, beatIndex, opts) {
    opts = opts || {};
    if (pulseVoice === "count") {
      var syl =
        global.DrumCount && global.DrumCount.beatSyllable
          ? global.DrumCount.beatSyllable(beatIndex)
          : null;
      if (syl) return scheduleCountSyllable(when, syl, { sub: false });
    }
    var accent = !!opts.accent || ((Math.floor(Number(beatIndex) || 0) % 4) === 0);
    return scheduleClick(when, accent ? "count" : "metro", { accent: accent });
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
    if (ctx && voiceBus) {
      voiceBus.gain.setValueAtTime(metroOn ? 1 : 0, ctx.currentTime);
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
            refreshOutputLatency();
            applyMute();
            notify();
            if (pulseVoice === "count") {
              try { ensureCountVoice().catch(function () {}); } catch (err) {}
            }
          }).catch(function () {});
        }
      } catch (e) {}
    }
    if (c.state === "running") unlocked = true;
    refreshOutputLatency();
    applyMute();
    notify();
    if (pulseVoice === "count") {
      try { ensureCountVoice().catch(function () {}); } catch (err) {}
    }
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
    var dyn = dynamic || "mf";
    var snap = dyn === "ff" ? 1 : dyn === "f" ? 0.82 : dyn === "mf" ? 0.55 : dyn === "mp" ? 0.38 : dyn === "p" ? 0.18 : 0;
    /* Drumhead body — warm membrane thump that drops with loudness. */
    var bodyHz = 168 + snap * 95;
    var bodyDrop = 72 + snap * 40;
    var bodyDur = 0.14 + (1 - snap) * 0.18;
    var body = c.createOscillator();
    body.type = "sine";
    body.frequency.setValueAtTime(bodyHz, t);
    body.frequency.exponentialRampToValueAtTime(Math.max(38, bodyHz - bodyDrop), t + bodyDur);
    var bodyLp = c.createBiquadFilter();
    bodyLp.type = "lowpass";
    bodyLp.frequency.setValueAtTime(420 + snap * 380, t);
    bodyLp.Q.setValueAtTime(0.7, t);
    var bg = env(t, 0.0015, 0.018 + snap * 0.01, bodyDur, peak * (0.55 + snap * 0.35));
    body.connect(bodyLp);
    bodyLp.connect(bg);
    bg.connect(master);
    body.start(t);
    body.stop(t + 0.28);
    track(body);
    /* Soft shell resonance for ghost notes; brighter for accents. */
    var shell = c.createOscillator();
    shell.type = "triangle";
    shell.frequency.setValueAtTime(240 + snap * 180, t);
    shell.frequency.exponentialRampToValueAtTime(90 + snap * 40, t + 0.08);
    var sg = env(t, 0.001, 0.01, 0.07 + snap * 0.04, peak * (0.12 + snap * 0.22));
    shell.connect(sg);
    sg.connect(master);
    shell.start(t);
    shell.stop(t + 0.12);
    track(shell);
    /* Snare-wire buzz — band-passed noise, longer and brighter when loud. */
    var wires = c.createBufferSource();
    wires.buffer = noiseBuffer(c, 0.14);
    var bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(1800 + snap * 3200, t);
    bp.Q.setValueAtTime(0.55 + snap * 0.35, t);
    var wg = env(t, 0.0008, 0.012 + snap * 0.01, 0.06 + snap * 0.07, peak * (0.28 + snap * 0.55));
    wires.connect(bp);
    bp.connect(wg);
    wg.connect(master);
    wires.start(t);
    wires.stop(t + 0.14);
    track(wires);
    /* Attack crack / rim sheen on f–ff. */
    if (snap >= 0.7) {
      var crack = c.createBufferSource();
      crack.buffer = noiseBuffer(c, 0.03);
      var hp = c.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(4500 + snap * 2500, t);
      var cg = env(t, 0.0004, 0.003, 0.018, peak * (0.2 + snap * 0.35));
      crack.connect(hp);
      hp.connect(cg);
      cg.connect(master);
      crack.start(t);
      crack.stop(t + 0.03);
      track(crack);
    }
    soundCount += 1;
    var row = { when: t, dynamic: dyn, role: opts.role || "stroke" };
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

  function scheduleClick(when, bus, opts) {
    var c = ctx || unlockSync();
    if (!c) return false;
    if (c.state !== "running") unlockSync();
    if (muted()) return false;
    opts = opts || {};
    var t = when;
    if (!isFinite(t)) return false;
    // Skip late events. Never retarget onto currentTime — that shifts the grid.
    if (t < c.currentTime - 0.02) return false;
    var accent = bus === "count" || !!opts.accent;
    var dest = bus === "count" ? countBus : metroBus;
    /* Warm studio woodblock / rim click — soft body + short noise tip. */
    var body = c.createOscillator();
    body.type = "triangle";
    body.frequency.setValueAtTime(accent ? 880 : 620, t);
    body.frequency.exponentialRampToValueAtTime(accent ? 420 : 310, t + 0.05);
    var bg = env(t, 0.001, 0.008, 0.045, accent ? 0.38 : 0.24);
    body.connect(bg);
    bg.connect(dest);
    body.start(t);
    body.stop(t + 0.07);
    track(body);
    var tip = c.createBufferSource();
    tip.buffer = noiseBuffer(c, 0.025);
    var bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(accent ? 2400 : 1700, t);
    bp.Q.setValueAtTime(1.2, t);
    var tg = env(t, 0.0005, 0.004, 0.02, accent ? 0.28 : 0.16);
    tip.connect(bp);
    bp.connect(tg);
    tg.connect(dest);
    tip.start(t);
    tip.stop(t + 0.025);
    track(tip);
    clickCount += 1;
    scheduledClicks.push({ when: t, bus: bus || "metro", accent: accent });
    return true;
  }

  function playFanfare() {
    var c = unlockSync();
    if (!c || muted()) return false;
    var t0 = c.currentTime + 0.04;
    /* Short studio gesture: woodblock ticks + kick + accent snare (not a beep ladder). */
    scheduleClick(t0, "metro", { accent: true });
    scheduleClick(t0 + 0.11, "metro", { accent: false });
    scheduleClick(t0 + 0.22, "metro", { accent: true });
    playKick(t0 + 0.08);
    playHat(t0 + 0.2);
    playSnare(t0 + 0.34, "f", { exact: true });
    playSnare(t0 + 0.48, "mf", { exact: true });
    return true;
  }

  function playTone(when, freq, dur, gain) {
    var c = unlockSync();
    if (!c || muted()) return;
    var o = c.createOscillator();
    var g = c.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(freq, when);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(gain || 0.08, when + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, when + (dur || 0.18));
    o.connect(g);
    g.connect(master || c.destination);
    o.start(when);
    o.stop(when + (dur || 0.18) + 0.02);
    track(o);
  }

  function playGradeChime(stars) {
    var c = unlockSync();
    if (!c || muted()) return false;
    var t0 = c.currentTime + 0.03;
    var n = Math.max(0, Math.min(3, Number(stars) || 0));
    if (n >= 3) {
      /* Joyful fanfare chime for 3★ */
      playTone(t0, 523.25, 0.14, 0.07);
      playTone(t0 + 0.1, 659.25, 0.14, 0.07);
      playTone(t0 + 0.2, 783.99, 0.18, 0.08);
      playTone(t0 + 0.34, 1046.5, 0.28, 0.09);
      playSnare(t0 + 0.38, "f", { exact: true });
      return true;
    }
    if (n >= 2) {
      /* Pleasant upbeat chime for 2★ */
      playTone(t0, 523.25, 0.14, 0.06);
      playTone(t0 + 0.12, 659.25, 0.16, 0.07);
      playTone(t0 + 0.24, 783.99, 0.2, 0.07);
      return true;
    }
    if (n >= 1) {
      /* Soft encouraging chime for 1★ pass */
      playTone(t0, 392, 0.16, 0.05);
      playTone(t0 + 0.14, 523.25, 0.2, 0.06);
      return true;
    }
    return false;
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
    stopActiveVoice(ctx ? ctx.currentTime : 0);
    nodes.forEach(function (node) {
      try { node.stop(); } catch (e) {}
    });
    nodes = [];
    scheduledClicks = [];
    scheduledSnares = [];
    activeVoice = null;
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
      if (metroOn) scheduleBeatPulse(metroNext, metroBeat, { accent: metroBeat % 4 === 0 });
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
    var voiceG = voiceBus ? voiceBus.gain.value : null;
    var countKeys = Object.keys(countFileMap());
    var loaded = 0;
    var i;
    for (i = 0; i < countKeys.length; i++) {
      if (countBuffers[countKeys[i]]) loaded += 1;
    }
    return {
      hasContext: !!ctx,
      state: ctx ? ctx.state : "none",
      unlocked: unlocked && !!(ctx && ctx.state === "running"),
      muted: muted(),
      masterGain: masterG,
      metroGain: metroG,
      countGain: countG,
      voiceGain: voiceG,
      pulseVoice: pulseVoice,
      countLoaded: loaded,
      countTotal: countKeys.length,
      wired: !!(ctx && master && countBus && metroBus && voiceBus),
      sampleRate: ctx ? ctx.sampleRate : 0,
      outputLatency: reportedLatencySec,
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
    scheduleBeatPulse: scheduleBeatPulse,
    scheduleCountSyllable: scheduleCountSyllable,
    scheduleGroove: scheduleGroove,
    playPayoff: playPayoff,
    playFanfare: playFanfare,
    playGradeChime: playGradeChime,
    playBuffer: playBuffer,
    decodeArrayBuffer: decodeArrayBuffer,
    ensureCountVoice: ensureCountVoice,
    countBuffersReady: function () {
      var files = countFileMap();
      var keys = Object.keys(files);
      var i;
      for (i = 0; i < keys.length; i++) {
        if (!countBuffers[keys[i]]) return false;
      }
      return keys.length > 0;
    },
    setPulseVoice: setPulseVoice,
    pulseVoice: function () { return pulseVoice; },
    refreshOutputLatency: refreshOutputLatency,
    reportedLatencySec: function () { return reportedLatencySec; },
    setReportedLatencySecForTest: function (sec) {
      if (sec == null || sec === "") {
        reportedLatencyOverride = null;
      } else {
        reportedLatencyOverride = Math.max(0, Number(sec) || 0);
      }
      return refreshOutputLatency();
    },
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
