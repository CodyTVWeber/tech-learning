(function (global) {
  "use strict";

  var PEAK = { pp: 0.12, p: 0.22, mp: 0.36, mf: 0.5, f: 0.68, ff: 0.88 };
  var ctx = null;
  var master = null;
  var countBus = null;
  var metroBus = null;
  var metroOn = true;
  var nodes = [];
  var soundCount = 0;
  var metroTimer = 0;
  var metroNext = 0;
  var metroBeat = 0;
  var metroBpm = 80;
  var metroPulse = null;
  var songSource = null;

  function muted() {
    try {
      if (global.HS && typeof global.HS.muted === "function") return !!global.HS.muted();
      return global.localStorage.getItem("hs.mute") === "1";
    } catch (e) {
      return false;
    }
  }

  function ensure() {
    if (ctx) return ctx;
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted() ? 0 : 1;
    master.connect(ctx.destination);
    countBus = ctx.createGain();
    countBus.gain.value = 1;
    countBus.connect(master);
    metroBus = ctx.createGain();
    metroBus.gain.value = metroOn ? 1 : 0;
    metroBus.connect(master);
    return ctx;
  }

  function applyMute() {
    if (!ctx || !master) return;
    master.gain.setValueAtTime(muted() ? 0 : 1, ctx.currentTime);
  }

  function setMetro(on) {
    metroOn = !!on;
    if (ctx && metroBus) metroBus.gain.setValueAtTime(metroOn ? 1 : 0, ctx.currentTime);
  }

  function unlockSync() {
    var c = ensure();
    if (c && c.state === "suspended") c.resume();
    return c;
  }

  function env(at, attack, hold, release, peak) {
    var g = ctx.createGain();
    var a = Math.max(0.001, attack);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + a);
    g.gain.setValueAtTime(Math.max(0.0002, peak), at + a + hold);
    g.gain.exponentialRampToValueAtTime(0.0001, at + a + hold + release);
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

  function playSnare(when, dynamic) {
    var c = ensure();
    if (!c || muted()) return;
    var t = Math.max(c.currentTime, when || c.currentTime);
    var peak = peakFor(dynamic);

    var body = c.createOscillator();
    body.type = "sine";
    body.frequency.setValueAtTime(188, t);
    body.frequency.exponentialRampToValueAtTime(72, t + 0.18);
    var bg = env(t, 0.003, 0.018, 0.15, peak);
    body.connect(bg);
    bg.connect(master);
    body.start(t);
    body.stop(t + 0.22);
    track(body);

    var noise = c.createBufferSource();
    noise.buffer = noiseBuffer(c, 0.1);
    var hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(1900, t);
    var ng = env(t, 0.002, 0.01, 0.08, peak * 0.72);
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
    hp2.frequency.setValueAtTime(4200, t);
    var rg = env(t, 0.001, 0.006, 0.04, peak * 0.44);
    rattle.connect(hp2);
    hp2.connect(rg);
    rg.connect(master);
    rattle.start(t);
    rattle.stop(t + 0.055);
    track(rattle);
    soundCount += 1;
  }

  function playKick(when) {
    var c = ensure();
    if (!c || muted()) return;
    var t = Math.max(c.currentTime, when);
    var osc = c.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(98, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    var g = env(t, 0.004, 0.03, 0.16, 0.55);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 0.22);
    track(osc);
  }

  function playHat(when) {
    var c = ensure();
    if (!c || muted()) return;
    var t = Math.max(c.currentTime, when);
    var noise = c.createBufferSource();
    noise.buffer = noiseBuffer(c, 0.04);
    var hp = c.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.setValueAtTime(7000, t);
    var g = env(t, 0.001, 0.008, 0.03, 0.12);
    noise.connect(hp);
    hp.connect(g);
    g.connect(master);
    noise.start(t);
    noise.stop(t + 0.04);
    track(noise);
  }

  function scheduleClick(when, bus) {
    var c = ensure();
    if (!c) return;
    var t = when;
    var osc = c.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(bus === "count" ? 1320 : 1040, t);
    var g = env(t, 0.002, 0.008, 0.03, bus === "count" ? 0.22 : 0.16);
    osc.connect(g);
    g.connect(bus === "metro" ? metroBus : countBus);
    osc.start(t);
    osc.stop(t + 0.05);
    track(osc);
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

  function playBuffer(buffer, when) {
    var c = ensure();
    if (!c || !buffer) return;
    stopSong();
    songSource = c.createBufferSource();
    songSource.buffer = buffer;
    songSource.connect(master);
    songSource.start(Math.max(c.currentTime, when));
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
    stopSong();
    nodes.forEach(function (node) {
      try { node.stop(); } catch (e) {}
    });
    nodes = [];
  }

  function stopFreeMetro() {
    if (metroTimer) clearInterval(metroTimer);
    metroTimer = 0;
    metroPulse = null;
  }

  function metroSched() {
    if (!ctx) return;
    var horizon = ctx.currentTime + 0.12;
    var dur = 60 / metroBpm;
    while (metroNext < horizon) {
      var accent = metroBeat % 4 === 0;
      if (metroOn) scheduleClick(metroNext, accent ? "count" : "metro");
      (function (beat, t) {
        var delay = Math.max(0, (t - ctx.currentTime) * 1000);
        setTimeout(function () {
          if (metroPulse) metroPulse(beat % 4);
        }, delay);
      }(metroBeat, metroNext));
      metroBeat += 1;
      metroNext += dur;
    }
  }

  function startFreeMetro(bpm, onPulse) {
    var c = ensure();
    if (!c) return;
    stopFreeMetro();
    metroBpm = bpm;
    metroPulse = onPulse;
    metroBeat = 0;
    metroNext = c.currentTime + 0.05;
    metroTimer = setInterval(metroSched, 25);
    metroSched();
  }

  function setMetroBpm(bpm) {
    metroBpm = bpm;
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
    playSnare: playSnare,
    scheduleClick: scheduleClick,
    scheduleGroove: scheduleGroove,
    playBuffer: playBuffer,
    decodeArrayBuffer: decodeArrayBuffer,
    setMetro: setMetro,
    metroOn: function () { return metroOn; },
    startFreeMetro: startFreeMetro,
    stopFreeMetro: stopFreeMetro,
    setMetroBpm: setMetroBpm,
    stopAll: stopAll,
    soundCount: function () { return soundCount; }
  };
})(window);
