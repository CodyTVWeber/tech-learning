(function () {
  const SUBJECT = "reading";
  const BANDS = ["baby", "toddler", "preschool", "early", "primary", "upper"];
  const BAND_LABEL = {
    baby: "Baby",
    toddler: "Toddler",
    preschool: "Preschool",
    early: "Early",
    primary: "Primary",
    upper: "Upper",
  };
  const BAND_BLURB = {
    baby: "Care time. No garden lessons yet.",
    toddler: "Letter sounds first — not names.",
    preschool: "More sounds, then listen-and-blend.",
    early: "Short words, blends, teams, silent e.",
    primary: "Vowel teams, roses, tall plants, sundial.",
    upper: "Volume reading, words, and stories.",
  };
  const CUES = {
    bee: [
      { f: 620, t: 0, d: 0.05, type: "sawtooth", g: 0.03 },
      { f: 740, t: 0.06, d: 0.08, type: "sawtooth", g: 0.03 },
    ],
    rustle: [{ f: 140, t: 0, d: 0.12, type: "triangle", g: 0.05 }],
    bloom: [
      { f: 523, t: 0, d: 0.1, type: "sine", g: 0.05 },
      { f: 784, t: 0.1, d: 0.16, type: "sine", g: 0.05 },
    ],
    page: [{ f: 240, t: 0, d: 0.06, type: "square", g: 0.03 }],
  };

  let audioCtx = null;
  let masterGain = null;
  let muteBound = false;

  function hs() {
    return window.HS || {};
  }
  function url(path) {
    if (hs().url) return hs().url(path);
    const base = document.documentElement.dataset.appBase || "./";
    return new URL(path, base).href;
  }
  function muted() {
    if (hs().muted) return hs().muted();
    try {
      return localStorage.getItem("hs.mute") === "1";
    } catch (e) {
      return false;
    }
  }
  function setMuted(on) {
    if (hs().setMuted) hs().setMuted(on);
    else localStorage.setItem("hs.mute", on ? "1" : "0");
  }
  function hushAudio() {
    if (masterGain && audioCtx) {
      masterGain.gain.setValueAtTime(0, audioCtx.currentTime);
    }
    try {
      if (window.speechSynthesis) window.speechSynthesis.cancel();
    } catch (e) {}
  }
  function applyMute(on) {
    if (masterGain && audioCtx) {
      masterGain.gain.setValueAtTime(on ? 0 : 1, audioCtx.currentTime);
    }
    if (on) hushAudio();
  }
  if (window.HS && typeof HS.followMute === "function") {
    HS.followMute(applyMute);
    muteBound = true;
  } else {
    document.documentElement.dataset.appQuiet = muted() ? "1" : "0";
  }
  function inRunner() {
    return document.documentElement.dataset.runner === "1";
  }
  const PHONEME = {
    s: "sss",
    m: "mmm",
    a: "aaa",
    t: "tuh",
    p: "puh",
    i: "iii",
    n: "nnn",
    d: "duh",
    g: "guh",
    o: "ooo",
    c: "kuh",
    k: "kuh",
    e: "eh",
    u: "uhh",
    r: "rrr",
    h: "huh",
    b: "buh",
    f: "fff",
    l: "lll",
    j: "juh",
    v: "vvv",
    w: "wuh",
    x: "ks",
    y: "yuh",
    z: "zzz",
    qu: "kwuh",
    sh: "shh",
    ch: "chuh",
    th: "thhh",
    ck: "kuh",
    ng: "ing",
    st: "sss tuh",
    sl: "sss lll",
    pl: "puh lll",
    fl: "fff lll",
    cl: "kuh lll",
    gr: "guh rrr",
    tr: "tuh rrr",
    fr: "fff rrr",
    nd: "nnn duh",
    ft: "fff tuh",
    ll: "lll",
    ai: "ay",
    ay: "ay",
    ee: "eee",
    ea: "eee",
    oa: "oh",
    ow: "oh",
    oo: "ooo",
    ar: "ar",
    or: "or",
    er: "er",
    ir: "er",
    ur: "er",
    a_e: "ay",
    i_e: "eye",
    o_e: "oh",
    u_e: "yoo",
  };
  function validBand(b) {
    return BANDS.indexOf(b) !== -1;
  }
  function phonemeOf(g) {
    return PHONEME[g] || String(g);
  }
  function phonemeLine(sounds) {
    return (sounds || []).map(phonemeOf).join(". ");
  }
  function graphemeLabel(g) {
    return String(g || "").replace(/_/g, "-");
  }
  function band() {
    const q = new URLSearchParams(location.search).get("band");
    if (validBand(q)) return q;
    if (inRunner() && hs().getBand) {
      const g = hs().getBand();
      if (validBand(g)) return g;
    }
    try {
      const stored = localStorage.getItem("hs.band");
      if (validBand(stored)) return stored;
    } catch (e) {}
    return "";
  }
  function setBand(b) {
    if (!validBand(b)) return;
    if (hs().setBand) hs().setBand(b);
    else localStorage.setItem("hs.band", b);
    const next = new URL(location.href);
    next.searchParams.set("band", b);
    history.replaceState({}, "", next);
  }
  function playCueLocal(recipe) {
    if (muted() || !recipe || !recipe.length) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    if (!audioCtx) {
      audioCtx = new AC();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = muted() ? 0 : 1;
      masterGain.connect(audioCtx.destination);
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t0 = audioCtx.currentTime;
    recipe.forEach(function (n) {
      const o = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      o.type = n.type || "sine";
      o.frequency.setValueAtTime(n.f, t0 + (n.t || 0));
      g.gain.setValueAtTime(0.0001, t0 + (n.t || 0));
      g.gain.exponentialRampToValueAtTime(n.g || 0.08, t0 + (n.t || 0) + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + (n.t || 0) + (n.d || 0.18));
      o.connect(g);
      g.connect(masterGain || audioCtx.destination);
      o.start(t0 + (n.t || 0));
      o.stop(t0 + (n.t || 0) + (n.d || 0.18) + 0.02);
    });
  }
  function cue(name) {
    if (hs().playCue) hs().playCue(CUES[name]);
    else playCueLocal(CUES[name]);
  }
  function speak(t, opts) {
    if (!t || muted()) return;
    if (hs().speak) {
      hs().speak(t, opts || { rate: 0.8 });
      return;
    }
    const synth = window.speechSynthesis;
    if (!synth) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(String(t));
    u.rate = (opts && opts.rate) || 0.8;
    u.lang = "en-US";
    synth.speak(u);
  }
  function silence() {
    if (hs().silence) hs().silence();
    else if (window.speechSynthesis) window.speechSynthesis.cancel();
  }
  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/"/g, "&quot;");
  }
  function imgFor(manifest) {
    return function (slot, cls) {
      const item = (manifest.images || []).find(function (i) {
        return i.slot === slot;
      });
      const alt = item ? item.alt : slot;
      if (window.GardenArt && GardenArt.forSlot) return GardenArt.forSlot(slot, cls || "slot", alt);
      if (!item) return "";
      return (
        '<img class="' +
        (cls || "slot") +
        '" src="' +
        url("images/" + item.file) +
        '" alt="' +
        esc(alt) +
        '">'
      );
    };
  }
  function bloomLabel(n) {
    return n + (n === 1 ? " bloom" : " blooms");
  }
  function stampLabel(n) {
    return n + (n === 1 ? " stamp" : " stamps");
  }
  function wait() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 220
      : 700;
  }
  function celebrateFlash(msg) {
    const el = document.getElementById("garden-celebrate");
    const p = document.getElementById("garden-celebrate-msg");
    if (!el || !p) return;
    p.textContent = msg || "That plot is tended.";
    el.hidden = false;
    setTimeout(function () {
      el.hidden = true;
    }, 1200);
  }

  function guestOpts(guest) {
    if (!guest) return undefined;
    return { guest: guest };
  }

  function guestForBed(bed) {
    if (window.ReadingMascot && ReadingMascot.guestForBed) return ReadingMascot.guestForBed(bed) || "";
    return "";
  }

  function guestForUnit(unit) {
    if (window.ReadingMascot && ReadingMascot.guestForUnit) return ReadingMascot.guestForUnit(unit) || "";
    return (unit && unit.guest) || "";
  }

  function mascotWrap(pose, extra, guest) {
    if (window.ReadingMascot && ReadingMascot.wrap) {
      return ReadingMascot.wrap(pose, extra, guestOpts(guest));
    }
    return "";
  }

  var READING_LEAD = "owl";

  function buddyRoster() {
    if (!window.HSBuddy || !window.ReadingMascot) return [];
    var M = ReadingMascot;
    var names = {
      owl: "Owl",
      hedgehog: "Hedgehog",
      raven: "Raven"
    };
    var guests = Object.keys(M.GUESTS || {}).map(function (id) {
      return {
        id: id,
        label: names[id] || id,
        defaultName: names[id] || id,
        sitSrc: M.guestSrc ? M.guestSrc(id, "sit") : "assets/mascot/guests/" + id + "/sit.png"
      };
    });
    return HSBuddy.makeRoster(
      {
        id: READING_LEAD,
        label: names.owl,
        defaultName: names.owl,
        sitSrc: M.poseSrc("sit")
      },
      guests
    );
  }

  function journeyPick() {
    if (!window.HSBuddy || !window.ReadingMascot) {
      return { characterId: READING_LEAD, name: "Owl", isLead: true };
    }
    return HSBuddy.resolve(SUBJECT, buddyRoster(), READING_LEAD);
  }

  /* Chosen journey buddy for greetings, map lead, and celebrations (not live play). */
  function journeyBuddy(pose, extra) {
    var pick = journeyPick();
    if (pick.isLead) return mascotWrap(pose, extra);
    var usePose = pose;
    if (window.ReadingMascot && ReadingMascot.guestPose && !ReadingMascot.guestPose(pose)) {
      usePose = "sit";
    }
    return mascotWrap(usePose, extra, pick.characterId);
  }

  function companionBadge() {
    if (!window.HSBuddy || !window.ReadingMascot) return "";
    var pick = journeyPick();
    var src = pick.isLead
      ? ReadingMascot.poseSrc("sit")
      : ReadingMascot.guestSrc
        ? ReadingMascot.guestSrc(pick.characterId, "sit")
        : "assets/mascot/guests/" + pick.characterId + "/sit.png";
    return HSBuddy.badgeHTML({
      src: src,
      name: pick.name,
      alt: pick.name,
      kicker: "Garden buddy"
    });
  }

  var buddyRedraw = null;
  function openBuddyPicker() {
    if (!window.HSBuddy || !window.ReadingMascot) return;
    HSBuddy.openSheet({
      appId: SUBJECT,
      roster: buddyRoster(),
      leadId: READING_LEAD,
      cssHref: new URL("../kit/buddy-picker.css", location.href).href,
      onSave: function () {
        if (typeof buddyRedraw === "function") buddyRedraw();
      }
    });
  }
  try { window.__HS_BUDDY_OPEN = openBuddyPicker; } catch (e) {}


  function poseForScreen(screen) {
    if (window.ReadingMascot && ReadingMascot.poseForScreen) return ReadingMascot.poseForScreen(screen);
    return "sit";
  }

  function poseForBed(bed) {
    if (window.ReadingMascot && ReadingMascot.poseForBed) return ReadingMascot.poseForBed(bed);
    return "lantern";
  }

  function poseForUnit(unit) {
    if (window.ReadingMascot && ReadingMascot.poseForUnit) return ReadingMascot.poseForUnit(unit);
    return "lantern";
  }

  function loadScript(src) {
    return new Promise(function (resolve) {
      const el = document.createElement("script");
      el.src = src;
      el.onload = resolve;
      el.onerror = resolve;
      document.head.appendChild(el);
    });
  }
  async function loadKitStandalone() {
    if (inRunner()) return;
    if (hs().getBand && hs().speak && hs().playCue && hs().readProgress) return;
    const kit = new URL("../../kit/", location.href);
    await loadScript(new URL("audio.js", kit).href);
    await loadScript(new URL("tts.js", kit).href);
    await loadScript(new URL("progress.js", kit).href);
  }
  async function boot() {
    const host = document.getElementById("reading-root");
    if (!host) return;
    if (!inRunner()) {
      await loadKitStandalone();
      window.HS = window.HS || {};
      HS.appBase = HS.appBase || new URL("./", location.href).href;
      HS.subject = SUBJECT;
      document.documentElement.dataset.appBase = HS.appBase;
      if (!muteBound && typeof HS.followMute === "function") {
        HS.followMute(applyMute);
        muteBound = true;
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

    const b = band();
    document.documentElement.dataset.readingBand = b || "";
    if (!b) {
      showPicker(host);
      return;
    }
    if (b === "baby") {
      host.className = "garden band-baby";
      host.innerHTML =
        '<div class="garden-intro"><h1>Garden rest</h1><p>No garden lessons for this band yet. Open another home, or switch the plot.</p>' +
        (inRunner() ? "" : '<p class="garden-switch"><button type="button" id="switch-plot">Switch plot</button></p>') +
        "</div>";
      const sw = document.getElementById("switch-plot");
      if (sw)
        sw.onclick = function () {
          try {
            localStorage.removeItem("hs.band");
          } catch (e) {}
          showPicker(host);
        };
      return;
    }

    const pre = window.__GARDEN_PRE;
    const usePre = pre && pre.band === b;
    const load = (window.HS && HS.loading) || null;
    const loadToken = load
      ? load.begin({ id: "reading-boot", label: "Loading lessons…", timeoutMs: 25000 })
      : null;
    let data;
    let manifest;
    let catalog;
    try {
      const packed = await Promise.all([
        usePre
          ? pre.data
          : fetch(url("data/" + b + ".json")).then(function (r) {
              if (!r.ok) throw new Error("no data");
              return r.json();
            }),
        usePre
          ? pre.images
          : fetch(url("images.json")).then(function (r) {
              return r.json();
            }),
        usePre
          ? pre.books
          : fetch(url("data/books.json")).then(function (r) {
              return r.json();
            }),
      ]);
      data = packed[0];
      manifest = packed[1];
      catalog = packed[2];
    } catch (err) {
      if (load && loadToken) load.end(loadToken);
      throw err;
    }
    if (load && loadToken) load.end(loadToken);
    const img = imgFor(manifest);
    const bookMeta = catalog.books || [];
    const progress = (hs().readProgress && hs().readProgress(SUBJECT)) || readProgressLocal();
    progress.band = b;
    progress.blooms = progress.blooms || 0;
    progress.stamps = progress.stamps || [];
    progress.bedsDone = progress.bedsDone || {};
    progress.booksRead = progress.booksRead || [];
    progress.totalMinutes = progress.totalMinutes || 0;
    if (progress.soundsDone) progress.bedsDone.sounds = true;
    let journey =
      window.ReadingJourney && ReadingJourney.read
        ? ReadingJourney.read(progress)
        : { xp: 0, streak: 0, onboarded: true, introSeen: true, history: [], placed: {}, dailyGoal: 5 };
    if (window.ReadingJourney && ReadingJourney.writeInto) ReadingJourney.writeInto(progress, journey);
    let lastClearOpts = null;

    function save() {
      if (window.ReadingJourney && ReadingJourney.writeInto) ReadingJourney.writeInto(progress, journey);
      progress.updatedAt = new Date().toISOString();
      if (hs().writeProgress) hs().writeProgress(SUBJECT, progress);
      else {
        try {
          const key = hs().progressKey ? hs().progressKey(SUBJECT) : "hs.progress.standalone." + SUBJECT;
          localStorage.setItem(key, JSON.stringify(progress));
        } catch (e) {}
      }
    }

    function awardXp(amount, entry) {
      if (window.ReadingJourney && ReadingJourney.award) {
        journey = ReadingJourney.award(journey, amount, entry);
      } else {
        journey.xp = (journey.xp || 0) + (amount || 0);
      }
      save();
    }

    function windSvg(count) {
      const n = Math.max(1, Number(count) || 1);
      const h = 28 + n * 108;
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
        x = side === 0 ? 72 : side === 2 ? 228 : 150;
        y = 46 + i * 108;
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
        '<svg class="unit-wind" viewBox="0 0 300 ' +
        h +
        '" preserveAspectRatio="none" aria-hidden="true"><path d="' +
        d +
        '"/></svg>'
      );
    }

    function mapLandmarks() {
      return (
        '<svg class="journey-landmarks" viewBox="0 0 300 420" aria-hidden="true">' +
        '<g fill="none" stroke="#6b3f24" stroke-width="2" opacity="0.35">' +
        '<path d="M36 48 l10 28 h-20 z"/><line x1="36" y1="76" x2="36" y2="110"/>' +
        '<path d="M260 160 l12 22 h-24 z"/><line x1="260" y1="182" x2="260" y2="220"/>' +
        '<rect x="48" y="250" width="18" height="14" rx="2"/><line x1="57" y1="264" x2="57" y2="300"/>' +
        '<path d="M240 320 l8 18 h-16 z"/><line x1="240" y1="338" x2="240" y2="370"/>' +
        "</g>" +
        '<g fill="#d4893a" opacity="0.55">' +
        '<circle cx="90" cy="200" r="4"/><circle cx="210" cy="90" r="3"/><circle cx="120" cy="340" r="3"/>' +
        "</g></svg>"
      );
    }

    function lessonBedArt(bed, cls, alt) {
      const slot = (bed && (bed.slot || bed.id)) || "sounds";
      if (window.GardenArt && GardenArt.bed) {
        return GardenArt.bed(cls || "lesson-bed", alt || (bed && bed.title) || "Garden plot", slot);
      }
      const kind =
        window.GardenArt && GardenArt.lessonKind ? GardenArt.lessonKind(slot) : String(slot).replace(/^bed-/, "");
      return (
        '<img class="lesson-bed ' +
        (cls || "") +
        '" src="' +
        url("assets/lessons/" + kind + ".png") +
        '" width="128" height="128" alt="' +
        esc(alt || (bed && bed.title) || "Garden plot") +
        '" decoding="async" loading="eager">'
      );
    }

    function nodeIcon(bed, state) {
      const badge =
        state === "locked"
          ? '<img class="node-lock" src="' + url("assets/ui/ui-lock.png") + '" width="16" height="16" alt="" decoding="async">'
          : state === "completed" || state === "done"
            ? '<img class="node-check" src="' + url("assets/ui/ui-check-badge.png") + '" width="28" height="28" alt="" decoding="async">'
            : "";
      return (
        '<span class="node-ico node-ico-bed' +
        (state === "locked" ? " is-locked-art" : "") +
        '" aria-hidden="true">' +
        lessonBedArt(bed, "node-bed-art", bed.title || "Garden plot") +
        badge +
        "</span>"
      );
    }

    function openBed(bed) {
      speak(bed.audioText || bed.title);
      if (bed.kind === "books") listBooks();
      else if (bed.kind === "timer") timer(bed);
      else if (bed.kind === "comprehend") startComprehend();
      else startItems(bed);
    }

    function showGate(bed, reason) {
      host.className = "garden band-" + b + " journey-stage";
      host.dataset.screen = "journey";
      host.innerHTML =
        '<div class="stage journey-stage"><div class="sheet gate-pop" id="gate-pop" role="dialog" aria-labelledby="gate-hint">' +
        mascotWrap(poseForScreen("gate")) +
        '<p class="gate-hint" id="gate-hint">' +
        esc(reason || "Finish the plot before this one first.") +
        "</p>" +
        '<button type="button" class="btn-secondary" id="gate-back">Back to map</button>' +
        (journey.skill === "played"
          ? '<button type="button" class="btn-primary testout-btn" id="gate-testout" data-id="' +
            esc(bed.id) +
            '">Test out</button>'
          : "") +
        "</div></div>";
      document.getElementById("gate-back").onclick = home;
      const testBtn = document.getElementById("gate-testout");
      if (testBtn) {
        testBtn.onclick = function () {
          journey.placed = journey.placed || {};
          journey.placed[bed.id] = true;
          awardXp(10, { kind: "testout", id: bed.id, title: bed.title || bed.id });
          openBed(bed);
        };
      }
    }

    function showOnboard() {
      const step = Number(host.dataset.onboardStep) || 0;
      const pick = journeyPick();
      const greetCta =
        window.HSBuddy && step <= 0
          ? HSBuddy.greetingCTAHTML("reading-buddy-greet")
          : "";
      host.className = "garden band-" + b + " onboard-stage";
      host.dataset.screen = "onboard";
      let body = "";
      if (step <= 0) {
        body =
          journeyBuddy(poseForScreen("onboard0"), "mascot-hero") +
          '<p class="onboard-kicker">Hi</p>' +
          "<p>Garden reading with " +
          esc(pick.name) +
          ". Sounds first — then books.</p>" +
          greetCta +
          '<button type="button" class="btn-primary" id="onboard-next">Continue</button>';
      } else if (step === 1) {
        body =
          journeyBuddy(poseForScreen("onboard1")) +
          '<p class="onboard-kicker">Daily goal</p>' +
          '<div class="goal-row">' +
          [3, 5, 10]
            .map(function (g) {
              return (
                '<button type="button" class="goal-card" data-goal="' +
                g +
                '"><strong>' +
                g +
                "</strong><span>min</span></button>"
              );
            })
            .join("") +
          "</div>";
      } else {
        body =
          journeyBuddy(poseForScreen("onboard2")) +
          '<p class="onboard-kicker">Starting point</p>' +
          '<div class="skill-row">' +
          '<button type="button" class="skill-card" id="skill-new" data-skill="new"><strong>Brand new</strong><span>Start at the first plot</span></button>' +
          '<button type="button" class="skill-card" id="skill-played" data-skill="played"><strong>I have read before</strong><span>Allow test-out on locked plots</span></button>' +
          "</div>";
      }
      host.innerHTML =
        '<div class="stage onboard-stage"><div class="sheet" id="onboard">' +
        topChrome("") +
        '<button type="button" class="onboard-skip" id="onboard-skip">Skip</button>' +
        body +
        "</div></div>";
      bindDeskChrome();
      function finishOnboard(skill) {
        journey.onboarded = true;
        journey.introSeen = false;
        if (skill) journey.skill = skill;
        save();
        home();
      }
      const skip = document.getElementById("onboard-skip");
      if (skip) skip.onclick = function () {
        finishOnboard(journey.skill || "new");
      };
      const next = document.getElementById("onboard-next");
      if (next)
        next.onclick = function () {
          host.dataset.onboardStep = "1";
          showOnboard();
        };
      host.querySelectorAll(".goal-card").forEach(function (btn) {
        btn.onclick = function () {
          journey.dailyGoal = Number(btn.getAttribute("data-goal")) || 5;
          host.dataset.onboardStep = "2";
          showOnboard();
        };
      });
      const skillNew = document.getElementById("skill-new");
      const skillPlayed = document.getElementById("skill-played");
      if (skillNew)
        skillNew.onclick = function () {
          finishOnboard("new");
        };
      if (skillPlayed)
        skillPlayed.onclick = function () {
          finishOnboard("played");
        };
      const greetBuddy = document.getElementById("reading-buddy-greet");
      if (greetBuddy) {
        greetBuddy.onclick = function () {
          openBuddyPicker();
        };
      }
    }

    function showHistory() {
      host.className = "garden band-" + b + " history-stage";
      host.dataset.screen = "history";
      const rows = (journey.history || []).slice(0, 12);
      const emptyPose = rows.length ? poseForScreen("history") : poseForScreen("historyEmpty");
      let list = "";
      if (!rows.length) {
        list = '<p class="hist-focus">No past results yet. Tend a plot, then check back.</p>';
      } else {
        list =
          '<ul class="hist-list">' +
          rows
            .map(function (row) {
              return (
                '<li class="hist-row"><strong>' +
                esc(row.title || row.id) +
                "</strong><span>+" +
                esc(row.xp || 0) +
                " XP</span></li>"
              );
            })
            .join("") +
          "</ul>";
      }
      host.innerHTML =
        '<div class="stage history-stage"><div class="sheet" id="history">' +
        topChrome('<button type="button" class="home-back btn-secondary" id="hist-back">Map</button>') +
        journeyBuddy(emptyPose) +
        companionBadge() +
        "<h1>Past results</h1>" +
        list +
        '<button type="button" class="btn-primary" id="hist-home">Back to Journey</button>' +
        "</div></div>";
      bindDeskChrome();
      document.getElementById("hist-back").onclick = home;
      document.getElementById("hist-home").onclick = home;
    }

    function showClear(opts) {
      const unitDone = !!opts.unitDone;
      const pose = unitDone
        ? poseForScreen("clearUnit")
        : opts.encourage
          ? poseForScreen("clearRetry")
          : poseForScreen("clear");
      const title = opts.title || (unitDone ? "Unit complete" : "Plot clear");
      const msg = opts.msg || "That plot is tended.";
      lastClearOpts = opts;
      host.className = "garden band-" + b + " celebrate-stage";
      host.dataset.screen = "celebrate";
      host.innerHTML =
        '<div class="stage celebrate-stage"><div class="sheet" id="celebrate">' +
        '<div class="celebrate ' +
        (unitDone ? "celebrate-unit" : opts.encourage ? "celebrate-retry" : "celebrate-lesson") +
        '" role="status">' +
        (unitDone ? '<span class="celebrate-burst" aria-hidden="true"></span>' : "") +
        journeyBuddy(pose, opts.encourage ? "mascot-retry" : "") +
        companionBadge() +
        "<h1>" +
        esc(title) +
        "</h1><p>" +
        esc(msg) +
        "</p>" +
        (opts.xp
          ? '<p class="celebrate-xp">+' + esc(opts.xp) + " XP · streak " + esc(journey.streak || 0) + "</p>"
          : "") +
        '<button type="button" class="btn-primary" id="clear-continue">Continue</button>' +
        (unitDone
          ? '<button type="button" class="btn-secondary" id="clear-pause">Pause on map</button>'
          : "") +
        '<button type="button" class="history-link" id="clear-history">Past results</button>' +
        "</div></div></div>";
      document.getElementById("clear-continue").onclick = function () {
        if (opts.next) opts.next();
        else home();
      };
      const pause = document.getElementById("clear-pause");
      if (pause) pause.onclick = home;
      document.getElementById("clear-history").onclick = showHistory;
    }

    function allBedsDone() {
      const beds = data.beds || [];
      if (!beds.length) return false;
      return beds.every(function (bed) {
        return progress.bedsDone[bed.id] || (journey.placed && journey.placed[bed.id]);
      });
    }
    function readProgressLocal() {
      try {
        const key = hs().progressKey ? hs().progressKey(SUBJECT) : "hs.progress.standalone." + SUBJECT;
        return JSON.parse(localStorage.getItem(key) || "{}");
      } catch (e) {
        return {};
      }
    }
    function bedById(id) {
      return (data.beds || []).find(function (x) {
        return x.id === id;
      });
    }
    function titleOfBook(id) {
      const m = bookMeta.find(function (x) {
        return x.id === id;
      });
      return m ? m.title : id;
    }
    function bedLocked(bed) {
      if (!bed || !bed.requires) return null;
      if (progress.bedsDone[bed.requires]) return null;
      const need = bedById(bed.requires);
      return "Finish " + ((need && need.title) || bed.requires) + " first";
    }
    function bookLocked(id) {
      const meta = bookMeta.find(function (x) {
        return x.id === id;
      });
      if (!meta) return "Missing book";
      if (data.unlockAllBooks) return null;
      const free = data.unlockLevels || [];
      if (free.indexOf(meta.level) !== -1) return null;
      const bedNeed = meta.requiresBed;
      if (bedNeed && bedById(bedNeed) && !progress.bedsDone[bedNeed]) {
        const bd = bedById(bedNeed);
        return "Finish " + ((bd && bd.title) || bedNeed) + " first";
      }
      if (meta.requires && progress.booksRead.indexOf(meta.requires) === -1) {
        const prev = bookMeta.find(function (x) {
          return x.id === meta.requires;
        });
        if (prev && free.indexOf(prev.level) !== -1) return null;
        if (prev && (data.books || []).indexOf(prev.id) === -1) return null;
        return "Read " + titleOfBook(meta.requires) + " first";
      }
      return null;
    }
    function addStamp(id) {
      if (progress.stamps.indexOf(id) === -1) progress.stamps.push(id);
    }
    function guestForBed(bed) {
      if (!bed) return "";
      const beds = data.beds || [];
      const groups =
        window.ReadingJourney && ReadingJourney.unitGroups
          ? ReadingJourney.unitGroups(beds)
          : [];
      let i;
      let j;
      let unit;
      for (i = 0; i < groups.length; i++) {
        unit = groups[i];
        for (j = 0; j < (unit.beds || []).length; j++) {
          if (unit.beds[j] && unit.beds[j].id === bed.id) return guestForUnit(unit);
        }
      }
      return "";
    }

    function finishBed(bed) {
      progress.bedsDone[bed.id] = true;
      if (bed.id === "sounds") progress.soundsDone = true;
      progress.blooms += 1;
      addStamp(bed.id);
      const xp = (window.ReadingJourney && ReadingJourney.XP_PER_BLOOM) || 15;
      awardXp(xp, { kind: "plot", id: bed.id, title: bed.title || bed.id });
      cue("bloom");
      const unitDone = allBedsDone();
      showClear({
        unitDone: unitDone,
        title: unitDone ? "Garden complete" : "Plot clear",
        msg: (bed.title || "That plot") + (unitDone ? " — every plot on this band blooms." : " blooms."),
        xp: xp,
        guest: guestForBed(bed),
        next: home,
      });
    }
    function itemsFor(bed) {
      return (data.items || []).filter(function (it) {
        return (it.bed || "sounds") === bed.id;
      });
    }
    function muteBtn() {
      if (inRunner()) return "";
      return (
        '<button type="button" class="garden-mute" id="mute-btn" aria-pressed="' +
        (muted() ? "true" : "false") +
        '">' +
        (muted() ? "Sound off" : "Sound on") +
        "</button>"
      );
    }
    function switchPlotBtn() {
      if (inRunner()) return "";
      return '<button type="button" id="switch-plot">Switch plot</button>';
    }
    function phoneChrome() {
      return window.matchMedia && window.matchMedia("(max-width: 719px)").matches;
    }
    function menuBars() {
      return '<span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>';
    }
    function extraBtns(more) {
      const bits = [];
      const mute = muteBtn();
      const sw = switchPlotBtn();
      if (mute) bits.push(mute);
      if (sw) bits.push(sw);
      if (window.HSBuddy) bits.push(HSBuddy.menuButtonHTML("reading-buddy-pick", "Pick your character"));
      if (more) bits.push(more);
      return bits.join("");
    }
    function topChrome(primary, more) {
      const extras = extraBtns(more);
      const phone = phoneChrome();
      let trailing = extras;
      if (phone && extras) {
        trailing =
          '<button type="button" class="garden-menu-btn" id="garden-menu" aria-expanded="false" aria-controls="garden-menu-drawer" aria-label="Open menu">' +
          menuBars() +
          "</button>" +
          '<div id="garden-menu-drawer" class="garden-menu-drawer" hidden role="dialog" aria-modal="true" aria-labelledby="garden-menu-title">' +
          '<p id="garden-menu-title" class="garden-menu-title">Garden menu</p>' +
          '<div data-hs-pwa-slot class="hs-pwa-slot"></div>' +
          extras +
          "</div>";
      }
      if (!primary && !trailing) return "";
      return (
        '<div class="garden-toolbar garden-toolbar-top' +
        (primary ? "" : " garden-toolbar-home") +
        '">' +
        (primary || "") +
        trailing +
        "</div>"
      );
    }
    function bindMenu() {
      const btn = document.getElementById("garden-menu");
      const drawer = document.getElementById("garden-menu-drawer");
      if (!btn || !drawer) return;
      function setOpen(on) {
        drawer.hidden = !on;
        btn.setAttribute("aria-expanded", on ? "true" : "false");
        btn.setAttribute("aria-label", on ? "Close menu" : "Open menu");
        if (on) {
          const first = drawer.querySelector("button");
          if (first) first.focus();
          else drawer.focus();
        }
      }
      btn.onclick = function (ev) {
        ev.stopPropagation();
        setOpen(drawer.hidden);
      };
      drawer.setAttribute("tabindex", "-1");
      const bar = btn.closest(".garden-toolbar-top");
      function onEsc(ev) {
        if (ev.key !== "Escape" || drawer.hidden) return;
        ev.preventDefault();
        setOpen(false);
        btn.focus();
      }
      drawer.addEventListener("keydown", onEsc);
      if (bar) bar.addEventListener("keydown", onEsc);
    }
    function bindSwitch() {
      const sw = document.getElementById("switch-plot");
      if (!sw) return;
      sw.onclick = function () {
        try {
          localStorage.removeItem("hs.band");
        } catch (e) {}
        showPicker(host);
      };
    }
    function lampMark() {
      return window.GardenArt && GardenArt.lamp ? GardenArt.lamp("garden-lamp") : "";
    }
    function bindMute() {
      const btn = document.getElementById("mute-btn");
      if (!btn) return;
      btn.onclick = function () {
        if (hs().toggleMute) hs().toggleMute();
        else setMuted(!muted());
        btn.setAttribute("aria-pressed", muted() ? "true" : "false");
        btn.textContent = muted() ? "Sound off" : "Sound on";
      };
    }
    function bindBuddyPick() {
      const btn = document.getElementById("reading-buddy-pick");
      if (!btn) return;
      btn.onclick = function () {
        const drawer = document.getElementById("garden-menu-drawer");
        const menuBtn = document.getElementById("garden-menu");
        if (drawer && !drawer.hidden) {
          drawer.hidden = true;
          if (menuBtn) {
            menuBtn.setAttribute("aria-expanded", "false");
            menuBtn.setAttribute("aria-label", "Open menu");
          }
        }
        openBuddyPicker();
      };
    }
    function bindDeskChrome() {
      bindMenu();
      bindMute();
      bindSwitch();
      bindBuddyPick();
    }

    function home() {
      window.scrollTo(0, 0);
      silence();
      if (!journey.onboarded) {
        if (inRunner()) {
          journey.onboarded = true;
          journey.introSeen = true;
          save();
        } else {
          host.dataset.onboardStep = "0";
          showOnboard();
          return;
        }
      }
      host.className = "garden band-" + b + " journey-stage";
      host.dataset.screen = "journey";
      const beds = data.beds || [];
      const activeBed =
        window.ReadingJourney && ReadingJourney.nextOpenBed
          ? ReadingJourney.nextOpenBed(progress, beds)
          : beds.find(function (bed) {
              return !progress.bedsDone[bed.id] && !bedLocked(bed);
            });
      const activeId = activeBed ? activeBed.id : "";
      const pathProg =
        window.ReadingJourney && ReadingJourney.pathProgress
          ? ReadingJourney.pathProgress(progress, beds)
          : { done: 0, total: beds.length, pct: 0, endowed: false };
      const groups =
        window.ReadingJourney && ReadingJourney.unitGroups
          ? ReadingJourney.unitGroups(beds)
          : [{ id: 0, title: "Garden path", tone: 0, beds: beds }];
      const meterLabel = pathProg.endowed
        ? "Head start · " + pathProg.done + " of " + pathProg.total
        : pathProg.done + " of " + pathProg.total + " · " + pathProg.pct + "%";
      let pathHtml = "";
      let perchCount = 0;
      groups.forEach(function (unit) {
        const items = unit.beds || [];
        const unitGuest = guestForUnit(unit);
        const unlocked = items.some(function (bed) {
          const info =
            window.ReadingJourney && ReadingJourney.nodeState
              ? ReadingJourney.nodeState(bed, progress, activeId)
              : { state: bedLocked(bed) ? "locked" : "open" };
          return info.state !== "locked";
        });
        const tallyDone = items.filter(function (bed) {
          return progress.bedsDone[bed.id] || (journey.placed && journey.placed[bed.id]);
        }).length;
        pathHtml +=
          '<section class="journey-unit' +
          (unlocked ? "" : " is-locked") +
          (unitGuest ? " has-guest" : "") +
          '" data-unit="' +
          unit.id +
          '"' +
          (unitGuest ? ' data-guest="' + esc(unitGuest) + '"' : "") +
          ">" +
          '<header class="unit-banner unit-tone-' +
          (unit.tone % 4) +
          '">' +
          '<span class="unit-num">' +
          unit.id +
          "</span><strong>Unit " +
          unit.id +
          " · " +
          esc(unit.title) +
          '</strong><span class="unit-tally">' +
          tallyDone +
          "/" +
          items.length +
          "</span></header>" +
          windSvg(items.length) +
          '<ol class="unit-nodes">';
        items.forEach(function (bed, idx) {
          const info =
            window.ReadingJourney && ReadingJourney.nodeState
              ? ReadingJourney.nodeState(bed, progress, activeId)
              : {
                  state: progress.bedsDone[bed.id]
                    ? "completed"
                    : bedLocked(bed)
                      ? "locked"
                      : bed.id === activeId
                        ? "active"
                        : "open",
                };
          const side = ["is-left", "is-mid", "is-right", "is-mid"][idx % 4];
          const bid = bed.id === "sounds" ? "go-sounds" : "go-" + bed.id;
          const cls =
            "journey-node " + side + " is-" + info.state + (bed.kind === "books" ? " is-finale" : "");
          pathHtml +=
            '<li class="' +
            cls +
            '" data-state="' +
            info.state +
            '" data-id="' +
            esc(bed.id) +
            '">' +
            '<button type="button" class="node-btn" id="' +
            bid +
            '" data-act="' +
            (info.state === "locked" ? "lesson-gate" : "pick-plot") +
            '" data-id="' +
            esc(bed.id) +
            '" aria-label="' +
            esc(bed.title) +
            (info.state === "locked" ? ". Locked" : "") +
            '">' +
            (info.state === "active" ? '<span class="start-pill">START</span>' : "") +
            nodeIcon(bed, info.state) +
            '<span class="node-title">' +
            esc(bed.title) +
            "</span></button></li>";
          if (idx === 1 || (items.length > 3 && idx === items.length - 2)) {
            perchCount += 1;
            const perchGuest = guestForBed(bed) || unitGuest;
            /* Guests only have sit; lead perches use distinct bed poses. */
            const perchPose = perchGuest ? "sit" : poseForBed(bed);
            pathHtml +=
              '<li class="owl-perch is-' +
              side +
              (perchGuest && perchPose === "sit" ? " is-guest" : "") +
              '" aria-hidden="true">' +
              mascotWrap(perchPose, "owl-perch-art", perchPose === "sit" ? perchGuest : "") +
              "</li>";
          }
        });
        pathHtml += "</ol></section>";
      });
      const pose = journey.introSeen ? poseForScreen("map") : poseForScreen("mapIntro");
      host.innerHTML =
        (phoneChrome() ? topChrome("") : "") +
        '<div class="stage journey-stage"><div class="sheet" id="journey">' +
        (!phoneChrome()
          ? '<div class="garden-desk-tools journey-tools">' +
            lampMark() +
            extraBtns() +
            "</div>"
          : "") +
        '<div class="journey-hud" role="group" aria-label="Journey progress">' +
        '<span class="streak-flame" id="streak-flame" aria-label="Day streak ' +
        esc(journey.streak || 0) +
        '"><span aria-hidden="true">★</span> ' +
        esc(journey.streak || 0) +
        '</span><span class="xp-chip" id="xp-chip">XP ' +
        esc(journey.xp || 0) +
        '</span><span class="goal-chip" id="goal-chip" title="Daily goal">' +
        esc(journey.dailyGoal || 5) +
        ' min</span><button type="button" class="history-chip" id="journey-history" aria-label="Past results" title="Past results">Past</button>' +
        "</div>" +
        '<div class="path-meter top-meter" id="path-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' +
        esc(pathProg.total) +
        '" aria-valuenow="' +
        esc(pathProg.done) +
        '" aria-label="' +
        esc(meterLabel) +
        '"><span class="path-meter-fill" style="--fill-scale:' +
        esc((Number(pathProg.pct) || 0) / 100) +
        '"></span><span class="path-meter-shine" aria-hidden="true"></span><span class="path-meter-label">' +
        esc(meterLabel) +
        "</span></div>" +
        "<h1>" +
        esc(data.title) +
        "</h1>" +
        (!journey.introSeen
          ? '<div class="journey-intro" id="journey-intro"><p>Follow the winding garden path. The owl waits at the bends.</p>' +
            '<button type="button" class="btn-primary" id="journey-howto">Got it</button></div>'
          : "") +
        '<div class="journey-path-wrap">' +
        '<div class="journey-lead">' +
        '<div class="journey-mascot">' +
        journeyBuddy(pose) +
        "</div>" +
        companionBadge() +
        "</div>" +
        '<div class="journey-map">' +
        mapLandmarks() +
        '<div class="garden-path journey-path" id="journey-path">' +
        pathHtml +
        "</div></div></div>" +
        '<p class="garden-blooms sr-only">' +
        bloomLabel(progress.blooms) +
        " · " +
        stampLabel(progress.stamps.length || 0) +
        "</p></div></div>";
      bindDeskChrome();
      const hist = document.getElementById("journey-history");
      if (hist) hist.onclick = showHistory;
      const howto = document.getElementById("journey-howto");
      if (howto)
        howto.onclick = function () {
          journey.introSeen = true;
          save();
          home();
        };
      beds.forEach(function (bed) {
        const bid = bed.id === "sounds" ? "go-sounds" : "go-" + bed.id;
        const btn = document.getElementById(bid);
        if (!btn) return;
        btn.onclick = function () {
          const lock = bedLocked(bed);
          const placed = journey.placed && journey.placed[bed.id];
          if (lock && !placed && !progress.bedsDone[bed.id]) {
            showGate(bed, lock);
            return;
          }
          openBed(bed);
        };
      });
      if (!journey.introSeen) speak("Follow the winding garden path.");
      else speak(data.intro.audioText);
    }

    function startItems(bed) {
      const items = itemsFor(bed);
      let itemIndex = 0;
      function chrome(hearLabel) {
        return topChrome(
          '<button type="button" id="back-home">Garden</button>' +
            (hearLabel
              ? '<button type="button" class="garden-hear" id="hear">' + hearLabel + "</button>"
              : "")
        );
      }
      function bindChrome() {
        document.getElementById("back-home").onclick = home;
        bindDeskChrome();
      }
      function nextItem() {
        itemIndex += 1;
        show();
      }
      function show() {
        window.scrollTo(0, 0);
        host.className = "garden band-" + b + " garden-drill";
        host.dataset.screen = "drill";
        const item = items[itemIndex];
        if (!item) {
          finishBed(bed);
          return;
        }
        const expect = item.answer || item.blend;
        const isSound = bed.kind === "sounds" || (!item.kind && item.phoneme);
        const isBlend = !!(item.sounds && item.sounds.length) && !item.kind;

        if (isBlend) {
          const sounds = item.sounds || [];
          const line = phonemeLine(sounds);
          host.innerHTML =
            chrome("Hear the sounds") +
            '<div class="garden-prompt">' +
            lessonBedArt(bed, "lesson-bed-header", bed.title) +
            "<h2>Blend</h2><p>Tap each seed in order, then blend.</p></div>" +
            '<div class="garden-seeds" id="seeds">' +
            sounds
              .map(function (g, idx) {
                return (
                  '<button type="button" data-i="' +
                  idx +
                  '"><span class="garden-letter">' +
                  esc(graphemeLabel(g)) +
                  "</span></button>"
                );
              })
              .join("") +
            '</div><p class="garden-status" id="st">Listen. Then tap the seeds.</p>';
          bindChrome();
          let next = 0;
          const seeds = host.querySelectorAll("#seeds button");
          function hearSounds() {
            cue("bee");
            speak(line, { rate: 0.62 });
          }
          document.getElementById("hear").onclick = hearSounds;
          hearSounds();
          host.querySelector("#seeds").onclick = function (ev) {
            const btn = ev.target.closest("button[data-i]");
            if (!btn) return;
            const idx = Number(btn.getAttribute("data-i"));
            const st = document.getElementById("st");
            if (idx === next) {
              btn.classList.add("is-right");
              speak(phonemeOf(sounds[idx]), { rate: 0.6 });
              next += 1;
              if (next >= sounds.length) {
                cue("bloom");
                st.textContent = "Blend: " + (item.blend || expect);
                speak((item.blend || expect) + ".", { rate: 0.85 });
                setTimeout(nextItem, wait() + 500);
              }
            } else {
              cue("rustle");
              st.textContent = "Start at the first seed. Listen again.";
              next = 0;
              seeds.forEach(function (b) {
                b.classList.remove("is-right", "is-on");
              });
              speak(line, { rate: 0.62 });
            }
          };
          return;
        }

        const choices = item.choices || [];
        let promptHtml = "";
        let autoSpeak = item.audioText || "";
        let rate = 0.75;
        let hearLabel = "Hear it";
        if (isSound) {
          promptHtml =
            lessonBedArt(bed, "lesson-bed-header", bed.title) +
            img("bee", "garden-bee") +
            "<h2>Find the sound</h2>" +
            "<p>The bee says a sound — not a letter name. Tap the picture.</p>" +
            '<p class="garden-count">Sound ' +
            (itemIndex + 1) +
            " of " +
            items.length +
            "</p>";
          autoSpeak = item.audioText || item.phoneme || phonemeOf(expect);
          rate = 0.65;
          hearLabel = "Hear the sound";
        } else if (item.kind === "helper" || item.kind === "sight") {
          promptHtml =
            lessonBedArt(bed, "lesson-bed-header", bed.title) +
            "<h2>Helper word</h2><p>" +
            esc(item.prompt || "Look and say. This word is not sounded out letter by letter.") +
            "</p>";
          autoSpeak = item.audioText || expect;
          hearLabel = "Hear it";
        } else if (item.kind === "vocab" || bed.kind === "vocab") {
          promptHtml =
            lessonBedArt(bed, "lesson-bed-header", bed.title) +
            "<h2>" +
            esc(item.word || "Vocabulary bloom") +
            "</h2><p>" +
            esc(item.prompt || "What does this garden word mean?") +
            "</p>";
          autoSpeak = item.audioText || item.word;
          hearLabel = "Hear the word";
        } else {
          promptHtml =
            lessonBedArt(bed, "lesson-bed-header", bed.title) +
            "<h2>" +
            esc(bed.title || "Garden") +
            "</h2><p>" +
            esc(item.prompt || "") +
            "</p>";
          autoSpeak = item.audioText || expect;
        }
        const choiceHtml = choices
          .map(function (c) {
            const flower = isSound ? img("flower-" + c, "garden-sound") : "";
            const letter = isSound
              ? '<span class="garden-letter">' + esc(c) + "</span>"
              : esc(c);
            return '<button type="button" class="garden-sound" data-v="' + esc(c) + '">' + flower + letter + "</button>";
          })
          .join("");
        host.innerHTML =
          chrome(hearLabel) +
          '<div class="garden-prompt">' +
          promptHtml +
          "</div>" +
          '<div class="garden-flowers' +
          (choices.length > 2 ? " cols-3" : "") +
          '" id="choices">' +
          choiceHtml +
          '</div><p class="garden-status" id="st"></p>';
        bindChrome();
        const hear = document.getElementById("hear");
        if (hear)
          hear.onclick = function () {
            cue("bee");
            speak(autoSpeak, { rate: rate });
          };
        cue("bee");
        speak(autoSpeak, { rate: rate });
        document.getElementById("choices").onclick = function (ev) {
          const btn = ev.target.closest("button[data-v]");
          if (!btn) return;
          const st = document.getElementById("st");
          if (btn.getAttribute("data-v") === expect) {
            btn.classList.add("is-right");
            cue("bloom");
            st.textContent = isSound ? "That picture is " + expect + "." : "That bed blooms.";
            if (item.kind === "vocab") speak(expect, { rate: 0.9 });
            setTimeout(nextItem, wait());
          } else {
            btn.classList.add("is-wrong");
            cue("rustle");
            st.textContent = "Try another flower. Listen again.";
            speak(autoSpeak, { rate: 0.65 });
          }
        };
      }
      show();
    }

    function metaOfBook(id) {
      return (
        bookMeta.find(function (x) {
          return x.id === id;
        }) || { id: id, title: id, coverSlot: id + "-cover", level: "" }
      );
    }
    function levelTitle(level) {
      const lv = (catalog.levels || []).find(function (x) {
        return x.id === level;
      });
      return lv ? lv.title : "";
    }
    function gateFor(id) {
      const meta = metaOfBook(id);
      if (meta.requiresBed && bedById(meta.requiresBed) && !progress.bedsDone[meta.requiresBed]) {
        const bd = bedById(meta.requiresBed);
        return { bed: meta.requiresBed, bedTitle: (bd && bd.title) || meta.requiresBed };
      }
      return null;
    }
    function listBooks(showWarm) {
      host.className = "garden band-" + b;
      const ids = data.books || [];
      const read = progress.booksRead || [];
      const unreadOpen = ids.filter(function (id) {
        return !bookLocked(id) && read.indexOf(id) === -1;
      });
      const readIds = ids.filter(function (id) {
        return read.indexOf(id) !== -1;
      });
      let openIds = unreadOpen;
      let warmNote = "";
      if (!showWarm && unreadOpen.length) {
        const level = metaOfBook(unreadOpen[0]).level;
        openIds = unreadOpen.filter(function (id) {
          return metaOfBook(id).level === level;
        });
        const rest = unreadOpen.length - openIds.length;
        if (rest > 0) warmNote = rest + (rest === 1 ? " warm-up book is" : " warm-up books are") + " also open.";
      }
      let plots = "";
      let nextLine = "";
      if (!openIds.length) {
        const lockedIds = ids.filter(function (id) {
          return bookLocked(id) && read.indexOf(id) === -1;
        });
        const lockedId = lockedIds[0];
        if (lockedId) {
          const meta = metaOfBook(lockedId);
          const gate = gateFor(lockedId);
          const waiting = Math.max(0, lockedIds.length - 1);
          plots =
            '<div class="garden-plot garden-next">' +
            img(meta.coverSlot) +
            "<h2>" +
            esc(meta.title) +
            "</h2><p>" +
            esc(bookLocked(lockedId)) +
            "</p>" +
            (gate
              ? '<button type="button" id="go-gate">Tend ' + esc(gate.bedTitle) + "</button>"
              : "") +
            (waiting
              ? "<p>" + waiting + " more books wait. They stay off this path until this one opens.</p>"
              : "") +
            "</div>";
          if (gate) {
            plots += "";
          }
        } else {
          plots = "<p>Every garden book on this path is already read.</p>";
        }
      } else {
        openIds.forEach(function (id) {
          const meta = metaOfBook(id);
          const levelLabel = levelTitle(meta.level);
          plots +=
            '<div class="garden-plot">' +
            img(meta.coverSlot) +
            '<button type="button" data-book="' +
            esc(id) +
            '">' +
            esc(meta.title) +
            (levelLabel ? " · " + esc(levelLabel) : "") +
            "</button></div>";
        });
        const nextLocked = ids.find(function (id) {
          return bookLocked(id) && read.indexOf(id) === -1;
        });
        if (nextLocked) {
          nextLine = "Next: " + metaOfBook(nextLocked).title + ". " + bookLocked(nextLocked) + ".";
        }
      }
      const readLine = readIds.length
        ? '<p class="garden-read">Already read: ' +
          readIds
            .map(function (id) {
              return esc(metaOfBook(id).title);
            })
            .join(", ") +
          "</p>"
        : "";
      host.innerHTML =
        topChrome('<button type="button" id="back-home">Garden</button>') +
        img("hero", "garden-hero") +
        '<div class="garden-intro">' +
        lessonBedArt({ id: "books", slot: "bed-books", title: "Picture books" }, "lesson-bed-header", "Picture books") +
        "<h1>Garden books</h1><p>The next book is on the path. Tap a word to hear it.</p></div>" +
        '<div class="garden-path" id="book-list">' +
        plots +
        "</div>" +
        (nextLine ? '<p class="garden-next-line">' + esc(nextLine) + "</p>" : "") +
        (warmNote
          ? '<p class="garden-next-line"><button type="button" id="show-warm">' + esc(warmNote) + "</button></p>"
          : "") +
        readLine;
      const list = document.getElementById("book-list");
      if (list)
        list.onclick = function (ev) {
          const btn = ev.target.closest("button[data-book]");
          if (!btn || btn.disabled) return;
          openBook(btn.getAttribute("data-book"));
        };
      document.getElementById("back-home").onclick = home;
      bindDeskChrome();
      const gateBtn = document.getElementById("go-gate");
      if (gateBtn) {
        const lockedId = ids.filter(function (id) {
          return bookLocked(id) && read.indexOf(id) === -1;
        })[0];
        const gate = lockedId ? gateFor(lockedId) : null;
        gateBtn.onclick = function () {
          const bed = gate && bedById(gate.bed);
          if (bed) startItems(bed);
          else home();
        };
      }
      const warm = document.getElementById("show-warm");
      if (warm)
        warm.onclick = function () {
          listBooks(true);
        };
    }

    function openBook(id) {
      GardenReader.open({
        url: url("books/" + id + ".json"),
        host: host,
        speak: speak,
        cue: cue,
        imgFor: img,
        onClose: listBooks,
        onDone: function () {
          progress.blooms += 1;
          if (progress.booksRead.indexOf(id) === -1) progress.booksRead.push(id);
          addStamp(id);
          const xp = (window.ReadingJourney && ReadingJourney.XP_PER_BOOK) || 20;
          awardXp(xp, { kind: "book", id: id, title: titleOfBook(id) });
          cue("bloom");
          showClear({
            title: "Book clear",
            msg: titleOfBook(id) + " is tended.",
            xp: xp,
            guest: "raven",
            next: listBooks,
          });
        },
      });
    }

    function timer(bed) {
      let left = (bed.minutes || data.minutes || 20) * 60;
      const startLeft = left;
      let tick = null;
      function paint(running) {
        const m = Math.floor(left / 60);
        const s = String(left % 60).padStart(2, "0");
        host.className = "garden band-" + b;
        host.innerHTML =
          topChrome(
            '<button type="button" id="t-home">Garden</button>',
            '<button type="button" id="t-books">Books</button>'
          ) +
          img("hero", "garden-hero") +
          '<div class="garden-intro">' +
          lessonBedArt(bed || { id: "timer", title: "Sundial reading" }, "lesson-bed-header", "Sundial reading") +
          "<h1>Sundial reading</h1><p class=\"garden-timer\">" +
          m +
          ":" +
          s +
          "</p><p>A paper book beside you is fine. This sundial is not a test.</p>" +
          '<div class="garden-toolbar">' +
          '<button type="button" id="t-toggle">' +
          (running ? "Pause" : "Start") +
          "</button></div></div>";
        document.getElementById("t-toggle").onclick = function () {
          if (tick) {
            clearInterval(tick);
            tick = null;
            paint(false);
            return;
          }
          tick = setInterval(function () {
            left = Math.max(0, left - 1);
            if (left === 0) {
              clearInterval(tick);
              tick = null;
              const spent = Math.max(1, Math.round(startLeft / 60));
              progress.totalMinutes += spent;
              progress.blooms += 1;
              addStamp("sundial");
              const xp =
                ((window.ReadingJourney && ReadingJourney.XP_PER_MINUTE) || 2) * spent;
              awardXp(xp, { kind: "sundial", id: "sundial", title: "Sundial" });
              cue("bloom");
              showClear({
                title: "Sundial clear",
                msg: "The sundial is done.",
                xp: xp,
                guest: "raven",
                next: home,
              });
              left = startLeft;
            }
            const tm = Math.floor(left / 60);
            const ts = String(left % 60).padStart(2, "0");
            const el = host.querySelector(".garden-timer");
            if (el) el.textContent = tm + ":" + ts;
            const tg = document.getElementById("t-toggle");
            if (tg && left === 0) tg.textContent = "Start";
          }, 1000);
          document.getElementById("t-toggle").textContent = "Pause";
        };
        document.getElementById("t-books").onclick = function () {
          if (tick) clearInterval(tick);
          listBooks();
        };
        document.getElementById("t-home").onclick = function () {
          if (tick) clearInterval(tick);
          home();
        };
        bindDeskChrome();
      }
      paint(false);
    }

    function startComprehend() {
      const passages = data.passages || [];
      let p = 0;
      function showPassage() {
        const pas = passages[p];
        if (!pas) {
          finishBed({ id: "comprehend", title: "Story bench" });
          return;
        }
        host.className = "garden band-" + b;
        host.innerHTML =
          topChrome(
            '<button type="button" id="back-home">Garden</button>' +
              '<button type="button" class="garden-hear" id="hear">Hear the story</button>'
          ) +
          '<div class="garden-passage">' +
          lessonBedArt(
            { id: "comprehend", slot: "bed-comprehend", title: "Story bench" },
            "lesson-bed-header",
            "Story bench"
          ) +
          img(pas.slot) +
          "<h2>" +
          esc(pas.title) +
          "</h2><p>" +
          esc(pas.text) +
          "</p></div>" +
          '<div class="garden-toolbar">' +
          '<button type="button" id="go-q">Questions</button></div>';
        document.getElementById("hear").onclick = function () {
          speak(pas.text, { rate: 0.92 });
        };
        document.getElementById("go-q").onclick = function () {
          showQs(pas, 0);
        };
        document.getElementById("back-home").onclick = home;
        bindDeskChrome();
        speak(pas.title + ". " + pas.text, { rate: 0.92 });
      }
      function showQs(pas, qi) {
        const qs = (data.items || []).filter(function (it) {
          return it.passageId === pas.id;
        });
        const item = qs[qi];
        if (!item) {
          progress.blooms += 1;
          addStamp(pas.id);
          save();
          cue("bloom");
          p += 1;
          showPassage();
          return;
        }
        host.innerHTML =
          topChrome(
            '<button type="button" id="back-home">Garden</button>' +
              '<button type="button" class="garden-hear" id="hear">Hear the question</button>'
          ) +
          '<div class="garden-prompt"><h2>' +
          esc(pas.title) +
          "</h2><p>" +
          esc(item.prompt) +
          "</p></div>" +
          '<div class="garden-flowers" id="choices">' +
          (item.choices || [])
            .map(function (c) {
              return '<button type="button" data-v="' + esc(c) + '">' + esc(c) + "</button>";
            })
            .join("") +
          '</div><p class="garden-status" id="st"></p>';
        document.getElementById("hear").onclick = function () {
          speak(item.audioText || item.prompt);
        };
        document.getElementById("back-home").onclick = home;
        bindDeskChrome();
        speak(item.audioText || item.prompt);
        document.getElementById("choices").onclick = function (ev) {
          const btn = ev.target.closest("button[data-v]");
          if (!btn) return;
          const st = document.getElementById("st");
          if (btn.getAttribute("data-v") === item.answer) {
            btn.classList.add("is-right");
            cue("bloom");
            st.textContent = "That bed blooms.";
            setTimeout(function () {
              showQs(pas, qi + 1);
            }, wait());
          } else {
            btn.classList.add("is-wrong");
            cue("rustle");
            st.textContent = "Listen again. Try another.";
            speak(item.audioText || item.prompt);
          }
        };
      }
      showPassage();
    }

    buddyRedraw = function () {
      const screen = host.dataset.screen;
      if (screen === "onboard") showOnboard();
      else if (screen === "history") showHistory();
      else if (screen === "celebrate" && lastClearOpts) showClear(lastClearOpts);
      else home();
    };
    home();
  }

  function showPicker(host) {
    host.className = "garden";
    document.documentElement.dataset.readingBand = "";
    host.innerHTML =
      '<div class="garden-picker">' +
      (window.GardenArt ? GardenArt.hero("garden-hero") : "") +
      '<div class="garden-desk-copy"><h1>Pick a band</h1><p>Pick a band. Names and ages stay off this page.</p></div>' +
      BANDS.map(function (id) {
        return (
          '<button type="button" class="garden-band" data-band="' +
          id +
          '"><span class="garden-band-ribbon" aria-hidden="true"></span><strong>' +
          esc(BAND_LABEL[id]) +
          "</strong><span>" +
          esc(BAND_BLURB[id]) +
          "</span></button>"
        );
      }).join("") +
      "</div>";
    host.querySelector(".garden-picker").onclick = function (ev) {
      const btn = ev.target.closest("button[data-band]");
      if (!btn) return;
      setBand(btn.getAttribute("data-band"));
      boot().catch(function (e) {
        console.error(e);
      });
    };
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
