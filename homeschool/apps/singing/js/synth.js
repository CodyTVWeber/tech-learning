(function (global) {
  let ctx;
  let master;
  let primed = false;
  let silentBuf = null;

  function muted() {
    try {
      if (window.HS && typeof HS.muted === "function") return !!HS.muted();
      return localStorage.getItem("hs.mute") === "1";
    } catch (e) {
      return false;
    }
  }

  function setPlaybackSession() {
    try {
      const session = global.navigator && navigator.audioSession;
      if (session && session.type !== "playback") session.type = "playback";
    } catch (e) {}
  }

  function applyGain() {
    if (!ctx || !master) return;
    const g = muted() ? 0 : 1;
    try { master.gain.cancelScheduledValues(ctx.currentTime); } catch (e) {}
    try { master.gain.setValueAtTime(g, ctx.currentTime); } catch (e) {
      master.gain.value = g;
    }
  }

  function prime(c) {
    if (!c || !master) return;
    try {
      if (!silentBuf || silentBuf.sampleRate !== c.sampleRate) {
        silentBuf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * 0.05)), c.sampleRate);
      }
      const src = c.createBufferSource();
      src.buffer = silentBuf;
      const g = c.createGain();
      g.gain.value = 0.0001;
      src.connect(g);
      g.connect(master);
      src.start(0);
    } catch (e) {}
  }

  function ensure() {
    setPlaybackSession();
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try { ctx = new AC({ latencyHint: "interactive" }); }
      catch (e) { ctx = new AC(); }
      master = ctx.createGain();
      master.gain.value = muted() ? 0 : 1;
      master.connect(ctx.destination);
    }
    return ctx;
  }

  function unlock() {
    const c = ensure();
    if (!c) return null;
    if (!primed || c.state !== "running") {
      prime(c);
      primed = true;
    }
    if (c.state === "suspended" || c.state === "interrupted") {
      try {
        const p = c.resume();
        if (p && typeof p.then === "function") {
          p.then(function () { prime(c); applyGain(); }).catch(function () {});
        }
      } catch (e) {}
    }
    applyGain();
    return c;
  }

  function ac() {
    return unlock();
  }

  function dest() {
    const c = ac();
    if (!c) return null;
    return master || c.destination;
  }

  function midiToHz(m) {
    return 440 * Math.pow(2, (m - 69) / 12);
  }

  function voice(c, freq, t0, dur, gain) {
    const out = dest();
    if (!c || !out) return;
    if (muted()) return;
    const o1 = c.createOscillator();
    const o2 = c.createOscillator();
    const g = c.createGain();
    const f = c.createBiquadFilter();
    o1.type = "sine";
    o2.type = "triangle";
    o1.frequency.setValueAtTime(freq, t0);
    o2.frequency.setValueAtTime(freq / 2, t0);
    f.type = "lowpass";
    f.frequency.setValueAtTime(1800, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain || 0.14, t0 + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o1.connect(g);
    o2.connect(g);
    g.connect(f);
    f.connect(out);
    o1.start(t0);
    o2.start(t0);
    o1.stop(t0 + dur + 0.02);
    o2.stop(t0 + dur + 0.02);
  }

  function hush() {
    try { window.speechSynthesis && window.speechSynthesis.cancel(); } catch (e) {}
    applyGain();
  }

  function applyMute(on) {
    if (on) hush();
    else applyGain();
  }

  const ForestSynth = {
    ac,
    unlock,
    dest,
    midiToHz,
    muted,
    hush,
    status() {
      return {
        unlocked: !!(ctx && ctx.state === "running"),
        muted: muted(),
        state: ctx ? ctx.state : "none",
        masterGain: master ? master.gain.value : null
      };
    },
    chirp() {
      const c = ac();
      if (!c) return;
      const t = c.currentTime;
      voice(c, 880, t, 0.12, 0.08);
      voice(c, 1320, t + 0.08, 0.16, 0.07);
    },
    gradeChime(stars) {
      const c = ac();
      if (!c) return false;
      const t = c.currentTime;
      const n = Math.max(0, Math.min(3, Number(stars) || 0));
      if (n >= 3) {
        voice(c, 523.25, t, 0.14, 0.07);
        voice(c, 659.25, t + 0.1, 0.14, 0.07);
        voice(c, 783.99, t + 0.2, 0.18, 0.08);
        voice(c, 1046.5, t + 0.34, 0.28, 0.09);
        return true;
      }
      if (n >= 2) {
        voice(c, 523.25, t, 0.14, 0.06);
        voice(c, 659.25, t + 0.12, 0.16, 0.07);
        voice(c, 783.99, t + 0.24, 0.2, 0.07);
        return true;
      }
      if (n >= 1) {
        voice(c, 392, t, 0.16, 0.05);
        voice(c, 523.25, t + 0.14, 0.2, 0.06);
        return true;
      }
      return false;
    },
    miss() {
      const c = ac();
      if (!c) return;
      voice(c, 196, c.currentTime, 0.16, 0.05);
    },
    playNote(midi, dur) {
      const c = ac();
      if (!c) return;
      voice(c, midiToHz(midi), c.currentTime, dur || 0.55, 0.16);
    },
    playMelody(melody, bpm, onBeat) {
      const c = ac();
      if (!c) return 0;
      const beat = 60 / (bpm || 90);
      let t = c.currentTime + 0.05;
      let beats = 0;
      melody.forEach((pair, i) => {
        const midi = pair[0];
        const d = pair[1] * beat;
        if (midi > 0) voice(c, midiToHz(midi), t, Math.max(0.08, d - 0.04), 0.15);
        if (onBeat) {
          const delay = Math.max(0, (t - c.currentTime) * 1000);
          setTimeout(() => onBeat(i, beats), delay);
        }
        t += d;
        beats += pair[1];
      });
      return (t - c.currentTime) * 1000;
    },
    click(strong) {
      const c = ac();
      const out = dest();
      if (!c || !out || muted()) return;
      const t = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = "square";
      o.frequency.value = strong ? 1400 : 900;
      g.gain.setValueAtTime(strong ? 0.08 : 0.04, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.05);
      o.connect(g);
      g.connect(out);
      o.start(t);
      o.stop(t + 0.06);
    },
    speak(text) {
      try {
        if (muted()) return false;
        if (window.HS && typeof HS.speak === "function") {
          HS.speak(text, { rate: 0.95 });
          return true;
        }
        if (!window.speechSynthesis) return false;
        window.speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.rate = 0.95;
        window.speechSynthesis.speak(u);
        return true;
      } catch (e) {
        return false;
      }
    }
  };
  global.ForestSynth = ForestSynth;

  function gestureUnlock() { unlock(); }
  ["pointerdown", "touchstart", "click", "keydown"].forEach((ev) => {
    document.addEventListener(ev, gestureUnlock, { capture: true, passive: true });
  });

  if (window.HS && typeof HS.followMute === "function") {
    HS.followMute(function (on) { applyMute(on); });
  } else {
    document.documentElement.dataset.appQuiet = muted() ? "1" : "0";
    window.addEventListener("hs-mute", function (e) {
      const on = e && e.detail ? !!e.detail.muted : muted();
      applyMute(on);
      document.documentElement.dataset.appQuiet = on ? "1" : "0";
    });
  }
})(window);
