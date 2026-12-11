(function (global) {
  "use strict";

  var ctx = null;
  var master = null;
  var countBus = null;
  var metroBus = null;
  var metroOn = true;
  var nodes = [];
  var soundCount = 0;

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
    if (nodes.length > 80) nodes = nodes.slice(-40);
  }

  function noiseBuffer(c, dur) {
    var buffer = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
    var data = buffer.getChannelData(0);
    var i;
    for (i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function playSnare(when) {
    var c = ensure();
    if (!c || muted()) return;
    var t = Math.max(c.currentTime, when || c.currentTime);

    var body = c.createOscillator();
    body.type = "sine";
    body.frequency.setValueAtTime(188, t);
    body.frequency.exponentialRampToValueAtTime(72, t + 0.18);
    var bg = env(t, 0.003, 0.018, 0.15, 0.5);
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
    var ng = env(t, 0.002, 0.01, 0.08, 0.36);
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
    var rg = env(t, 0.001, 0.006, 0.04, 0.22);
    rattle.connect(hp2);
    hp2.connect(rg);
    rg.connect(master);
    rattle.start(t);
    rattle.stop(t + 0.055);
    track(rattle);
    soundCount += 1;
  }

  function scheduleClick(when, bus) {
    var c = ensure();
    if (!c) return;
    var t = when;
    var osc = c.createOscillator();
    osc.type = "square";
    osc.frequency.setValueAtTime(bus === "count" ? 1320 : 1040, t);
    var g = env(t, 0.002, 0.008, 0.03, 0.18);
    osc.connect(g);
    g.connect(bus === "metro" ? metroBus : countBus);
    osc.start(t);
    osc.stop(t + 0.05);
    track(osc);
  }

  function stopAll() {
    nodes.forEach(function (node) {
      try { node.stop(); } catch (e) {}
    });
    nodes = [];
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
    setMetro: setMetro,
    stopAll: stopAll,
    soundCount: function () { return soundCount; }
  };
})(window);
