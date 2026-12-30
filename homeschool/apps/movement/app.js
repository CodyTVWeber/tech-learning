(function () {
  const C = window.HSMovement;
  function u(path) {
    if (window.HS && typeof window.HS.url === "function") return window.HS.url(path);
    return path;
  }
  const BAND_KEY = "hs.band";
  const QUIET_KEY = "hs.movement.quiet";
  function progressKey() {
    if (window.HS && typeof HS.progressKey === "function") return HS.progressKey("movement");
    return "hs.progress.standalone.movement";
  }
  const BAND_IDS = C.bands.map(function (b) { return b.id; });

  const icon = {
    home: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 10L8 30h6v24h16V38h4v16h16V30h6z"/></svg>',
    speaker: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 24h12l14-12v40L22 40H10zM44 24c4 4 6 8 6 8s-2 4-6 8M50 18c7 7 9 14 9 14s-2 7-9 14"/></svg>',
    mute: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 24h12l14-12v40L22 40H10zM44 22l16 16M60 22L44 38"/></svg>'
  };

  const bandMarks = {
    baby: '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6.5" y="13" width="19" height="8.5" rx="1.4"/><path d="M8.5 13 L13.5 7.5 H21.5 L24 13"/><circle cx="11.5" cy="23.2" r="2.3"/><circle cx="21.2" cy="23.2" r="2.3"/><path d="M13.5 7.5 V13"/></svg>',
    toddler: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="11" cy="8.2" r="2.4"/><path d="M11 11 V18"/><path d="M11 13 L7.5 16.5"/><path d="M11 13 L14.5 16.5"/><path d="M11 18 L8.5 24"/><path d="M11 18 L13.5 24"/><circle cx="21.5" cy="8.6" r="2.4"/><path d="M21.5 11.4 V19"/><path d="M21.5 13.4 L18.4 16.6"/><path d="M21.5 13.4 L24.6 16.6"/><path d="M21.5 19 L19.2 24.4"/><path d="M21.5 19 L23.8 24.4"/></svg>',
    preschool: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 6 L27 22 H5 Z"/><path d="M16 6 V22"/><path d="M11.5 22 V18.5 H20.5 V22"/><path d="M16 6 L18 4.5"/></svg>',
    early: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M9 20 C10.5 13 14 10.5 21.5 12 C24 16.5 22.5 22 18 23.5 C13.5 24.5 10 23 9 20 Z"/><path d="M18 12 C22 8.5 25.5 10.5 23.5 14.5"/><path d="M12.5 18.5 C14 17 17 16.5 19.5 18"/></svg>',
    primary: '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 19.5 H21.5 L24 24.2 H9.2 Z"/><path d="M10.5 19.5 V12.2 C10.5 9.4 14.2 8.4 18.2 10.4 V19.5"/><path d="M9.2 24.2 H13.4"/><path d="M20.2 12.2 H23"/></svg>',
    upper: '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="12.5" cy="16" r="5.2"/><circle cx="12.5" cy="16" r="1.7"/><path d="M17 14.2 H26.2 V18 H17"/><path d="M22.2 14.2 V11.6"/><path d="M24.4 14.2 V12.4"/><path d="M8.6 21.6 L6.8 25.2"/><path d="M16.4 21.6 L18.2 25.2"/></svg>'
  };

  const Journey = window.MovementJourney;
  const Mascot = window.MovementMascot;

  const state = {
    band: null,
    view: "home",
    quiet: false,
    manifest: { images: [] },
    progress: loadProgress(),
    run: null,
    onboardStep: 0,
    gateUnit: null,
    testOutUnit: null,
    pendingCelebrate: null
  };

  function loadProgress() {
    try {
      const raw = localStorage.getItem(progressKey());
      if (raw) {
        const p = JSON.parse(raw);
        if (p && typeof p === "object") {
          p.stars = p.stars || 0;
          p.ribbons = p.ribbons || [];
          p.stamps = p.stamps || [];
          p.done = p.done || {};
          if (Journey) Journey.writeInto(p, Journey.read(p));
          return p;
        }
      }
    } catch (e) { /* ignore bad JSON */ }
    const empty = { stars: 0, ribbons: [], stamps: [], done: {}, updated: null };
    if (Journey) Journey.writeInto(empty, Journey.empty());
    return empty;
  }

  function saveProgress() {
    state.progress.updated = new Date().toISOString();
    localStorage.setItem(progressKey(), JSON.stringify(state.progress));
    paintChrome();
  }

  function journeyOf() {
    return Journey ? Journey.read(state.progress) : { xp: 0, streak: 0, onboarded: true, introSeen: true, dailyGoal: 5, history: [] };
  }

  function guestOpts(guest) {
    if (!guest) return undefined;
    return { guest: guest };
  }

  function mascotHtml(pose, extra, opts) {
    if (!Mascot) return "";
    return Mascot.wrap(pose, extra || "", opts);
  }

  var MOVEMENT_LEAD = "cheetah";
  var SUBJECT = "movement";

  function buddyRoster() {
    if (!window.HSBuddy || !Mascot) return [];
    var names = {
      cheetah: "Cheetah",
      "mountain-goat": "Mountain Goat",
      kangaroo: "Kangaroo",
      gibbon: "Gibbon"
    };
    var guests = Object.keys(Mascot.GUESTS || {}).map(function (id) {
      return {
        id: id,
        label: names[id] || id,
        defaultName: names[id] || id,
        sitSrc: Mascot.guestSrc ? Mascot.guestSrc(id, "sit") : "assets/mascot/guests/" + id + "/sit.png"
      };
    });
    return HSBuddy.makeRoster(
      {
        id: MOVEMENT_LEAD,
        label: names.cheetah,
        defaultName: names.cheetah,
        sitSrc: Mascot.poseSrc("sit")
      },
      guests
    );
  }

  function journeyPick() {
    if (!window.HSBuddy || !Mascot) {
      return { characterId: MOVEMENT_LEAD, name: "Cheetah", isLead: true };
    }
    return HSBuddy.resolve(SUBJECT, buddyRoster(), MOVEMENT_LEAD);
  }

  /* Chosen journey buddy for greetings, map lead, and celebrations (not live play). */
  function journeyBuddy(pose, extra) {
    var pick = journeyPick();
    if (pick.isLead) return mascotHtml(pose, extra);
    var usePose = pose;
    if (Mascot && Mascot.guestPose && !Mascot.guestPose(pick.characterId, pose)) {
      usePose = "sit";
    }
    return mascotHtml(usePose, extra, guestOpts(pick.characterId));
  }

  function companionBadge() {
    if (!window.HSBuddy || !Mascot) return "";
    var pick = journeyPick();
    var src = pick.isLead
      ? Mascot.poseSrc("sit")
      : Mascot.guestSrc
        ? Mascot.guestSrc(pick.characterId, "sit")
        : "assets/mascot/guests/" + pick.characterId + "/sit.png";
    return HSBuddy.badgeHTML({
      src: src,
      name: pick.name,
      alt: pick.name,
      kicker: "Parade buddy"
    });
  }

  var buddyRedraw = null;
  function openBuddyPicker() {
    if (!window.HSBuddy || !Mascot) return;
    HSBuddy.openSheet({
      appId: SUBJECT,
      roster: buddyRoster(),
      leadId: MOVEMENT_LEAD,
      cssHref: new URL("../kit/buddy-picker.css", location.href).href,
      onSave: function () {
        if (typeof buddyRedraw === "function") buddyRedraw();
      }
    });
  }
  try { window.__HS_BUDDY_OPEN = openBuddyPicker; } catch (e) {}


  function ensureBuddyMenuBtn() {
    if (!window.HSBuddy) return;
    var actions = document.querySelector("#mast-menu .mast-actions");
    var quiet = document.getElementById("quiet-btn");
    if (!actions || document.getElementById("movement-buddy-pick")) return;
    var wrap = document.createElement("div");
    wrap.innerHTML = HSBuddy.menuButtonHTML("movement-buddy-pick", "Pick your character");
    var btn = wrap.firstChild;
    if (!btn) return;
    if (quiet && quiet.nextSibling) actions.insertBefore(btn, quiet.nextSibling);
    else actions.appendChild(btn);
    btn.addEventListener("click", function () {
      closeMenu();
      openBuddyPicker();
    });
  }

  /* Per-lesson transparent PNGs on the map and lesson headers. Still — no float/wobble. */
  var LESSON_ART_IDS = {
    peek: 1, rhymes: 1, collection: 1, parade: 1, freeze: 1, count: 1,
    ringmaster: 1, ballet: 1, practice: 1, tap: 1, glossary: 1, street: 1, builder: 1
  };

  function lessonArtSrc(id) {
    if (!LESSON_ART_IDS[id]) return "";
    return u("assets/lessons/" + id + ".png");
  }

  function lessonArtImg(id, extraClass, size) {
    var src = lessonArtSrc(id);
    if (!src) return "";
    var dim = size || 72;
    return (
      '<img class="lesson-art' + (extraClass ? " " + extraClass : "") +
      '" src="' + src + '" alt="" width="' + dim + '" height="' + dim +
      '" decoding="async" loading="eager" draggable="false">'
    );
  }

  function nodeCheckMark() {
    return (
      '<img class="node-check" src="' + u("assets/ui/ui-check-badge.png") +
      '" width="28" height="28" alt="" decoding="async">'
    );
  }

  function nodeBadgeHtml(item, locked, done) {
    var art = lessonArtImg(item.id, "node-art", 60);
    if (!art) {
      return '<span class="node-badge">' + (locked ? "·" : (done ? "✓" : "★")) + "</span>";
    }
    return (
      '<span class="node-badge' + (locked ? " is-locked" : "") + (done ? " is-done" : "") + '">' +
        art +
        (done ? nodeCheckMark() : "") +
      "</span>"
    );
  }

  function lessonPanel(actId, kicker, title, lede) {
    return (
      '<article class="panel lesson-panel">' +
        '<div class="lesson-head">' +
          lessonArtImg(actId, "lesson-head-art", 96) +
          "<div>" +
            '<p class="kicker">' + esc(kicker) + "</p>" +
            "<h1>" + esc(title) + "</h1>" +
            (lede ? '<p class="lede">' + lede + "</p>" : "") +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function actIdFromDoneKey(key) {
    key = String(key || "");
    if (key === "peek") return "peek";
    if (key.indexOf("rhyme-") === 0) return "rhymes";
    if (key === "parade-all" || key === "parade-parade") return "parade";
    if (key === "parade-ballet") return "ballet";
    if (key === "parade-tap") return "tap";
    if (key === "parade-street") return "street";
    if (key === "freeze") return "freeze";
    if (key.indexOf("count-") === 0) return "count";
    if (key === "ringmaster") return "ringmaster";
    if (key === "builder") return "builder";
    if (key === "practice" || key === "bag") return "practice";
    if (key === "glossary") return "glossary";
    return null;
  }

  function award(opts) {
    opts = opts || {};
    if (opts.done && state.progress.done[opts.done]) return false;
    if (opts.stars) state.progress.stars += opts.stars;
    if (opts.ribbon && state.progress.ribbons.indexOf(opts.ribbon) === -1) {
      state.progress.ribbons.push(opts.ribbon);
    }
    if (opts.stamp && state.progress.stamps.indexOf(opts.stamp) === -1) {
      state.progress.stamps.push(opts.stamp);
    }
    if (opts.done) state.progress.done[opts.done] = 1;
    var actId = opts.actId || actIdFromDoneKey(opts.done);
    var reward = null;
    if (Journey && actId) {
      reward = Journey.markDone(state.progress, actId, {
        band: state.band,
        title: opts.title || actId,
        score: opts.score,
        passed: opts.passed,
        testOutUnit: state.testOutUnit,
        xp: opts.xp || 15
      });
      if (state.testOutUnit != null && reward) state.testOutUnit = null;
    }
    saveProgress();
    toast(opts.msg || "Ribbon earned.");
    HSAudio.blip("star");
    if (reward && !opts.silentCelebrate) {
      state.pendingCelebrate = {
        kind: reward.unitFinished ? "unit" : (opts.passed === false ? "retry" : "lesson"),
        reward: reward,
        actId: actId,
        title: opts.title || actId
      };
    }
    return true;
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  }

  function readQuiet() {
    try {
      if (localStorage.getItem("hs.mute") === "1" || localStorage.getItem(QUIET_KEY) === "1") return true;
      if (window.HS && typeof window.HS.muted === "function") return !!window.HS.muted();
    } catch (e) { /* ignore */ }
    return false;
  }

  function applyQuiet(on, fromKit) {
    state.quiet = !!on;
    try { localStorage.setItem(QUIET_KEY, state.quiet ? "1" : "0"); } catch (e) { /* ignore */ }
    if (!fromKit) {
      try {
        if (window.HS && typeof window.HS.setMuted === "function") window.HS.setMuted(state.quiet);
        else localStorage.setItem("hs.mute", state.quiet ? "1" : "0");
      } catch (e) { /* ignore */ }
    }
    if (window.HSAudio) HSAudio.setQuiet(state.quiet);
    document.documentElement.dataset.appQuiet = state.quiet ? "1" : "0";
    paintChrome();
  }

  function toast(msg) {
    const t = document.getElementById("toast");
    t.hidden = false;
    t.textContent = msg;
    clearTimeout(toast._h);
    toast._h = setTimeout(function () { t.hidden = true; }, 1800);
  }

  function readBand() {
    const hs = window.HS || {};
    if (hs.band && BAND_IDS.indexOf(hs.band) !== -1) return hs.band;
    if (typeof hs.getBand === "function") {
      const fromHs = hs.getBand();
      if (BAND_IDS.indexOf(fromHs) !== -1) return fromHs;
    }
    const q = new URLSearchParams(location.search).get("band");
    if (BAND_IDS.indexOf(q) !== -1) return q;
    const stored = localStorage.getItem(BAND_KEY);
    if (BAND_IDS.indexOf(stored) !== -1) return stored;
    return null;
  }

  function setBand(id) {
    state.band = id;
    localStorage.setItem(BAND_KEY, id);
    const url = new URL(location.href);
    url.searchParams.set("band", id);
    history.replaceState({}, "", url);
    paintChrome();
  }

  function activitiesForBand() {
    return C.activities.filter(function (a) {
      return a.bands.indexOf(state.band) !== -1;
    });
  }

  function bandMeta() {
    return C.bands.find(function (b) { return b.id === state.band; }) || C.bands[0];
  }

  function speak(text) {
    HSAudio.speak(text);
  }

  function reducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function poseItem(id) {
    const images = (state.manifest && state.manifest.images) || [];
    for (let i = 0; i < images.length; i++) {
      if (images[i].slot === "pose-" + id) return images[i];
    }
    return null;
  }

  function poseBlock(mv) {
    const id = (mv && mv.id) || "march";
    const item = poseItem(id) || poseItem("march");
    const file = item ? item.file : "poses/march.svg";
    const alt = item ? item.alt : ((mv && mv.name) || "Parade pose");
    return (
      '<figure class="pose-wrap"><img class="pose-still" src="' + u("images/" + file) + '" alt="' + esc(alt) + '" width="240" height="320"></figure>'
    );
  }

  function stopRun() {
    HSAudio.stopBand();
    if (!state.run) return;
    if (state.run.interval) clearInterval(state.run.interval);
    if (state.run.holdTick) clearInterval(state.run.holdTick);
    if (state.run.timeout) clearTimeout(state.run.timeout);
    state.run = null;
  }

  function paintChrome() {
    const bandChip = document.getElementById("band-chip");
    const quietBtn = document.getElementById("quiet-btn");
    const starNum = document.getElementById("star-num");
    if (state.band) {
      bandChip.hidden = false;
      bandChip.textContent = bandMeta().label;
      bandChip.setAttribute("title", "Change band");
    } else {
      bandChip.hidden = true;
    }
    const soundLabel = state.quiet ? "Muted" : "Sound";
    quietBtn.innerHTML = (state.quiet ? icon.mute : icon.speaker) +
      '<span class="ctrl-label">' + soundLabel + "</span>";
    quietBtn.setAttribute("aria-label", state.quiet ? "Sound is off" : "Sound is on");
    quietBtn.setAttribute("title", state.quiet ? "Sound is off" : "Sound is on");
    quietBtn.setAttribute("aria-pressed", state.quiet ? "true" : "false");
    if (starNum) starNum.textContent = String(state.progress.stars);
    HSAudio.setQuiet(state.quiet);
    if (state.band) document.documentElement.dataset.band = state.band;
    else delete document.documentElement.dataset.band;
    document.documentElement.dataset.appQuiet = state.quiet ? "1" : "0";
    const gym = document.getElementById("gym");
    if (gym) {
      const drill = state.view && state.view !== "home" && state.view !== "onboard" &&
        state.view !== "history" && state.view !== "celebrate" && state.view !== "testout";
      gym.classList.toggle("is-practice", !!drill);
    }
  }

  function phoneMenu() {
    return window.matchMedia && window.matchMedia("(max-width: 719px)").matches;
  }

  function closeMenu() {
    const mast = document.querySelector("header.mast");
    const btn = document.getElementById("menu-btn");
    const panel = document.getElementById("mast-menu");
    if (mast) mast.classList.remove("is-open");
    if (btn) {
      btn.setAttribute("aria-expanded", "false");
      btn.setAttribute("aria-label", "Open gym menu");
    }
    if (panel) panel.setAttribute("aria-hidden", phoneMenu() ? "true" : "false");
  }

  function openMenu() {
    const mast = document.querySelector("header.mast");
    const btn = document.getElementById("menu-btn");
    const panel = document.getElementById("mast-menu");
    if (mast) mast.classList.add("is-open");
    if (btn) {
      btn.setAttribute("aria-expanded", "true");
      btn.setAttribute("aria-label", "Close gym menu");
    }
    if (panel) panel.setAttribute("aria-hidden", "false");
  }

  function toggleMenu() {
    const mast = document.querySelector("header.mast");
    if (mast && mast.classList.contains("is-open")) closeMenu();
    else openMenu();
  }

  function syncMenuForWidth() {
    closeMenu();
  }

  function go(view) {
    stopRun();
    closeMenu();
    if (view === "home" && state.pendingCelebrate) {
      const pending = state.pendingCelebrate;
      state.pendingCelebrate = null;
      state.view = "celebrate";
      const url = new URL(location.href);
      url.hash = "celebrate";
      history.replaceState({}, "", url);
      renderCelebrate(pending);
      window.scrollTo(0, 0);
      return;
    }
    state.view = view;
    const url = new URL(location.href);
    url.hash = view === "home" ? "" : view;
    history.replaceState({}, "", url);
    render();
    window.scrollTo(0, 0);
  }

  function render() {
    window.scrollTo(0, 0);
    const root = document.getElementById("view");
    paintChrome();
    if (!state.band) {
      root.innerHTML = pickerHTML();
      bindPicker(root);
      return;
    }
    const j = journeyOf();
    if (!j.onboarded && state.view === "home") {
      renderOnboard();
      return;
    }
    const views = {
      home: renderHome,
      onboard: renderOnboard,
      history: renderHistory,
      celebrate: function () {
        if (state.pendingCelebrate) {
          const p = state.pendingCelebrate;
          state.pendingCelebrate = null;
          renderCelebrate(p);
        } else renderHome();
      },
      testout: renderTestOut,
      peek: renderPeek,
      rhymes: renderRhymes,
      parade: renderFollow,
      ringmaster: renderRingmaster,
      freeze: renderFreeze,
      count: renderCount,
      ballet: function () { renderFollow("ballet"); },
      tap: function () { renderFollow("tap"); },
      street: function () { renderFollow("street"); },
      builder: renderBuilder,
      practice: renderPractice,
      glossary: renderGlossary,
      collection: renderCollection
    };
    (views[state.view] || renderHome)();
    paintChrome();
  }

  function pickerHTML() {
    const buttons = C.bands.map(function (b) {
      const mark = bandMarks[b.id] || bandMarks.toddler;
      return (
        '<button type="button" data-band="' + b.id + '">' +
          '<span class="band-ring" aria-hidden="true">' + mark + "</span>" +
          '<span class="band-copy"><strong>' + b.label + '</strong><span class="band-blurb">' + b.blurb + "</span></span>" +
        "</button>"
      );
    }).join("");
    return (
      '<article class="panel">' +
        '<div class="picker-mascot">' + mascotHtml("wave", "mascot-hero") + "</div>" +
        '<p class="kicker">Circus Parade</p>' +
        "<h1>Who is marching?</h1>" +
        '<p class="lede">Pick a band. Cheetah will walk the map with you. Nothing here is a grade.</p>' +
        '<div class="band-pick">' + buttons + "</div>" +
      "</article>"
    );
  }

  function bindPicker(root) {
    root.querySelectorAll("[data-band]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setBand(btn.getAttribute("data-band"));
        go("home");
      });
    });
  }

  function finishOnboard(skill) {
    if (!Journey) {
      go("home");
      return;
    }
    const j = journeyOf();
    j.onboarded = true;
    j.introSeen = true;
    j.skill = skill || j.skill || "new";
    j.dailyGoal = j.dailyGoal || 5;
    Journey.writeInto(state.progress, j);
    saveProgress();
    state.onboardStep = 0;
    if (skill === "walked") {
      const units = Journey.unitsForBand(state.band);
      const second = units[1] || units[0];
      if (second) {
        state.gateUnit = second.id;
        state.view = "testout";
        renderTestOut();
        return;
      }
    }
    go("home");
  }

  function renderOnboard() {
    const step = Number(state.onboardStep) || 0;
    const pick = journeyPick();
    const greetCta =
      window.HSBuddy && step <= 0
        ? HSBuddy.greetingCTAHTML("movement-buddy-greet")
        : "";
    let body = "";
    if (step <= 0) {
      body =
        journeyBuddy("wave", "mascot-hero") +
        '<p class="onboard-kicker">Hi, I\'m ' + esc(pick.name) + "</p>" +
        '<p class="lede">Your parade guide. We march the scenic trail, earn ribbons, and celebrate. Mountain Goat joins on balance and strength stops.</p>' +
        greetCta +
        '<button type="button" class="btn-primary" id="onboard-next">Continue</button>';
    } else if (step === 1) {
      body =
        journeyBuddy("sit") +
        '<p class="onboard-kicker">Daily goal</p>' +
        '<div class="goal-row" role="group" aria-label="Daily goal">';
      [3, 5, 10].forEach(function (mins) {
        body +=
          '<button type="button" class="goal-card" data-goal="' + mins + '">' +
          "<strong>" + mins + "</strong><small>min</small></button>";
      });
      body += "</div>";
    } else {
      body =
        journeyBuddy("wave") +
        '<p class="onboard-kicker">Have you marched before?</p>' +
        '<div class="skill-row" role="group" aria-label="Skill">' +
        '<button type="button" class="skill-card" id="skill-new" data-skill="new"><strong>Brand new</strong></button>' +
        '<button type="button" class="skill-card" id="skill-walked" data-skill="walked"><strong>I\'ve marched before</strong></button>' +
        "</div>";
    }
    document.getElementById("view").innerHTML =
      '<div class="onboard-stage" id="onboard">' +
      '<button type="button" class="onboard-skip" id="onboard-skip">Skip</button>' +
      body +
      "</div>";
    const skip = document.getElementById("onboard-skip");
    if (skip) skip.onclick = function () { finishOnboard("new"); };
    const next = document.getElementById("onboard-next");
    if (next) {
      next.onclick = function () {
        state.onboardStep = step + 1;
        renderOnboard();
      };
    }
    document.querySelectorAll("[data-goal]").forEach(function (btn) {
      btn.onclick = function () {
        const j = journeyOf();
        j.dailyGoal = Number(btn.getAttribute("data-goal")) || 5;
        if (Journey) Journey.writeInto(state.progress, j);
        saveProgress();
        state.onboardStep = 2;
        renderOnboard();
      };
    });
    document.querySelectorAll("[data-skill]").forEach(function (btn) {
      btn.onclick = function () { finishOnboard(btn.getAttribute("data-skill")); };
    });
    const greetBuddy = document.getElementById("movement-buddy-greet");
    if (greetBuddy) {
      greetBuddy.onclick = function () { openBuddyPicker(); };
    }
    speak("Circus Parade. Hi from " + pick.name + ".");
  }

  /* Painted band trail lives in assets/img/bg-unit-N.webp — no SVG road or roadside landmarks.
     --unit-art is set on the unit section so desktop gutter ::before/::after can reuse it.
     Runner play.html?app=movement resolves via dataset.appBase (same as HS.url). */
  function assetBase() {
    const marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    if (window.HS && typeof window.HS.url === "function") {
      return new URL(".", window.HS.url("index.html")).href;
    }
    return new URL("./", location.href).href;
  }

  function unitBgIndex(unitId) {
    const n = Number(unitId);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  function unitBgSrc(unitId) {
    return new URL("assets/img/bg-unit-" + unitBgIndex(unitId) + ".webp", assetBase()).href;
  }

  function unitArtVar(unitId) {
    return "--unit-art:url('" + esc(unitBgSrc(unitId)) + "')";
  }

  function unitBg(unitId) {
    return (
      '<div class="unit-bg" aria-hidden="true" style="background-image:var(--unit-art,url(\'' +
      esc(unitBgSrc(unitId)) +
      "'))\"></div>"
    );
  }

  function renderHome() {
    if (!Journey) {
      document.getElementById("view").innerHTML = "<p>Journey unavailable.</p>";
      return;
    }
    const journey = journeyOf();
    if (!journey.onboarded) {
      renderOnboard();
      return;
    }
    const rec = Journey.nextRecommended(journey, state.band, state.progress);
    const units = Journey.unitsForBand(state.band);
    const pathProg = Journey.pathProgress(journey, state.band, state.progress);
    const activeId = rec && rec.item ? rec.item.id : "";
    let html = "";
    html += '<div class="journey-stage" id="journey">';
    html += '<div class="map-hud" id="map-hud" role="group" aria-label="Parade progress">';
    html += '<span class="streak-flame" id="streak-flame" aria-label="Day streak ' + journey.streak + '">' + journey.streak + "</span>";
    html += '<span class="xp-chip" id="xp-chip">XP ' + journey.xp + "</span>";
    html += '<span class="goal-chip" id="goal-chip">' + (journey.dailyGoal || 5) + " min</span>";
    html += '<div class="path-meter map-progress" id="path-meter" role="progressbar" aria-valuemin="0" aria-valuemax="' +
      (pathProg.total || 1) + '" aria-valuenow="' + (pathProg.done || 0) + '" aria-label="Journey progress">';
    html += '<span class="path-meter-short">' + pathProg.done + "/" + pathProg.total + "</span>";
    html += '<span class="path-meter-fill" style="--fill-scale:' + ((pathProg.pct || 0) / 100) + '"></span>';
    html += "</div>";
    html += '<button type="button" class="history-link hud-trophy" id="journey-history" aria-label="Past results">🏆</button>';
    html += "</div>";
    html += '<div class="journey-lead">';
    html += '<p class="lede" id="journey-lede">' + Journey.statsLine(journey) + "</p>";
    html += '<div class="journey-mascot" id="journey-mascot">' + journeyBuddy(journey.introSeen ? "sit" : "wave") + "</div>";
    html += companionBadge();
    html += "</div>";
    if (rec && rec.item) {
      html += '<div class="journey-next" id="journey-next">';
      html += '<div class="journey-next-art">' + lessonArtImg(rec.item.id, "lesson-next-art", 72) + "</div>";
      html += "<div>";
      html += "<p><strong>" + esc(rec.reason) + "</strong></p>";
      html += "<p>" + esc(rec.item.title) + "</p>";
      html += '<button type="button" class="btn-primary" data-go="' + esc(rec.item.id) + '">Play next</button>';
      html += "</div></div>";
    }
    if (state.gateUnit != null) {
      html += '<div class="gate-pop" id="gate-pop">';
      html += '<p class="gate-hint" id="gate-hint" role="status">' + esc(Journey.gateHint(state.gateUnit)) + "</p>";
      html += '<button type="button" class="testout-btn" id="testout-btn" data-unit="' + state.gateUnit + '">Test out</button>';
      html += "</div>";
    }
    html += '<div class="journey-path-wrap">';
    html += '<div class="journey-path" id="journey-path">';
    units.forEach(function (unit) {
      const unlocked = Journey.unitUnlocked(journey, unit.id, state.band, state.progress);
      const tally = Journey.unitTally(journey, unit.id, state.band, state.progress);
      const items = Journey.itemsForUnit(unit.id, state.band);
      const unitGuest = (Journey.guestForUnit && Journey.guestForUnit(unit.id)) || unit.guest || "";
      html += '<section class="journey-unit' + (unlocked ? "" : " is-locked") + '" data-unit="' + unit.id + '"' +
        (unitGuest ? ' data-guest="' + unitGuest + '"' : "") + ' style="' + unitArtVar(unit.id) + '">';
      html += unitBg(unit.id);
      html += '<header class="unit-banner unit-tone-' + (unit.id % 4) + ' map-zone">';
      html += '<span class="unit-num">' + unit.id + "</span>";
      html += "<strong>Unit " + unit.id + " · " + esc(unit.title) + "</strong>";
      html += '<span class="unit-tally">' + tally.done + "/" + tally.total + "</span>";
      html += "</header>";
      if (unitGuest) {
        html += '<div class="unit-guest" aria-hidden="true">' +
          mascotHtml("sit", "mascot-guest", guestOpts(unitGuest)) + "</div>";
      }
      html += '<ol class="unit-nodes">';
      items.forEach(function (item, idx) {
        const locked = Journey.isLocked(item, state.band, journey, state.progress);
        const done = Journey.isActivityDone(state.progress, item.id);
        const active = !locked && !done && item.id === activeId;
        const stateName = locked ? "locked" : (done ? "completed" : (active ? "active" : "open"));
        const side = ["is-left", "is-mid", "is-right", "is-mid"][idx % 4];
        const perch = idx === 1 || (items.length >= 3 && idx === items.length - 1);
        /* Guest on open/done; locked encourage stays Cheetah. */
        const perchPose = done ? "cheer" : (unlocked ? "sit" : "encourage");
        const nodeGuest = (Journey.guestForItem && Journey.guestForItem(item)) || item.guest || unitGuest || "";
        const perchGuest = perchPose === "encourage" ? "" : nodeGuest;
        html += '<li class="journey-node ' + side + " is-" + stateName + '" data-state="' + stateName + '"' +
          (nodeGuest ? ' data-guest="' + nodeGuest + '"' : "") + ">";
        if (perch) {
          html += '<div class="path-perch ' + side + '" aria-hidden="true">' +
            mascotHtml(perchPose, "mascot-perch", guestOpts(perchGuest)) + "</div>";
        }
        html += '<button type="button" class="node-btn" data-go="' + (locked ? "" : item.id) + '" data-unit="' + unit.id + '"' +
          (locked ? ' data-gate="1"' : "") + ' aria-label="' + esc(item.title) + (locked ? ". Locked" : "") + '">';
        if (active) html += '<span class="start-pill">START</span>';
        html += nodeBadgeHtml(item, locked, done);
        html += '<span class="node-title">' + esc(item.title) + "</span>";
        html += "</button></li>";
      });
      html += "</ol></section>";
    });
    html += "</div></div>";
    html += '<details class="fold extras"><summary>Coach notes</summary><div class="fold-body"><p class="lede">' +
      esc(C.parentNotes[state.band] || "") + "</p></div></details>";
    html += "</div>";
    document.getElementById("view").innerHTML = html;
    document.getElementById("journey-history").onclick = function () { go("history"); };
    document.querySelectorAll("[data-go]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const id = btn.getAttribute("data-go");
        if (btn.getAttribute("data-gate") === "1") {
          state.gateUnit = Number(btn.getAttribute("data-unit"));
          renderHome();
          return;
        }
        if (!id) return;
        state.gateUnit = null;
        go(id);
      });
    });
    const testBtn = document.getElementById("testout-btn");
    if (testBtn) {
      testBtn.onclick = function () {
        state.view = "testout";
        renderTestOut();
      };
    }
    if (state.pendingCelebrate) {
      const pending = state.pendingCelebrate;
      state.pendingCelebrate = null;
      renderCelebrate(pending);
    }
  }

  function renderHistory() {
    const journey = journeyOf();
    const rows = journey.history || [];
    const weak = rows.find(function (r) { return r.passed === false || (r.score != null && r.score < 70); });
    const pose = weak ? "encourage" : "sit";
    let html = '<div class="history-stage panel">';
    html += '<button type="button" class="btn-ghost" id="hist-back">Back to map</button>';
    html += journeyBuddy(pose, "mascot-hero");
    html += companionBadge();
    html += "<h1>Past results</h1>";
    html += '<p class="lede">See what you marched, what needs another try, and jump back in.</p>';
    if (weak) {
      html += '<div class="hist-focus" role="status">';
      html += '<p class="celebrate-kicker">What to work on</p>';
      html += "<h2>" + esc(weak.title) + "</h2>";
      html += '<button type="button" class="btn-primary" data-go="' + esc(weak.id) + '">Try again</button>';
      html += "</div>";
    } else if (!rows.length) {
      html += '<p class="hist-empty">March a stop to start building your history.</p>';
    }
    html += "<h2>Recent drills</h2>";
    if (!rows.length) html += '<p class="lede">No runs saved yet.</p>';
    else {
      html += '<ol class="hist-list">';
      rows.slice(0, 20).forEach(function (run) {
        html += '<li class="hist-row"><button type="button" class="hist-btn" data-go="' + esc(run.id) + '">';
        html += "<strong>" + esc(run.title) + "</strong> · " + esc(run.score) + "% · " + esc(run.day);
        html += "</button></li>";
      });
      html += "</ol>";
    }
    html += "</div>";
    document.getElementById("view").innerHTML = html;
    document.getElementById("hist-back").onclick = function () { go("home"); };
    document.querySelectorAll("[data-go]").forEach(function (btn) {
      btn.onclick = function () { go(btn.getAttribute("data-go")); };
    });
  }

  function renderCelebrate(pending) {
    pending = pending || {};
    const kind = pending.kind || "lesson";
    const pose = kind === "unit" ? "celebrate" : (kind === "retry" ? "encourage" : "cheer");
    const kicker = kind === "unit" ? "Unit complete" : (kind === "retry" ? "Keep going" : "Lesson clear");
    const pick = journeyPick();
    const title = kind === "unit"
      ? "The unit trail is clear!"
      : (kind === "retry" ? "Try that stop again with " + pick.name + "." : "Nice marching!");
    let html = '<div class="celebrate panel" role="status">';
    html += journeyBuddy(pose, "mascot-hero");
    html += companionBadge();
    html += '<p class="celebrate-kicker">' + kicker + "</p>";
    html += "<h1>" + esc(title) + "</h1>";
    if (pending.title) html += '<p class="lede">' + esc(pending.title) + "</p>";
    html += '<div class="celebrate-actions">';
    html += '<button type="button" class="btn-primary" id="cele-map">Back to map</button>';
    html += '<button type="button" class="btn-secondary" id="cele-hist">Past results</button>';
    html += "</div></div>";
    document.getElementById("view").innerHTML = html;
    document.getElementById("cele-map").onclick = function () { go("home"); };
    document.getElementById("cele-hist").onclick = function () { go("history"); };
    speak(kicker);
  }

  function renderTestOut() {
    const unit = state.gateUnit != null ? state.gateUnit : 1;
    const item = Journey ? Journey.testOutChallenge(unit, state.band) : null;
    const unitGuest = Journey && Journey.guestForUnit ? Journey.guestForUnit(unit) : "";
    let html = '<div class="celebrate celebrate-testout panel" role="status">';
    html += mascotHtml("wave", "mascot-hero", guestOpts(unitGuest));
    html += '<p class="celebrate-kicker">Test out</p>';
    html += "<h1>Show Cheetah you know Unit " + unit + "</h1>";
    html += '<p class="lede">Finish this stop to open the trail.</p>';
    html += mascotHtml("encourage");
    if (item) {
      html += '<button type="button" class="btn-primary" id="testout-go" data-go="' + esc(item.id) + '">Start test</button>';
    }
    html += '<button type="button" class="btn-secondary" id="testout-back">Keep marching in order</button>';
    html += "</div>";
    document.getElementById("view").innerHTML = html;
    state.testOutUnit = unit;
    const goBtn = document.getElementById("testout-go");
    if (goBtn) goBtn.onclick = function () { go(goBtn.getAttribute("data-go")); };
    document.getElementById("testout-back").onclick = function () {
      state.gateUnit = null;
      state.testOutUnit = null;
      go("home");
    };
  }

  function moveById(id) { return C.moves[id]; }

  function sequenceIds(kind) {
    if (kind === "ballet") return C.balletSet.filter(function (id) {
      const m = C.moves[id];
      return m && m.bands.indexOf(state.band) !== -1;
    });
    if (kind === "tap") return C.tapSet.filter(function (id) {
      const m = C.moves[id];
      return m && m.bands.indexOf(state.band) !== -1;
    });
    if (kind === "street") return C.streetSet.filter(function (id) {
      const m = C.moves[id];
      return m && m.bands.indexOf(state.band) !== -1;
    });
    return (C.sequences[state.band] || C.sequences.toddler).slice();
  }

  function renderFollow(kind) {
    const ids = sequenceIds(kind);
    const titles = { ballet: "Tent-Pole Ballet", tap: "Board-Walk Tap", street: "Street-Beat Parade" };
    const title = titles[kind] || "Join the Parade";
    const hold = state.band === "toddler" || state.band === "preschool" ? 7000 : 5500;
    state.run = { i: 0, ids: ids, kind: kind || "parade", hold: hold };
    const root = document.getElementById("view");
    const actId = kind === "ballet" ? "ballet" : kind === "tap" ? "tap" : kind === "street" ? "street" : "parade";
    root.innerHTML =
      lessonPanel(actId, "Follow the leader", title, "Watch, hear the cue, then do the move. Modest shapes only.") +
      '<div class="move-stage" id="stage">' + poseBlock({ id: "march", name: "Ready" }) + '<p class="kicker">Ready</p><h2 class="cue-name">Tap start</h2></div>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-main" id="go-btn">Start the parade</button>' +
        '<button type="button" class="btn" id="next-btn">Next move</button>' +
        '<button type="button" class="btn btn-ghost" id="home-btn">Back</button>' +
      "</div>";
    function show(i) {
      const mv = moveById(ids[i]);
      if (!mv) return finish();
      document.getElementById("stage").innerHTML =
        poseBlock(mv) +
        '<p class="kicker">Move ' + (i + 1) + " of " + ids.length + "</p>" +
        '<h2 class="cue-name">' + mv.name + "</h2>" +
        '<p class="move-how">' + mv.how + "</p>";
      speak(mv.say);
      HSAudio.blip("toot");
    }
    function finish() {
      stopRun();
      document.getElementById("stage").innerHTML = poseBlock({ id: "bow", name: "Bow" }) + '<h2 class="cue-name">Parade rest</h2><p>Bow to the crowd.</p>';
      speak("Parade rest. Bow to the crowd.");
      award({ stars: 1, ribbon: kind === "ballet" ? "cream" : kind === "tap" ? "blue" : kind === "street" ? "green" : "red", stamp: "horse", done: "parade-" + (kind || "all"), msg: "A parade ribbon!" });
    }
    function step() {
      if (!state.run) return;
      if (state.run.i >= ids.length) return finish();
      show(state.run.i);
      state.run.i += 1;
      state.run.timeout = setTimeout(step, hold);
    }
    document.getElementById("go-btn").addEventListener("click", function () {
      if (state.run.timeout) return;
      state.run.i = 0;
      step();
    });
    document.getElementById("next-btn").addEventListener("click", function () {
      if (state.run.timeout) {
        clearTimeout(state.run.timeout);
        state.run.timeout = null;
      }
      if (state.run.i >= ids.length && document.getElementById("stage").textContent.indexOf("rest") !== -1) return;
      show(state.run.i);
      state.run.i += 1;
      if (state.run.i >= ids.length) finish();
    });
    document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
  }

  function renderRingmaster() {
    const pool = sequenceIds().filter(function (id) {
      return ["statue", "bow"].indexOf(id) === -1;
    });
    state.run = { round: 0, score: 0, total: state.band === "preschool" ? 6 : 8, timeout: null, holdTick: null };
    const root = document.getElementById("view");
    root.innerHTML =
      lessonPanel(
        "ringmaster",
        "Listen first",
        "Ringmaster Says",
        "Tap the picture only when you hear “Ringmaster says”. A bare name is a trap — wait it out."
      ) +
      '<div class="move-stage" id="stage">' + poseBlock({ id: "statue", name: "Ready" }) + '<h2 class="cue-name">Listen</h2></div>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-main" id="did">I did the move</button>' +
        '<button type="button" class="btn btn-ghost" id="home-btn">Back</button>' +
      "</div>";
    let current = null;
    function alive() {
      return !!(state.run && state.view === "ringmaster" && typeof state.run.round === "number" && document.getElementById("stage"));
    }
    function clearCue() {
      if (!state.run) return;
      if (state.run.timeout) clearTimeout(state.run.timeout);
      if (state.run.holdTick) clearInterval(state.run.holdTick);
      state.run.timeout = null;
      state.run.holdTick = null;
    }
    function nextCue() {
      if (!alive()) return;
      clearCue();
      const stage = document.getElementById("stage");
      if (state.run.round >= state.run.total) {
        const passed = state.run.score >= Math.ceil(state.run.total * 0.6);
        stage.innerHTML = poseBlock({ id: "bow", name: "Bow" }) + '<h2 class="cue-name">' + (passed ? "The ring is yours" : "Listen and try again") + "</h2>";
        if (passed) award({ stars: 1, ribbon: "gold", stamp: "star", done: "ringmaster", msg: "Gold ribbon!" });
        else toast("Move only when Ringmaster says.");
        current = null;
        return;
      }
      const mv = moveById(pool[Math.floor(Math.random() * pool.length)]);
      const trap = Math.random() < 0.35;
      const waitMs = state.band === "preschool" ? 4500 : 3200;
      current = { mv: mv, trap: trap, answered: false, left: Math.ceil(waitMs / 1000) };
      const line = trap ? mv.name : "Ringmaster says " + mv.name;
      stage.innerHTML =
        poseBlock(mv) +
        '<p class="kicker">Cue ' + (state.run.round + 1) + '</p><h2 class="cue-name">' + line + "</h2>" +
        '<p class="move-how">' + mv.how + "</p>" +
        '<p class="move-how" id="cue-clock">' + (trap ? "Trap — wait " : "Do it — ") + current.left + "</p>";
      speak(line);
      state.run.holdTick = setInterval(function () {
        if (!alive() || !current || current.answered) return;
        current.left -= 1;
        const clock = document.getElementById("cue-clock");
        if (clock && current.left > 0) clock.textContent = (current.trap ? "Trap — wait " : "Do it — ") + current.left;
      }, 1000);
      state.run.timeout = setTimeout(function () {
        if (!alive()) return;
        state.run.timeout = null;
        resolveCue(false);
      }, waitMs);
    }
    function resolveCue(tapped) {
      if (!alive() || !current || current.answered) return;
      current.answered = true;
      clearCue();
      const shouldMove = !current.trap;
      const ok = tapped === shouldMove;
      state.run.round += 1;
      if (ok) {
        state.run.score += 1;
        HSAudio.blip("up");
        toast(shouldMove ? "You moved on the real cue." : "You waited out the trap.");
      } else {
        HSAudio.blip("down");
        toast(shouldMove ? "That cue needed a move." : "Ringmaster did not say.");
      }
      current = null;
      state.run.timeout = setTimeout(function () {
        if (!alive()) return;
        state.run.timeout = null;
        nextCue();
      }, 700);
    }
    document.getElementById("did").addEventListener("click", function () { resolveCue(true); });
    document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
    nextCue();
  }

  function renderFreeze() {
    const cfg = C.freeze[state.band] || C.freeze.preschool;
    const holdFor = state.band === "toddler" ? 5 : state.band === "preschool" ? 4 : 3;
    const root = document.getElementById("view");
    root.innerHTML =
      lessonPanel(
        "freeze",
        "Move with the drums",
        "Freeze Band",
        "Dance while the calliope plays. When it stops, hold the statue for the whole count. Tap only if you moved."
      ) +
      '<div class="move-stage" id="stage">' + poseBlock({ id: "statue", name: "Statue" }) + '<div class="beat-lamp" id="lamp"></div><h2 class="cue-name">Band is still</h2></div>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-main" id="start">Start the band</button>' +
        '<button type="button" class="btn btn-warn" id="moved" disabled>I moved</button>' +
        '<button type="button" class="btn btn-ghost" id="home-btn">Back</button>' +
      "</div>";
    const stage = document.getElementById("stage");
    const lamp = document.getElementById("lamp");
    const moved = document.getElementById("moved");
    let beatOn = false;
    const still = reducedMotion();
    state.run = {
      holds: 0,
      holding: false,
      broke: false,
      interval: still ? null : setInterval(function () {
        beatOn = !beatOn;
        lamp.classList.toggle("on", beatOn && HSAudio.playing && !HSAudio.frozen);
      }, 240),
      holdTick: null,
      timeout: null
    };
    if (still) lamp.classList.add("on");
    function heading(text) {
      const h = stage.querySelector("h2");
      if (h) h.textContent = text;
    }
    function clearHold() {
      if (state.run && state.run.holdTick) clearInterval(state.run.holdTick);
      if (state.run) state.run.holdTick = null;
    }
    function onWarn() {
      stage.classList.add("warn");
      stage.classList.remove("frozen");
      heading("Get ready…");
      speak("Get ready");
    }
    function onFreeze() {
      if (!state.run) return;
      clearHold();
      state.run.holding = true;
      state.run.broke = false;
      stage.classList.remove("warn");
      stage.classList.add("frozen");
      moved.disabled = false;
      let left = holdFor;
      heading("Hold " + left);
      speak("Freeze");
      state.run.holdTick = setInterval(function () {
        if (!state.run || !state.run.holding || state.view !== "freeze") return;
        left -= 1;
        if (state.run.broke) {
          state.run.holding = false;
          clearHold();
          moved.disabled = true;
          heading("The statue broke");
          toast("The statue broke");
          return;
        }
        if (left <= 0) {
          state.run.holding = false;
          clearHold();
          moved.disabled = true;
          state.run.holds += 1;
          heading("Held the statue");
          toast("Held " + holdFor);
          if (state.run.holds === 3) {
            award({ stars: 1, ribbon: "gold", stamp: "drum", done: "freeze", msg: "Freeze ribbon!" });
          }
          return;
        }
        heading("Hold " + left);
      }, 1000);
    }
    function onGo() {
      stage.classList.remove("frozen");
      stage.classList.remove("warn");
      if (state.run && state.run.holding) return;
      moved.disabled = true;
      heading("Parade");
      speak("Go");
    }
    document.getElementById("start").addEventListener("click", function () {
      HSAudio.stopBand();
      clearHold();
      if (state.run) state.run.holding = false;
      HSAudio.startBand({
        bpm: cfg.bpm,
        barsMin: cfg.barsMin,
        barsMax: cfg.barsMax,
        warn: cfg.warn,
        onWarn: onWarn,
        onFreeze: onFreeze,
        onGo: onGo
      });
      heading("Parade");
      speak("March with the band.");
    });
    moved.addEventListener("click", function () {
      if (!state.run || !state.run.holding) return;
      state.run.broke = true;
      moved.disabled = true;
    });
    document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
  }

  function renderCount() {
    const cfg = C.counts[state.band] || C.counts.preschool;
    const skipChoices = [].concat(cfg.skip);
    state.run = { n: 0, target: cfg.targets[0], skip: skipChoices[0], room: false };
    const root = document.getElementById("view");
    root.innerHTML =
      lessonPanel(
        "count",
        "Count the steps",
        "Step Counter",
        esc(cfg.prompt) + " The taps only count. The win is doing that many across the room."
      ) +
      '<div class="move-stage"><p class="kicker" id="goal"></p><div class="counter" id="num">0</div><div class="beat-lamp" id="lamp"></div></div>' +
      '<p class="lede" id="room-msg" hidden>Now do that across the room.</p>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-main big-hit" id="step">I stepped</button>' +
        '<button type="button" class="btn" id="room-win" hidden>I did them across the room</button>' +
        '<button type="button" class="btn" id="reset">Reset</button>' +
      "</div>" +
      '<div class="btn-row" id="targets"></div>' +
      (skipChoices.length > 1
        ? '<details class="fold extras"><summary>Count settings</summary><div class="fold-body"><div class="btn-row" id="skips"></div></div></details>'
        : "") +
      '<div class="btn-row"><button type="button" class="btn btn-ghost" id="home-btn">Back</button></div>';
    function paint() {
      document.getElementById("num").textContent = String(state.run.n);
      document.getElementById("goal").textContent = "Count by " + state.run.skip + " to " + state.run.target;
      document.getElementById("room-msg").hidden = !state.run.room;
      document.getElementById("room-win").hidden = !state.run.room;
      document.getElementById("step").disabled = !!state.run.room;
    }
    document.getElementById("targets").innerHTML = cfg.targets.map(function (t) {
      return '<button type="button" class="btn" data-t="' + t + '">To ' + t + "</button>";
    }).join("");
    if (skipChoices.length > 1) {
      document.getElementById("skips").innerHTML = skipChoices.map(function (s) {
        return '<button type="button" class="btn" data-s="' + s + '">By ' + s + "</button>";
      }).join("");
      document.getElementById("skips").addEventListener("click", function (e) {
        const s = e.target.getAttribute("data-s");
        if (!s || !state.run) return;
        state.run.skip = Number(s);
        state.run.n = 0;
        state.run.room = false;
        paint();
      });
    }
    document.getElementById("targets").addEventListener("click", function (e) {
      const t = e.target.getAttribute("data-t");
      if (!t || !state.run) return;
      state.run.target = Number(t);
      state.run.n = 0;
      state.run.room = false;
      paint();
    });
    document.getElementById("step").addEventListener("click", function () {
      if (!state.run || state.run.room) return;
      state.run.n += state.run.skip;
      HSAudio.blip("stamp");
      speak(String(state.run.n));
      if (state.run.n >= state.run.target) {
        state.run.room = true;
        speak("Now do " + state.run.target + " steps across the room.");
      }
      paint();
    });
    document.getElementById("room-win").addEventListener("click", function () {
      if (!state.run || !state.run.room) return;
      const key = "count-" + state.run.target + "-by-" + state.run.skip;
      award({ stars: 1, ribbon: "blue", stamp: "elephant", done: key, msg: "Room steps counted." });
      state.run.n = 0;
      state.run.room = false;
      paint();
    });
    document.getElementById("reset").addEventListener("click", function () {
      if (!state.run) return;
      state.run.n = 0;
      state.run.room = false;
      paint();
    });
    document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
    paint();
  }

  function renderRhymes() {
    const list = C.rhymes.filter(function (r) { return r.bands.indexOf(state.band) !== -1; });
    state.run = { i: 0, line: 0, list: list };
    const root = document.getElementById("view");
    function paint() {
      const r = list[state.run.i];
      const line = r.lines[state.run.line];
      const dots = r.lines.map(function (_, idx) {
        return '<span class="dot' + (idx === state.run.line ? " on" : "") + '"></span>';
      }).join("");
      root.innerHTML =
        lessonPanel("rhymes", r.source, r.title, "") +
        '<p class="note lesson-note">' + esc(r.grownup) + "</p>" +
        '<div class="move-stage"><p class="rhyme-line" id="line">' + line + '</p><div class="dots">' + dots + '</div></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-main" id="next-line">Next line</button>' +
        "</div>" +
        '<details class="fold extras"><summary>More rhymes</summary><div class="fold-body"><div class="btn-row">' +
          list.map(function (item, idx) {
            return '<button type="button" class="btn' + (idx === state.run.i ? " btn-main" : "") + '" data-r="' + idx + '">' + item.title + "</button>";
          }).join("") +
        "</div></div></details>" +
        '<div class="btn-row"><button type="button" class="btn btn-ghost" id="home-btn">Back</button></div>';
      document.getElementById("next-line").addEventListener("click", function () {
        state.run.line += 1;
        if (state.run.line >= r.lines.length) {
          state.run.line = 0;
          award({ stars: 1, ribbon: "cream", stamp: "tent", done: "rhyme-" + r.id, msg: "Rhyme stamp!" });
        }
        paint();
      });
      root.querySelectorAll("[data-r]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          state.run.i = Number(btn.getAttribute("data-r"));
          state.run.line = 0;
          paint();
        });
      });
      document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
      speak(line);
    }
    paint();
  }

  function renderPeek() {
    const animals = [
      { name: "Horse", img: "images/circus-horse.jpg", say: "Peekaboo, parade horse." },
      { name: "Elephant", img: "images/circus-elephant.jpg", say: "Peekaboo, elephant." },
      { name: "Wagon", img: "images/circus-parade-hero.jpg", say: "Here comes the wagon." },
      { name: "Tent", img: "images/circus-tent.jpg", say: "The tent is open." }
    ];
    let x = 8;
    let which = 0;
    let open = false;
    const root = document.getElementById("view");
    const first = animals[0];
    root.innerHTML =
      lessonPanel(
        "peek",
        "Grown-up play",
        "Wagon Watch",
        "Hold the little one. Follow the big wagon. Then open the tent flap."
      ) +
      '<div class="wagon-track"><img class="wagon" id="wagon" src="' + u("images/circus-parade-hero.jpg") + '" alt="Parade wagon filling the track"></div>' +
      '<div class="peek-show">' +
        '<img class="reveal" id="reveal" src="' + u(first.img) + '" alt="">' +
        '<button type="button" class="tent-flap" id="flap" aria-expanded="false"><span class="flap-label">Open the tent</span></button>' +
      "</div>" +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-main" id="toot">Toot</button>' +
        '<button type="button" class="btn btn-ghost" id="home-btn">Back</button>' +
      "</div>";
    const wagon = document.getElementById("wagon");
    wagon.style.left = "8%";
    if (reducedMotion()) {
      state.run = { interval: null };
    } else {
      state.run = { interval: setInterval(function () {
        x += 8;
        if (x > 78) x = -30;
        wagon.style.left = x + "%";
      }, 900) };
    }
    document.getElementById("toot").addEventListener("click", function () {
      HSAudio.blip("toot");
      speak("Toot toot");
    });
    document.getElementById("flap").addEventListener("click", function () {
      const flap = document.getElementById("flap");
      const reveal = document.getElementById("reveal");
      if (!open) {
        const a = animals[which % animals.length];
        reveal.src = u(a.img);
        reveal.alt = a.name;
        flap.classList.add("open");
        flap.setAttribute("aria-expanded", "true");
        flap.querySelector(".flap-label").textContent = "Close the flap";
        open = true;
        speak(a.say);
        which += 1;
        if (which === animals.length) award({ stars: 1, stamp: "wagon", ribbon: "red", done: "peek", msg: "Peekaboo stamp!" });
      } else {
        flap.classList.remove("open");
        flap.setAttribute("aria-expanded", "false");
        flap.querySelector(".flap-label").textContent = "Open the tent";
        open = false;
      }
    });
    document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
  }


  function renderGlossary() {
    markGlossarySeen();
    const rows = C.glossary.filter(function (g) {
      return g.bands.indexOf(state.band) !== -1;
    });
    const root = document.getElementById("view");
    root.innerHTML =
      lessonPanel(
        "glossary",
        "Original step names",
        "Step Names",
        "Tap a word to hear it. These are home-practice names, not a studio syllabus."
      ) +
      rows.map(function (g, i) {
        return '<button type="button" class="card" data-g="' + i + '" style="grid-template-columns:1fr;padding:12px 16px;min-height:64px">' +
          '<span class="copy"><span>Tap to hear</span><strong>' + g.term + "</strong><span style='display:block;margin-top:4px;text-transform:none;letter-spacing:0;color:var(--ink-soft)'>" + g.def + "</span></span></button>";
      }).join("") +
      '<div class="btn-row"><button type="button" class="btn btn-ghost" id="home-btn">Back</button></div>';
    root.querySelectorAll("[data-g]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const g = rows[Number(btn.getAttribute("data-g"))];
        speak(g.term + ". " + g.def);
        HSAudio.blip("up");
      });
    });
    document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
  }

  function renderPractice() {
    const mins = (C.practiceMinutes[state.band] || [5])[0];
    state.run = { left: mins * 60, running: false };
    const root = document.getElementById("view");
    function fmt(n) {
      const m = Math.floor(n / 60);
      const s = n % 60;
      return m + ":" + String(s).padStart(2, "0");
    }
    function paintTime() {
      document.getElementById("clock").textContent = fmt(state.run.left);
    }
    root.innerHTML =
      lessonPanel(
        "practice",
        "Home practice",
        "Practice Tent",
        "A short timer and a bag check. This is not a class video."
      ) +
      '<div class="practice-clock"><div class="move-stage"><div class="timer" id="clock"></div></div></div>' +
      '<div class="btn-row">' +
        '<button type="button" class="btn btn-main" id="start">Start</button>' +
        '<button type="button" class="btn" id="min5">5 min</button>' +
        '<button type="button" class="btn" id="min10">10 min</button>' +
      "</div>" +
      '<details class="fold extras"><summary>Bag packed?</summary><div class="fold-body">' +
      C.bag.map(function (item, i) {
        return '<label class="check"><input type="checkbox" data-bag="' + i + '"> ' + item + "</label>";
      }).join("") + "</div></details>" +
      '<div class="btn-row"><button type="button" class="btn btn-ghost" id="home-btn">Back</button></div>';
    paintTime();
    document.getElementById("start").addEventListener("click", function () {
      if (state.run.running) return;
      state.run.running = true;
      state.run.interval = setInterval(function () {
        state.run.left -= 1;
        paintTime();
        if (state.run.left <= 0) {
          stopRun();
          speak("Practice rest. Drink water.");
          award({ stars: 1, ribbon: "green", stamp: "tent", done: "practice", msg: "Practice ribbon!" });
        }
      }, 1000);
    });
    function setMinutes(m) {
      if (state.run && state.run.interval) clearInterval(state.run.interval);
      HSAudio.stopBand();
      state.run = { left: m * 60, running: false };
      paintTime();
    }
    document.getElementById("min5").addEventListener("click", function () { setMinutes(5); });
    document.getElementById("min10").addEventListener("click", function () { setMinutes(10); });
    root.querySelectorAll("[data-bag]").forEach(function (box) {
      box.addEventListener("change", function () {
        const boxes = root.querySelectorAll("[data-bag]");
        let n = 0;
        boxes.forEach(function (b) { if (b.checked) n += 1; });
        if (n === boxes.length) award({ stars: 1, stamp: "star", done: "bag", msg: "Bag is packed." });
      });
    });
    document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
  }

  function renderBuilder() {
    const pool = ["march", "drum-major", "tightrope", "spot-spin", "statue", "bow", "box-step", "point-pose", "clap-stomp", "ribbon-twirl"];
    const ids = pool.filter(function (id) {
      const m = C.moves[id];
      return m && m.bands.indexOf(state.band) !== -1;
    });
    state.run = { picked: [] };
    const root = document.getElementById("view");
    function paint() {
      if (state.run && state.run.timeout) {
        clearTimeout(state.run.timeout);
        state.run.timeout = null;
      }
      root.innerHTML =
        lessonPanel(
          "builder",
          "Make a short show",
          "Parade Builder",
          "Pick four to six moves. Play them in order. Then run the same order in the room."
        ) +
        '<div class="seq-picks">' + ids.map(function (id) {
          const on = state.run.picked.indexOf(id) !== -1;
          return '<button type="button" class="btn" data-m="' + id + '" aria-pressed="' + on + '">' + C.moves[id].name + "</button>";
        }).join("") + "</div>" +
        '<p class="lede" style="margin-top:12px">Order: ' + (state.run.picked.map(function (id) { return C.moves[id].name; }).join(" → ") || "none yet") + "</p>" +
        '<div class="move-stage" id="stage">' + poseBlock({ id: "march", name: "Parade" }) + '<h2 class="cue-name">Your parade</h2></div>' +
        '<div class="btn-row">' +
          '<button type="button" class="btn btn-main" id="play">Play sequence</button>' +
          '<button type="button" class="btn" id="clear">Clear</button>' +
          '<button type="button" class="btn btn-ghost" id="home-btn">Back</button>' +
        "</div>";
      root.querySelectorAll("[data-m]").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const id = btn.getAttribute("data-m");
          const at = state.run.picked.indexOf(id);
          if (at === -1) {
            if (state.run.picked.length >= 6) return toast("Six is a full ring.");
            state.run.picked.push(id);
          } else state.run.picked.splice(at, 1);
          paint();
        });
      });
      document.getElementById("clear").addEventListener("click", function () { state.run.picked = []; paint(); });
      document.getElementById("play").addEventListener("click", function () {
        if (state.run.picked.length < 4) return toast("Pick at least four moves.");
        let i = 0;
        function step() {
          if (i >= state.run.picked.length) {
            speak("Now run that parade in the room.");
            award({ stars: 1, ribbon: "star", stamp: "star", done: "builder", msg: "Now lead it live." });
            return;
          }
          const mv = C.moves[state.run.picked[i]];
          document.getElementById("stage").innerHTML = poseBlock(mv) + '<h2 class="cue-name">' + mv.name + "</h2><p>" + mv.how + "</p>";
          speak(mv.say);
          i += 1;
          state.run.timeout = setTimeout(step, 5000);
        }
        step();
      });
      document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
    }
    paint();
  }

  function renderCollection() {
    const root = document.getElementById("view");
    const ribbons = C.ribbons.map(function (r) {
      const got = state.progress.ribbons.indexOf(r.id) !== -1;
      return '<div class="ribbon-badge' + (got ? " got" : "") + '"><span class="tail" style="background:' + r.color + '"></span>' + r.name + "</div>";
    }).join("");
    const stamps = C.stamps.map(function (s) {
      const got = state.progress.stamps.indexOf(s.id) !== -1;
      return '<div class="stamp-badge' + (got ? " got" : "") + '">' + (got ? "★ " : "") + s.name + "</div>";
    }).join("");
    root.innerHTML =
      lessonPanel(
        "collection",
        "Collectibles, not grades",
        "Ribbon Board",
        "Stars collected: <strong>" + state.progress.stars + "</strong>"
      ) +
      '<article class="panel"><h2>Ribbons</h2><div class="collection">' + ribbons + "</div></article>" +
      '<details class="fold extras"><summary>Stamps</summary><div class="fold-body"><div class="collection">' + stamps + "</div></div></details>" +
      '<div class="btn-row"><button type="button" class="btn btn-ghost" id="home-btn">Back</button></div>';
    document.getElementById("home-btn").addEventListener("click", function () { go("home"); });
  }

  /* Mark glossary visited so the map node can clear. */
  function markGlossarySeen() {
    if (state.progress.done.glossary) return;
    state.progress.done.glossary = 1;
    if (Journey) {
      Journey.markDone(state.progress, "glossary", {
        band: state.band,
        title: "Step Names",
        xp: 5
      });
    }
    saveProgress();
  }

  function boot() {
    state.quiet = readQuiet();
    try {
      localStorage.setItem(QUIET_KEY, state.quiet ? "1" : "0");
      if (state.quiet) {
        if (window.HS && typeof window.HS.setMuted === "function") window.HS.setMuted(true);
        else localStorage.setItem("hs.mute", "1");
      }
    } catch (e) { /* ignore */ }
    window.addEventListener("hs-mute", function (ev) {
      applyQuiet(!!(ev.detail && ev.detail.muted), true);
    });
    if (window.HS && typeof window.HS.followMute === "function") {
      window.HS.followMute(function (on) { applyQuiet(!!on, true); });
    } else {
      document.documentElement.dataset.appQuiet = state.quiet ? "1" : "0";
    }
    document.getElementById("home-btn-top").addEventListener("click", function () { go("home"); });
    document.getElementById("menu-btn").addEventListener("click", function () {
      toggleMenu();
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Escape") return;
      const mast = document.querySelector("header.mast");
      if (!mast || !mast.classList.contains("is-open")) return;
      closeMenu();
      const btn = document.getElementById("menu-btn");
      if (btn && phoneMenu()) btn.focus();
    });
    window.addEventListener("resize", syncMenuForWidth);
    ensureBuddyMenuBtn();
    document.getElementById("quiet-btn").addEventListener("click", function () {
      if (window.HS && typeof window.HS.toggleMute === "function") {
        window.HS.toggleMute();
        return;
      }
      applyQuiet(!readQuiet(), false);
    });
    document.getElementById("band-chip").addEventListener("click", function () {
      state.band = null;
      const url = new URL(location.href);
      url.searchParams.delete("band");
      history.replaceState({}, "", url);
      go("home");
    });
    state.band = readBand();
    const hash = (location.hash || "").replace("#", "");
    if (hash && hash !== "home") state.view = hash;
    paintChrome();
    syncMenuForWidth();
    buddyRedraw = render;
    render();
    window.scrollTo(0, 0);
    if (!document.documentElement.dataset.runner && "serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("sw.js")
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
        .catch(function () { /* optional */ });
    }
  }

  function start() {
    var load = (window.HS && HS.loading) || null;
    var token = load
      ? load.begin({ id: "movement-assets", label: "Loading assets…", timeoutMs: 20000 })
      : null;
    fetch(u("images.json")).then(function (r) { return r.json(); }).then(function (man) {
      state.manifest = man || { images: [] };
    }).catch(function () {
      state.manifest = { images: [] };
    }).then(function () {
      if (load && token) load.end(token);
      boot();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
