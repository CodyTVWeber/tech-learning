(function () {
  const D = window.HSScienceData;
  const Store = window.HSScienceStore;
  const AudioX = window.HSScienceAudio;
  const Speech = window.HSScienceSpeech;
  const Journey = window.ScienceJourney;
  const History = window.ScienceHistory;
  const Mascot = window.ScienceMascot;

  const PRACTICE = {
    habitats: 1, habitat: 1, tin: 1, specimen: 1, magnify: 1, lab: 1, exp: 1,
    body: 1, machines: 1, machine: 1, weather: 1, "weather-item": 1,
    creation: 1, trails: 1, trail: 1, sorts: 1, sort: 1, journal: 1, "journal-edit": 1, baby: 1
  };

  const $ = function (sel, root) { return (root || document).querySelector(sel); };
  const $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function asset(path) {
    if (!path) return path;
    if (/^(data:|blob:|https?:)/i.test(path)) return path;
    if (window.HS && typeof window.HS.url === "function") return window.HS.url(path);
    const base = document.documentElement.dataset.appBase || "./";
    try { return new URL(path, new URL(base, location.href)).href; } catch (e) { return path; }
  }

  const state = {
    band: null,
    view: "journey",
    onboardStep: 0,
    gateUnit: null,
    testOutUnit: null,
    lastReward: null,
    trailId: null,
    quizIndex: 0,
    quizRight: 0,
    sortId: null,
    placed: {},
    matchId: null,
    picked: null,
    matched: {},
    specimenId: null,
    habitatId: null,
    expId: null,
    journalId: null,
    magSrc: "images/specimens/oak-leaf.svg",
    babyIndex: 0
  };

  function toast(msg) {
    const el = $("#toast");
    el.textContent = msg;
    el.classList.add("on");
    setTimeout(function () { el.classList.remove("on"); }, 2200);
  }

  function say(text) {
    Speech.speak(text, state.band);
  }

  function markerLine(t) {
    if (t && t.warmUp) return "Warm-up";
    return "Field marker " + t.marker;
  }

  function quizItems(t) {
    if (!t) return [];
    if (state.band === "upper" && t.quizUpper && t.quizUpper.length) return t.quizUpper;
    return t.quiz || [];
  }

  function isCompactNav() {
    return window.matchMedia("(max-width: 760px)").matches;
  }

  function menuIsOpen() {
    const chrome = $(".field-chrome");
    return !!(chrome && chrome.classList.contains("menu-open"));
  }

  function setMenu(open) {
    const chrome = $(".field-chrome");
    const btn = $("#btn-menu");
    const nav = $("#field-menu");
    const scrim = $("#menu-scrim");
    if (!chrome || !btn) return;
    const compact = isCompactNav();
    const show = open && compact;
    chrome.classList.toggle("menu-open", show);
    document.documentElement.dataset.fieldMenu = show ? "1" : "0";
    btn.setAttribute("aria-expanded", show ? "true" : "false");
    btn.setAttribute("aria-label", show ? "Close field posts" : "Open field posts");
    if (nav) nav.setAttribute("aria-hidden", compact && !show ? "true" : "false");
    if (scrim) scrim.hidden = !show;
  }

  function closeMenu() { setMenu(false); }

  function toggleMenu() { setMenu(!menuIsOpen()); }

  function syncFolds() {
    if (!isCompactNav()) {
      $$("details.fold.extras").forEach(function (d) { d.open = true; });
    }
  }

  function show(id) {
    state.view = id;
    closeMenu();
    $$(".view").forEach(function (v) { v.classList.toggle("on", v.id === "view-" + id); });
    $$(".tabs button, .tabs-home button").forEach(function (b) {
      b.setAttribute("aria-current", b.getAttribute("data-view") === id ? "page" : "false");
    });
    const practice = !!PRACTICE[id];
    document.documentElement.dataset.scienceView = id;
    document.body.classList.toggle("is-practice", practice);
    document.body.classList.toggle("is-journey", id === "journey" || id === "onboard" || id === "history" || id === "celebrate");
    const hero = $(".field-hero");
    if (hero) hero.hidden = id === "onboard" || id === "journey" || id === "history" || id === "celebrate" || practice;
    AudioX.page();
    window.scrollTo(0, 0);
  }

  function mascotHtml(pose, extra, opts) {
    if (Mascot && Mascot.wrap) return Mascot.wrap(pose, extra, opts);
    return "";
  }

  const BUDDY_APP = "science";
  const BUDDY_LEAD = "otter";
  const BUDDY_NAMES = {
    otter: "Otter",
    "bombardier-beetle": "Bombardier Beetle",
    firefly: "Firefly",
    cuttlefish: "Cuttlefish",
    "pistol-shrimp": "Pistol Shrimp",
    "electric-eel": "Electric Eel"
  };

  function buddySitSrc(id) {
    if (!Mascot) return "";
    if (!id || id === BUDDY_LEAD) return Mascot.poseSrc("sit");
    return Mascot.guestSrc ? Mascot.guestSrc(id, "sit") : "";
  }

  function buddyRoster() {
    if (!window.HSBuddy || !Mascot) return [];
    const guests = Object.keys(Mascot.GUESTS || {}).map(function (id) {
      return {
        id: id,
        label: BUDDY_NAMES[id] || id,
        defaultName: BUDDY_NAMES[id] || id,
        sitSrc: buddySitSrc(id)
      };
    });
    return HSBuddy.makeRoster(
      {
        id: BUDDY_LEAD,
        label: BUDDY_NAMES[BUDDY_LEAD],
        defaultName: BUDDY_NAMES[BUDDY_LEAD],
        sitSrc: buddySitSrc(BUDDY_LEAD)
      },
      guests
    );
  }

  function journeyPick() {
    if (!window.HSBuddy || !Mascot) {
      return { characterId: BUDDY_LEAD, name: BUDDY_NAMES[BUDDY_LEAD], isLead: true };
    }
    return HSBuddy.resolve(BUDDY_APP, buddyRoster(), BUDDY_LEAD);
  }

  function journeyBuddy(pose, extra) {
    const pick = journeyPick();
    if (pick.isLead) return mascotHtml(pose, extra);
    return mascotHtml(pose, extra, { guest: pick.characterId });
  }

  function companionBadge() {
    if (!window.HSBuddy || !Mascot) return "";
    const pick = journeyPick();
    return HSBuddy.badgeHTML({
      src: buddySitSrc(pick.characterId),
      name: pick.name,
      alt: pick.name,
      kicker: "Journey buddy"
    });
  }

  let buddyRedraw = null;
  function openBuddyPicker() {
    if (!window.HSBuddy || !Mascot) return;
    HSBuddy.openSheet({
      appId: BUDDY_APP,
      roster: buddyRoster(),
      leadId: BUDDY_LEAD,
      cssHref: new URL("../kit/buddy-picker.css", location.href).href,
      onSave: function () {
        if (typeof buddyRedraw === "function") buddyRedraw();
      }
    });
  }
  try { window.__HS_BUDDY_OPEN = openBuddyPicker; } catch (e) {}


  function buddyMenuButton() {
    if (!window.HSBuddy) return "";
    return HSBuddy.menuButtonHTML("science-buddy-pick", "Pick your character");
  }

  function buddyGreetingCTA() {
    if (!window.HSBuddy) return "";
    return HSBuddy.greetingCTAHTML("science-buddy-greet");
  }

  function bindBuddyControls() {
    const pickBtn = $("#science-buddy-pick");
    if (pickBtn) {
      pickBtn.onclick = function () {
        closeMenu();
        openBuddyPicker();
      };
    }
    const greet = $("#science-buddy-greet");
    if (greet) {
      greet.onclick = function () {
        openBuddyPicker();
      };
    }
  }

  function mountBuddyMenu() {
    const menu = $("#field-menu");
    const trail = menu && menu.querySelector('[data-id="picker"]');
    if (!menu || !trail || $("#science-buddy-pick") || !window.HSBuddy) return;
    trail.insertAdjacentHTML("afterend", buddyMenuButton());
    bindBuddyControls();
  }

  function redrawCurrentBuddyView() {
    if (state.view === "onboard") renderOnboard();
    else if (state.view === "history") renderHistory();
    else if (state.view === "celebrate" && state.lastCelebrate) {
      showCelebrate(state.lastCelebrate.kind, state.lastCelebrate.reward, state.lastCelebrate.item);
    } else if (state.band === "baby") renderBaby();
    else if (state.band) {
      if (!journeyOf().onboarded) renderOnboard();
      else renderJourney();
    } else renderPicker();
  }

  function guestOpts(guest) {
    if (!guest) return undefined;
    return { guest: guest };
  }

  function poseForScreen(screen) {
    if (Mascot && Mascot.poseForScreen) return Mascot.poseForScreen(screen);
    return "sit";
  }

  function poseForUnit(unitId) {
    if (Mascot && Mascot.poseForUnit) return Mascot.poseForUnit(unitId);
    return "sit";
  }

  /* Per-lesson transparent PNGs on the map and lesson headers. Still — no float/wobble. */
  function lessonArtSrc(id) {
    if (!id) return "";
    return asset("assets/lessons/" + encodeURIComponent(String(id)) + ".png");
  }

  function lessonArtImg(id, extraClass, size) {
    const src = lessonArtSrc(id);
    if (!src) return "";
    const dim = size || 72;
    return (
      '<img class="lesson-art' + (extraClass ? " " + extraClass : "") +
      '" src="' + src + '" alt="" width="' + dim + '" height="' + dim +
      '" decoding="async" loading="eager" draggable="false">'
    );
  }

  function nodeCheckMark() {
    return (
      '<img class="node-check" src="' + asset("assets/ui/ui-check-badge.png") +
      '" width="28" height="28" alt="" decoding="async">'
    );
  }

  function nodeBadgeHtml(item, locked, done) {
    const art = lessonArtImg(item && item.id, "node-art", 60);
    if (!art) {
      return '<span class="node-badge">' + (locked ? "·" : (done ? "✓" : "·")) + "</span>";
    }
    return (
      '<span class="node-badge' + (locked ? " is-locked" : "") + (done ? " is-done" : "") + '">' +
        art +
        (done ? nodeCheckMark() : "") +
      "</span>"
    );
  }

  function lessonHead(lessonId, kicker, titleHtml) {
    return (
      '<div class="lesson-head">' +
        lessonArtImg(lessonId, "lesson-head-art", 96) +
        "<div>" +
          (kicker ? "<p class='kicker'>" + kicker + "</p>" : "") +
          (titleHtml || "") +
        "</div>" +
      "</div>"
    );
  }

  function lessonIdFor(act, id) {
    if (!id) return "";
    if (act === "habitat") return "hab-" + id;
    if (act === "exp") return "lab-" + id;
    if (act === "speak-now") return "sense-" + id;
    if (act === "machine") return "mach-" + id;
    if (act === "weather") return "wx-" + id;
    if (act === "sort") return "sort-" + id;
    if (act === "match") return "match-" + id;
    if (act === "trail") return "trail-" + id;
    if (act === "nav") {
      if (id === "habitats") return "trail-start";
      if (id === "tin") return "tin";
      if (id === "magnify" || id === "lens") return "lens";
      if (id === "creation") return "lookout";
      if (id === "journal") return "journal";
    }
    return String(id);
  }

  function journeyOf() {
    const p = progress();
    return Journey ? Journey.read(p) : { xp: 0, streak: 0, done: {}, onboarded: false, dailyGoal: 5 };
  }

  function persist(mutator) {
    return Store.saveJourney(mutator);
  }

  function recordHistory(entry) {
    persist(function (p) {
      if (History && History.record) History.record(p, entry);
    });
  }

  function completeNode(item, opts) {
    opts = opts || {};
    if (!item || !Journey) return null;
    let out = null;
    persist(function (p) {
      out = Journey.markDone(p, item, Object.assign({ band: state.band, testOutUnit: state.testOutUnit }, opts));
      if (History && History.record) {
        History.record(p, {
          id: item.id,
          title: item.title,
          kind: opts.kind || "visit",
          hit: opts.hit,
          need: opts.need,
          score: opts.score != null ? opts.score : (opts.passed === false ? 0 : 100),
          passed: opts.passed !== false
        });
      }
    });
    state.lastReward = out && out.reward;
    if (state.testOutUnit != null && out && out.reward && out.reward.placedUnlock) {
      state.testOutUnit = null;
    }
    paintStats();
    return out;
  }

  function showCelebrate(kind, reward, item) {
    const box = $("#celebrate-body");
    if (!box) {
      renderJourney();
      return;
    }
    const unitDone = reward && reward.unitFinished;
    const pose = unitDone
      ? poseForScreen("clearUnit")
      : (kind === "retry" ? poseForScreen("clearRetry") : poseForScreen("clear"));
    state.lastCelebrate = { kind: kind, reward: reward, item: item };
    const title = unitDone
      ? ("Unit " + reward.unitFinished.id + " · " + reward.unitFinished.title)
      : (kind === "retry" ? "Try this stop again" : "Lesson clear");
    const kicker = unitDone ? "Unit complete" : (kind === "retry" ? "Keep looking" : "Nice walk");
    const clearArt = (kind !== "retry" && item && item.id)
      ? ('<div class="lesson-clear-art">' + lessonArtImg(item.id, "lesson-clear-png", 96) + "</div>")
      : "";
    box.innerHTML =
      '<div class="celebrate ' + (unitDone ? "celebrate-unit" : (kind === "retry" ? "celebrate-retry" : "celebrate-lesson")) +
      '" id="' + (unitDone ? "celebrate-unit" : (kind === "retry" ? "celebrate-retry" : "celebrate-lesson")) + '" role="status">' +
      (kind === "retry" ? mascotHtml(pose, "") : journeyBuddy(pose, "") + companionBadge()) +
      clearArt +
      '<p class="celebrate-kicker">' + kicker + "</p>" +
      "<h2 class=\"celebrate-title\">" + title + "</h2>" +
      (reward && reward.xpGain ? '<p class="xp-gain">+' + reward.xpGain + " XP</p>" : "") +
      '<div class="celebrate-actions">' +
      '<button type="button" class="btn-primary" data-act="nav" data-id="journey">Continue</button>' +
      (unitDone ? '<button type="button" class="btn-secondary" id="pause-journey" data-act="nav" data-id="journey">Pause</button>' : "") +
      (kind === "retry" && item ? '<button type="button" class="btn-primary" data-act="journey-open" data-id="' + item.id + '">Again</button>' : "") +
      "</div></div>";
    show("celebrate");
    if (unitDone) AudioX.stamp();
    else if (kind === "retry") AudioX.miss();
    else AudioX.ok();
  }

  function maybeCelebrate(item, opts) {
    opts = opts || {};
    if (opts.passed === false) {
      showCelebrate("retry", { xpGain: 0 }, item);
      return;
    }
    const out = completeNode(item, opts);
    const reward = out && out.reward;
    if (reward && (reward.first || reward.unitFinished || reward.placedUnlock)) {
      showCelebrate(reward.unitFinished ? "unit" : "lesson", reward, item);
      return;
    }
    if (opts.stay) return;
    renderJourney();
  }

  function progress() { return Store.read(); }

  function bandLabel() {
    const b = D.bands.filter(function (x) { return x.id === state.band; })[0];
    return b ? b.label : "";
  }

  function paintStats() {
    const p = progress();
    $$("[data-stat='stars']").forEach(function (n) { n.textContent = String(p.stars || 0); });
    $$("[data-stat='specimens']").forEach(function (n) { n.textContent = String((p.specimens || []).length); });
    $$("[data-stat='stamps']").forEach(function (n) { n.textContent = String((p.stamps || []).length); });
    $("#band-pill").textContent = bandLabel();
  }

  function award(kind, id, stars, message) {
    Store.award(kind, id, stars);
    AudioX.stamp();
    paintStats();
    toast(message || "Field stamp earned.");
    noteAward(kind, id);
  }

  function noteAward(kind, id) {
    if (!Journey || !state.band || state.band === "baby") return;
    let item = null;
    if (kind === "specimen") {
      const spec = D.specimens.filter(function (s) { return s.id === id; })[0];
      if (spec) item = Journey.findNode("hab-" + spec.habitat, state.band);
      if (!item) item = Journey.findNode("tin", state.band);
    } else if (kind === "experiment") item = Journey.findNode("lab-" + id, state.band);
    else if (kind === "trail") item = Journey.findNode("trail-" + id, state.band);
    else if (kind === "stamp") {
      if (String(id).indexOf("sense-") === 0) item = Journey.findNode(id, state.band);
      else if (String(id).indexOf("machine-") === 0) item = Journey.findNode("mach-" + String(id).slice(8), state.band);
      else if (String(id).indexOf("weather-") === 0) item = Journey.findNode("wx-" + String(id).slice(8), state.band);
      else if (String(id).indexOf("sort-") === 0) item = Journey.findNode(id, state.band);
      else if (String(id).indexOf("match-") === 0) item = Journey.findNode(id, state.band);
    } else if (kind === "journal") item = Journey.findNode("journal", state.band);
    if (!item) return;
    const journey = journeyOf();
    if (Journey.isLocked(item, state.band, journey) && state.testOutUnit !== item.unit) return;
    const out = completeNode(item, { passed: true, kind: kind, score: 100 });
    if (out && out.reward && out.reward.first) state.pendingCelebrate = { item: item, reward: out.reward };
  }

  function noteVisit(act, id) {
    if (!Journey || !state.band || state.band === "baby") return;
    const item = Journey.nodeForOpen(act, id, state.band);
    if (!item) return;
    const journey = journeyOf();
    if (Journey.isLocked(item, state.band, journey) && state.testOutUnit !== item.unit) return;
    const out = completeNode(item, { passed: true, kind: "visit", score: 100 });
    if (out && out.reward && (out.reward.first || out.reward.unitFinished || out.reward.placedUnlock)) {
      state.pendingCelebrate = { item: item, reward: out.reward };
    }
  }

  function img(src, alt, cls) {
    return '<img src="' + asset(src) + '" alt="' + (alt || "") + '" class="' + (cls || "") + '">';
  }

  function cardButton(opts) {
    const got = opts.got ? " got" : "";
    const feat = opts.featured ? " featured" : "";
    const copy = '<span class="card-copy"><span class="tag">' + (opts.tag || "") + "</span>" +
      "<h3>" + opts.title + "</h3>" +
      "<p>" + (opts.blurb || "") + "</p></span>";
    const art = opts.lessonId
      ? lessonArtImg(opts.lessonId, "card-art", 96)
      : img(opts.img, opts.alt || opts.title);
    return '<button class="card' + got + feat + '" data-act="' + opts.act + '" data-id="' + opts.id + '">' +
      art + copy + "</button>";
  }

  function renderPicker() {
    document.documentElement.dataset.scienceBand = "";
    const box = $("#band-grid");
    box.innerHTML = D.bands.map(function (b) {
      return '<button class="band-pick" data-act="choose-band" data-id="' + b.id + '">' +
        img(b.img, b.label) +
        "<span><strong>" + b.label + "</strong><br>" + b.map + "</span></button>";
    }).join("");
    show("picker");
  }

  function syncSpeakBtn() {
    const on = Speech.isOn();
    const btn = $("#btn-speak");
    if (!btn) return;
    btn.classList.toggle("speak-on", on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
  }

  function enterBand(id) {
    state.band = id;
    Store.setBand(id);
    document.documentElement.dataset.scienceBand = id || "";
    document.body.classList.toggle("baby-mode", id === "baby" && !document.documentElement.dataset.runner);
    const root = $("#app");
    if (root) root.classList.toggle("baby-mode", id === "baby");
    if (id === "baby" || id === "toddler" || id === "preschool") {
      Speech.setOn(true);
      syncSpeakBtn();
    }
    paintStats();
    if (id === "baby") renderBaby();
    else if (!journeyOf().onboarded) renderOnboard();
    else renderJourney();
  }

  function renderOnboard() {
    const step = Number(state.onboardStep) || 0;
    const body = $("#onboard-body");
    let html = "";
    const pick = journeyPick();
    if (step <= 0) {
      html += journeyBuddy(poseForScreen("onboard0"), "mascot-hero");
      html += '<p class="onboard-kicker">Hi, I\'m ' + String(pick.name).replace(/[&<>"]/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
      }) + "</p>";
      html += '<p class="lede">Your field buddy for this expedition. We walk, look, and stamp.</p>';
      html += buddyGreetingCTA();
      html += '<button type="button" class="btn-primary" id="onboard-next" data-act="onboard-next">Continue</button>';
    } else if (step === 1) {
      html += journeyBuddy(poseForScreen("onboard1"));
      html += '<p class="onboard-kicker">Daily goal</p>';
      html += '<div class="goal-row" role="group" aria-label="Daily goal">';
      [3, 5, 10].forEach(function (mins) {
        html += '<button type="button" class="goal-card" data-act="onboard-goal" data-goal="' + mins + '">' +
          "<strong>" + mins + "</strong><small>min</small></button>";
      });
      html += "</div>";
    } else {
      html += journeyBuddy(poseForScreen("onboard2"));
      html += '<p class="onboard-kicker">Have you walked a trail before?</p>';
      html += '<div class="skill-row" role="group" aria-label="Skill">';
      html += '<button type="button" class="skill-card" id="skill-new" data-act="onboard-skill" data-skill="new"><strong>Brand new</strong></button>';
      html += '<button type="button" class="skill-card" id="skill-walked" data-act="onboard-skill" data-skill="walked"><strong>I\'ve walked before</strong></button>';
      html += "</div>";
    }
    if (body) body.innerHTML = html;
    show("onboard");
    bindBuddyControls();
    say("Field expedition. Hi from " + pick.name + ".");
  }

  function finishOnboard(skill) {
    persist(function (p) {
      const j = Journey.read(p);
      j.onboarded = true;
      j.skill = skill || j.skill || "new";
      j.dailyGoal = j.dailyGoal || 5;
      Journey.writeInto(p, j);
    });
    state.onboardStep = 0;
    if (skill === "walked") {
      startTestOut(1);
      return;
    }
    renderJourney();
  }

  /* Painted band trail lives in assets/img/bg-unit-N.webp — no SVG road or roadside landmarks.
     --unit-art is set on the unit section so desktop gutter ::before/::after can reuse it.
     Runner play.html?app=science resolves via dataset.appBase (same as HS.url). */
  function assetBase() {
    const marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    if (window.HS && typeof window.HS.url === "function") {
      return new URL(".", window.HS.url("index.html")).href;
    }
    return new URL("./", location.href).href;
  }

  function escCssUrl(s) {
    return String(s == null ? "" : s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  }

  function unitBgIndex(unitId) {
    const n = Number(unitId);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  }

  function unitBgSrc(unitId) {
    return new URL("assets/img/bg-unit-" + unitBgIndex(unitId) + ".webp", assetBase()).href;
  }

  function unitArtVar(unitId) {
    return "--unit-art:url('" + escCssUrl(unitBgSrc(unitId)) + "')";
  }

  function unitBg(unitId) {
    return (
      '<div class="unit-bg" aria-hidden="true" style="background-image:var(--unit-art,url(\'' +
      escCssUrl(unitBgSrc(unitId)) +
      "'))\"></div>"
    );
  }

  function renderJourney() {
    if (state.band === "baby") { renderBaby(); return; }
    if (!journeyOf().onboarded) { renderOnboard(); return; }
    const journey = journeyOf();
    const rec = Journey.nextRecommended(journey, state.band);
    const units = Journey.unitsForBand(state.band);
    const pathProg = Journey.pathProgress(journey, state.band);
    const activeId = rec && rec.item ? rec.item.id : "";
    $("#streak-flame").textContent = String(journey.streak || 0);
    $("#streak-flame").setAttribute("aria-label", "Day streak " + (journey.streak || 0));
    $("#xp-chip").textContent = "XP " + (journey.xp || 0);
    $("#goal-chip").textContent = (journey.dailyGoal || 5) + " min";
    const meter = $("#path-meter");
    if (meter) {
      meter.setAttribute("aria-valuemax", String(pathProg.total || 1));
      meter.setAttribute("aria-valuenow", String(pathProg.done || 0));
    }
    const fill = $("#path-meter-fill");
    if (fill) fill.style.setProperty("--fill-scale", String((pathProg.pct || 0) / 100));
    const label = $("#path-meter-label");
    if (label) {
      label.textContent = pathProg.endowed
        ? ("Head start credited · " + pathProg.done + " of " + pathProg.total)
        : (pathProg.done + " of " + pathProg.total + " · " + pathProg.pct + "%");
    }
    $("#journey-lede").textContent = Journey.statsLine(journey);
    $("#journey-mascot").innerHTML = journeyBuddy(
      journey.introSeen ? poseForScreen("map") : poseForScreen("mapIntro")
    ) + companionBadge();
    const gate = $("#gate-pop");
    if (gate) {
      if (state.gateUnit != null) {
        gate.hidden = false;
        $("#gate-hint").textContent = Journey.gateHint(state.gateUnit);
        $("#testout-btn").setAttribute("data-unit", String(state.gateUnit));
      } else {
        gate.hidden = true;
      }
    }
    let html = "";
    units.forEach(function (unit) {
      const unlocked = Journey.unitUnlocked(journey, unit.id, state.band);
      const tally = Journey.unitTally(journey, unit.id, state.band);
      const items = Journey.itemsForUnit(unit.id, state.band);
      const unitGuest = (Journey.guestForUnit && Journey.guestForUnit(unit.id)) || unit.guest || "";
      html += '<section class="journey-unit' + (unlocked ? "" : " is-locked") + '" data-unit="' + unit.id + '"' +
        (unitGuest ? ' data-guest="' + unitGuest + '"' : "") + ' style="' + unitArtVar(unit.id) + '">';
      html += unitBg(unit.id);
      html += '<header class="unit-banner unit-tone-' + (unit.id % 4) + ' map-zone">';
      html += '<span class="unit-num">' + unit.id + "</span>";
      html += "<strong>Unit " + unit.id + " · " + unit.title + "</strong>";
      html += '<span class="unit-tally">' + tally.done + "/" + tally.total + "</span>";
      if (unitGuest) {
        html += '<div class="unit-guest" aria-hidden="true">' +
          mascotHtml("sit", "mascot-guest", guestOpts(unitGuest)) + "</div>";
      } else {
        html += '<div class="unit-guest unit-lead" aria-hidden="true">' +
          mascotHtml(poseForUnit(unit.id), "mascot-guest") + "</div>";
      }
      html += "</header>";
      html += '<ol class="unit-nodes">';
      items.forEach(function (item, idx) {
        const locked = Journey.isLocked(item, state.band, journey);
        const done = !!(journey.done && journey.done[item.id]);
        const active = !locked && !done && item.id === activeId;
        const stateName = locked ? "locked" : (done ? "completed" : (active ? "active" : "open"));
        const side = ["is-left", "is-mid", "is-right", "is-mid"][idx % 4];
        const perch = idx === 1 || (items.length >= 3 && idx === items.length - 1);
        /* Guest sit/cheer on open/done; locked encourage stays Otter; open lead uses unit pose. */
        const unitLeadPose = poseForUnit(unit.id);
        const perchPose = done ? "cheer" : (unlocked ? (unitGuest ? "sit" : unitLeadPose) : "encourage");
        const nodeGuest = (Journey.guestForItem && Journey.guestForItem(item)) || item.guest || unitGuest || "";
        const guestCanPose = !!(Mascot && Mascot.guestPose && Mascot.guestPose(perchPose));
        const perchGuest = guestCanPose ? nodeGuest : "";
        html += '<li class="journey-node ' + side + " is-" + stateName + '" data-state="' + stateName +
          '" data-id="' + item.id + '" data-unit="' + unit.id + '"' +
          (nodeGuest ? ' data-guest="' + nodeGuest + '"' : "") + ">";
        if (perch) {
          html += '<div class="path-perch ' + side + '" aria-hidden="true">' +
            mascotHtml(perchPose, "mascot-perch", guestOpts(perchGuest)) + "</div>";
        }
        html += '<button type="button" class="node-btn" data-act="' + (locked ? "lesson-gate" : "journey-open") +
          '" data-id="' + item.id + '" data-unit="' + unit.id + '" aria-label="' + item.title +
          (locked ? ". Locked" : "") + '">';
        if (active) html += '<span class="start-pill">START</span>';
        html += nodeBadgeHtml(item, locked, done);
        html += '<span class="node-title">' + item.title + "</span>";
        html += '<span class="node-state sr-only">' + (locked ? "Locked" : (done ? "Completed" : "In progress")) + "</span>";
        html += "</button></li>";
      });
      html += "</ol></section>";
    });
    $("#journey-path").innerHTML = html;
    if (state.pendingCelebrate) {
      const pending = state.pendingCelebrate;
      state.pendingCelebrate = null;
      showCelebrate(pending.reward && pending.reward.unitFinished ? "unit" : "lesson", pending.reward, pending.item);
      return;
    }
    show("journey");
    say("Field expedition journey. " + bandLabel() + " trail.");
  }

  function renderHistory() {
    const hist = History ? History.read(progress()) : { recent: [], best: {} };
    const focus = History && History.focus ? History.focus(hist) : null;
    const pose = focus && focus.run && (!focus.run.passed || focus.run.score < 70)
      ? poseForScreen("historyFocus")
      : poseForScreen("history");
    $("#history-mascot").innerHTML = journeyBuddy(pose) + companionBadge();
    let html = "";
    if (focus && focus.run) {
      html += '<div class="hist-focus" id="hist-focus" role="status">';
      html += '<p class="celebrate-kicker">What to work on</p>';
      html += "<h3>" + focus.run.title + " · " + focus.run.score + "%</h3>";
      html += "<p>" + focus.reason + "</p>";
      html += '<button type="button" class="btn-primary" data-act="journey-open" data-id="' + focus.run.id + '">Walk it again</button>';
      html += "</div>";
    } else {
      html += '<p class="hist-empty" id="hist-empty">Walk a stop to start building your history.</p>';
    }
    html += '<h3>Recent walks</h3>';
    if (!hist.recent.length) html += "<p class='lede'>No walks saved yet.</p>";
    else {
      html += '<ol class="hist-list" id="hist-list">';
      hist.recent.slice(0, 20).forEach(function (run) {
        html += '<li class="hist-row"><button type="button" class="hist-btn" data-act="journey-open" data-id="' + run.id + '">';
        html += lessonArtImg(run.id, "hist-art", 40);
        html += '<span class="hist-copy"><strong>' + run.title + "</strong> · " + run.score + "% · " + run.day + "</span>";
        html += "</button></li>";
      });
      html += "</ol>";
    }
    $("#history-body").innerHTML = html;
    show("history");
  }

  function openJourneyNode(id) {
    const item = Journey.findNode(id, state.band);
    if (!item) return;
    const journey = journeyOf();
    if (Journey.isLocked(item, state.band, journey) && state.testOutUnit !== item.unit) {
      state.gateUnit = item.unit;
      renderJourney();
      return;
    }
    state.gateUnit = null;
    const open = item.open || {};
    route(open.act, open.id);
  }

  function startTestOut(unit) {
    unit = Number(unit);
    const item = Journey.testOutChallenge(unit, state.band);
    if (!item) {
      renderJourney();
      return;
    }
    state.testOutUnit = unit;
    state.gateUnit = unit;
    const box = $("#celebrate-body");
    if (box) {
      box.innerHTML =
        '<div class="celebrate celebrate-testout" id="celebrate-testout" role="status">' +
        mascotHtml(poseForUnit(unit), "mascot-hero") +
        '<p class="celebrate-kicker">Test out</p>' +
        "<h2>Show Otter you already know Unit " + unit + "</h2>" +
        '<p class="lede">Finish this stop to open the trail.</p>' +
        '<button type="button" class="btn-primary" data-act="journey-open" data-id="' + item.id + '">Start test</button>' +
        '<button type="button" class="btn-secondary" data-act="nav" data-id="journey">Back to map</button>' +
        "</div>";
      show("celebrate");
      return;
    }
    openJourneyNode(item.id);
  }

  function renderBaby() {
    const plates = D.babyPlates;
    const n = plates.length;
    state.babyIndex = ((state.babyIndex % n) + n) % n;
    const pl = plates[state.babyIndex];
    const box = $("#baby-stage");
    box.innerHTML =
      '<button class="baby-plate" data-act="baby" data-id="' + pl.id + '">' +
        img(pl.img, pl.name, "hero-plate") +
        '<span class="baby-word">' + pl.name + "</span>" +
      "</button>" +
      '<div class="puddle-grow" id="baby-puddle" hidden></div>' +
      '<div class="baby-nav">' +
        '<button type="button" data-act="baby-prev">Back</button>' +
        '<span class="chip">' + (state.babyIndex + 1) + " / " + n + "</span>" +
        '<button type="button" data-act="baby-next">Next</button>' +
      "</div>";
    show("baby");
    say(pl.read);
  }

  function renderHabitats() {
    paintSectionArt("habitats", "trail-start");
    const list = D.habitats.filter(function (h) { return D.inBand(h, state.band); });
    $("#habitat-grid").innerHTML = list.map(function (h) {
      const p = progress();
      const got = h.finds.some(function (f) { return p.specimens.indexOf(f) !== -1; });
      return cardButton({
        act: "habitat", id: h.id, img: h.img, lessonId: lessonIdFor("habitat", h.id),
        title: h.name, blurb: h.blurb, tag: "habitat", got: got, alt: h.name
      });
    }).join("");
    show("habitats");
  }

  function renderHabitat(id) {
    const h = D.habitats.filter(function (x) { return x.id === id; })[0];
    if (!h) return;
    state.habitatId = id;
    $("#habitat-detail").innerHTML =
      lessonHead(lessonIdFor("habitat", id), "Habitat plate", "<h2>" + h.name + "</h2>") +
      "<p class='lede'>" + h.blurb + " " + h.read + "</p>" +
      "<div class='row'><button class='ink' data-act='magnify-src' data-id='" + h.img + "'>Hand lens</button>" +
      "<button class='moss' data-act='speak-text' data-text=\"" + encodeURIComponent(h.read) + "\">Read aloud</button></div>" +
      "<h3>Finds in this place</h3><div class='grid' id='habitat-finds'></div>";
    const finds = D.specimens.filter(function (s) { return h.finds.indexOf(s.id) !== -1 && D.inBand(s, state.band); });
    $("#habitat-finds").innerHTML = finds.map(function (s) {
      const got = progress().specimens.indexOf(s.id) !== -1;
      return cardButton({ act: "specimen", id: s.id, img: s.img, title: s.name, blurb: s.latin, tag: s.kind, got: got, alt: s.name });
    }).join("");
    show("habitat");
    noteVisit("habitat", id);
    say(h.read);
  }

  function paintSectionArt(viewId, lessonId) {
    const view = $("#view-" + viewId);
    if (!view) return;
    let host = view.querySelector(".section-lesson-art");
    if (!host) {
      host = document.createElement("div");
      host.className = "section-lesson-art";
      host.setAttribute("aria-hidden", "true");
      view.insertBefore(host, view.firstChild);
    }
    host.innerHTML = lessonArtImg(lessonId, "section-art", 72);
  }

  function renderTin() {
    const have = progress().specimens;
    const list = D.specimens.filter(function (s) { return D.inBand(s, state.band); });
    paintSectionArt("tin", "tin");
    $("#tin-grid").innerHTML = list.map(function (s) {
      const got = have.indexOf(s.id) !== -1;
      return cardButton({ act: "specimen", id: s.id, img: s.img, title: s.name, blurb: got ? s.latin : "Not yet stamped", tag: s.kind, got: got, alt: s.name });
    }).join("");
    $("#tin-lede").textContent = have.length + " plates stamped. Look closely, then collect.";
    show("tin");
  }

  function renderSpecimen(id) {
    const s = D.specimens.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    state.specimenId = id;
    const got = progress().specimens.indexOf(id) !== -1;
    $("#specimen-detail").innerHTML =
      "<p class='kicker'>" + s.latin + "</p><h2>" + s.name + "</h2>" +
      img(s.img, s.name, "hero-plate") +
      "<p>" + s.fact + "</p><p><em>" + s.design + "</em></p>" +
      "<div class='row'>" +
      "<button data-act='magnify-src' data-id='" + s.img + "'>Hand lens</button>" +
      "<button class='moss' data-act='speak-text' data-text=\"" + encodeURIComponent(s.fact + " " + s.design) + "\">Read aloud</button>" +
      (got ? "<span class='chip'>Already in the tin</span>" : "<button class='stamp' data-act='collect' data-id='" + s.id + "'>Stamp into tin</button>") +
      "</div>";
    show("specimen");
    say(s.fact + " " + s.design);
  }

  function renderMagnify(src) {
    state.magSrc = src || state.magSrc;
    paintSectionArt("magnify", "lens");
    const pic = $("#mag-pic");
    pic.src = asset(state.magSrc);
    pic.alt = "Plate under a hand lens";
    const menu = D.specimens.filter(function (s) { return D.inBand(s, state.band); }).concat(
      D.habitats.filter(function (h) { return D.inBand(h, state.band); })
    );
    $("#mag-picks").innerHTML = menu.slice(0, 16).map(function (x) {
      return '<button class="chip-btn" data-act="magnify-src" data-id="' + x.img + '">' + (x.name || x.id) + "</button>";
    }).join("");
    show("magnify");
  }

  function bindLens() {
    const wrap = $("#mag-wrap");
    const lens = $("#lens");
    const pic = $("#mag-pic");
    function move(clientX, clientY) {
      const r = wrap.getBoundingClientRect();
      const x = clientX - r.left;
      const y = clientY - r.top;
      const size = 140;
      lens.style.display = "block";
      lens.style.left = (x - size / 2) + "px";
      lens.style.top = (y - size / 2) + "px";
      const scale = 2.2;
      const px = (x / r.width) * pic.naturalWidth || (x / r.width) * 600;
      const py = (y / r.height) * pic.naturalHeight || (y / r.height) * 400;
      lens.style.backgroundImage = 'url("' + pic.src + '")';
      lens.style.backgroundSize = (r.width * scale) + "px " + (r.height * scale) + "px";
      lens.style.backgroundPosition = (-x * scale + size / 2) + "px " + (-y * scale + size / 2) + "px";
      void px; void py;
    }
    wrap.addEventListener("pointermove", function (e) { move(e.clientX, e.clientY); });
    wrap.addEventListener("pointerdown", function (e) { wrap.setPointerCapture(e.pointerId); move(e.clientX, e.clientY); });
    wrap.addEventListener("pointerleave", function () { lens.style.display = "none"; });
  }

  function renderLab() {
    paintSectionArt("lab", "lab-leaf-lens");
    const list = D.experiments.filter(function (e) { return D.inBand(e, state.band); });
    const done = progress().experiments;
    $("#lab-grid").innerHTML = list.map(function (e) {
      return cardButton({
        act: "exp", id: e.id, img: e.img, lessonId: lessonIdFor("exp", e.id),
        title: e.title, blurb: e.need, tag: done.indexOf(e.id) !== -1 ? "logged" : "lab",
        got: done.indexOf(e.id) !== -1, alt: e.title
      });
    }).join("");
    show("lab");
  }

  function renderExp(id) {
    const e = D.experiments.filter(function (x) { return x.id === id; })[0];
    if (!e) return;
    state.expId = id;
    const done = progress().experiments.indexOf(id) !== -1;
    $("#exp-detail").innerHTML =
      lessonHead(lessonIdFor("exp", id), "Lab tent", "<h2>" + e.title + "</h2>") +
      "<div class='safety'><strong>Safety.</strong> " + e.safety + "</div>" +
      "<p><strong>Gather:</strong> " + e.need + "</p>" +
      "<ol class='exp-steps'>" + e.steps.map(function (s) { return "<li>" + s + "</li>"; }).join("") + "</ol>" +
      "<div class='row'>" +
      "<a class='btn' href='printables/experiments.html#" + e.id + "'>Print steps</a>" +
      "<button class='moss' data-act='speak-text' data-text=\"" + encodeURIComponent(e.title + ". " + e.safety + " " + e.steps.join(" ")) + "\">Read aloud</button>" +
      (done ? "<span class='chip'>Logged</span>" : "<button class='stamp' data-act='log-exp' data-id='" + e.id + "'>Stamp lab log</button>") +
      "</div>";
    show("exp");
    say(e.title + ". " + e.safety);
  }

  function renderBody() {
    const senses = D.senses.filter(function (s) { return D.inBand(s, state.band); });
    $("#body-senses").innerHTML = senses.map(function (s) {
      return cardButton({
        act: "speak-now", id: s.id, img: s.img, lessonId: lessonIdFor("speak-now", s.id),
        title: s.name, blurb: s.organ, tag: "sense", alt: s.name
      });
    }).join("");
    const topics = D.topics.filter(function (t) { return D.inBand(t, state.band) && t.marker <= 12; });
    $("#body-systems").innerHTML = topics.length
      ? topics.map(function (t) {
        const got = !!progress().trails[t.id];
        return cardButton({
          act: "trail", id: t.id, img: t.img, lessonId: lessonIdFor("trail", t.id),
          title: t.title, blurb: markerLine(t), tag: "body trail", got: got, alt: t.title
        });
      }).join("")
      : "<p>Body system trails open on Ridge and Summit Lab.</p>";
    show("body");
  }

  function renderMachines() {
    const list = D.machines.filter(function (m) { return D.inBand(m, state.band); });
    $("#machine-grid").innerHTML = list.map(function (m) {
      return cardButton({
        act: "machine", id: m.id, img: m.img, lessonId: lessonIdFor("machine", m.id),
        title: m.name, blurb: m.fact, tag: "machine", alt: m.name
      });
    }).join("");
    show("machines");
  }

  function renderMachine(id) {
    const m = D.machines.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    $("#machine-detail").innerHTML =
      lessonHead(lessonIdFor("machine", id), "Machine shed", "<h2>" + m.name + "</h2>") +
      "<p>" + m.fact + "</p><p><em>" + m.body + "</em></p>" +
      "<div class='row'><button class='stamp' data-act='stamp-id' data-id='machine-" + m.id + "'>Stamp this machine</button>" +
      "<button class='moss' data-act='speak-text' data-text=\"" + encodeURIComponent(m.fact + " " + m.body) + "\">Read aloud</button></div>";
    show("machine");
    say(m.fact);
  }

  function renderWeather() {
    const list = D.weather.filter(function (w) { return D.inBand(w, state.band); });
    $("#weather-grid").innerHTML = list.map(function (w) {
      return cardButton({
        act: "weather", id: w.id, img: w.img, lessonId: lessonIdFor("weather", w.id),
        title: w.name, blurb: w.fact, tag: "sky", alt: w.name
      });
    }).join("");
    show("weather");
  }

  function renderWeatherItem(id) {
    const w = D.weather.filter(function (x) { return x.id === id; })[0];
    if (!w) return;
    $("#weather-detail").innerHTML =
      lessonHead(lessonIdFor("weather", id), "Weather hill", "<h2>" + w.name + "</h2>") +
      "<p>" + w.fact + "</p>" +
      "<div class='row'><button class='stamp' data-act='stamp-id' data-id='weather-" + w.id + "'>Stamp sky note</button>" +
      "<button class='moss' data-act='speak-text' data-text=\"" + encodeURIComponent(w.fact) + "\">Read aloud</button></div>";
    show("weather-item");
    say(w.fact);
    if (id === "wind") AudioX.wind();
    if (id === "rain") AudioX.drop();
  }

  function renderCreation() {
    paintSectionArt("creation", "lookout");
    const notes = D.topics.filter(function (t) { return D.inBand(t, state.band) && t.marker >= 20; });
    const verses = D.scripture.map(function (s) {
      return "<blockquote><p>" + s.text + "</p><footer>" + s.ref + "</footer></blockquote>";
    }).join("");
    $("#creation-verses").innerHTML = verses;
    $("#creation-grid").innerHTML = [
      cardButton({ act: "magnify-src", id: "images/creation/heavens.svg", img: "images/creation/heavens.svg", lessonId: "trail-heavens", title: "The heavens", blurb: "Psalm 19:1", tag: "lookout", alt: "Night sky" }),
      cardButton({ act: "magnify-src", id: "images/creation/kinds.svg", img: "images/creation/kinds.svg", lessonId: "lookout", title: "After their kind", blurb: "Beast, fish, bird", tag: "lookout", alt: "Kinds" }),
      cardButton({ act: "magnify-src", id: "images/creation/fossil.svg", img: "images/creation/fossil.svg", lessonId: "trail-records", title: "Records in stone", blurb: "Fossils and layers", tag: "lookout", alt: "Fossil plate" }),
      cardButton({ act: "magnify-src", id: "images/creation/eye.svg", img: "images/creation/eye.svg", lessonId: "trail-design", title: "The eye", blurb: "Parts fitted for seeing", tag: "lookout", alt: "Eye" })
    ].join("") + notes.map(function (t) {
      const got = !!progress().trails[t.id];
      return cardButton({
        act: "trail", id: t.id, img: t.img, lessonId: lessonIdFor("trail", t.id),
        title: t.title, blurb: markerLine(t), tag: "creation trail", got: got, alt: t.title
      });
    }).join("");
    show("creation");
  }

  function renderTrails() {
    const list = D.topics.filter(function (t) { return D.inBand(t, state.band); });
    $("#trail-grid").innerHTML = list.map(function (t) {
      const got = !!progress().trails[t.id];
      return cardButton({
        act: "trail", id: t.id, img: t.img, lessonId: lessonIdFor("trail", t.id),
        title: t.title, blurb: markerLine(t), tag: "topic", got: got, alt: t.title
      });
    }).join("");
    $("#trail-note").textContent = "Topic titles only. Original field notes and quizzes — not class recitation wording.";
    show("trails");
  }

  function renderTrail(id) {
    const t = D.topics.filter(function (x) { return x.id === id; })[0];
    if (!t) return;
    state.trailId = id;
    state.quizIndex = 0;
    state.quizRight = 0;
    $("#trail-detail").innerHTML =
      "<div id='trail-brief'>" +
      lessonHead(lessonIdFor("trail", id), markerLine(t), "<h2>" + t.title + "</h2>") +
      "<p class='lede'>" + t.notes + "</p>" +
      "<div class='row'><button class='moss' data-act='speak-text' data-text=\"" + encodeURIComponent(t.notes) + "\">Read notes</button>" +
      "<button class='ink' data-act='quiz-start' data-id='" + t.id + "'>Walk the quiz trail</button></div>" +
      "</div>" +
      "<div id='quiz-box'></div>";
    show("trail");
    say(t.title + ". " + t.notes);
  }

  function shuffleOrder(n) {
    const order = [];
    for (let i = 0; i < n; i++) order.push(i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = order[i];
      order[i] = order[j];
      order[j] = tmp;
    }
    return order;
  }

  function renderQuiz() {
    const t = D.topics.filter(function (x) { return x.id === state.trailId; })[0];
    if (!t) return;
    const brief = $("#trail-brief");
    const box = $("#quiz-box");
    const items = quizItems(t);
    if (state.quizIndex >= items.length) {
      if (brief) brief.hidden = false;
      const again = "<button class='moss' data-act='quiz-start' data-id='" + t.id + "'>Walk it again</button>";
      const back = "<button data-act='nav' data-id='trails'>Back to markers</button>";
      if (state.quizRight > 0) {
        award("trail", t.id, state.quizRight, "Trail stamped: " + t.title);
        box.innerHTML = "<p>Trail stamped for true answers. Stamps are not grades.</p>" +
          "<p>Right steps on this walk: " + state.quizRight + " of " + items.length + ".</p>" +
          "<div class='row'>" + back + again + "</div>";
        AudioX.ok();
      } else {
        const node = Journey && Journey.findNode("trail-" + t.id, state.band);
        recordHistory({ id: node ? node.id : ("trail-" + t.id), title: t.title, kind: "quiz", hit: 0, need: items.length, score: 0, passed: false });
        box.innerHTML = mascotHtml(poseForScreen("clearRetry"), "mascot-retry") +
          "<p>No stamp this walk. A stamp follows a true answer.</p>" +
          "<p>Right steps on this walk: 0 of " + items.length + ".</p>" +
          "<div class='row'>" + again + back + "</div>";
      }
      return;
    }
    if (brief) brief.hidden = true;
    const item = items[state.quizIndex];
    const order = shuffleOrder(item.a.length);
    box.innerHTML = "<p class='kicker'>Step " + (state.quizIndex + 1) + " of " + items.length + "</p><h3>" + item.q + "</h3>" +
      "<div class='choices'>" + order.map(function (orig) {
        return "<button data-act='quiz-ans' data-i='" + orig + "'>" + item.a[orig] + "</button>";
      }).join("") + "</div>";
    say(item.q);
    box.scrollIntoView({ block: "start" });
  }

  function answerQuiz(orig) {
    const t = D.topics.filter(function (x) { return x.id === state.trailId; })[0];
    const item = quizItems(t)[state.quizIndex];
    const buttons = $$("#quiz-box .choices button");
    buttons.forEach(function (b) { b.disabled = true; });
    const pick = buttons.filter(function (b) { return Number(b.getAttribute("data-i")) === orig; })[0];
    const right = buttons.filter(function (b) { return Number(b.getAttribute("data-i")) === item.ok; })[0];
    if (orig === item.ok) {
      if (pick) pick.classList.add("right");
      state.quizRight += 1;
      AudioX.ok();
      toast("True field note.");
    } else {
      if (pick) pick.classList.add("wrong");
      if (right) right.classList.add("right");
      AudioX.miss();
      toast("Look again at the plate.");
    }
    setTimeout(function () {
      state.quizIndex += 1;
      renderQuiz();
    }, 900);
  }

  function picFirst() {
    return state.band === "toddler" || state.band === "preschool";
  }

  function chipButton(act, id, label, src) {
    const pic = (picFirst() && src) ? img(src, label, "chip-pic") : "";
    return '<button class="chip-btn' + (pic ? " pic" : "") + '" data-act="' + act + '" data-id="' + id + '">' +
      pic + "<span>" + label + "</span></button>";
  }

  function renderSorts() {
    const list = D.sorts.filter(function (s) { return D.inBand(s, state.band); }).concat(
      D.matches.filter(function (m) { return D.inBand(m, state.band); }).map(function (m) {
        return { id: "match:" + m.id, title: m.title, kind: "match", img: m.img };
      })
    );
    $("#sort-grid").innerHTML = list.map(function (s) {
      const act = (s.id.indexOf("match:") === 0) ? "match" : "sort";
      const id = s.id.replace("match:", "");
      if (s.img) {
        return cardButton({
          act: act, id: id, img: s.img, lessonId: lessonIdFor(act, id),
          title: s.title, blurb: s.prompt || "Pairs", tag: act, alt: s.title
        });
      }
      return '<button class="card" data-act="' + act + '" data-id="' + id + '">' +
        lessonArtImg(lessonIdFor(act, id), "card-art", 96) +
        "<h3>" + s.title + "</h3></button>";
    }).join("");
    show("sorts");
  }

  function renderSort(id) {
    const s = D.sorts.filter(function (x) { return x.id === id; })[0];
    if (!s) return;
    state.sortId = id;
    state.placed = {};
    $("#sort-detail").innerHTML =
      lessonHead(lessonIdFor("sort", id), "Sort table", "<h2>" + s.title + "</h2>") +
      "<p>" + s.prompt + "</p>" +
      "<div id='sort-pool'></div><div class='sort-bins' id='sort-bins'></div>" +
      "<div class='row'><button class='stamp' data-act='sort-check'>Check the table</button></div>";
    $("#sort-bins").innerHTML = s.bins.map(function (b) {
      return '<div class="bin" data-bin="' + b.id + '"><h3>' + b.name + "</h3><div class='bin-items'></div></div>";
    }).join("");
    drawSortPool();
    show("sort");
    say(s.prompt);
  }

  function drawSortPool() {
    const s = D.sorts.filter(function (x) { return x.id === state.sortId; })[0];
    const used = state.placed;
    $("#sort-pool").innerHTML = s.items.filter(function (it) { return !used[it.id]; }).map(function (it) {
      return chipButton("sort-pick", it.id, it.name, it.img);
    }).join("") || "<p class='chip'>All placed. Check the table.</p>";
  }

  function renderMatch(id) {
    const m = D.matches.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    state.matchId = id;
    state.picked = null;
    state.matched = {};
    const left = m.pairs.map(function (p, i) { return { t: p.l, i: i, side: "l" }; });
    const right = m.pairs.map(function (p, i) { return { t: p.r, i: i, side: "r" }; });
    right.sort(function () { return Math.random() - 0.5; });
    $("#sort-detail").innerHTML =
      lessonHead(lessonIdFor("match", id), "Match", "<h2>" + m.title + "</h2>") +
      "<div class='row' id='match-left'></div><div class='row' id='match-right'></div>";
    $("#match-left").innerHTML = left.map(function (x) {
      const src = m.pairs[x.i].lImg;
      const pic = (picFirst() && src) ? img(src, x.t, "chip-pic") : "";
      return '<button class="chip-btn' + (pic ? " pic" : "") + '" data-act="match-tap" data-side="l" data-i="' + x.i + '">' +
        pic + "<span>" + x.t + "</span></button>";
    }).join("");
    $("#match-right").innerHTML = right.map(function (x) {
      const src = m.pairs[x.i].rImg;
      const pic = (picFirst() && src) ? img(src, x.t, "chip-pic") : "";
      return '<button class="chip-btn' + (pic ? " pic" : "") + '" data-act="match-tap" data-side="r" data-i="' + x.i + '">' +
        pic + "<span>" + x.t + "</span></button>";
    }).join("");
    show("sort");
  }

  function renderJournal() {
    paintSectionArt("journal", "journal");
    const prompts = D.journalPrompts.filter(function (p) { return D.inBand(p, state.band); });
    const notes = progress().journal || [];
    $("#journal-prompts").innerHTML = prompts.map(function (p) {
      return '<button class="card" data-act="journal-new" data-id="' + p.id + '"><h3>Prompt</h3><p>' + p.text + "</p></button>";
    }).join("");
    $("#journal-list").innerHTML = notes.length ? notes.map(function (n) {
      return '<button class="card" data-act="journal-open" data-id="' + n.id + '"><span class="tag">' + new Date(n.at).toLocaleDateString() + "</span><h3>" + n.title + "</h3><p>" + (n.text || "").slice(0, 80) + "</p></button>";
    }).join("") : "<p>No pages yet. A naturalist writes the date and the place.</p>";
    show("journal");
  }

  function openJournal(id, promptId) {
    const notes = progress().journal || [];
    let note = notes.filter(function (n) { return n.id === id; })[0];
    const prompt = D.journalPrompts.filter(function (p) { return p.id === promptId; })[0];
    if (!note) {
      note = { id: "j-" + Date.now(), title: "Field note", text: "", prompt: prompt ? prompt.text : "" };
    }
    state.journalId = note.id;
    $("#journal-editor").innerHTML =
      "<p class='kicker'>" + (note.prompt || "Field note") + "</p>" +
      "<div class='journal-page'><textarea id='journal-text' maxlength='2000' placeholder='Date, place, what you saw…'>" + (note.text || "") + "</textarea></div>" +
      "<div class='row'><button class='moss' data-act='journal-save'>Keep this page</button>" +
      "<a class='btn' href='printables/journal.html'>Print a blank page</a></div>";
    show("journal-edit");
  }

  function route(act, id, extra) {
    if (act === "choose-band") enterBand(id);
    else if (act === "onboard-next") { state.onboardStep = 1; renderOnboard(); }
    else if (act === "onboard-goal") {
      persist(function (p) {
        const j = Journey.read(p);
        j.dailyGoal = Number(id) || 5;
        Journey.writeInto(p, j);
      });
      state.onboardStep = 2;
      renderOnboard();
    } else if (act === "onboard-skill") finishOnboard(id);
    else if (act === "onboard-skip") finishOnboard("new");
    else if (act === "journey-open") openJourneyNode(id);
    else if (act === "lesson-gate") {
      state.gateUnit = Number(extra) || Number((arguments[2])) || state.gateUnit;
      const btnUnit = id;
      const node = Journey.findNode(id, state.band);
      state.gateUnit = node ? node.unit : Number(btnUnit);
      renderJourney();
    } else if (act === "unit-testout") startTestOut(id || state.gateUnit);
    else if (act === "nav") {
      if (id === "camp" || id === "journey") renderJourney();
      else if (id === "history") renderHistory();
      else if (id === "habitats") { renderHabitats(); noteVisit("nav", "habitats"); }
      else if (id === "tin") { renderTin(); noteVisit("nav", "tin"); }
      else if (id === "magnify") { renderMagnify(); noteVisit("nav", "magnify"); }
      else if (id === "lab") renderLab();
      else if (id === "body") renderBody();
      else if (id === "machines") renderMachines();
      else if (id === "weather") renderWeather();
      else if (id === "creation") { renderCreation(); noteVisit("nav", "creation"); }
      else if (id === "trails") renderTrails();
      else if (id === "journal") { renderJournal(); noteVisit("nav", "journal"); }
      else if (id === "sorts") renderSorts();
      else if (id === "picker") renderPicker();
    } else if (act === "habitat") renderHabitat(id);
    else if (act === "specimen") renderSpecimen(id);
    else if (act === "collect") {
      award("specimen", id, 2, id.replace(/-/g, " ") + " stamped into the tin.");
      renderSpecimen(id);
    }     else if (act === "magnify-src") { renderMagnify(id); noteVisit("nav", "magnify"); }
    else if (act === "exp") { renderExp(id); noteVisit("exp", id); }
    else if (act === "log-exp") {
      award("experiment", id, 2, "Lab logged.");
      renderExp(id);
    } else if (act === "machine") { renderMachine(id); noteVisit("machine", id); }
    else if (act === "weather") { renderWeatherItem(id); noteVisit("weather", id); }
    else if (act === "trail") renderTrail(id);
    else if (act === "quiz-start") { state.trailId = id; state.quizIndex = 0; state.quizRight = 0; renderQuiz(); }
    else if (act === "quiz-ans") answerQuiz(Number(id));
    else if (act === "baby-next") { state.babyIndex += 1; renderBaby(); }
    else if (act === "baby-prev") { state.babyIndex -= 1; renderBaby(); }
    else if (act === "sort") { renderSort(id); noteVisit("sort", id); }
    else if (act === "match") { renderMatch(id); noteVisit("match", id); }
    else if (act === "stamp-id") award("stamp", id, 1, "Sky or shed stamped.");
    else if (act === "baby") {
      const pl = D.babyPlates.filter(function (x) { return x.id === id; })[0];
      if (pl) {
        award("baby", pl.id, 1, pl.name);
        if (pl.sound === "drop") AudioX.drop();
        else if (pl.sound === "chirp") AudioX.chirp();
        else AudioX.ok();
        say(pl.read);
        if (pl.id === "rain") {
          const puddle = $("#baby-puddle");
          if (puddle) {
            puddle.hidden = false;
            requestAnimationFrame(function () { puddle.classList.add("on"); });
          }
          setTimeout(function () {
            const idx = D.babyPlates.findIndex(function (x) { return x.id === "puddle"; });
            if (idx >= 0) {
              state.babyIndex = idx;
              renderBaby();
            }
          }, 900);
        }
      }
    } else if (act === "speak-text") {
      try { say(decodeURIComponent(id)); } catch (e) { say(id); }
    } else if (act === "speak-now") {
      const s = D.senses.filter(function (x) { return x.id === id; })[0];
      if (s) { say(s.name + ". " + s.fact); toast(s.fact); award("stamp", "sense-" + s.id, 1, s.name + " noted."); }
    } else if (act === "journal-new") openJournal(null, id);
    else if (act === "journal-open") openJournal(id);
    else if (act === "journal-save") {
      const text = ($("#journal-text") || {}).value || "";
      Store.saveJournal({ id: state.journalId, text: text, title: "Field note" });
      toast("Page kept in this device's satchel.");
      AudioX.ok();
      noteAward("journal", "journal");
      renderJournal();
    }     else if (act === "sort-pick") {
      delete state.placed[id];
      state.picked = id;
      paintBins();
      toast("Tap a bin.");
    } else if (act === "sort-check") {
      const s = D.sorts.filter(function (x) { return x.id === state.sortId; })[0];
      let ok = 0;
      s.items.forEach(function (it) { if (state.placed[it.id] === it.bin) ok += 1; });
      if (ok === s.items.length) {
        award("stamp", "sort-" + s.id, 2, "Table is true.");
        AudioX.ok();
      } else {
        toast(ok + " of " + s.items.length + " in the right bin. Try again.");
        AudioX.miss();
        const node = Journey && Journey.findNode("sort-" + s.id, state.band);
        recordHistory({
          id: node ? node.id : ("sort-" + s.id),
          title: s.title,
          kind: "sort",
          hit: ok,
          need: s.items.length,
          score: s.items.length ? Math.round((ok / s.items.length) * 100) : 0,
          passed: false
        });
        const box = $("#sort-detail");
        if (box && !box.querySelector(".science-buddy")) {
          box.insertAdjacentHTML("afterbegin", mascotHtml(poseForScreen("clearRetry"), "mascot-retry"));
        }
      }
    } else if (act === "match-tap") {
      const side = extra;
      const idx = Number(id);
      if (!state.picked) {
        state.picked = { side: side, i: idx };
      } else {
        if (state.picked.side !== side && state.picked.i === idx) {
          state.matched[idx] = true;
          AudioX.ok();
          toast("Pair found.");
          $$("[data-act='match-tap'][data-i='" + idx + "']").forEach(function (b) { b.disabled = true; b.classList.add("right"); });
          const m = D.matches.filter(function (x) { return x.id === state.matchId; })[0];
          if (Object.keys(state.matched).length === m.pairs.length) award("stamp", "match-" + m.id, 2, "All pairs logged.");
        } else {
          AudioX.miss();
          toast("Not a pair.");
        }
        state.picked = null;
      }
    }
  }

  function paintBins() {
    const s = D.sorts.filter(function (x) { return x.id === state.sortId; })[0];
    if (!s) return;
    drawSortPool();
    $$(".bin").forEach(function (b) {
      const bid = b.getAttribute("data-bin");
      const hold = s.items.filter(function (it) { return state.placed[it.id] === bid; });
      const slot = b.querySelector(".bin-items");
      if (slot) {
        slot.innerHTML = hold.map(function (it) {
          return chipButton("sort-pick", it.id, it.name, it.img);
        }).join("");
      }
    });
  }

  function onClick(e) {
    const btn = e.target.closest("[data-act]");
    if (!btn) {
      const bin = e.target.closest("[data-bin]");
      if (bin && state.sortId && state.picked) {
        state.placed[state.picked] = bin.getAttribute("data-bin");
        state.picked = null;
        paintBins();
      }
      return;
    }
    AudioX.unlock();
    const act = btn.getAttribute("data-act");
    const id = btn.getAttribute("data-id") || btn.getAttribute("data-i") || btn.getAttribute("data-text") || btn.getAttribute("data-goal") || btn.getAttribute("data-skill") || btn.getAttribute("data-unit") || "";
    const side = btn.getAttribute("data-side");
    if (act === "speak-text") route(act, btn.getAttribute("data-text"));
    else if (act === "lesson-gate") route(act, id, btn.getAttribute("data-unit"));
    else route(act, id, side);
  }

  function toggleSpeech() {
    const on = Speech.toggle();
    syncSpeakBtn();
    closeMenu();
    toast(on ? (Speech.supported ? "Read-aloud on." : "Read-aloud on — no voice on this device, words still show.") : "Read-aloud off.");
    if (on && Speech.supported) say("Read aloud is on.");
  }

  function bootSW() {
    if (document.documentElement.dataset.runner === "1") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker
      .register(asset("sw.js"))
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
      .catch(function () { /* standalone cache optional */ });
  }

  function rebaseChrome() {
    $$("img[src]").forEach(function (el) {
      const s = el.getAttribute("src");
      if (s && !/^(https?:|data:|blob:)/i.test(s)) el.src = asset(s);
    });
    $$("a[href]").forEach(function (el) {
      const s = el.getAttribute("href");
      if (s && /^(printables\/|CREDITS)/.test(s)) el.href = asset(s);
    });
  }

  function boot() {
    if (window.HS && window.HS.getBand) {
      const b = window.HS.getBand();
      if (b) Store.setBand(b);
    }
    rebaseChrome();
    document.addEventListener("click", onClick);
    $("#btn-speak").addEventListener("click", toggleSpeech);
    const menuBtn = $("#btn-menu");
    if (menuBtn) {
      menuBtn.addEventListener("click", function (e) {
        e.stopPropagation();
        toggleMenu();
      });
    }
    const scrim = $("#menu-scrim");
    if (scrim) scrim.addEventListener("click", closeMenu);
    const menuClose = $("#btn-menu-close");
    if (menuClose) {
      menuClose.addEventListener("click", function (e) {
        e.stopPropagation();
        closeMenu();
      });
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });
    window.addEventListener("resize", function () {
      if (!isCompactNav()) closeMenu();
      syncFolds();
    });
    closeMenu();
    syncFolds();
    mountBuddyMenu();
    buddyRedraw = redrawCurrentBuddyView;
    bindLens();
    bootSW();
    paintStats();
    const band = Store.getBand();
    if (band) enterBand(band);
    else renderPicker();
    window.__scienceReady = true;
    window.__science = {
      journey: journeyOf,
      openJourney: renderJourney,
      openNode: openJourneyNode,
      view: function () { return state.view; }
    };
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
