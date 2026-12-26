(function () {
  const SUBJECT = "math";
  const BANDS = ["baby", "toddler", "preschool", "early", "primary", "upper"];
  const BAND_LABEL = {
    baby: "Care time",
    toddler: "Little sailors",
    preschool: "Harbor hands",
    early: "Chart readers",
    primary: "Bosun’s watch",
    upper: "Quartermasters",
  };
  const BAND_CUE = {
    baby: "Together time — no voyage yet",
    toddler: "Play-based counting · coins 1–5",
    preschool: "Ten-frames and add to ten",
    early: "Bonds, tens-crates, and clocks",
    primary: "Fact families, then every table",
    upper: "Fractions and long ops · then paper",
  };
  const CREW = {
    pip: { name: "Pip", role: "lookout", hat: "#c49a3c", scarf: "#f3e2c4" },
    reed: { name: "Reed", role: "bosun", hat: "#3d6b4f", scarf: "#d7eef2" },
    moss: { name: "Moss", role: "cook", hat: "#8a4a2b", scarf: "#e8c56a" },
    cal: { name: "Cal", role: "chart-keeper", hat: "#1a4a6b", scarf: "#f3e2c4" },
    nell: { name: "Nell", role: "purse", hat: "#7a3a4a", scarf: "#f3e2c4" },
    kit: { name: "Kit", role: "cabin hand", hat: "#4a5a2a", scarf: "#e8c56a" },
    bram: { name: "Bram", role: "rigger", hat: "#3a3a5a", scarf: "#d7eef2" },
    oat: { name: "Oat", role: "carpenter", hat: "#6b3a1f", scarf: "#ecd6b0" },
    wren: { name: "Wren", role: "helms", hat: "#0e4a57", scarf: "#f3e2c4" },
    sol: { name: "Sol", role: "navigator", hat: "#c49a3c", scarf: "#1a4a6b" },
    pike: { name: "Pike", role: "quartermaster", hat: "#4a2414", scarf: "#c49a3c" },
  };
  const CUES = {
    ok: [
      { f: 880, t: 0, d: 0.07, type: "square", g: 0.05 },
      { f: 1174, t: 0.07, d: 0.11, type: "square", g: 0.05 },
    ],
    tryAgain: [{ f: 160, t: 0, d: 0.14, type: "triangle", g: 0.07 }],
    reward: [
      { f: 523, t: 0, d: 0.12, type: "square", g: 0.05 },
      { f: 659, t: 0.12, d: 0.12, type: "square", g: 0.05 },
      { f: 784, t: 0.24, d: 0.22, type: "square", g: 0.06 },
    ],
  };
  const TECH_KINDS = {
    array: 1,
    tenframe: 1,
    bundle: 1,
    decimal: 1,
    longdiv: 1,
    longmul: 1,
    counton: 1,
    fraction: 1,
  };
  const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
  const XP_CHEST = 25;
  const HISTORY_MAX = 24;

  function pad2(n) {
    return (n < 10 ? "0" : "") + n;
  }
  function todayStamp() {
    const d = new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  /* Octopus is the lead guide; Beaver, Honeybee, and Nautilus are optional guests. */
  function buddy(pose, extra, character) {
    if (window.MathMascot && MathMascot.wrap) return MathMascot.wrap(pose, extra, character);
    return "";
  }
  function buddyRoster() {
    if (!window.HSBuddy || !window.MathMascot) return [];
    var M = MathMascot;
    var names = {
      octopus: "Octopus",
      beaver: "Beaver",
      honeybee: "Honeybee",
      nautilus: "Nautilus"
    };
    var guests = Object.keys(M.GUESTS || {}).map(function (id) {
      return {
        id: id,
        label: names[id] || id,
        defaultName: names[id] || id,
        sitSrc: M.poseSrc("sit", id)
      };
    });
    return HSBuddy.makeRoster(
      {
        id: M.LEAD,
        label: names[M.LEAD] || "Octopus",
        defaultName: names[M.LEAD] || "Octopus",
        sitSrc: M.poseSrc("sit", M.LEAD)
      },
      guests
    );
  }
  function journeyPick() {
    if (!window.HSBuddy || !window.MathMascot) {
      return { characterId: "octopus", name: "Octopus", isLead: true };
    }
    return HSBuddy.resolve(SUBJECT, buddyRoster(), MathMascot.LEAD);
  }
  /* Chosen journey buddy for greetings, map lead, and celebrations (not live play). */
  function journeyBuddy(pose, extra) {
    var pick = journeyPick();
    var character = pick.isLead ? undefined : pick.characterId;
    return buddy(pose, extra, character);
  }
  function companionBadge() {
    if (!window.HSBuddy || !window.MathMascot) return "";
    var pick = journeyPick();
    return HSBuddy.badgeHTML({
      src: MathMascot.poseSrc("sit", pick.characterId),
      name: pick.name,
      alt: pick.name,
      kicker: "Voyage buddy"
    });
  }
  var buddyRedraw = null;
  function openBuddyPicker() {
    if (!window.HSBuddy || !window.MathMascot) return;
    HSBuddy.openSheet({
      appId: SUBJECT,
      roster: buddyRoster(),
      leadId: MathMascot.LEAD,
      cssHref: new URL("../kit/buddy-picker.css", location.href).href,
      onSave: function () {
        if (typeof buddyRedraw === "function") buddyRedraw();
      }
    });
  }
  try { window.__HS_BUDDY_OPEN = openBuddyPicker; } catch (e) {}

  function guestForIsland(island) {
    if (window.MathMascot && MathMascot.guestForIsland) return MathMascot.guestForIsland(island);
    return null;
  }
  function guestForPerch(island, perchOrdinal) {
    if (window.MathMascot && MathMascot.guestForPerch) return MathMascot.guestForPerch(island, perchOrdinal);
    return null;
  }
  function poseForScreen(screen) {
    if (window.MathMascot && MathMascot.poseForScreen) return MathMascot.poseForScreen(screen);
    return "sit";
  }
  function poseForPerch(island, perchOrdinal) {
    if (window.MathMascot && MathMascot.poseForPerch) return MathMascot.poseForPerch(island, perchOrdinal);
    return "sit";
  }
  function emptyJourney() {
    return { xp: 0, streak: 0, lastDay: "", introSeen: false, placed: {} };
  }
  function clampXp(n) {
    n = Number(n);
    if (!isFinite(n) || n < 0) return 0;
    if (n > 100000) return 100000;
    return Math.floor(n);
  }
  function clampStreak(n) {
    n = Number(n);
    if (!isFinite(n) || n < 0) return 0;
    if (n > 3650) return 3650;
    return Math.floor(n);
  }
  function readJourney(prog) {
    const j = (prog && prog.journey) || {};
    const placed = {};
    if (j.placed && typeof j.placed === "object") {
      Object.keys(j.placed).forEach(function (k) {
        if (j.placed[k]) placed[k] = true;
      });
    }
    return {
      xp: clampXp(j.xp),
      streak: clampStreak(j.streak),
      lastDay: /^\d{4}-\d{2}-\d{2}$/.test(String(j.lastDay || "")) ? String(j.lastDay) : "",
      introSeen: !!j.introSeen,
      placed: placed,
    };
  }
  function bumpStreak(journey) {
    const today = todayStamp();
    if (!journey.lastDay) {
      journey.streak = 1;
    } else if (journey.lastDay === today) {
      return;
    } else {
      const prev = new Date(journey.lastDay + "T12:00:00");
      const cur = new Date(today + "T12:00:00");
      const diff = Math.round((cur - prev) / 86400000);
      journey.streak = diff === 1 ? (journey.streak || 0) + 1 : 1;
    }
    journey.lastDay = today;
  }
  function pushHistory(prog, entry) {
    prog.history = prog.history || [];
    prog.history.unshift(entry);
    if (prog.history.length > HISTORY_MAX) prog.history.length = HISTORY_MAX;
  }

  function hs() {
    return window.HS || {};
  }
  function inRunner() {
    return document.documentElement.dataset.runner === "1";
  }
  function url(path) {
    if (hs().url) return hs().url(path);
    const base = document.documentElement.dataset.appBase || "./";
    return new URL(path, base).href;
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }
  function cue(name) {
    if (hs().playCue && CUES[name]) hs().playCue(CUES[name]);
  }
  function speak(text, opts) {
    if (!text) return;
    if (hs().speak) hs().speak(text, opts || { rate: 0.9 });
    else if (window.Ship) Ship.speak(text);
  }
  function muted() {
    try {
      if (hs().muted) return hs().muted();
      return localStorage.getItem("hs.mute") === "1";
    } catch (e) {
      return false;
    }
  }
  function setMuted(on) {
    if (hs().setMuted) hs().setMuted(on);
    else {
      try {
        localStorage.setItem("hs.mute", on ? "1" : "0");
      } catch (e) {}
    }
  }
  function learnerId() {
    const parts = location.pathname.split("/").filter(Boolean);
    const idx = parts.indexOf("homeschool");
    if (idx >= 0) {
      const next = parts[idx + 1];
      if (next && ["apps", "kit", "decks"].indexOf(next) === -1) return next;
    }
    return "standalone";
  }
  function installPlayCue(HS) {
    let ctx = null;
    HS.playCue = function playCue(recipe) {
      if (HS.muted && HS.muted()) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC || !recipe || !recipe.length) return;
      if (!ctx) ctx = new AC();
      if (ctx.state === "suspended") ctx.resume();
      const t0 = ctx.currentTime;
      recipe.forEach(function (n) {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = n.type || "sine";
        o.frequency.setValueAtTime(n.f, t0 + (n.t || 0));
        g.gain.setValueAtTime(0.0001, t0 + (n.t || 0));
        g.gain.exponentialRampToValueAtTime(n.g || 0.08, t0 + (n.t || 0) + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + (n.t || 0) + (n.d || 0.18));
        o.connect(g);
        g.connect(ctx.destination);
        o.start(t0 + (n.t || 0));
        o.stop(t0 + (n.t || 0) + (n.d || 0.18) + 0.02);
      });
    };
  }
  function ensureStandalone() {
    if (inRunner()) return;
    const HS = (window.HS = window.HS || {});
    HS.appBase = HS.appBase || new URL("./", location.href).href;
    HS.subject = SUBJECT;
    document.documentElement.dataset.appBase = HS.appBase;
    if (!HS.getBand) {
      HS.getBand = function getBand() {
        const q = new URLSearchParams(location.search).get("band");
        if (q && BANDS.indexOf(q) !== -1) return q;
        try {
          const stored = localStorage.getItem("hs.band");
          if (stored && BANDS.indexOf(stored) !== -1) return stored;
        } catch (e) {}
        return null;
      };
    }
    if (!HS.setBand) {
      HS.setBand = function setBand(band) {
        if (BANDS.indexOf(band) === -1) return;
        try {
          localStorage.setItem("hs.band", band);
        } catch (e) {}
      };
    }
    if (!HS.muted) {
      HS.muted = function () {
        try {
          return localStorage.getItem("hs.mute") === "1";
        } catch (e) {
          return false;
        }
      };
    }
    if (!HS.setMuted) {
      HS.setMuted = function (on) {
        try {
          localStorage.setItem("hs.mute", on ? "1" : "0");
        } catch (e) {}
      };
    }
    if (!HS.speak) {
      HS.speak = function speakText(text, opts) {
        opts = opts || {};
        if (!text || (HS.muted && HS.muted())) return;
        const synth = window.speechSynthesis;
        if (!synth) return;
        synth.cancel();
        const u = new SpeechSynthesisUtterance(String(text));
        u.rate = opts.rate || 0.9;
        u.pitch = opts.pitch || 1;
        u.lang = opts.lang || "en-US";
        synth.speak(u);
      };
    }
    if (!HS.silence) {
      HS.silence = function () {
        try {
          if (window.speechSynthesis) window.speechSynthesis.cancel();
        } catch (e) {}
      };
    }
    if (!HS.playCue) installPlayCue(HS);
    if (!HS.readProgress) {
      HS.readProgress = function (subject) {
        try {
          const key = HS.progressKey ? HS.progressKey(subject) : "hs.progress.standalone." + subject;
          return JSON.parse(localStorage.getItem(key) || "{}");
        } catch (e) {
          return {};
        }
      };
    }
    if (!HS.writeProgress) {
      HS.writeProgress = function (subject, data) {
        data = data || {};
        data.updatedAt = new Date().toISOString();
        try {
          const key = HS.progressKey ? HS.progressKey(subject) : "hs.progress.standalone." + subject;
          localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {}
      };
    }
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("./sw.js", { scope: "./" })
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
  }
  function readBand() {
    const b = hs().getBand && hs().getBand();
    if (b && BANDS.indexOf(b) !== -1) return b;
    return null;
  }
  function writeBand(b) {
    if (BANDS.indexOf(b) === -1) return;
    if (hs().setBand) hs().setBand(b);
    else {
      try {
        localStorage.setItem("hs.band", b);
      } catch (e) {}
    }
    const next = new URL(location.href);
    next.searchParams.set("band", b);
    history.replaceState({}, "", next);
    document.documentElement.dataset.mathBand = b;
  }

  function coinSvg() {
    return window.VoyageArt ? VoyageArt.coin() : "";
  }
  function artIsland(slot, cls, opts) {
    return window.VoyageArt ? VoyageArt.island(slot, cls, opts) : "";
  }
  function coinsHtml(n, tap, selected, gone) {
    n = Math.max(0, Math.min(24, Number(n) || 0));
    if (!n) return "";
    let h = '<div class="voyage-coins' + (tap ? " is-tap" : "") + '">';
    for (let i = 0; i < n; i++) {
      if (tap) {
        h +=
          '<button type="button" class="voyage-coin-btn' +
          (selected && selected[i] ? (gone ? " is-gone" : " is-tapped") : "") +
          '" data-coin="' +
          i +
          '" aria-label="Coin ' +
          (i + 1) +
          '">' +
          coinSvg() +
          "</button>";
      } else {
        h += '<div class="voyage-coin-wrap">' + coinSvg() + "</div>";
      }
    }
    h += "</div>";
    return h;
  }
  function moneyHtml(item) {
    const kinds = [
      ["quarters", "quarter", "25¢"],
      ["dimes", "dime", "10¢"],
      ["nickels", "nickel", "5¢"],
      ["pennies", "penny", "1¢"],
    ];
    let h = '<div class="voyage-money-row">';
    let any = false;
    kinds.forEach(function (row) {
      const n = Number(item[row[0]]) || 0;
      for (let i = 0; i < n; i++) {
        any = true;
        h +=
          '<span class="voyage-money-coin is-' +
          row[1] +
          '">' +
          coinSvg() +
          "<small>" +
          row[2] +
          "</small></span>";
      }
    });
    h += "</div>";
    return any ? h : coinsHtml(item.count || 0, false);
  }
  function tenthsBar(filled) {
    let h = '<div class="voyage-tenths" aria-hidden="true">';
    for (let i = 0; i < 10; i++) h += "<i class='" + (i < filled ? "is-on" : "") + "'></i>";
    return h + "</div>";
  }
  function fracHtml(parts, filled, tap) {
    parts = Number(parts) || 2;
    filled = Number(filled) || 0;
    let bars = "";
    for (let k = 0; k < parts; k++) {
      const on = k < filled ? " is-filled" : "";
      if (tap) {
        bars += '<button type="button" class="' + on.trim() + '" data-part="' + k + '"></button>';
      } else {
        bars += '<span class="' + on.trim() + '"></span>';
      }
    }
    return '<div class="voyage-frac" style="grid-template-columns:repeat(' + parts + ',1fr)">' + bars + "</div>";
  }
  function answersMatch(entry, expect) {
    const e = String(entry == null ? "" : entry).trim();
    if (!e) return false;
    const x = String(expect == null ? "" : expect)
      .replace(/\$/g, "")
      .replace(/%/g, "")
      .trim();
    if (e === x) return true;
    const en = Number(e);
    const xn = Number(x);
    return x !== "" && !isNaN(en) && !isNaN(xn) && en === xn;
  }
  function padHtml(entry, expect) {
    const exp = String(expect == null ? "" : expect);
    const dot = exp.indexOf(".") !== -1 || exp.indexOf("$") !== -1;
    const keys = dot
      ? ["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0", "⌫", "OK"]
      : ["1", "2", "3", "4", "5", "6", "7", "8", "9", "⌫", "0", "OK"];
    return (
      '<div class="voyage-entry" id="math-entry">' +
      esc(entry || " ") +
      '</div><div class="voyage-pad" id="math-pad">' +
      keys
        .map(function (k) {
          return '<button type="button" data-key="' + esc(k) + '">' + esc(k) + "</button>";
        })
        .join("") +
      "</div>"
    );
  }

  function decimalSteps(addends) {
    function split(s) {
      const p = String(s);
      const i = p.indexOf(".");
      if (i === -1) return { w: p, f: "" };
      return { w: p.slice(0, i) || "0", f: p.slice(i + 1) };
    }
    const parts = (addends || []).map(split);
    if (!parts.length) return { steps: [], parts: [], maxF: 0, maxW: 0 };
    const maxF = Math.max.apply(
      null,
      parts.map(function (p) {
        return p.f.length;
      })
    );
    const maxW = Math.max.apply(
      null,
      parts.map(function (p) {
        return p.w.length;
      })
    );
    parts.forEach(function (p) {
      while (p.f.length < maxF) p.f += "0";
      while (p.w.length < maxW) p.w = "0" + p.w;
    });
    const steps = [];
    let carry = 0;
    const namesF = ["tenths", "hundredths", "thousandths"];
    for (let i = maxF - 1; i >= 0; i--) {
      let sum = carry;
      const cols = [];
      parts.forEach(function (p) {
        const d = Number(p.f[i] || 0);
        cols.push(d);
        sum += d;
      });
      const digit = sum % 10;
      const next = Math.floor(sum / 10);
      const place = namesF[i] || "tenths";
      steps.push({
        prompt: cols.join(" + ") + (carry ? " + carry " + carry : "") + " in the " + place + ". Write the digit.",
        expect: digit,
        carry: next,
        place: "f" + i,
      });
      carry = next;
    }
    for (let i = maxW - 1; i >= 0; i--) {
      let sum = carry;
      const cols = [];
      parts.forEach(function (p) {
        const d = Number(p.w[i] || 0);
        cols.push(d);
        sum += d;
      });
      const digit = sum % 10;
      const next = Math.floor(sum / 10);
      steps.push({
        prompt: cols.join(" + ") + (carry ? " + carry " + carry : "") + " left of the point. Write the digit.",
        expect: digit,
        carry: next,
        place: "w" + i,
      });
      carry = next;
    }
    if (carry) steps.push({ prompt: "Write the leftover carry.", expect: carry, place: "c" });
    return { steps: steps, parts: parts, maxF: maxF, maxW: maxW };
  }
  function longDivSteps(dividend, divisor) {
    const digits = String(dividend).split("").map(Number);
    const steps = [];
    let remainder = 0;
    let quotient = "";
    let started = false;
    for (let i = 0; i < digits.length; i++) {
      const current = remainder * 10 + digits[i];
      if (!started && current < divisor && i < digits.length - 1) {
        remainder = current;
        continue;
      }
      started = true;
      const q = Math.floor(current / divisor);
      quotient += String(q);
      steps.push({
        type: "divide",
        prompt: "Divide: how many " + divisor + "s in " + current + "?",
        expect: q,
      });
      const prod = q * divisor;
      steps.push({ type: "multiply", prompt: "Multiply: " + q + " × " + divisor + " =", expect: prod });
      const sub = current - prod;
      steps.push({ type: "subtract", prompt: "Subtract: " + current + " − " + prod + " =", expect: sub });
      remainder = sub;
      if (i < digits.length - 1) {
        steps.push({
          type: "bring",
          prompt: "Bring down " + digits[i + 1] + ". The new number is",
          expect: remainder * 10 + digits[i + 1],
        });
      }
    }
    steps.push({ type: "quot", prompt: "The quotient is", expect: Number(quotient) });
    return steps;
  }
  function longMulSteps(a, b) {
    const steps = [];
    const bs = String(b);
    if (bs.length === 1) {
      const as = String(a);
      let carry = 0;
      for (let i = as.length - 1; i >= 0; i--) {
        const d = Number(as[i]);
        const prod = d * b + carry;
        const next = Math.floor(prod / 10);
        steps.push({
          type: "mul",
          prompt: d + " × " + b + (carry ? ", plus carry " + carry : "") + " =",
          expect: prod,
          carry: next,
        });
        carry = next;
      }
      steps.push({ type: "prod", prompt: "The product is", expect: a * b });
      return steps;
    }
    const ones = b % 10;
    const tens = Math.floor(b / 10) % 10;
    const row1 = a * ones;
    const row2 = a * tens;
    steps.push({ type: "row", prompt: "Ones row: " + a + " × " + ones + " =", expect: row1 });
    steps.push({
      type: "row",
      prompt: "Tens row: " + a + " × " + tens + " (then shift one place). Unshifted value?",
      expect: row2,
    });
    steps.push({ type: "add", prompt: "Add " + row1 + " + " + row2 * 10 + " =", expect: a * b });
    return steps;
  }
  function longMulBoard(a, b, step) {
    const ones = b % 10;
    const tens = Math.floor(b / 10) % 10;
    const row1 = a * ones;
    const row2 = a * tens;
    if (String(b).length === 1) {
      const shown = step >= 2 ? String(a * b) : step >= 1 ? " ?" : "";
      return (
        "   " +
        a +
        "\n ×  " +
        b +
        "\n ----\n  " +
        (shown || "  ")
      );
    }
    let body = "    " + a + "\n  ×  " + b + "\n  ----\n";
    if (step >= 1) body += "    " + row1 + "\n";
    else body += "     ?\n";
    if (step >= 2) body += "   " + row2 + "0\n";
    else body += "     ?\n";
    body += "  ----\n";
    if (step >= 3) body += "    " + a * b;
    else body += "     ?";
    return body;
  }
  function longDivBoard(dividend, divisor, stepI, steps) {
    let qmarks = "";
    let divides = 0;
    for (let i = 0; i < Math.min(stepI, steps.length); i++) {
      if (steps[i].type === "divide") {
        qmarks += String(steps[i].expect);
        divides += 1;
      }
    }
    const top = (qmarks || "?").padStart(String(dividend).length, " ");
    let board = "   " + top + "\n  " + divisor + " ) " + dividend;
    return board;
  }
  function decimalBoard(meta, done) {
    const parts = meta.parts;
    const maxF = meta.maxF;
    const maxW = meta.maxW;
    const cols = maxW + 1 + maxF;
    let html = '<div class="voyage-dec" style="--dcols:' + (cols + 1) + '">';
    function cells(label, p, hot) {
      html += "<span>" + esc(label) + "</span>";
      for (let i = 0; i < maxW; i++) html += "<span" + (hot === "w" + i ? ' class="is-hot"' : "") + ">" + p.w[i] + "</span>";
      html += '<span class="pt">.</span>';
      for (let i = 0; i < maxF; i++) html += "<span" + (hot === "f" + i ? ' class="is-hot"' : "") + ">" + p.f[i] + "</span>";
    }
    parts.forEach(function (p, idx) {
      cells(idx ? "+" : " ", p, done && done.place);
    });
    html += '<span class="sum-line"></span>';
    for (let i = 0; i < cols; i++) html += '<span class="sum-line"></span>';
    html += "</div>";
    return html;
  }
  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i];
      a[i] = a[j];
      a[j] = t;
    }
    return a;
  }
  function expandItems(pool) {
    const extra = [];
    pool.forEach(function (it) {
      if (it.kind === "skip" && it.seq && it.seq.length >= 2) {
        const step = Number(it.seq[1]) - Number(it.seq[0]);
        const last = Number(it.answer);
        extra.push({
          id: it.id + "-x",
          island: it.island,
          kind: "skip",
          seq: it.seq.concat([last]),
          prompt: it.seq.concat([last]).join(", ") + ". Next?",
          answer: String(last + step),
          choices: window.VoyageFacts
            ? VoyageFacts.choices(last + step, [last + step - 1, last + 2 * step], it.id + "-x")
            : [String(last + step), String(last + step - 1), String(last + 2 * step)],
          audioText: "What comes next?",
          teach: "The jump is " + step + ". " + last + " plus " + step + " is " + (last + step) + ".",
        });
      }
      if (it.kind === "array" && it.rows && it.cols && it.rows !== it.cols) {
        extra.push({
          id: it.id + "-t",
          island: it.island,
          kind: "array",
          rows: it.cols,
          cols: it.rows,
          prompt: it.cols + " rows of " + it.rows + " coins. How many?",
          answer: String(it.rows * it.cols),
          choices: it.choices,
          audioText: it.cols + " rows of " + it.rows + ".",
          teach: it.cols + " rows of " + it.rows + " is the same product: " + it.rows * it.cols + ".",
        });
      }
    });
    return pool.concat(extra);
  }
  function teachOf(item, island) {
    if (item.teach) return item.teach;
    if (item.kind === "tenframe") {
      const fill = Number(item.fill || item.count || 0);
      return "A ten-frame holds 10. " + fill + " coins leave " + (10 - fill) + " empty.";
    }
    if (item.kind === "fraction") {
      return (
        (item.filled || 0) +
        " of " +
        (item.parts || 2) +
        " equal parts is " +
        item.answer +
        (String(item.answer) === "0.5" || String(item.prompt).indexOf("1/2") !== -1
          ? ". 1/2 is 5 tenths, written 0.5."
          : ".")
      );
    }
    if (item.kind === "array" && item.rows && item.cols) {
      return item.rows + " rows of " + item.cols + " is " + item.rows * item.cols + ".";
    }
    if (item.kind === "decimal") {
      return "Line the decimal points. Tenths under tenths. The sum is " + item.answer + ".";
    }
    if (item.kind === "longdiv") {
      return "Divide, multiply, subtract, bring down. The quotient is " + item.answer + ".";
    }
    if (item.kind === "longmul") {
      return "Ones first, then tens (shifted if needed), then add. The product is " + item.answer + ".";
    }
    if (item.kind === "bundle") {
      return "Ten ones make a crate. The number is " + item.answer + ".";
    }
    if (item.kind === "counton") {
      return "Hold " + (item.hold || item.left) + ". Count on. The sum is " + item.answer + ".";
    }
    return "The heading is " + item.answer + "." + (island && island.technique ? " " + island.technique.title + "." : "");
  }

  async function boot() {
    ensureStandalone();
    const host = document.querySelector(".voyage") || document.getElementById("math-root");
    if (!host) return;

    let band = readBand();
    if (!band) {
      renderPicker(host);
      return;
    }
    if (band === "baby") {
      document.documentElement.dataset.mathBand = band;
      host.innerHTML =
        '<div class="voyage-cabin voyage-note"><h1>Treasure Voyage</h1>' +
        "<p>Care time is not a lesson track. A home that leaves math off does not keep this chart on the device. Count coins together, with a grown-up, when you want. There is no voyage to sail here.</p>" +
        '<button type="button" id="math-reband">Choose another band</button></div>';
      const re = document.getElementById("math-reband");
      if (re) {
        re.onclick = function () {
          try {
            localStorage.removeItem("hs.band");
          } catch (e) {}
          const next = new URL(location.href);
          next.searchParams.delete("band");
          location.href = next.href;
        };
      }
      return;
    }
    writeBand(band);
    document.documentElement.dataset.mathBand = band;

    const load = (window.HS && HS.loading) || null;
    const loadToken = load
      ? load.begin({ id: "math-boot", label: "Loading lessons…", timeoutMs: 20000 })
      : null;
    let data;
    try {
      const packed = await Promise.all([
        fetch(url("data/" + band + ".json")).then(function (r) {
          if (!r.ok) throw new Error("no data");
          return r.json();
        }),
      ]);
      data = packed[0];
    } catch (err) {
      if (load && loadToken) load.end(loadToken);
      throw err;
    }
    if (load && loadToken) load.end(loadToken);

    const lid = learnerId();
    const store = (hs().readProgress && hs().readProgress(SUBJECT)) || {};
    store.by = store.by || {};
    if (!store.by[lid]) {
      store.by[lid] = {
        chests: store.chests && !store.by.standalone ? store.chests : {},
        crew: Array.isArray(store.crew) && !store.by.standalone ? store.crew.slice() : [],
        tablesMul: store.tablesMul && !store.by.standalone ? store.tablesMul : {},
        tablesDiv: store.tablesDiv && !store.by.standalone ? store.tablesDiv : {},
        lastItem: store.lastItem,
        journey: emptyJourney(),
        history: [],
      };
    }
    const progress = store.by[lid];
    progress.chests = progress.chests || {};
    progress.crew = progress.crew || [];
    progress.tablesMul = progress.tablesMul || {};
    progress.tablesDiv = progress.tablesDiv || {};
    progress.journey = readJourney(progress);
    progress.history = Array.isArray(progress.history) ? progress.history : [];
    progress.band = band;
    let visitDoubloons = 0;
    let difficulty = "steady";
    try {
      difficulty = sessionStorage.getItem("hs.math.diff") || "steady";
    } catch (e) {}
    if (["easier", "steady", "harder"].indexOf(difficulty) === -1) difficulty = "steady";

    function saveProgress() {
      store.by = store.by || {};
      store.by[lid] = progress;
      store.updatedAt = new Date().toISOString();
      store.band = band;
      if (hs().writeProgress) hs().writeProgress(SUBJECT, store);
    }
    saveProgress();

    const art = function (slot, cls, opts) {
      return artIsland(slot, cls, opts);
    };

    let screen = progress.journey.introSeen ? "map" : "onboard";
    let menuOpen = false;
    let extrasOpen = false;
    let justStowed = null;
    let island = null;
    let items = [];
    let i = 0;
    let tableN = null;
    let tapped = {};
    let rocks = 0;
    let peeked = false;
    let advancing = false;
    let workItemId = null;
    let work = {};
    let missTeach = "";
    let gateIsland = null;
    let unitJustDone = false;
    let onboardStep = 0;

    function chestKey(id) {
      return band + ":" + id;
    }
    function islandUnlocked(idx) {
      if (idx <= 0) return true;
      const prev = data.islands[idx - 1];
      if (!prev) return true;
      if (progress.chests[chestKey(prev.id)]) return true;
      if (progress.journey.placed[chestKey(data.islands[idx].id)]) return true;
      /* Placing the previous island via test-out also opens this one. */
      if (progress.journey.placed[chestKey(prev.id)]) return true;
      return false;
    }
    function pathProgress() {
      const total = data.islands.length || 0;
      let done = 0;
      data.islands.forEach(function (isl) {
        if (progress.chests[chestKey(isl.id)]) done += 1;
      });
      const pct = total ? Math.round((done / total) * 100) : 0;
      return { done: done, total: total, pct: pct, endowed: done === 0 && total > 0 };
    }
    function landmarkSvg(kind) {
      if (kind === "flag") {
        return window.VoyageArt && VoyageArt.flag
          ? VoyageArt.flag("map-landmark is-flag")
          : '<img class="map-landmark is-flag voyage-flag-img" src="images/flag.png" width="40" height="48" alt="" decoding="async" draggable="false" aria-hidden="true">';
      }
      if (kind === "lighthouse") {
        return '<svg class="map-landmark is-light" viewBox="0 0 40 52" aria-hidden="true"><path d="M14 48 h12 l-2-28 h-8 z" fill="#f4ead4" stroke="#5c3317" stroke-width="1.5"/><path d="M16 20 h8 l1-8 h-10 z" fill="#c9a227"/><circle cx="20" cy="10" r="3" fill="#e8f4f2"/></svg>';
      }
      if (kind === "chest") {
        return '<svg class="map-landmark is-chest" viewBox="0 0 44 36" aria-hidden="true"><rect x="4" y="12" width="36" height="20" rx="3" fill="#5c3317"/><rect x="4" y="8" width="36" height="10" rx="3" fill="#c9a227"/><circle cx="22" cy="22" r="3" fill="#f4ead4"/></svg>';
      }
      return '<svg class="map-landmark is-sign" viewBox="0 0 48 40" aria-hidden="true"><rect x="20" y="18" width="4" height="20" fill="#5c3317"/><rect x="6" y="6" width="36" height="16" rx="3" fill="#1a6a78"/><text x="24" y="17" text-anchor="middle" font-size="9" fill="#f4ead4" font-family="system-ui">Sail</text></svg>';
    }

    function nodeCheckMark() {
      return (
        '<img class="node-check" src="' + url("assets/ui/ui-check-badge.png") +
        '" width="28" height="28" alt="" decoding="async">'
      );
    }

    function nodeLockMark() {
      return (
        '<img class="node-lock" src="' + url("assets/ui/ui-lock.png") +
        '" width="16" height="16" alt="" decoding="async">'
      );
    }

    function islandNodeBadge(isl, unlocked, stowed) {
      return (
        '<span class="node-badge' +
        (!unlocked ? " is-locked" : "") +
        (stowed ? " is-stowed" : "") +
        '">' +
        art(isl.slot, "voyage-island-pic", { id: isl.id, crew: isl.crew }) +
        (stowed ? nodeCheckMark() : "") +
        (!unlocked ? nodeLockMark() : "") +
        "</span>"
      );
    }
    function trailSvg(count) {
      const n = Math.max(1, Number(count) || 1);
      const h = 40 + n * 112;
      const pts = [];
      let i;
      let side;
      let x;
      let y;
      let d;
      let prev;
      let cur;
      let cy;
      for (i = 0; i < n; i++) {
        side = i % 4;
        x = side === 0 ? 70 : side === 2 ? 230 : 150;
        y = 52 + i * 112;
        pts.push([x, y]);
      }
      d = "M " + pts[0][0] + " " + pts[0][1];
      for (i = 1; i < pts.length; i++) {
        prev = pts[i - 1];
        cur = pts[i];
        cy = (prev[1] + cur[1]) / 2;
        d += " C " + prev[0] + " " + cy + ", " + cur[0] + " " + cy + ", " + cur[0] + " " + cur[1];
      }
      return (
        '<svg class="voyage-trail" viewBox="0 0 300 ' +
        h +
        '" preserveAspectRatio="none" aria-hidden="true">' +
        '<path class="trail-shadow" d="' +
        d +
        '"/>' +
        '<path class="trail-path" d="' +
        d +
        '"/>' +
        "</svg>"
      );
    }
    function islandItems(isl) {
      return (data.items || []).filter(function (it) {
        return it.island === isl.id;
      });
    }
    function preludeItems(isl) {
      const all = islandItems(isl);
      if (!isl.drill) return all;
      return all.filter(function (it) {
        return TECH_KINDS[it.kind];
      });
    }
    function nowIslandId() {
      for (let n = 0; n < data.islands.length; n++) {
        if (!progress.chests[chestKey(data.islands[n].id)]) return data.islands[n].id;
      }
      return null;
    }
    function resetItemState() {
      tapped = {};
      rocks = 0;
      peeked = false;
      advancing = false;
      workItemId = null;
      work = {};
      missTeach = "";
    }
    function ensureWork(item) {
      if (workItemId === item.id) return;
      workItemId = item.id;
      tapped = {};
      rocks = 0;
      peeked = false;
      missTeach = "";
      work = {
        tens: Number(item.tens) || 0,
        ones: Number(item.ones) || 0,
        selected: {},
        step: 0,
        entry: "",
        steps: [],
        meta: null,
        partsOn: {},
        added: 0,
        extra: 0,
        gone: 0,
        brought: 0,
        given: 0,
        zeroed: false,
        cols: [],
        sidesOn: {},
      };
      if (item.kind === "longdiv") work.steps = longDivSteps(item.dividend, item.divisor);
      if (item.kind === "longmul") work.steps = longMulSteps(item.a, item.b);
      if (item.kind === "decimal") {
        work.meta = decimalSteps(item.addends || []);
        work.steps = work.meta.steps;
      }
      if (item.kind === "stepskey") work.steps = item.steps || [];
      if (item.kind === "product" || item.kind === "skip" || item.kind === "place" || item.kind === "money" || item.kind === "clock") {
        work.steps = [{ prompt: item.kind === "skip" ? "Type the next number." : "Type it. The last digit stows the crate.", expect: item.answer }];
      }
      if (item.kind === "deal") {
        const d = Number(item.divisor) || 0;
        work.cols = [];
        for (let c = 0; c < d; c++) work.cols.push(0);
      }
      if (item.kind === "fraction" || item.kind === "wholes") work.partsOn = {};
    }
    function marks(map) {
      return Object.keys(map || {}).filter(function (k) {
        return map[k];
      }).length;
    }
    function workReady(item) {
      return gestureDone(item);
    }
    function gestureDone(item) {
      const kind = item.kind || "choice";
      if (kind === "tenframe" && item.ask === "empty") {
        const empties = 10 - Number(item.fill || 0);
        return empties > 0 && marks(tapped) === empties;
      }
      if (kind === "tenframe" || kind === "tenths") {
        return marks(tapped) === Number(item.fill || item.count || 0) && Number(item.fill || item.count || 0) > 0;
      }
      if (kind === "array") {
        const need = (Number(item.rows) || 0) * (Number(item.cols) || 0);
        return need > 0 && marks(tapped) === need;
      }
      if (kind === "arraypair") {
        const n = (Number(item.rows) || 0) * (Number(item.cols) || 0);
        let left = 0;
        let right = 0;
        Object.keys(tapped).forEach(function (k) {
          if (!tapped[k]) return;
          if (k.charAt(0) === "L") left += 1;
          if (k.charAt(0) === "R") right += 1;
        });
        return n > 0 && left === n && right === n;
      }
      if (kind === "bundle") return work.ones < 10 && work.tens * 10 + work.ones === Number(item.answer);
      if (kind === "counton") return marks(tapped) === Number(item.add || item.right || 0) && Number(item.add || item.right || 0) > 0;
      if (kind === "fraction" || kind === "wholes") return marks(work.partsOn) === Number(item.filled || 0) && Number(item.filled || 0) > 0;
      if (kind === "selectn") return marks(tapped) === Number(item.need || 0) && Number(item.need || 0) > 0;
      if (kind === "tap") return marks(tapped) >= (Number(item.count) || 1);
      if (kind === "takeaway") return marks(tapped) === Number(item.take || 0) && Number(item.take || 0) > 0;
      if (kind === "maketen") return (work.added || 0) === Number(item.add || 0) && Number(item.add || 0) > 0;
      if (kind === "moreone") return !!work.extra;
      if (kind === "lessone") return !!work.gone;
      if (kind === "peek") return peeked;
      if (kind === "rock") return rocks >= (Number(item.count) || 3);
      if (kind === "deal") {
        if (Number(item.dividend) === 0) return !!work.zeroed;
        const div = Number(item.divisor) || 1;
        const cols = work.cols || [];
        if (cols.length !== div) return false;
        const sum = cols.reduce(function (s, n) {
          return s + n;
        }, 0);
        if (sum !== Number(item.dividend)) return false;
        const each = Number(item.answer);
        return cols.every(function (n) {
          return n === each;
        });
      }
      if (kind === "regroup") {
        const add = Number(item.add) || 0;
        const take = Number(item.take) || 0;
        return (
          work.ones < 10 &&
          (work.brought || 0) === add &&
          (work.given || 0) === take &&
          work.tens * 10 + work.ones === Number(item.answer)
        );
      }
      if (kind === "perimeter") return (item.sides || []).length > 0 && marks(work.sidesOn) === item.sides.length;
      if (
        kind === "decimal" ||
        kind === "longdiv" ||
        kind === "longmul" ||
        kind === "product" ||
        kind === "stepskey" ||
        kind === "skip" ||
        kind === "place" ||
        kind === "money" ||
        kind === "clock"
      ) {
        return (work.steps || []).length > 0 && work.step >= work.steps.length;
      }
      return false;
    }
    function gatherItems() {
      if (island.drill && tableN != null) {
        let facts =
          island.drill.kind === "div" ? VoyageFacts.divTable(tableN) : VoyageFacts.mulTable(tableN);
        if (difficulty === "easier") return facts.slice(0, 7);
        if (difficulty === "harder") facts = expandItems(facts);
        return shuffle(facts);
      }
      let pool = preludeItems(island);
      if (difficulty === "easier") return pool.slice(0, Math.min(4, pool.length));
      if (difficulty === "harder") pool = expandItems(pool);
      return shuffle(pool);
    }

    function toolButtons(muteOn) {
      return (
        '<button type="button" class="voyage-mute" id="math-mute" aria-pressed="' +
        (muteOn ? "true" : "false") +
        '">' +
        (muteOn ? "Sound off" : "Sound on") +
        "</button>" +
        '<button type="button" class="voyage-band-btn" id="math-reband">' +
        esc(BAND_LABEL[band] || band) +
        "</button>" +
        (window.HSBuddy
          ? HSBuddy.menuButtonHTML("math-buddy-pick", "Pick your character")
          : "")
      );
    }
    function chrome(inner) {
      if (inRunner()) return inner;
      const muteOn = muted();
      const open = menuOpen ? " is-open" : "";
      const tools =
        '<div class="voyage-tools' +
        open +
        '">' +
        '<button type="button" class="voyage-menu-btn" id="math-menu" aria-expanded="' +
        (menuOpen ? "true" : "false") +
        '" aria-controls="math-menu-drawer" aria-label="' +
        (menuOpen ? "Close menu" : "Open menu") +
        '">' +
        '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>' +
        "</button>" +
        '<div class="voyage-menu-backdrop" id="math-menu-backdrop"' +
        (menuOpen ? "" : ' aria-hidden="true"') +
        "></div>" +
        '<div id="math-menu-drawer" class="voyage-menu-drawer' +
        open +
        '" role="navigation" aria-label="Voyage tools">' +
        '<div class="voyage-menu-head"><p>Chart tools</p>' +
        '<button type="button" id="math-menu-close">Close</button></div>' +
        '<div data-hs-pwa-slot class="hs-pwa-slot"></div>' +
        '<button type="button" class="voyage-history-menu" id="math-history-menu">Past results</button>' +
        toolButtons(muteOn) +
        "</div></div>";
      return tools + inner;
    }
    function setMenuOpen(on) {
      menuOpen = !!on;
      const drawer = document.getElementById("math-menu-drawer");
      const back = document.getElementById("math-menu-backdrop");
      const btn = document.getElementById("math-menu");
      const close = document.getElementById("math-menu-close");
      const tools = document.querySelector(".voyage-tools");
      if (drawer) drawer.classList.toggle("is-open", menuOpen);
      if (back) {
        back.classList.toggle("is-open", menuOpen);
        if (menuOpen) back.removeAttribute("aria-hidden");
        else back.setAttribute("aria-hidden", "true");
      }
      if (tools) tools.classList.toggle("is-open", menuOpen);
      if (btn) {
        btn.setAttribute("aria-expanded", menuOpen ? "true" : "false");
        btn.setAttribute("aria-label", menuOpen ? "Close menu" : "Open menu");
        btn.classList.toggle("is-open", menuOpen);
      }
      if (menuOpen && close) close.focus();
      else if (!menuOpen && btn) btn.focus();
    }
    function bindTools() {
      const mute = document.getElementById("math-mute");
      if (mute) {
        mute.onclick = function () {
          setMuted(!muted());
          if (muted() && window.Ship) Ship.hush();
          if (muted() && hs().silence) hs().silence();
          render();
        };
      }
      const re = document.getElementById("math-reband");
      if (re) {
        re.onclick = function () {
          try {
            localStorage.removeItem("hs.band");
          } catch (e) {}
          const next = new URL(location.href);
          next.searchParams.delete("band");
          location.href = next.href;
        };
      }
      const menu = document.getElementById("math-menu");
      if (menu) {
        menu.onclick = function () {
          setMenuOpen(!menuOpen);
        };
      }
      const close = document.getElementById("math-menu-close");
      if (close) {
        close.onclick = function () {
          setMenuOpen(false);
        };
      }
      const back = document.getElementById("math-menu-backdrop");
      if (back) {
        back.onclick = function () {
          setMenuOpen(false);
        };
      }
      document.onkeydown = function (e) {
        if (e.key === "Escape" && menuOpen) {
          e.preventDefault();
          setMenuOpen(false);
        }
      };
      const extras = document.getElementById("math-extras");
      if (extras) {
        extras.onclick = function () {
          extrasOpen = !extrasOpen;
          extras.setAttribute("aria-expanded", extrasOpen ? "true" : "false");
          const panel = document.getElementById("math-extras-panel");
          if (panel) panel.classList.toggle("is-open", extrasOpen);
        };
      }
      const histMenu = document.getElementById("math-history-menu");
      if (histMenu) {
        histMenu.onclick = function () {
          setMenuOpen(false);
          screen = "history";
          render();
        };
      }
      const buddyPick = document.getElementById("math-buddy-pick");
      if (buddyPick) {
        buddyPick.onclick = function () {
          setMenuOpen(false);
          openBuddyPicker();
        };
      }
    }

    function renderOnboard() {
      const step = onboardStep;
      const pick = journeyPick();
      const greetCta =
        window.HSBuddy && step <= 0
          ? HSBuddy.greetingCTAHTML("math-buddy-greet")
          : "";
      let body = "";
      if (step <= 0) {
        body =
          journeyBuddy(poseForScreen("onboard0"), "mascot-hero") +
          '<p class="onboard-kicker">Ahoy</p>' +
          "<p class=\"lede\">" +
          esc(pick.name) +
          " charts the islands with you. Stow chests. Build the streak.</p>" +
          greetCta +
          '<button type="button" class="btn-primary" id="onboard-next">Continue</button>';
      } else if (step === 1) {
        body =
          journeyBuddy(poseForScreen("onboard1"), "mascot-hero") +
          '<p class="onboard-kicker">Course</p>' +
          "<p class=\"lede\">" +
          esc(BAND_LABEL[band]) +
          " · " +
          esc(data.title) +
          "</p>" +
          '<button type="button" class="btn-primary" id="onboard-next">See the chart</button>';
      } else {
        body =
          journeyBuddy(poseForScreen("onboard2"), "mascot-hero") +
          '<p class="onboard-kicker">Ready</p>' +
          "<p class=\"lede\">Follow the winding trail. Silver chests open the next island.</p>" +
          '<button type="button" class="btn-primary" id="onboard-next">Cast off</button>';
      }
      host.innerHTML = chrome(
        '<div class="voyage-onboard">' +
          '<button type="button" class="onboard-skip" id="onboard-skip">Skip</button>' +
          body +
          "</div>"
      );
      bindTools();
      function finishIntro() {
        progress.journey.introSeen = true;
        saveProgress();
        screen = "map";
        render();
      }
      const skip = document.getElementById("onboard-skip");
      if (skip) skip.onclick = finishIntro;
      const next = document.getElementById("onboard-next");
      if (next) {
        next.onclick = function () {
          if (step >= 2) finishIntro();
          else {
            onboardStep = step + 1;
            render();
          }
        };
      }
      const greetBuddy = document.getElementById("math-buddy-greet");
      if (greetBuddy) {
        greetBuddy.onclick = function () {
          openBuddyPicker();
        };
      }
      speak(
        step <= 0
          ? "Ahoy. " + pick.name + " is ready."
          : "Ready when you are."
      );
    }

    function renderMap() {
      const path = pathProgress();
      const sailing = nowIslandId();
      const journey = progress.journey;
      const meterLabel = path.endowed
        ? "Chart open · " + path.done + " of " + path.total + " chests"
        : path.done + " of " + path.total + " chests · " + path.pct + "%";
      const hail = justStowed
        ? (function () {
            const hailed = data.islands.find(function (x) {
              return x.id === justStowed;
            });
            const member = hailed && CREW[hailed.crew];
            return member
              ? '<p class="voyage-hail" role="status">' + esc(member.name) + " is aboard. The chest is on the chart.</p>"
              : "";
          })()
        : "";
      const landmarks = ["flag", "lighthouse", "sign", "chest"];
      let nodes = "";
      let perchOrdinal = 0;
      data.islands.forEach(function (isl, idx) {
        const stowed = !!progress.chests[chestKey(isl.id)];
        const unlocked = islandUnlocked(idx);
        const now = sailing === isl.id && unlocked;
        const side = ["is-left", "is-mid", "is-right", "is-mid"][idx % 4];
        const state = !unlocked ? "locked" : stowed ? "completed" : now ? "active" : "open";
        const perch = idx > 0 && idx % 3 === 0;
        let perchHtml = "";
        if (perch) {
          const guest = guestForPerch(isl, perchOrdinal);
          /* Guests only ship sit/cheer/celebrate; lead perches cycle topical poses. */
          const perchPose = guest ? "sit" : poseForPerch(isl, perchOrdinal);
          perchHtml =
            '<div class="trail-perch" aria-hidden="true">' +
            buddy(perchPose, "mascot-perch", guest || undefined) +
            "</div>";
          perchOrdinal += 1;
        }
        nodes +=
          '<li class="journey-node ' +
          side +
          " is-" +
          state +
          '" data-state="' +
          state +
          '">' +
          perchHtml +
          '<span class="map-landmark-slot" aria-hidden="true">' +
          landmarkSvg(landmarks[idx % landmarks.length]) +
          "</span>" +
          '<button type="button" class="voyage-island-btn node-btn' +
          (stowed ? " is-stowed" : "") +
          (now ? " is-now" : "") +
          (!unlocked ? " is-locked" : "") +
          '" data-island="' +
          esc(isl.id) +
          '" data-idx="' +
          idx +
          '"' +
          (unlocked ? "" : ' aria-label="Locked. Stow the island before this, or test out."') +
          ">" +
          (now ? '<span class="start-pill">START</span>' : "") +
          islandNodeBadge(isl, unlocked, stowed) +
          '<span class="node-title">' +
          esc(isl.label) +
          "</span>" +
          '<span class="voyage-island-meta sr-only">' +
          esc(isl.label) +
          (stowed ? " · chest stowed" : "") +
          (now ? " · now sailing" : "") +
          (!unlocked ? " · locked" : "") +
          "</span></button>";
        if (!unlocked && idx >= 1) {
          nodes +=
            '<button type="button" class="testout-btn" data-testout="' +
            esc(isl.id) +
            '" data-idx="' +
            idx +
            '">Test out</button>';
        }
        nodes += "</li>";
      });
      host.innerHTML = chrome(
        '<div class="voyage-map-home">' +
          '<div class="map-hud" role="group" aria-label="Voyage progress">' +
          '<span class="streak-flame" id="streak-flame" aria-label="Day streak ' +
          esc(journey.streak || 0) +
          '">🔥 ' +
          esc(journey.streak || 0) +
          "</span>" +
          '<span class="xp-chip" id="xp-chip">XP ' +
          esc(journey.xp || 0) +
          "</span>" +
          '<div class="path-meter top-meter" id="path-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' +
          esc(path.total) +
          '" aria-valuenow="' +
          esc(path.done) +
          '" aria-label="Island progress">' +
          '<span class="path-meter-fill" style="--fill-scale:' +
          esc((path.pct || 0) / 100) +
          '"></span>' +
          '<span class="path-meter-label">' +
          esc(meterLabel) +
          "</span></div>" +
          '<button type="button" class="history-link hud-trophy" id="math-history" aria-label="Past results">🏆</button>' +
          "</div>" +
          '<div class="journey-lead">' +
          '<div class="journey-mascot">' +
          journeyBuddy(journey.introSeen ? poseForScreen("map") : poseForScreen("mapIntro")) +
          "</div>" +
          companionBadge() +
          '<button type="button" class="voyage-hear" id="math-hear-map">Hear the chart</button>' +
          "</div>" +
          hail +
          '<div class="voyage-extras-compact">' +
          '<button type="button" class="voyage-extras-toggle" id="math-extras" aria-expanded="' +
          (extrasOpen ? "true" : "false") +
          '" aria-controls="math-extras-panel">Crew and watch</button>' +
          '<div id="math-extras-panel" class="voyage-extras-panel' +
          (extrasOpen ? " is-open" : "") +
          '">' +
          '<div class="voyage-crew-row" aria-label="Crew">' +
          data.islands
            .map(function (isl) {
              const member = CREW[isl.crew];
              if (!member) return "";
              const here = progress.crew.indexOf(isl.crew) !== -1;
              return (
                '<div class="voyage-crew' +
                (here ? " is-aboard" : "") +
                '">' +
                art("crew-" + isl.crew, "voyage-porthole") +
                "<span>" +
                (here ? esc(member.name) : "—") +
                "</span><small>" +
                esc(member.role) +
                "</small></div>"
              );
            })
            .join("") +
          "</div>" +
          '<div class="voyage-diff" role="group" aria-label="Difficulty">' +
          ["easier", "steady", "harder"]
            .map(function (d) {
              return (
                '<button type="button" data-diff="' +
                d +
                '" class="' +
                (difficulty === d ? "is-on" : "") +
                '">' +
                (d === "easier" ? "Easier" : d === "harder" ? "Harder" : "Steady") +
                "</button>"
              );
            })
            .join("") +
          "</div>" +
          '<p class="voyage-doubloons">This visit: ' +
          visitDoubloons +
          " doubloons</p></div></div>" +
          '<section class="journey-unit">' +
          '<header class="unit-banner unit-tone-' +
          (BANDS.indexOf(band) % 4) +
          '">' +
          (window.VoyageArt ? VoyageArt.compass("voyage-compass") : "") +
          "<strong>" +
          esc(BAND_LABEL[band]) +
          " · " +
          esc(data.title) +
          "</strong>" +
          '<span class="unit-tally">' +
          path.done +
          "/" +
          path.total +
          "</span></header>" +
          '<div class="voyage-path-wrap">' +
          trailSvg(data.islands.length) +
          '<ol class="voyage-chart unit-nodes" id="voyage-chart">' +
          nodes +
          "</ol></div></section></div>"
      );
      bindTools();
      document.getElementById("math-hear-map").onclick = function () {
        if (window.Ship) Ship.wind();
        speak(data.intro.audioText);
      };
      document.getElementById("math-history").onclick = function () {
        screen = "history";
        render();
      };
      host.querySelectorAll("[data-diff]").forEach(function (btn) {
        btn.onclick = function () {
          difficulty = btn.getAttribute("data-diff");
          try {
            sessionStorage.setItem("hs.math.diff", difficulty);
          } catch (e) {}
          render();
        };
      });
      host.querySelectorAll("[data-island]").forEach(function (btn) {
        btn.onclick = function () {
          const idx = Number(btn.getAttribute("data-idx"));
          if (!islandUnlocked(idx)) {
            gateIsland = data.islands[idx];
            screen = "gate";
            render();
            return;
          }
          openIsland(btn.getAttribute("data-island"));
        };
      });
      host.querySelectorAll("[data-testout]").forEach(function (btn) {
        btn.onclick = function () {
          const id = btn.getAttribute("data-testout");
          gateIsland = data.islands.find(function (x) {
            return x.id === id;
          });
          screen = "testout";
          render();
        };
      });
      if (window.Ship) Ship.creak();
      if (!justStowed) speak(data.intro.audioText);
      justStowed = null;
    }

    function renderGate() {
      const isl = gateIsland || data.islands[1];
      host.innerHTML = chrome(
        '<div class="voyage-cabin voyage-gate">' +
          buddy(poseForScreen("gate")) +
          '<p class="celebrate-kicker">Locked island</p>' +
          "<h2>" +
          esc(isl.label) +
          "</h2>" +
          "<p>Stow the chest on the island before this, or test out if you already know it.</p>" +
          '<button type="button" class="btn-primary" id="math-testout-go">Test out</button>' +
          '<button type="button" class="btn-secondary" id="math-gate-back">Back to the chart</button></div>'
      );
      bindTools();
      document.getElementById("math-testout-go").onclick = function () {
        screen = "testout";
        render();
      };
      document.getElementById("math-gate-back").onclick = function () {
        screen = "map";
        render();
      };
    }

    function renderTestOut() {
      const isl = gateIsland || data.islands[1];
      host.innerHTML = chrome(
        '<div class="voyage-cabin voyage-testout">' +
          buddy(poseForScreen("testout")) +
          '<p class="celebrate-kicker">Test out</p>' +
          "<h2>" +
          esc(isl.label) +
          "</h2>" +
          "<p>Skip ahead if this island is already solid. You can still sail it later for practice.</p>" +
          '<button type="button" class="btn-primary" id="math-place">Unlock this island</button>' +
          '<button type="button" class="btn-secondary" id="math-testout-back">Keep sailing in order</button></div>'
      );
      bindTools();
      document.getElementById("math-place").onclick = function () {
        progress.journey.placed[chestKey(isl.id)] = true;
        bumpStreak(progress.journey);
        progress.journey.xp = clampXp(progress.journey.xp + 5);
        pushHistory(progress, {
          day: todayStamp(),
          island: isl.id,
          label: isl.label,
          band: band,
          kind: "testout",
          at: Date.now(),
        });
        saveProgress();
        cue("reward");
        screen = "map";
        render();
      };
      document.getElementById("math-testout-back").onclick = function () {
        screen = "map";
        render();
      };
      speak("Test out if you already know " + isl.label);
    }

    function renderHistory() {
      const rows = progress.history || [];
      const empty = !rows.length;
      let list = "";
      if (empty) {
        list = '<p class="hist-empty">Sail an island and stow a chest to build your log.</p>';
      } else {
        list = '<ol class="hist-list">';
        rows.slice(0, 16).forEach(function (run) {
          list +=
            '<li class="hist-row"><button type="button" class="hist-btn" data-hist-island="' +
            esc(run.island) +
            '"><strong>' +
            esc(run.label || run.island) +
            "</strong><span class=\"hist-meta\">" +
            esc(run.day || "") +
            " · " +
            esc(run.kind === "testout" ? "Test out" : run.kind === "chest" ? "Chest stowed" : "Sail") +
            "</span></button></li>";
        });
        list += "</ol>";
      }
      host.innerHTML = chrome(
        '<div class="voyage-cabin voyage-history">' +
          journeyBuddy(empty ? poseForScreen("historyEmpty") : poseForScreen("history")) +
          companionBadge() +
          "<h2>Past results</h2>" +
          '<p class="lede">Chests stowed and test-outs on this course.</p>' +
          list +
          '<button type="button" class="btn-primary" id="math-hist-back">Back to the chart</button></div>'
      );
      bindTools();
      document.getElementById("math-hist-back").onclick = function () {
        screen = "map";
        render();
      };
      host.querySelectorAll("[data-hist-island]").forEach(function (btn) {
        btn.onclick = function () {
          openIsland(btn.getAttribute("data-hist-island"));
        };
      });
    }

    function renderUnitComplete() {
      const path = pathProgress();
      host.innerHTML = chrome(
        '<div class="voyage-cabin voyage-unit-complete">' +
          journeyBuddy(poseForScreen("unit"), "mascot-hero") +
          companionBadge() +
          '<p class="celebrate-kicker">Unit complete</p>' +
          "<h2>" +
          esc(BAND_LABEL[band]) +
          " chart cleared</h2>" +
          "<p>Every chest on this course is stowed. " +
          path.done +
          " of " +
          path.total +
          ".</p>" +
          '<button type="button" class="btn-primary" id="math-unit-continue">Back to the chart</button>' +
          '<button type="button" class="btn-secondary" id="math-unit-history">Past results</button></div>'
      );
      bindTools();
      document.getElementById("math-unit-continue").onclick = function () {
        unitJustDone = false;
        screen = "map";
        render();
      };
      document.getElementById("math-unit-history").onclick = function () {
        unitJustDone = false;
        screen = "history";
        render();
      };
      if (window.Ship) Ship.fanfare();
      speak("Unit complete. The chart is clear.");
    }

    function openIsland(id) {
      island = data.islands.find(function (x) {
        return x.id === id;
      });
      if (!island) return;
      const idx = data.islands.indexOf(island);
      if (idx >= 0 && !islandUnlocked(idx) && !progress.journey.placed[chestKey(island.id)]) {
        gateIsland = island;
        screen = "gate";
        render();
        return;
      }
      tableN = null;
      i = 0;
      resetItemState();
      screen = "lesson";
      if (window.Ship) Ship.splash();
      render();
    }

    function startPlay() {
      if (island.drill && tableN == null) {
        screen = "tables";
        render();
        return;
      }
      items = gatherItems();
      i = 0;
      resetItemState();
      screen = "play";
      cue("reward");
      if (window.Ship) Ship.fanfare();
      render();
      if (items[0] && items[0].audioText) speak(items[0].audioText);
    }

    function finishPlay() {
      if (island.drill && tableN == null) {
        screen = "tables";
        render();
        return;
      }
      screen = "paper";
      if (window.Ship) Ship.bell();
      render();
    }

    function renderTables() {
      const kind = island.drill.kind;
      const from = island.drill.from;
      const to = island.drill.to;
      const doneMap = kind === "div" ? progress.tablesDiv : progress.tablesMul;
      let btns = "";
      for (let n = from; n <= to; n++) {
        btns +=
          '<button type="button" data-table="' +
          n +
          '" class="' +
          (doneMap[String(n)] ? "is-stowed" : "") +
          '">' +
          n +
          (doneMap[String(n)] ? " ✓" : "") +
          "</button>";
      }
      host.innerHTML = chrome(
        art("hero", "voyage-hero-art") +
          '<div class="voyage-cabin">' +
          "<h2>" +
          esc(island.technique.title) +
          "</h2><p>" +
          esc(island.technique.body) +
          "</p>" +
          '<div class="voyage-actions"><button type="button" class="voyage-hear" id="math-hear">Hear the technique</button></div>' +
          "<p>Pick a crate. Every fact in that table, then paper.</p>" +
          '<div class="voyage-tables">' +
          btns +
          "</div>" +
          '<button type="button" class="voyage-back" id="math-back">Back to the chart</button></div>'
      );
      bindTools();
      document.getElementById("math-hear").onclick = function () {
        speak(island.technique.audioText);
      };
      document.getElementById("math-back").onclick = function () {
        screen = "map";
        render();
      };
      host.querySelectorAll("[data-table]").forEach(function (btn) {
        btn.onclick = function () {
          tableN = Number(btn.getAttribute("data-table"));
          startPlay();
        };
      });
      speak(island.technique.audioText);
    }

    function renderLesson() {
      host.innerHTML = chrome(
        '<div class="voyage-cabin">' +
          '<div class="lesson-head">' +
          art(island.slot, "lesson-head-art", { id: island.id, crew: island.crew, size: 96 }) +
          "<div>" +
          '<p class="voyage-kicker">' +
          esc(island.label) +
          "</p>" +
          '<div class="voyage-technique"><h2>' +
          esc(island.technique.title) +
          "</h2><p>" +
          esc(island.technique.body) +
          "</p></div>" +
          "</div></div>" +
          '<div class="voyage-actions">' +
          '<button type="button" class="voyage-hear" id="math-hear">Hear the technique</button>' +
          '<button type="button" class="btn-primary" id="math-start">Cast off</button></div>' +
          '<button type="button" class="voyage-back" id="math-back">Back to the chart</button></div>'
      );
      bindTools();
      document.getElementById("math-hear").onclick = function () {
        speak(island.technique.audioText);
      };
      document.getElementById("math-start").onclick = startPlay;
      document.getElementById("math-back").onclick = function () {
        screen = "map";
        render();
      };
      speak(island.technique.audioText);
    }

    function arrayHtml(item, fill, prefix, rows, cols) {
      rows = rows || Number(item.rows) || 0;
      cols = cols || Number(item.cols) || 0;
      prefix = prefix || "";
      const total = Math.min(48, rows * cols);
      let grid = '<div class="voyage-array" style="--cols:' + cols + '">';
      for (let k = 0; k < total; k++) {
        const key = prefix + k;
        if (fill) {
          grid +=
            '<button type="button" class="voyage-cell' +
            (tapped[key] ? " is-on" : "") +
            '" data-cell="' +
            key +
            '" aria-label="Cell ' +
            (k + 1) +
            '">' +
            (tapped[key] ? coinSvg() : "") +
            "</button>";
        } else {
          grid += '<div class="voyage-cell is-on">' + coinSvg() + "</div>";
        }
      }
      return grid + "</div>";
    }
    function tenframeHtml(item) {
      const ask = item && item.ask;
      const preset = ask === "empty" ? Number(item.fill || item.count || 0) : 0;
      let h = '<div class="voyage-tenframe">';
      for (let k = 0; k < 10; k++) {
        if (preset && k < preset) {
          h += '<button type="button" class="is-on is-lock" disabled aria-label="Filled cell">' + coinSvg() + "</button>";
          continue;
        }
        h +=
          '<button type="button" class="' +
          (tapped[k] ? "is-on" : "") +
          '" data-cell="' +
          k +
          '" aria-label="Frame ' +
          (k + 1) +
          '">' +
          (tapped[k] ? coinSvg() : "") +
          "</button>";
      }
      return h + "</div>";
    }
    function bundleHtml() {
      let crates = "";
      for (let t = 0; t < work.tens; t++) {
        crates += '<div class="voyage-crate-box" aria-label="Ten crate">10</div>';
      }
      let ones = '<div class="voyage-ones">';
      for (let o = 0; o < work.ones; o++) {
        ones +=
          '<button type="button" class="' +
          (work.selected[o] ? "is-sel" : "") +
          '" data-one="' +
          o +
          '" aria-label="One ' +
          (o + 1) +
          '">' +
          coinSvg() +
          "</button>";
      }
      ones += "</div>";
      const sel = Object.keys(work.selected).length;
      return (
        '<div class="voyage-place"><div class="voyage-bundle-row">' +
        crates +
        "</div>" +
        ones +
        '<button type="button" id="math-bundle"' +
        (sel < 10 ? " disabled" : "") +
        ">Bundle 10 ones into a crate</button><p>" +
        work.tens +
        " ten-crates, " +
        work.ones +
        " ones</p></div>"
      );
    }
    function countOnHtml(item) {
      const hold = Number(item.hold || item.left || 0);
      const add = Number(item.add || item.right || 0);
      return (
        '<p class="voyage-hold">Hold <strong>' +
        hold +
        "</strong>. Count on for each extra coin.</p>" +
        coinsHtml(add, true, tapped)
      );
    }
    function stepPad() {
      const step = (work.steps || [])[work.step];
      if (!step) return "";
      return "<p>" + esc(step.prompt) + "</p>" + padHtml(work.entry, step.expect);
    }
    function shapeSvg(name) {
      if (name === "circle")
        return '<svg viewBox="0 0 80 64" aria-hidden="true"><circle cx="40" cy="32" r="22" fill="#7ec8d4" stroke="#1a120c" stroke-width="3"/></svg>';
      if (name === "square")
        return '<svg viewBox="0 0 80 64" aria-hidden="true"><rect x="16" y="10" width="48" height="44" fill="#e8c56a" stroke="#1a120c" stroke-width="3"/></svg>';
      if (name === "rectangle")
        return '<svg viewBox="0 0 80 64" aria-hidden="true"><rect x="8" y="16" width="64" height="32" fill="#c49a3c" stroke="#1a120c" stroke-width="3"/></svg>';
      if (name === "triangle")
        return '<svg viewBox="0 0 80 64" aria-hidden="true"><polygon points="40,8 72,56 8,56" fill="#3d6b4f" stroke="#1a120c" stroke-width="3"/></svg>';
      if (name === "foot")
        return '<svg viewBox="0 0 80 64" aria-hidden="true"><rect x="10" y="28" width="60" height="10" fill="#6b3a1f" stroke="#1a120c"/></svg>';
      if (name === "yard")
        return '<svg viewBox="0 0 80 64" aria-hidden="true"><rect x="4" y="26" width="72" height="12" fill="#1a4a6b" stroke="#1a120c"/><path d="M8 26v12M28 26v12M48 26v12M68 26v12" stroke="#f3e2c4"/></svg>';
      if (name === "mile")
        return '<svg viewBox="0 0 80 64" aria-hidden="true"><path d="M4 50h72" stroke="#c49a3c" stroke-width="4"/><path d="M6 50l10-22 10 22 10-30 10 30 10-16 12 16" fill="none" stroke="#3d6b4f" stroke-width="3"/></svg>';
      return '<svg viewBox="0 0 80 64" aria-hidden="true"><circle cx="40" cy="32" r="16" fill="#e8c56a" stroke="#1a120c" stroke-width="3"/></svg>';
    }
    function partsHtml(parts) {
      let bars = "";
      for (let k = 0; k < parts; k++) {
        bars +=
          '<button type="button" class="' +
          (work.partsOn[k] ? "is-filled" : "") +
          '" data-part="' +
          k +
          '"></button>';
      }
      return '<div class="voyage-frac" style="grid-template-columns:repeat(' + parts + ',1fr)">' + bars + "</div>";
    }
    function wholesHtml(item) {
      const parts = Number(item.parts) || 2;
      const need = Number(item.filled) || 0;
      const bars = Math.max(1, Math.ceil(need / parts));
      let html = "";
      for (let b = 0; b < bars; b++) {
        html += '<div class="voyage-frac" style="grid-template-columns:repeat(' + parts + ',1fr)">';
        for (let k = 0; k < parts; k++) {
          const idx = b * parts + k;
          html +=
            '<button type="button" class="' +
            (work.partsOn[idx] ? "is-filled" : "") +
            '" data-part="' +
            idx +
            '"></button>';
        }
        html += "</div>";
      }
      return html;
    }
    function tenthStrip(n) {
      return (
        '<div class="voyage-dec voyage-tenth-strip" style="--dcols:2"><span>0</span><span class="pt">.</span><span class="is-hot">' +
        n +
        "</span></div>"
      );
    }
    function maketenHtml(item) {
      const hold = Number(item.hold) || 0;
      const add = Number(item.add) || 0;
      const added = work.added || 0;
      const room = Math.max(0, 10 - hold);
      let h = '<div class="voyage-tenframe">';
      for (let k = 0; k < 10; k++) {
        if (k < hold) h += '<button type="button" class="is-on is-lock" disabled aria-label="Held coin">' + coinSvg() + "</button>";
        else if (k < hold + Math.min(added, room)) h += '<button type="button" class="is-on" disabled aria-label="Added coin">' + coinSvg() + "</button>";
        else if (added < add && k < 10) h += '<button type="button" data-make="1" aria-label="Add a coin"></button>';
        else h += '<button type="button" disabled aria-hidden="true"></button>';
      }
      h += "</div>";
      const overflow = Math.max(0, add - room);
      if (overflow) {
        h += '<div class="voyage-ones">';
        for (let i = 0; i < overflow; i++) {
          if (i < Math.max(0, added - room)) h += '<span class="voyage-coin-btn is-on">' + coinSvg() + "</span>";
          else h += '<button type="button" class="voyage-coin-btn" data-make="1" aria-label="Add a coin"></button>';
        }
        h += "</div>";
      }
      return h;
    }
    function regroupHtml(item) {
      let crates = "";
      for (let t = 0; t < work.tens; t++) crates += '<div class="voyage-crate-box" aria-label="Ten crate">10</div>';
      const take = Number(item.take) || 0;
      let ones = '<div class="voyage-ones">';
      for (let o = 0; o < work.ones; o++) {
        if (take) ones += '<button type="button" data-give="' + o + '" aria-label="Give away a one">' + coinSvg() + "</button>";
        else ones += '<span class="voyage-coin-btn is-on">' + coinSvg() + "</span>";
      }
      ones += "</div>";
      const add = Number(item.add) || 0;
      const left = add - (work.brought || 0);
      let bring = "";
      if (add) {
        bring = '<div class="voyage-ones" aria-label="Coins to bring in">';
        for (let i = 0; i < left; i++) bring += '<button type="button" data-bring="1" aria-label="Bring in a coin">' + coinSvg() + "</button>";
        bring += "</div>";
      }
      return (
        '<div class="voyage-place"><div class="voyage-bundle-row">' +
        crates +
        "</div>" +
        ones +
        bring +
        '<button type="button" id="math-bundle"' +
        (work.ones < 10 ? " disabled" : "") +
        ">Bundle 10 ones into a crate</button>" +
        '<button type="button" id="math-unbundle"' +
        (work.tens < 1 ? " disabled" : "") +
        ">Unbundle a crate</button><p>" +
        work.tens +
        " tens, " +
        work.ones +
        " ones</p></div>"
      );
    }
    function dealHtml(item) {
      if (Number(item.dividend) === 0) {
        return '<p>The coin pile is empty.</p><button type="button" id="math-zero">Each crew gets 0</button>';
      }
      const div = Number(item.divisor) || 1;
      const placed = (work.cols || []).reduce(function (s, n) {
        return s + n;
      }, 0);
      const bank = Math.max(0, Number(item.dividend) - placed);
      let cols = '<div class="voyage-deal">';
      for (let c = 0; c < div; c++) {
        cols += '<button type="button" data-crew="' + c + '" aria-label="Crew ' + (c + 1) + '">';
        const n = (work.cols && work.cols[c]) || 0;
        for (let k = 0; k < n; k++) cols += coinSvg();
        cols += "</button>";
      }
      cols += "</div>";
      return coinsHtml(Math.min(bank, 12), false) + cols;
    }
    function visual(item) {
      const kind = item.kind || "choice";
      if (kind === "clock") {
        const h = Number(item.hour) || 0;
        const m = Number(item.minute) || 0;
        const hd = 30 * (h % 12) + 0.5 * m;
        const md = 6 * m;
        return (
          '<div class="voyage-clock" aria-hidden="true"><span class="voyage-clock-hour" style="transform:rotate(' +
          hd +
          'deg)"></span><span class="voyage-clock-min" style="transform:rotate(' +
          md +
          'deg)"></span></div>' +
          stepPad()
        );
      }
      if (kind === "fraction") return partsHtml(Number(item.parts) || 2);
      if (kind === "wholes") return wholesHtml(item);
      if (kind === "tenths") return tenframeHtml(item) + tenthStrip(marks(tapped));
      if (kind === "tenframe") return tenframeHtml(item);
      if (kind === "maketen") return maketenHtml(item);
      if (kind === "bundle") return bundleHtml();
      if (kind === "regroup") return regroupHtml(item);
      if (kind === "counton") return countOnHtml(item);
      if (kind === "array" && item.rows && item.cols) return arrayHtml(item, true);
      if (kind === "arraypair") return arrayHtml(item, true, "L", item.rows, item.cols) + arrayHtml(item, true, "R", item.cols, item.rows);
      if (kind === "takeaway") return coinsHtml(item.start || item.count || 0, true, tapped, true);
      if (kind === "selectn") return coinsHtml(item.count || 0, true, tapped);
      if (kind === "moreone") {
        return (
          coinsHtml(item.count || 0, false) +
          '<button type="button" class="voyage-coin-btn voyage-more" data-more="1" aria-label="One more coin">' +
          (work.extra ? coinSvg() : "") +
          "</button>"
        );
      }
      if (kind === "lessone") {
        const n = Number(item.count) || 0;
        let h = '<div class="voyage-coins is-tap">';
        for (let i = 0; i < n; i++) {
          h +=
            '<button type="button" class="voyage-coin-btn' +
            (work.gone ? " is-gone" : "") +
            '" data-less="1" aria-label="Take one away">' +
            coinSvg() +
            "</button>";
        }
        return h + "</div>";
      }
      if (kind === "deal") return dealHtml(item);
      if (kind === "compare") {
        const L = Number(item.leftLen) || 1;
        const R = Number(item.rightLen) || 1;
        return (
          '<div class="voyage-ropes"><button type="button" data-rope="left" aria-label="First rope"><i style="width:' +
          Math.max(36, L * 28) +
          'px"></i></button><button type="button" data-rope="right" aria-label="Second rope"><i style="width:' +
          Math.max(36, R * 28) +
          'px"></i></button></div>'
        );
      }
      if (kind === "shapepick") {
        return (
          '<div class="voyage-shapes">' +
          (item.options || [])
            .map(function (name) {
              return (
                '<button type="button" data-shape="' +
                esc(name) +
                '" aria-label="' +
                esc(name) +
                '">' +
                shapeSvg(name) +
                "</button>"
              );
            })
            .join("") +
          "</div>"
        );
      }
      if (kind === "perimeter") {
        return (
          '<div class="voyage-sides">' +
          (item.sides || [])
            .map(function (len, idx) {
              return (
                '<button type="button" data-side="' +
                idx +
                '" class="' +
                (work.sidesOn[idx] ? "is-on" : "") +
                '" aria-label="Side ' +
                (idx + 1) +
                '"><i style="width:' +
                (36 + Number(len) * 12) +
                'px"></i></button>'
              );
            })
            .join("") +
          "</div>"
        );
      }
      if (kind === "decimal") {
        const step = work.steps[work.step];
        return decimalBoard(work.meta, step) + stepPad();
      }
      if (kind === "longdiv") {
        return (
          '<pre class="voyage-longboard">' +
          esc(longDivBoard(item.dividend, item.divisor, work.step, work.steps)) +
          "</pre>" +
          stepPad()
        );
      }
      if (kind === "longmul") {
        return '<pre class="voyage-longboard">' + esc(longMulBoard(item.a, item.b, work.step)) + "</pre>" + stepPad();
      }
      if (kind === "product" || kind === "stepskey" || kind === "choice") return stepPad();
      if (kind === "place") {
        const hun = Number(item.hundreds) || 0;
        const tens = Number(item.tens) || 0;
        const ones = Number(item.ones) || 0;
        return (
          '<div class="voyage-place">' +
          (hun ? '<div class="voyage-crate hun">' + hun + " hundred crate" + (hun === 1 ? "" : "s") + "</div>" : "") +
          '<div class="voyage-crate">' +
          tens +
          " ten-crate" +
          (tens === 1 ? "" : "s") +
          "</div>" +
          coinsHtml(Math.min(ones, 20), false) +
          "</div>" +
          stepPad()
        );
      }
      if (kind === "money") return moneyHtml(item) + stepPad();
      if (kind === "piles") {
        return (
          '<div class="voyage-piles"><button type="button" data-pile="left" aria-label="First pile">' +
          coinsHtml(item.left, false) +
          '</button><button type="button" data-pile="right" aria-label="Second pile">' +
          coinsHtml(item.right, false) +
          "</button></div>"
        );
      }
      if (kind === "skip" && item.seq) {
        return (
          '<p class="voyage-seq">' +
          item.seq
            .map(function (n) {
              return "<span>" + esc(n) + "</span>";
            })
            .join("<i></i>") +
          '<span class="is-ask">?</span></p>' +
          stepPad()
        );
      }
      if (kind === "steps" && item.board) {
        return '<pre class="voyage-board">' + esc(item.board) + "</pre>";
      }
      if (item.shape) {
        return '<div class="voyage-shape is-' + esc(item.shape) + '" aria-hidden="true"></div>';
      }
      if (kind === "peek") {
        return (
          '<button type="button" class="voyage-peek" id="math-peek">' +
          art(peeked ? "chest-open" : "chest", "voyage-chest-art") +
          "<span>" +
          (peeked ? "Chest open" : "Tap to open") +
          "</span></button>" +
          (peeked ? coinsHtml(item.count, false) : "")
        );
      }
      if (kind === "rock") {
        return (
          '<button type="button" class="voyage-rock' +
          (rocks ? " is-tilt" : "") +
          '" id="math-rock">' +
          art("hero", "voyage-ship-tilt") +
          "<span>Tap to rock · " +
          rocks +
          "/" +
          (item.count || 3) +
          "</span></button>"
        );
      }
      if (kind === "tap") return coinsHtml(item.count, true, tapped);
      if (item.count) return coinsHtml(item.count, false);
      if (item.left || item.right) return coinsHtml((item.left || 0) + (item.right || 0), false);
      return "";
    }

    function babyAuto(item) {
      if (!item) return false;
      if (item.kind === "tap") return Object.keys(tapped).length >= (Number(item.count) || 1);
      if (item.kind === "peek") return peeked;
      if (item.kind === "rock") return rocks >= (Number(item.count) || 3);
      return false;
    }

    function succeed() {
      if (advancing) return;
      advancing = true;
      const item = items[i];
      cue("ok");
      if (window.Ship) Ship.clink();
      visitDoubloons += 1;
      progress.lastItem = item.id;
      saveProgress();
      const status = document.getElementById("math-status");
      if (status) status.textContent = band === "toddler" || band === "preschool" || band === "baby" ? "Stowed." : "Stowed. On to the next crate.";
      if (band === "toddler" || band === "preschool" || band === "baby") {
        const n = Number(item.answer);
        if (!isNaN(n) && WORDS[n]) speak(WORDS[n]);
      }
      setTimeout(function () {
        i += 1;
        resetItemState();
        advancing = false;
        if (i >= items.length) {
          finishPlay();
          return;
        }
        render();
        if (screen === "play" && items[i] && items[i].audioText) speak(items[i].audioText);
      }, 550);
    }

    function afterGesture(item) {
      if (advancing) return;
      if (gestureDone(item)) {
        render();
        succeed();
      } else render();
    }

    function showMiss(item) {
      cue("tryAgain");
      if (window.Ship) Ship.knock();
      missTeach = teachOf(item, island);
      const status = document.getElementById("math-status");
      if (status) {
        status.innerHTML = '<div class="voyage-teach"><strong>Look:</strong> ' + esc(missTeach) + "</div>";
      }
      speak(missTeach);
    }

    function renderPlay() {
      const item = items[i];
      if (!item) {
        finishPlay();
        return;
      }
      ensureWork(item);
      const young = band === "baby" || band === "toddler" || band === "preschool";
      const tapHint = { tap: 1, tenframe: 1, peek: 1, rock: 1, moreone: 1, lessone: 1, piles: 1, selectn: 1, takeaway: 1 };
      const choiceBox = young && tapHint[item.kind] ? '<p class="voyage-hint">Tap the picture.</p>' : "";
      host.innerHTML = chrome(
        art("cabin", "voyage-hero-art") +
          '<div class="voyage-cabin">' +
          '<p class="voyage-kicker">' +
          esc(island.label) +
          " · crate " +
          (i + 1) +
          " of " +
          items.length +
          "</p>" +
          "<h2>" +
          esc(item.prompt) +
          "</h2>" +
          '<div class="voyage-actions"><button type="button" class="voyage-hear" id="math-hear">Hear it</button></div>' +
          visual(item) +
          choiceBox +
          '<p class="voyage-status" id="math-status" role="status">' +
          (missTeach ? '<span class="voyage-teach"><strong>Look:</strong> ' + esc(missTeach) + "</span>" : "") +
          "</p>" +
          '<button type="button" class="voyage-back" id="math-back">Back to the chart</button></div>'
      );
      bindTools();
      document.getElementById("math-hear").onclick = function () {
        speak(item.audioText);
      };
      document.getElementById("math-back").onclick = function () {
        screen = "map";
        render();
      };
      function advanceStep() {
        work.step += 1;
        work.entry = "";
        missTeach = "";
        cue("ok");
        if (window.Ship) Ship.clink();
        if (work.step >= work.steps.length) succeed();
        else {
          render();
          speak(work.steps[work.step].prompt);
        }
      }
      function missPad() {
        work.entry = "";
        missTeach = teachOf(item, island);
        cue("tryAgain");
        if (window.Ship) Ship.knock();
        render();
        speak(missTeach);
      }
      const peek = document.getElementById("math-peek");
      if (peek) {
        peek.onclick = function () {
          if (peeked) return;
          peeked = true;
          if (window.Ship) Ship.latch();
          const n = Number(item.count) || 1;
          speak(WORDS[n] || String(n));
          afterGesture(item);
        };
      }
      const rock = document.getElementById("math-rock");
      if (rock) {
        rock.onclick = function () {
          rocks += 1;
          if (window.Ship) {
            Ship.creak();
            Ship.splash();
          }
          afterGesture(item);
        };
      }
      host.querySelectorAll("[data-coin]").forEach(function (btn) {
        btn.onclick = function () {
          const idx = btn.getAttribute("data-coin");
          if (item.kind === "takeaway" || item.kind === "selectn") {
            if (tapped[idx]) delete tapped[idx];
            else tapped[idx] = 1;
            cue("ok");
            afterGesture(item);
            return;
          }
          if (tapped[idx]) return;
          tapped[idx] = 1;
          const n = Object.keys(tapped).length;
          cue("ok");
          if (window.Ship) Ship.clink();
          const hold = Number(item.hold || item.left || 0);
          if (item.kind === "counton") speak(String(hold + n));
          else if (band === "baby" || band === "toddler" || band === "preschool") speak(WORDS[n] || String(n));
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-cell]").forEach(function (btn) {
        btn.onclick = function () {
          const idx = btn.getAttribute("data-cell");
          if (tapped[idx]) delete tapped[idx];
          else {
            tapped[idx] = 1;
            cue("ok");
            if (window.Ship) Ship.clink();
          }
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-make]").forEach(function (btn) {
        btn.onclick = function () {
          if ((work.added || 0) >= Number(item.add || 0)) return;
          work.added = (work.added || 0) + 1;
          cue("ok");
          if (window.Ship) Ship.clink();
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-more]").forEach(function (btn) {
        btn.onclick = function () {
          work.extra = 1;
          cue("ok");
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-less]").forEach(function (btn) {
        btn.onclick = function () {
          work.gone = 1;
          cue("ok");
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-one]").forEach(function (btn) {
        btn.onclick = function () {
          const idx = btn.getAttribute("data-one");
          if (work.selected[idx]) delete work.selected[idx];
          else work.selected[idx] = 1;
          render();
        };
      });
      host.querySelectorAll("[data-part]").forEach(function (btn) {
        btn.onclick = function () {
          const idx = btn.getAttribute("data-part");
          if (work.partsOn[idx]) delete work.partsOn[idx];
          else work.partsOn[idx] = 1;
          cue("ok");
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-side]").forEach(function (btn) {
        btn.onclick = function () {
          work.sidesOn[btn.getAttribute("data-side")] = 1;
          cue("ok");
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-shape]").forEach(function (btn) {
        btn.onclick = function () {
          if (btn.getAttribute("data-shape") === String(item.answer)) succeed();
          else showMiss(item);
        };
      });
      host.querySelectorAll("[data-rope]").forEach(function (btn) {
        btn.onclick = function () {
          const L = Number(item.leftLen) || 0;
          const R = Number(item.rightLen) || 0;
          const win = L === R ? "same" : L > R ? "left" : "right";
          if (btn.getAttribute("data-rope") === win) succeed();
          else showMiss(item);
        };
      });
      host.querySelectorAll("[data-pile]").forEach(function (btn) {
        btn.onclick = function () {
          const L = Number(item.left) || 0;
          const R = Number(item.right) || 0;
          let win = L === R ? "same" : L > R ? "left" : "right";
          if (item.ask === "fewer") win = L === R ? "same" : L < R ? "left" : "right";
          if (item.ask === "same") win = L === R ? "same" : "";
          if (btn.getAttribute("data-pile") === win) succeed();
          else showMiss(item);
        };
      });
      host.querySelectorAll("[data-give]").forEach(function (btn) {
        btn.onclick = function () {
          const take = Number(item.take) || 0;
          if ((work.given || 0) >= take) return;
          if (work.ones < 1) return;
          work.ones -= 1;
          work.given = (work.given || 0) + 1;
          cue("ok");
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-bring]").forEach(function (btn) {
        btn.onclick = function () {
          if ((work.brought || 0) >= (Number(item.add) || 0)) return;
          work.ones += 1;
          work.brought = (work.brought || 0) + 1;
          cue("ok");
          afterGesture(item);
        };
      });
      host.querySelectorAll("[data-crew]").forEach(function (btn) {
        btn.onclick = function () {
          const div = Number(item.divisor) || 1;
          const dividend = Number(item.dividend) || 0;
          const placed = (work.cols || []).reduce(function (s, n) {
            return s + n;
          }, 0);
          if (placed >= dividend) return;
          const c = Number(btn.getAttribute("data-crew"));
          work.cols[c] = (work.cols[c] || 0) + 1;
          const sum = work.cols.reduce(function (s, n) {
            return s + n;
          }, 0);
          cue("ok");
          if (sum < dividend) {
            render();
            return;
          }
          if (gestureDone(item)) afterGesture(item);
          else {
            showMiss(item);
            for (let k = 0; k < div; k++) work.cols[k] = 0;
            render();
          }
        };
      });
      const zeroBtn = document.getElementById("math-zero");
      if (zeroBtn) {
        zeroBtn.onclick = function () {
          work.zeroed = true;
          afterGesture(item);
        };
      }
      const bund = document.getElementById("math-bundle");
      if (bund) {
        bund.onclick = function () {
          if (item.kind === "regroup") {
            if (work.ones < 10) return;
            work.tens += 1;
            work.ones -= 10;
            cue("ok");
            if (window.Ship) Ship.latch();
            afterGesture(item);
            return;
          }
          if (Object.keys(work.selected).length < 10) return;
          work.tens += 1;
          work.ones -= 10;
          work.selected = {};
          cue("ok");
          if (window.Ship) Ship.latch();
          afterGesture(item);
        };
      }
      const unbundle = document.getElementById("math-unbundle");
      if (unbundle) {
        unbundle.onclick = function () {
          if (work.tens < 1) return;
          work.tens -= 1;
          work.ones += 10;
          cue("ok");
          if (window.Ship) Ship.latch();
          afterGesture(item);
        };
      }
      const pad = document.getElementById("math-pad");
      if (pad) {
        pad.addEventListener("click", function (ev) {
          const btn = ev.target.closest("button[data-key]");
          if (!btn) return;
          const key = btn.getAttribute("data-key");
          const step = work.steps[work.step];
          if (!step) return;
          if (key === "⌫") {
            work.entry = String(work.entry || "").slice(0, -1);
            render();
            return;
          }
          if (key === "OK") {
            if (answersMatch(work.entry, step.expect)) advanceStep();
            else missPad();
            return;
          }
          if (key === "." && String(work.entry || "").indexOf(".") !== -1) return;
          work.entry = String(work.entry || "") + key;
          if (answersMatch(work.entry, step.expect)) {
            const entry = document.getElementById("math-entry");
            if (entry) entry.textContent = work.entry;
            advanceStep();
            return;
          }
          const expect = String(step.expect == null ? "" : step.expect)
            .replace(/\$/g, "")
            .replace(/%/g, "")
            .trim();
          if (String(work.entry).length > expect.length) {
            missPad();
            return;
          }
          const entry = document.getElementById("math-entry");
          if (entry) entry.textContent = work.entry;
        });
      }
    }

    function paperList() {
      let list = island.paper || [];
      if (tableN != null) {
        list = list.map(function (p) {
          return { prompt: String(p.prompt || p).replace(/\bn\b/g, String(tableN)) };
        });
      }
      return list;
    }

    function renderPaper() {
      host.innerHTML = chrome(
        '<div class="voyage-cabin voyage-paper">' +
          "<h2>Drop anchor. Now do this on paper.</h2>" +
          "<p>The voyage showed the technique. Finish these at the desk. Do not tap answers here — write them.</p>" +
          "<ol>" +
          paperList()
            .map(function (p) {
              return "<li>" + esc(p.prompt || p) + "</li>";
            })
            .join("") +
          "</ol>" +
          '<p class="voyage-doubloons">This visit: ' +
          visitDoubloons +
          " doubloons</p>" +
          '<div class="voyage-actions"><button type="button" class="btn-primary" id="math-stow">Stow the chest</button>' +
          '<button type="button" class="btn-secondary voyage-back" id="math-again">Sail this island again</button></div></div>'
      );
      bindTools();
      document.getElementById("math-stow").onclick = function () {
        const already = !!progress.chests[chestKey(island.id)];
        progress.chests[chestKey(island.id)] = true;
        if (island.crew && progress.crew.indexOf(island.crew) === -1) progress.crew.push(island.crew);
        if (island.drill && tableN != null) {
          const map = island.drill.kind === "div" ? progress.tablesDiv : progress.tablesMul;
          map[String(tableN)] = true;
        }
        if (!already) {
          bumpStreak(progress.journey);
          progress.journey.xp = clampXp(progress.journey.xp + XP_CHEST);
        }
        pushHistory(progress, {
          day: todayStamp(),
          island: island.id,
          label: island.label,
          band: band,
          kind: "chest",
          at: Date.now(),
        });
        const path = pathProgress();
        unitJustDone = path.total > 0 && path.done >= path.total;
        saveProgress();
        screen = "chest";
        if (window.Ship) {
          Ship.latch();
          Ship.bell();
        }
        cue("reward");
        render();
      };
      document.getElementById("math-again").onclick = function () {
        i = 0;
        tableN = null;
        screen = "lesson";
        render();
      };
      speak("Drop anchor. Now do this on paper.");
    }

    function renderChest() {
      const member = CREW[island.crew];
      host.innerHTML = chrome(
        '<div class="voyage-cabin voyage-reward">' +
          journeyBuddy(poseForScreen("chest"), "mascot-hero") +
          companionBadge() +
          '<p class="celebrate-kicker">Lesson clear</p>' +
          "<h2>Chest stowed</h2>" +
          "<p>" +
          esc(island.chest || "A brass latch clicks shut.") +
          "</p>" +
          (member
            ? "<p>" +
              esc(member.name) +
              " the " +
              esc(member.role) +
              " is aboard.</p>"
            : "") +
          art("crew-" + (island.crew || "pip"), "voyage-porthole-lg") +
          '<div class="voyage-actions"><button type="button" class="btn-primary" id="math-chart">Back to the chart</button></div></div>'
      );
      bindTools();
      document.getElementById("math-chart").onclick = function () {
        justStowed = island.id;
        if (unitJustDone) {
          screen = "unit";
        } else {
          screen = "map";
        }
        if (window.Ship) Ship.gull();
        render();
      };
      speak((island.chest || "Chest stowed.") + (member ? " " + member.name + " is aboard." : ""));
    }

    function render() {
      window.scrollTo(0, 0);
      if (screen === "onboard") renderOnboard();
      else if (screen === "map") renderMap();
      else if (screen === "tables") renderTables();
      else if (screen === "lesson") renderLesson();
      else if (screen === "play") renderPlay();
      else if (screen === "paper") renderPaper();
      else if (screen === "chest") renderChest();
      else if (screen === "history") renderHistory();
      else if (screen === "gate") renderGate();
      else if (screen === "testout") renderTestOut();
      else if (screen === "unit") renderUnitComplete();
    }

    buddyRedraw = render;
    render();
  }

  function renderPicker(host) {
    host.innerHTML =
      '<div class="voyage-picker">' +
      (window.VoyageArt ? VoyageArt.ship("voyage-hero-art") : "") +
      '<div class="voyage-mast-copy">' +
      buddy(poseForScreen("picker"), "mascot-hero") +
      (window.VoyageArt ? VoyageArt.compass("voyage-compass") : "") +
      '<p class="voyage-kicker">Island chart</p>' +
      "<h1>Treasure Voyage</h1>" +
      "<p>Pick a course. Names and ages stay off this page.</p>" +
      "</div>" +
      '<div class="voyage-pick-grid">' +
      BANDS.filter(function (b) {
        return b !== "baby";
      })
        .map(function (b) {
          return (
            '<button type="button" data-band="' +
            b +
            '"><strong>' +
            esc(BAND_LABEL[b]) +
            "</strong><small>" +
            esc(BAND_CUE[b]) +
            "</small></button>"
          );
        })
        .join("") +
      "</div></div>";
    host.querySelectorAll("[data-band]").forEach(function (btn) {
      btn.onclick = function () {
        writeBand(btn.getAttribute("data-band"));
        boot().catch(function (e) {
          console.error(e);
        });
      };
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () {
      boot().catch(function (e) {
        console.error(e);
      });
    });
  } else {
    boot().catch(function (e) {
      console.error(e);
    });
  }
})();
