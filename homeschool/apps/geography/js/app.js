(function () {
  "use strict";

  var root = document.getElementById("app");
  var state = {
    band: null,
    screen: "hub",
    flightId: null,
    quizIndex: 0,
    quizLock: false,
    babyFound: {},
    pinDone: {},
    quizCard: null,
    capQueue: null,
    capCursor: 0,
    capQ: null,
    capLive: "",
    capLock: false,
    menuOpen: false,
    songId: null,
    gateUnit: null,
    clearFlightId: null,
    pendingUnit: null,
    quizMisses: 0,
  };

  function assetUrl(path) {
    if (window.HS && typeof window.HS.url === "function") return window.HS.url(path);
    var base = document.documentElement.dataset.appBase || new URL("./", location.href).href;
    return new URL(path, base).href;
  }

  function qs() {
    return new URLSearchParams(location.search);
  }

  function readBand() {
    var q = qs().get("band");
    if (q && HS_BANDS.some(function (b) { return b.id === q; })) return q;
    try {
      var stored = localStorage.getItem("hs.band");
      if (stored && HS_BANDS.some(function (b) { return b.id === stored; })) return stored;
    } catch (e) {}
    return null;
  }

  function setBand(id) {
    state.band = id;
    try { localStorage.setItem("hs.band", id); } catch (e) {}
    var u = new URL(location.href);
    u.searchParams.set("band", id);
    history.replaceState({}, "", u);
    document.body.className = "band-" + id;
  }

  function isLittle() {
    return state.band === "baby" || state.band === "toddler";
  }

  function pictureBand() {
    return state.band === "toddler" || state.band === "preschool";
  }

  function hidesLede() {
    return state.band === "baby" || pictureBand();
  }

  function inRunner() {
    return document.documentElement.dataset.runner === "1";
  }

  function extrasBlock(inner, label) {
    /* Keep closed by default so the scenic trail leads; parents can open Notes. */
    return (
      '<details class="extras-fold">' +
        '<summary class="touch">' + (label || "More on this table") + "</summary>" +
        '<div class="extras-body">' + inner + "</div>" +
      "</details>"
    );
  }

  function toolButtons() {
    var p = HSProgress.load();
    var mute = HSAudio.isMuted();
    return (
      '<div class="stats"><span class="stat"><b>' + p.pins.length + "</b> pins</span><span class=\"stat\"><b>" +
        Object.keys(p.stamps).length + "</b> stamps</span><span class=\"stat\"><b>" + p.stars + "</b> stars</span></div>" +
      '<button type="button" class="icon-btn touch" data-act="stamps">Log</button>' +
      '<button type="button" class="icon-btn touch" data-act="mute" aria-pressed="' + mute + '">' + (mute ? "Off" : "Sound") + "</button>" +
      '<button type="button" class="icon-btn touch" data-act="band">Band</button>' +
      (window.HSBuddy ? HSBuddy.menuButtonHTML("geo-buddy-pick", "Pick your character") : "")
    );
  }

  function closeMenu() {
    state.menuOpen = false;
    document.body.classList.remove("menu-open");
  }

  var HASH_SCREENS = {
    hub: 1, baby: 1, pictures: 1, capitals: 1, songs: 1,
    map: 1, drop: 1, quiz: 1, flight: 1, stamps: 1, history: 1
  };

  function readHashScreen() {
    var h = (location.hash || "").replace(/^#/, "");
    return HASH_SCREENS[h] ? h : "";
  }

  function writeHashScreen(screen) {
    if (inRunner()) return;
    var next = screen && screen !== "hub" ? screen : "";
    var cur = (location.hash || "").replace(/^#/, "");
    if (cur === next) return;
    var u = new URL(location.href);
    u.hash = next;
    history.replaceState({}, "", u);
  }

  function shuffleInPlace(arr) {
    var n = arr.length;
    while (n > 1) {
      var j = Math.floor(Math.random() * n);
      n -= 1;
      var tmp = arr[n];
      arr[n] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  }

  function compassMark() {
    return (
      '<svg class="compass-mark" viewBox="0 0 48 48" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">' +
        '<circle cx="24" cy="24" r="22.5" fill="none" stroke="currentColor" stroke-width="1.5"/>' +
        '<circle cx="24" cy="24" r="20.2" fill="none" stroke="currentColor" stroke-width="0.5" opacity="0.55"/>' +
        '<circle cx="24" cy="24" r="14.5" fill="none" stroke="currentColor" stroke-width="0.6" opacity="0.7"/>' +
        '<path d="M24 4.5 L28.4 20.6 L43.5 24 L28.4 27.4 L24 43.5 L19.6 27.4 L4.5 24 L19.6 20.6 Z" fill="currentColor"/>' +
        '<path d="M24 4.5 L25.6 24 L24 28.2 L22.4 24 Z" fill="#eadcc3" opacity=".85"/>' +
        '<path d="M33.4 14.6 L25.8 22.2 L33.4 33.4 L25.8 25.8 L14.6 33.4 L22.2 25.8 L14.6 14.6 L22.2 22.2 Z" fill="currentColor" opacity=".55"/>' +
        '<circle cx="24" cy="24" r="3" fill="currentColor"/>' +
        '<circle cx="24" cy="24" r="1.2" fill="#eadcc3"/>' +
      "</svg>"
    );
  }

  function tableHero() {
    return (
      '<figure class="hero atlas-hero">' +
        '<svg viewBox="0 0 720 200" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Cartographer table with compass rose, vellum chart, and a balloon over the coast">' +
          '<defs>' +
            '<radialGradient id="lamp" cx="50%" cy="0%" r="70%"><stop offset="0" stop-color="#e8d6a4" stop-opacity="0.45"/><stop offset="1" stop-color="#3c2f22" stop-opacity="0"/></radialGradient>' +
            '<linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#534230"/><stop offset="1" stop-color="#2a2118"/></linearGradient>' +
            '<linearGradient id="sheet" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3ead6"/><stop offset="1" stop-color="#eadcc3"/></linearGradient>' +
          "</defs>" +
          '<rect width="720" height="200" fill="url(#wood)"/>' +
          '<rect width="720" height="200" fill="url(#lamp)"/>' +
          '<rect x="28" y="22" width="664" height="156" rx="18" fill="#3c2f22"/>' +
          '<rect x="40" y="34" width="640" height="132" rx="10" fill="url(#sheet)"/>' +
          '<path d="M86 92 C 140 58, 220 70, 250 96 C 270 70, 340 64, 360 98 C 400 72, 470 80, 490 108 C 530 86, 600 96, 628 118" fill="none" stroke="#7fb3ae" stroke-width="10" stroke-linecap="round"/>' +
          '<path d="M90 118 C 160 128, 240 112, 320 124 C 400 136, 500 118, 620 132" fill="none" stroke="#c4a07a" stroke-width="16" stroke-linecap="round"/>' +
          '<g transform="translate(118,108)">' +
            '<circle r="46" fill="#eadcc3" stroke="#b08a42" stroke-width="3"/>' +
            '<circle r="32" fill="none" stroke="#2f6f6c" stroke-width="1.2"/>' +
            '<path d="M0 -38 L8 0 L0 10 L-8 0 Z" fill="#b45c3c"/>' +
            '<path d="M0 38 L8 0 L0 -10 L-8 0 Z" fill="#2f6f6c"/>' +
            '<path d="M-38 0 L0 -8 L10 0 L0 8 Z" fill="#b08a42"/>' +
            '<path d="M38 0 L0 8 L-10 0 L0 -8 Z" fill="#b08a42"/>' +
            '<circle r="4" fill="#2a2418"/>' +
          "</g>" +
          '<g transform="translate(560,72)">' +
            '<ellipse cx="0" cy="18" rx="22" ry="28" fill="#b45c3c"/>' +
            '<ellipse cx="0" cy="18" rx="16" ry="22" fill="#eadcc3"/>' +
            '<path d="M0 46 L-6 70 L6 70 Z" fill="#8a6a30"/>' +
            '<rect x="-10" y="70" width="20" height="8" rx="2" fill="#8a5a36"/>' +
          "</g>" +
          '<rect x="420" y="48" width="86" height="104" rx="4" fill="#d4c4a4" transform="rotate(-8 463 100)"/>' +
          '<rect x="430" y="56" width="70" height="88" rx="3" fill="#f3ead6" transform="rotate(-8 465 100)"/>' +
        "</svg>" +
        "<figcaption>Basket and burner. Each flight is a map topic. Drop pins; collect stamps.</figcaption>" +
      "</figure>"
    );
  }

  function guestOpts(guest) {
    if (!guest) return undefined;
    return { guest: guest };
  }

  function guestForUnit(unit) {
    if (!unit) return "";
    return unit.guest || "";
  }

  function mascotHtml(pose, extraClass, guest) {
    if (window.GeoMascot && typeof GeoMascot.wrap === "function") {
      return GeoMascot.wrap(pose, extraClass, guestOpts(guest));
    }
    return "";
  }

  var SUBJECT = "geography";
  var LEAD_ID = "falcon";

  function buddyRoster() {
    if (!window.HSBuddy || !window.GeoMascot) return [];
    var M = GeoMascot;
    var names = {
      falcon: "Falcon",
      "sea-turtle": "Sea Turtle",
      "monarch-butterfly": "Monarch",
      camel: "Camel"
    };
    var guests = Object.keys(M.GUESTS || {}).map(function (id) {
      return {
        id: id,
        label: names[id] || id,
        defaultName: names[id] || id,
        sitSrc: M.guestSrc(id, "sit")
      };
    });
    return HSBuddy.makeRoster(
      {
        id: LEAD_ID,
        label: names[LEAD_ID],
        defaultName: names[LEAD_ID],
        sitSrc: M.poseSrc("sit")
      },
      guests
    );
  }
  function journeyPick() {
    if (!window.HSBuddy || !window.GeoMascot) {
      return { characterId: LEAD_ID, name: "Falcon", isLead: true };
    }
    return HSBuddy.resolve(SUBJECT, buddyRoster(), LEAD_ID);
  }
  /* Chosen journey buddy for greetings, map lead, and celebrations (not live play). */
  function journeyBuddy(pose, extra) {
    var pick = journeyPick();
    if (pick.isLead) return mascotHtml(pose, extra);
    var usePose = pose;
    if (GeoMascot.guestPose && !GeoMascot.guestPose(pose)) usePose = "sit";
    return mascotHtml(usePose, extra, pick.characterId);
  }
  function companionBadge() {
    if (!window.HSBuddy || !window.GeoMascot) return "";
    var pick = journeyPick();
    var src = pick.isLead
      ? GeoMascot.poseSrc("sit")
      : GeoMascot.guestSrc(pick.characterId, "sit");
    return HSBuddy.badgeHTML({
      src: src,
      name: pick.name,
      alt: pick.name,
      kicker: "Expedition buddy"
    });
  }
  var buddyRedraw = null;
  function openBuddyPicker() {
    if (!window.HSBuddy || !window.GeoMascot) return;
    HSBuddy.openSheet({
      appId: SUBJECT,
      roster: buddyRoster(),
      leadId: LEAD_ID,
      cssHref: new URL("../kit/buddy-picker.css", location.href).href,
      onSave: function () {
        if (typeof buddyRedraw === "function") buddyRedraw();
      }
    });
  }
  try { window.__HS_BUDDY_OPEN = openBuddyPicker; } catch (e) {}

  function bindBuddyUi() {
    var buttons = root.querySelectorAll(".hs-buddy-menu-btn");
    var i;
    for (i = 0; i < buttons.length; i++) {
      buttons[i].onclick = function () {
        closeMenu();
        openBuddyPicker();
      };
    }
    var greet = document.getElementById("geo-buddy-greet");
    if (greet) {
      greet.onclick = function () {
        openBuddyPicker();
      };
    }
  }

  function journeyOf(prog) {
    if (window.GeoJourney && typeof GeoJourney.read === "function") return GeoJourney.read(prog);
    return { xp: 0, streak: 0, onboarded: true, introSeen: true, placed: {} };
  }

  /* Per-flight transparent PNGs on the trail and lesson headers. Still — no float/wobble. */
  function lessonArtSrc(id) {
    if (!id) return "";
    return assetUrl("assets/lessons/" + encodeURIComponent(String(id)) + ".png");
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
      '<img class="node-check" src="' + assetUrl("assets/ui/ui-check-badge.png") +
      '" width="28" height="28" alt="" decoding="async">'
    );
  }

  function flightNodeBadge(flight, locked, stamped) {
    var art = lessonArtImg(flight.id, "node-art", 60);
    if (!art) {
      return '<span class="week">W' + flight.week + "</span>";
    }
    return (
      '<span class="flight-art-wrap' + (locked ? " is-locked" : "") + (stamped ? " is-stamped" : "") + '">' +
        art +
        (stamped ? nodeCheckMark() : "") +
        '<span class="week-chip">W' + flight.week + "</span>" +
      "</span>"
    );
  }

  function lessonHead(flight, crumbHtml) {
    if (!flight) return crumbHtml || "";
    return (
      '<div class="lesson-head">' +
        lessonArtImg(flight.id, "lesson-head-art", 96) +
        "<div>" +
          (crumbHtml || "") +
          "<h1>" + esc(flight.title) + "</h1>" +
        "</div>" +
      "</div>"
    );
  }

  /* Painted band trail lives in assets/img/bg-unit-N.webp — no SVG road.
     --unit-art is set on the unit section so desktop gutter ::before/::after can reuse it.
     Runner play.html?app=geography resolves via dataset.appBase (same as HS.url). */
  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    if (window.HS && typeof window.HS.url === "function") {
      return new URL(".", window.HS.url("index.html")).href;
    }
    return new URL("./", location.href).href;
  }

  function unitBgIndex(unitId) {
    var n = Number(unitId);
    return isFinite(n) && n >= 0 ? n : 0;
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

  function journeyHud(prog, journey, band) {
    var path = window.GeoJourney && GeoJourney.pathProgress
      ? GeoJourney.pathProgress(prog, band)
      : { pct: 0, done: 0, total: 0 };
    var pct = Math.max(0, Math.min(100, Number(path.pct) || 0));
    return (
      '<div class="journey-hud">' +
        '<span class="hud-chip hud-streak" aria-label="Day streak ' + (journey.streak || 0) + '">Streak ' +
          (journey.streak || 0) + "</span>" +
        '<span class="hud-chip hud-xp">XP ' + (journey.xp || 0) + "</span>" +
        '<div class="path-meter" role="meter" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct +
          '" aria-label="Trail progress">' +
          '<span class="path-meter-fill" style="transform:scaleX(' + (pct / 100) + ')"></span>' +
        "</div>" +
        '<button type="button" class="hud-history touch" data-act="stamps" aria-label="History">History</button>' +
      "</div>"
    );
  }

  function markOnboarded() {
    var prog = HSProgress.load();
    var journey = journeyOf(prog);
    journey.onboarded = true;
    journey.introSeen = true;
    if (HSProgress.saveJourney) HSProgress.saveJourney(journey);
  }

  function finishFlight(flightId) {
    var prog = HSProgress.load();
    var unit = window.GeoJourney && GeoJourney.unitForFlight
      ? GeoJourney.unitForFlight(flightId, state.band)
      : null;
    state.flightId = flightId;
    state.clearFlightId = flightId;
    state.pendingUnit = (unit && GeoJourney.unitComplete(prog, unit, state.band)) ? unit : null;
    state.screen = "clear";
    render();
  }

  function flightsForBand() {
    return HS_FLIGHTS.filter(function (f) {
      return hsBandAtLeast(state.band, f.min);
    });
  }

  function flightById(id) {
    for (var i = 0; i < HS_FLIGHTS.length; i++) {
      if (HS_FLIGHTS[i].id === id) return HS_FLIGHTS[i];
    }
    return null;
  }

  function quizzesFor(fl) {
    if (!fl) return [];
    var pack = HS_GEO_QUIZZES[fl.id] || {};
    var b = state.band;
    if (b === "baby" || b === "toddler") return (pack[b] || []).slice();
    return (pack[b] || pack.early || pack.preschool || pack.toddler || []).slice();
  }

  function shuffledChoices(item) {
    var pairs = item.choices.map(function (c, i) { return { c: c, i: i }; });
    var n = pairs.length;
    while (n > 1) {
      var j = Math.floor(Math.random() * n);
      n -= 1;
      var tmp = pairs[n];
      pairs[n] = pairs[j];
      pairs[j] = tmp;
    }
    var a = 0;
    pairs.forEach(function (p, idx) { if (p.i === item.a) a = idx; });
    return { q: item.q, choices: pairs.map(function (p) { return p.c; }), a: a };
  }

  function namedMarks(list) {
    return (list || []).map(function (x) {
      if (typeof x === "string") {
        return { kind: "feature", id: x.toLowerCase().replace(/[^a-z0-9]+/g, "-"), label: x, sub: "" };
      }
      return { kind: "feature", id: x.id, label: x.name, sub: x.hint || "" };
    });
  }

  function flightMarks(fl) {
    if (!fl) return [];
    if (fl.states && fl.states.length) {
      return fl.states.map(function (ab) {
        var st = HS_STATES.filter(function (s) { return s.abbr === ab; })[0];
        return { kind: "state", id: ab, label: ab, sub: st ? st.capital : "" };
      });
    }
    return namedMarks(fl.features || fl.rivers || fl.lakes || fl.trails || fl.canals || []);
  }

  function joinNames(list) {
    return (list || []).map(function (x) { return typeof x === "string" ? x : x.name; }).join(" · ");
  }

  function flightBlurb(f) {
    if (f.states && f.states.length) return f.states.join(" · ");
    if (f.features && f.features.length) return joinNames(f.features);
    if (f.rivers && f.rivers.length) return joinNames(f.rivers);
    if (f.lakes && f.lakes.length) return joinNames(f.lakes);
    if (f.trails && f.trails.length) return joinNames(f.trails);
    if (f.canals && f.canals.length) return joinNames(f.canals);
    if (f.regions && f.regions.length) return f.regions.join(" · ");
    return "";
  }

  document.addEventListener("pointerdown", function first() {
    HSAudio.unlock();
    document.removeEventListener("pointerdown", first);
  });

  function landingHero() {
    if (inRunner()) return "";
    return (
      '<figure class="geo-hero" aria-hidden="true">' +
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 240" preserveAspectRatio="xMidYMid meet" focusable="false">' +
          '<image href="' + assetUrl("images/hero-expedition.svg") + '" width="720" height="240" preserveAspectRatio="xMidYMid meet"/>' +
        "</svg>" +
      "</figure>"
    );
  }

  function header() {
    if (inRunner()) return "";
    var open = state.menuOpen;
    var tools = toolButtons();
    var drawerTools = tools.replace('id="geo-buddy-pick"', 'id="geo-buddy-pick-drawer"');
    document.body.classList.toggle("menu-open", open);
    return (
      '<header class="topbar"><div class="topbar-inner">' +
        '<div class="brand">' + compassMark() +
          '<div class="brand-copy">' +
            '<span class="kicker">Hot-air balloon</span>' +
            "<strong>Expedition</strong>" +
          "</div>" +
        "</div>" +
        '<button type="button" class="menu-btn icon-btn touch" data-act="menu" aria-expanded="' +
          (open ? "true" : "false") + '" aria-controls="geo-menu" aria-label="Menu">' +
          '<span class="menu-bars" aria-hidden="true"><span></span><span></span><span></span></span>' +
        "</button>" +
        '<div class="topbar-tools">' + tools + "</div>" +
      "</div>" +
      '<button type="button" class="menu-backdrop" data-act="menu-close" aria-label="Close menu"' + (open ? "" : " hidden") + "></button>" +
      '<div id="geo-menu" class="menu-drawer" role="dialog" aria-label="Expedition menu"' +
        (open ? "" : " hidden") + ">" +
        '<div class="menu-head"><p class="menu-kicker">Chart case</p>' +
        '<button type="button" class="icon-btn touch" data-act="menu-close" aria-label="Close menu">Close</button></div>' +
        '<div data-hs-pwa-slot class="hs-pwa-slot"></div>' + drawerTools +
      "</div></header>"
    );
  }

  function picker() {
    document.body.className = "";
    var cards = HS_BANDS.map(function (b) {
      var summit = b.id === "upper" ? " band-card-summit" : "";
      var alt = b.altitude ? '<span class="band-alt">' + b.altitude + "</span>" : "";
      return (
        '<button type="button" class="band-card touch' + summit + '" data-band="' + b.id + '">' +
          alt +
          "<strong>" + b.label + "</strong>" +
          '<span class="band-blurb">' + b.blurb + "</span>" +
        "</button>"
      );
    }).join("");
    root.innerHTML =
      '<div class="app-shell picker-shell">' + header() +
        '<main id="main" class="main picker-main">' +
          landingHero() +
          '<div class="picker-copy">' +
            '<p class="kicker">Atlas table</p>' +
            "<h1>Choose an altitude band</h1>" +
            '<p class="lede no-grades"><span class="grade-mark">No grades.</span> Pick the flight that fits.</p>' +
          "</div>" +
          '<div class="band-grid">' + cards + "</div>" +
        "</main></div>";
  }

  function hub() {
    var p = HSProgress.load();
    var journey = journeyOf(p);
    var week = qs().get("week");
    var rec = window.GeoJourney && GeoJourney.nextRecommended
      ? GeoJourney.nextRecommended(p, journey, state.band)
      : null;
    var recId = rec && rec.flight ? rec.flight.id : "";
    var units = window.GeoJourney && GeoJourney.unitsForBand
      ? GeoJourney.unitsForBand(state.band)
      : [{ id: 0, title: "Expedition trail", blurb: "Map flights", tone: 0, flights: flightsForBand() }];
    var flightIndex = 0;
    var list = units.map(function (u) {
      var unlocked = !window.GeoJourney || GeoJourney.unitUnlocked(p, journey, u.id, state.band);
      var tally = window.GeoJourney && GeoJourney.unitTally
        ? GeoJourney.unitTally(p, u, state.band)
        : { done: 0, total: u.flights.length };
      var nodes = u.flights.map(function (f) {
        var stamped = !!p.stamps[f.id];
        var stampedClass = stamped ? " stamped" : "";
        var open = !window.GeoJourney || GeoJourney.flightUnlocked(p, journey, f, state.band);
        var locked = open ? "" : " is-locked";
        var current = String(f.week) === String(week) || f.id === recId ? ' aria-current="true"' : "";
        var side = ["is-left", "is-mid", "is-right", "is-mid"][flightIndex % 4];
        flightIndex += 1;
        var blurb = flightBlurb(f);
        var gate = open ? "" : ' data-act="flight-gate"';
        return (
          '<button type="button" class="flight-btn touch ' + side + stampedClass + locked + '" data-flight="' + f.id + '"' +
            gate + current + ' aria-label="' + esc(f.title) + (open ? "" : ". Locked") + '">' +
            flightNodeBadge(f, !open, stamped) +
            '<span class="flight-copy"><strong>' + f.title + "</strong>" + (blurb ? "<br>" + blurb : "") + "</span>" +
            (open ? "" : '<span class="lock-mark" aria-hidden="true">Lock</span>') +
          "</button>"
        );
      }).join("");
      var unitGuest = guestForUnit(u);
      return (
        '<section class="journey-unit map-zone' + (unlocked ? "" : " is-locked") +
          (unitGuest ? " has-guest" : "") + '" data-unit="' + u.id + '"' +
          (unitGuest ? ' data-guest="' + esc(unitGuest) + '"' : "") +
          ' style="' + unitArtVar(u.id) + '">' +
          unitBg(u.id) +
          '<header class="unit-banner unit-tone-' + (u.tone || 0) + '">' +
            "<strong>" + esc(u.title) + "</strong>" +
            '<span class="unit-blurb">' + esc(u.blurb || "") + "</span>" +
            '<span class="unit-tally">' + tally.done + "/" + tally.total + "</span>" +
          "</header>" +
          (!unlocked
            ? '<button type="button" class="brass-btn secondary touch testout-btn" data-act="testout" data-unit="' +
              u.id + '">Test out</button>'
            : "") +
          (unitGuest && unlocked
            ? '<div class="unit-guest-perch" aria-hidden="true">' +
              mascotHtml("sit", "unit-perch", unitGuest) +
              "</div>"
            : "") +
          '<div class="unit-nodes">' + nodes + "</div>" +
        "</section>"
      );
    }).join("");
    var extraInner =
      (hidesLede() ? "" : '<p class="lede">Original flights aligned to Cycle 3 U.S. geography <em>topics</em>. Public names of states, capitals, and features. No recitation sentences.</p>') +
      '<div class="photo-row">' +
        '<img src="' + assetUrl("images/basket-map.jpg") + '" alt="Wicker balloon basket rim with a brass compass and folded map">' +
        '<img src="' + assetUrl("images/aerial-usa.jpg") + '" alt="High-altitude aerial of North American land and water">' +
      "</div>" +
      '<div class="actions">' +
        '<button type="button" class="brass-btn secondary touch" data-act="songs">Song</button>' +
        (window.HS && HS.inRunner ? '<button type="button" class="brass-btn secondary touch" data-act="stamps">Log</button>' : "") +
      "</div>";
    var onboard = "";
    if (!journey.onboarded) {
      var greetPick = journeyPick();
      onboard =
        '<div class="onboard-card">' +
          journeyBuddy("wave", "mascot-hero") +
          "<p>" + esc(greetPick.name) + " is ready. Follow the trail, drop pins, and collect stamps.</p>" +
          (window.HSBuddy ? HSBuddy.greetingCTAHTML("geo-buddy-greet") : "") +
          '<div class="actions">' +
            '<button type="button" class="brass-btn touch" data-act="onboard">Start the trail</button>' +
          "</div>" +
        "</div>";
    }
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          tableHero() +
          journeyHud(p, journey, state.band) +
          onboard +
          '<h1 class="board-title">Expedition trail</h1>' +
          (state.band === "baby" ? '<div class="actions"><button type="button" class="brass-btn touch" data-act="baby">Sky play</button></div>' : "") +
          (pictureBand() ? '<div class="actions"><button type="button" class="brass-btn touch" data-act="pictures">Picture places</button></div>' : "") +
          '<div class="basket-panel">' +
            '<div class="journey-path-wrap">' +
              '<div class="flight-list">' + list + "</div>" +
              '<div class="mascot-perch">' + journeyBuddy(journey.onboarded ? "sit" : "wave") + companionBadge() + "</div>" +
            "</div>" +
            '<div class="actions">' +
              (state.band === "baby" ? "" : '<button type="button" class="brass-btn touch" data-act="map">Open the chart</button>') +
              (state.band === "upper" ? '<button type="button" class="brass-btn touch" data-act="capitals">All 50 capitals</button>' : "") +
            "</div>" +
          "</div>" +
          extrasBlock(extraInner, "Notes and song") +
        "</main></div>";
    HSAudio.wind();
  }

  function clearView() {
    var fl = flightById(state.clearFlightId || state.flightId);
    var title = fl ? fl.title : "this flight";
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main clear-screen">' +
          '<section class="basket-panel celebrate-panel">' +
            journeyBuddy("cheer", "mascot-hero") +
            companionBadge() +
            (fl ? '<div class="lesson-clear-art">' + lessonArtImg(fl.id, "lesson-clear-png", 96) + "</div>" : "") +
            "<h1>Lesson clear</h1>" +
            "<p>Stamp earned for " + esc(title) + ".</p>" +
            '<div class="actions">' +
              '<button type="button" class="brass-btn touch" data-act="clear-next">Continue</button>' +
            "</div>" +
          "</section>" +
        "</main></div>";
  }

  function unitDoneView() {
    var unit = state.pendingUnit || {};
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main clear-screen">' +
          '<section class="basket-panel celebrate-panel">' +
            journeyBuddy("celebrate", "mascot-hero") +
            companionBadge() +
            "<h1>Unit complete</h1>" +
            "<p>" + esc(unit.title || "This map zone") + " is stamped. The next stretch of trail is open.</p>" +
            '<div class="actions">' +
              '<button type="button" class="brass-btn touch" data-act="unit-next">Back to the trail</button>' +
            "</div>" +
          "</section>" +
        "</main></div>";
  }

  function gateView() {
    var units = window.GeoJourney && GeoJourney.unitsForBand ? GeoJourney.unitsForBand(state.band) : [];
    var unit = null;
    var i;
    for (i = 0; i < units.length; i++) if (String(units[i].id) === String(state.gateUnit)) unit = units[i];
    var pose = unit ? "encourage" : "wave";
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="crumb"><button type="button" class="brass-btn secondary touch" data-act="hub">Back to the trail</button></p>' +
          '<section class="basket-panel celebrate-panel">' +
            mascotHtml(pose, "mascot-hero") +
            "<h1>Trail gate</h1>" +
            "<p>Stamp the earlier flights, or test out of " + esc((unit && unit.title) || "this zone") + " to open the path.</p>" +
            '<div class="actions">' +
              '<button type="button" class="brass-btn touch" data-act="testout-go" data-unit="' +
                esc(state.gateUnit == null ? "" : state.gateUnit) + '">Test out</button>' +
            "</div>" +
          "</section>" +
        "</main></div>";
  }

  function encourageView() {
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<section class="basket-panel celebrate-panel">' +
            mascotHtml("encourage", "mascot-hero") +
            "<h1>Try that pin again</h1>" +
            "<p>A missed landmark is a chance to look twice. The trail is still here.</p>" +
            '<div class="actions">' +
              '<button type="button" class="brass-btn touch" data-act="quiz">Retry the quiz</button>' +
              '<button type="button" class="brass-btn secondary touch" data-act="flight">Back to the flight</button>' +
            "</div>" +
          "</section>" +
        "</main></div>";
  }

  function flightView() {
    var fl = flightById(state.flightId);
    if (!fl) { state.screen = "hub"; hub(); return; }
    HSProgress.addPin(fl.id);
    var photo = "images/aerial-usa.jpg";
    if (fl.type === "rivers" || fl.id === "rivers-east" || fl.id === "rivers-west") photo = "images/river-aerial.jpg";
    if (fl.type === "features" && /mtn|west-mtns|nw-mtns|appalach/.test(fl.id)) photo = "images/mountains-aerial.jpg";
    if (fl.id === "deserts" || fl.id === "features-a") photo = "images/desert-aerial.jpg";
    if (fl.id === "great-lakes") photo = "images/lakes-aerial.jpg";
    var marks = flightMarks(fl);
    var canDrop = marks.length && !isLittle() && hsBandAtLeast(state.band, "early");
    var canQuiz = state.band !== "baby" && state.band !== "toddler" && quizzesFor(fl).length;
    var crumb =
      '<p class="crumb"><button type="button" class="brass-btn secondary touch" data-act="hub">Back to the board</button> · Week ' +
      fl.week + "</p>";
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          lessonHead(fl, crumb) +
          '<figure class="plate"><img src="' + assetUrl(photo) + '" alt="" width="1600" height="900"></figure>' +
          '<section class="basket-panel">' +
            "<p>" + fl.fact + "</p>" +
            '<div class="actions">' +
              '<button type="button" class="brass-btn touch" data-act="talk" data-text="' + encodeURIComponent(fl.fact) + '">Read aloud</button>' +
              (canQuiz ? '<button type="button" class="brass-btn touch" data-act="quiz">Pin quiz</button>' : "") +
              (canDrop ? '<button type="button" class="brass-btn secondary touch" data-act="drop">Drop pins</button>' : "") +
              '<button type="button" class="brass-btn secondary touch" data-act="map">Chart</button>' +
            "</div>" +
          "</section>" +
        "</main></div>";
  }

  function quizView() {
    var fl = flightById(state.flightId);
    var items = quizzesFor(fl);
    if (!items.length) {
      state.screen = "flight";
      flightView();
      return;
    }
    if (state.quizIndex >= items.length) {
      HSProgress.addStamp(fl.id);
      HSAudio.celebrate();
      finishFlight(fl.id);
      return;
    }
    var raw = items[state.quizIndex];
    if (!state.quizCard || state.quizCard.index !== state.quizIndex) {
      state.quizCard = { index: state.quizIndex, item: shuffledChoices(raw) };
    }
    var item = state.quizCard.item;
    var choices = item.choices.map(function (c, i) {
      return '<button type="button" class="choice touch" data-choice="' + i + '">' + c + "</button>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main quiz-screen">' +
          '<p class="crumb"><button type="button" class="brass-btn secondary touch" data-act="flight">Back</button></p>' +
          '<section class="basket-panel">' +
            "<h2>Pin " + (state.quizIndex + 1) + " of " + items.length + "</h2>" +
            "<p>" + item.q + "</p>" + choices +
            '<p class="live" id="live" aria-live="polite"></p>' +
            '<button type="button" class="brass-btn touch" data-act="talk" data-text="' + encodeURIComponent(item.q) + '">Hear the question</button>' +
          "</section>" +
        "</main></div>";
    HSAudio.talk(item.q);
  }

  function mapView(withPins) {
    var fl = withPins ? flightById(state.flightId) : null;
    var marks = fl ? flightMarks(fl) : [];
    var pinHtml = "";
    if (fl && marks.length) {
      pinHtml = '<div class="pin-tray" id="pin-tray">' + marks.map(function (m) {
        var extra = m.kind === "feature" ? ' data-feature="' + m.id + '"' : ' data-abbr="' + m.id + '"';
        return '<button type="button" class="pin touch"' + extra + ">" + esc(m.label) + (m.sub ? "<br>" + esc(m.sub) : "") + "</button>";
      }).join("") + "</div><p>Drag a pin onto its glowing seat under the chart.</p>";
    }
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main map-screen">' +
          '<p class="crumb"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          "<h1>Expedition chart</h1>" +
          '<p class="lede">Original schematic navigator chart — not a survey plat. Drop each pin on its own glowing seat.</p>' +
          pinHtml +
          '<p class="live" id="live" aria-live="polite"></p>' +
          '<div class="map-wrap" id="map-host"></div>' +
        "</main></div>";
    var host = document.getElementById("map-host");
    HSMap.loadChart(host).then(function () {
      if (fl && marks.length) {
        var abbrs = marks.filter(function (m) { return m.kind === "state"; }).map(function (m) { return m.id; });
        var feats = marks.filter(function (m) { return m.kind === "feature"; }).map(function (m) { return m.id; });
        HSMap.highlight(host, abbrs, feats);
        HSMap.scrollToGlow(host);
        var tray = document.getElementById("pin-tray");
        HSMap.bindPins(tray, host, null, function (ok, id, pin) {
          var live = document.getElementById("live");
          if (ok) {
            pin.disabled = true;
            state.pinDone[id] = true;
            HSProgress.addStar();
            var pinName = (pin.innerText || id).replace(/\s+/g, " ").trim();
            if (live) live.textContent = pinName + " is home. Stamp that pin.";
            var all = marks.every(function (m) { return state.pinDone[m.id]; });
            if (all) {
              HSProgress.addStamp(fl.id);
              HSAudio.celebrate();
              if (live) live.textContent = "Every pin is home. Expedition stamp earned.";
              finishFlight(fl.id);
            }
          } else if (live) {
            live.textContent = "That pin belongs on a different mark. Try again.";
          }
        });
      }
    }).catch(function () {
      var live = document.getElementById("live");
      if (live) live.textContent = "Chart file is missing offline. Reload once on the network, then try airplane mode.";
    });
  }

  function songView(id) {
    var songs = HS_GEO_SONGS.filter(function (s) { return hsBandAtLeast(state.band, s.min); });
    var song = songs[0];
    if (id) {
      for (var i = 0; i < songs.length; i++) if (songs[i].id === id) song = songs[i];
    }
    var tabs = songs.map(function (s) {
      return '<button type="button" class="brass-btn secondary touch" data-song="' + s.id + '">' + s.title + "</button>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="crumb"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          '<section class="basket-panel">' +
            "<h2>" + song.title + "</h2>" +
            '<p class="lyrics">' + song.lyrics + "</p>" +
            '<div class="actions">' +
              '<button type="button" class="brass-btn touch" data-act="melody" data-song="' + song.id + '">Play the tune</button>' +
              '<button type="button" class="brass-btn touch" data-act="talk" data-text="' + encodeURIComponent(song.lyrics) + '">Read the words</button>' +
            "</div>" +
            extrasBlock(
              "<p>Original words and tune — not a curriculum song.</p>" +
              '<div class="actions">' + tabs + "</div>",
              "More songs"
            ) +
          "</section>" +
        "</main></div>";
  }

  function babyView() {
    var spots = HS_BABY_GEO.map(function (h) {
      var found = state.babyFound[h.id] ? " found" : "";
      return '<button type="button" class="hot touch' + found + '" data-hot="' + h.id + '">' + h.label + "</button>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="crumb"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          "<h1>Sky play</h1>" +
          '<p class="lede">Tap balloon, cloud, land, and water. A first-flight stamp waits when every part sings.</p>' +
          '<figure class="plate"><img src="' + assetUrl("images/hero-balloon.jpg") + '" alt="Hot-air balloon over prairie" width="1600" height="900"></figure>' +
          '<div class="hotspots">' + spots + "</div>" +
          '<p class="live" id="live" aria-live="polite"></p>' +
        "</main></div>";
  }

  function stampBook() {
    var p = HSProgress.load();
    var journey = journeyOf(p);
    var seals = HS_FLIGHTS.map(function (f) {
      var got = p.stamps[f.id] ? " got" : "";
      return (
        '<div class="seal' + got + '">' +
          lessonArtImg(f.id, "seal-art", 48) +
          '<span class="seal-week">W' + f.week + "</span>" +
          '<span class="seal-title">' + esc(f.title) + "</span>" +
        "</div>"
      );
    }).join("");
    var hist = (p.history || []).slice(0, 8).map(function (row) {
      var fl = flightById(row.id);
      return "<li>" + esc(fl ? fl.title : row.id) + "</li>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="crumb"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          '<section class="basket-panel">' +
            journeyBuddy(Object.keys(p.stamps).length ? "sit" : "encourage") +
            companionBadge() +
            "<h2>Expedition log</h2>" +
            "<p>Stars: " + p.stars + ". Pins collected: " + p.pins.length +
              ". XP " + (journey.xp || 0) + ". Day streak " + (journey.streak || 0) + ".</p>" +
            (hist ? '<ol class="history-list">' + hist + "</ol>" : "") +
            '<div class="stamp-grid">' + seals + "</div>" +
          "</section>" +
        "</main></div>";
  }

  var PICTURE_PLACES = [
    { id: "coast", title: "Coast", cls: "pic-coast", talk: "A coast is where the land meets the ocean." },
    { id: "lakes", title: "Lakes", cls: "pic-lakes", talk: "Lakes are wide pools of water. The Great Lakes sit between several states." },
    { id: "mountains", title: "Mountains", cls: "pic-mountains", talk: "Mountains are high, rocky land." },
    { id: "desert", title: "Desert", cls: "pic-desert", talk: "A desert is dry land that gets very little rain." },
    { id: "islands", title: "Islands", cls: "pic-islands", talk: "An island is land with water all the way around it." },
    { id: "river", title: "River", cls: "pic-river", talk: "A river is water that runs across the land toward a bigger water." }
  ];

  function picturesView() {
    var cards = PICTURE_PLACES.map(function (p) {
      return '<button type="button" class="place-card touch" data-place="' + p.id + '">' +
        '<span class="pic-swatch ' + p.cls + '"></span>' + esc(p.title) + "</button>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          "<h1>Picture places</h1>" +
          "<p>Tap a shape. Hear what that kind of place is.</p>" +
          '<div class="place-grid">' + cards + "</div>" +
          '<p class="live" id="live" aria-live="polite"></p>' +
          '<div class="actions">' +
            '<button type="button" class="brass-btn secondary touch" data-act="hub">All the flights</button>' +
          "</div>" +
        "</main></div>";
  }

  function capitalStates() {
    return HS_STATES.filter(function (s) { return s.abbr !== "DC"; });
  }

  function buildCapitalQuestion() {
    var states = capitalStates();
    if (!state.capQueue) {
      state.capQueue = shuffleInPlace(states.map(function (_, i) { return i; }));
      state.capCursor = 0;
    }
    if (state.capCursor >= state.capQueue.length) {
      state.capQ = null;
      return;
    }
    var st = states[state.capQueue[state.capCursor]];
    var pool = states.filter(function (s) { return s.region === st.region && s.abbr !== st.abbr; });
    if (pool.length < 2) pool = states.filter(function (s) { return s.abbr !== st.abbr; });
    shuffleInPlace(pool);
    var decoys = pool.slice(0, 2);
    var askCapital = state.capCursor % 2 === 0;
    var choices;
    var answer;
    var q;
    if (askCapital) {
      q = "What is the capital of " + st.name + "?";
      answer = st.capital;
      choices = shuffleInPlace([st.capital].concat(decoys.map(function (s) { return s.capital; })));
    } else {
      q = st.capital + " is the capital of which state?";
      answer = st.name;
      choices = shuffleInPlace([st.name].concat(decoys.map(function (s) { return s.name; })));
    }
    state.capQ = { q: q, a: answer, choices: choices };
  }

  function capitalsView() {
    if (!state.capQueue) buildCapitalQuestion();
    var done = state.capQueue && state.capCursor >= state.capQueue.length;
    if (!done && !state.capQ) buildCapitalQuestion();
    var body;
    if (done) {
      body = "<h2>All 50 capitals</h2><p>You worked every state capital in this list, mixed together.</p>";
    } else {
      var choices = state.capQ.choices.map(function (c, i) {
        return '<button type="button" class="choice touch" data-cap="' + i + '">' + esc(c) + "</button>";
      }).join("");
      body = "<h2>Capital " + (state.capCursor + 1) + " of " + state.capQueue.length + "</h2>" +
        "<p>" + esc(state.capQ.q) + "</p>" + choices;
    }
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="crumb"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          '<section class="basket-panel">' + body +
            '<p class="live" id="live" aria-live="polite">' + esc(state.capLive || "") + "</p>" +
          "</section>" +
        "</main></div>";
  }

  function render() {
    window.scrollTo(0, 0);
    if (!state.band) {
      picker();
      writeHashScreen("");
      bindBuddyUi();
      return;
    }
    document.body.className = "band-" + state.band;
    writeHashScreen(state.screen);
    if (state.screen === "stamps" || state.screen === "history") stampBook();
    else if (state.screen === "baby") babyView();
    else if (state.screen === "pictures") picturesView();
    else if (state.screen === "capitals") capitalsView();
    else if (state.screen === "songs") songView(state.songId);
    else if (state.screen === "map") mapView(false);
    else if (state.screen === "drop") mapView(true);
    else if (state.screen === "quiz") quizView();
    else if (state.screen === "flight") flightView();
    else if (state.screen === "clear") clearView();
    else if (state.screen === "unitdone") unitDoneView();
    else if (state.screen === "gate") gateView();
    else if (state.screen === "encourage") encourageView();
    else hub();
    bindBuddyUi();
  }

  root.addEventListener("click", function (ev) {
    var t = ev.target.closest("button");
    if (!t) return;
    HSAudio.unlock();
    if (t.classList.contains("pin")) return;
    if (t.dataset.band) {
      setBand(t.dataset.band);
      state.screen = t.dataset.band === "baby" ? "baby" : (t.dataset.band === "toddler" || t.dataset.band === "preschool" ? "pictures" : "hub");
      HSAudio.burner();
      render();
      return;
    }
    var act = t.dataset.act;
    if (act === "menu") {
      state.menuOpen = !state.menuOpen;
      render();
      requestAnimationFrame(function () {
        if (state.menuOpen) {
          var first = document.querySelector("#geo-menu button");
          if (first) first.focus();
        } else {
          var mb = document.querySelector(".menu-btn");
          if (mb) mb.focus();
        }
      });
      return;
    }
    if (act === "menu-close") {
      closeMenu();
      render();
      requestAnimationFrame(function () {
        var mb = document.querySelector(".menu-btn");
        if (mb) mb.focus();
      });
      return;
    }
    if (act === "mute") { HSAudio.setMuted(!HSAudio.isMuted()); render(); return; }
    if (act === "band") { closeMenu(); state.band = null; render(); return; }
    if (act === "stamps" || act === "history") { closeMenu(); state.screen = "stamps"; render(); return; }
    if (act === "hub") { closeMenu(); state.screen = "hub"; HSAudio.stopTalk(); render(); return; }
    if (act === "onboard") { markOnboarded(); render(); return; }
    if (act === "clear-next") {
      if (state.pendingUnit) { state.screen = "unitdone"; render(); return; }
      state.screen = "hub";
      render();
      return;
    }
    if (act === "unit-next") {
      state.pendingUnit = null;
      state.screen = "hub";
      render();
      return;
    }
    if (act === "testout") {
      state.gateUnit = t.dataset.unit;
      state.screen = "gate";
      render();
      return;
    }
    if (act === "testout-go") {
      var progOut = HSProgress.load();
      if (window.GeoJourney && GeoJourney.applyTestOut) {
        var placed = GeoJourney.applyTestOut(progOut, t.dataset.unit || state.gateUnit);
        if (HSProgress.saveJourney) HSProgress.saveJourney(placed);
        else HSProgress.save(progOut);
      }
      state.gateUnit = null;
      state.screen = "hub";
      render();
      return;
    }
    if (act === "flight-gate") {
      var gated = flightById(t.dataset.flight);
      var unitG = gated && window.GeoJourney && GeoJourney.unitForFlight
        ? GeoJourney.unitForFlight(gated.id, state.band)
        : null;
      state.gateUnit = unitG ? unitG.id : null;
      state.flightId = t.dataset.flight;
      state.screen = "gate";
      render();
      return;
    }
    if (act === "baby") { state.screen = "baby"; render(); return; }
    if (act === "pictures") { state.screen = "pictures"; render(); return; }
    if (act === "capitals") {
      state.capQueue = null;
      state.capCursor = 0;
      state.capQ = null;
      state.capLive = "";
      state.capLock = false;
      state.screen = "capitals";
      render();
      return;
    }
    if (act === "songs") { state.screen = "songs"; render(); return; }
    if (act === "map") { state.screen = "map"; render(); return; }
    if (act === "drop") { state.pinDone = {}; state.screen = "drop"; render(); return; }
    if (act === "flight") { state.screen = "flight"; render(); return; }
    if (act === "quiz") { state.screen = "quiz"; state.quizIndex = 0; state.quizLock = false; state.quizCard = null; state.quizMisses = 0; render(); return; }
    if (act === "talk") { HSAudio.talk(decodeURIComponent(t.dataset.text || "")); return; }
    if (act === "melody") {
      var song = HS_GEO_SONGS[0];
      for (var i = 0; i < HS_GEO_SONGS.length; i++) if (HS_GEO_SONGS[i].id === t.dataset.song) song = HS_GEO_SONGS[i];
      HSAudio.playMelody(song.melody);
      return;
    }
    if (t.dataset.song) { state.songId = t.dataset.song; state.screen = "songs"; render(); return; }
    if (t.dataset.flight) {
      var openFl = flightById(t.dataset.flight);
      var progF = HSProgress.load();
      var journeyF = journeyOf(progF);
      if (openFl && window.GeoJourney && !GeoJourney.flightUnlocked(progF, journeyF, openFl, state.band)) {
        var unitLock = GeoJourney.unitForFlight(openFl.id, state.band);
        state.gateUnit = unitLock ? unitLock.id : null;
        state.flightId = openFl.id;
        state.screen = "gate";
        render();
        return;
      }
      state.flightId = t.dataset.flight;
      state.screen = "flight";
      HSAudio.whoosh();
      render();
      return;
    }
    if (t.dataset.choice !== undefined) {
      if (state.quizLock) return;
      var fl = flightById(state.flightId);
      var items = quizzesFor(fl);
      var raw = items[state.quizIndex];
      var item = (state.quizCard && state.quizCard.item) || shuffledChoices(raw);
      var pick = Number(t.dataset.choice);
      var live = document.getElementById("live");
      if (pick === item.a) {
        t.classList.add("correct");
        if (live) live.textContent = "Pin planted. Next landmark.";
        HSAudio.pinDrop();
        HSProgress.addStar();
        state.quizLock = true;
        setTimeout(function () {
          state.quizIndex += 1;
          state.quizLock = false;
          state.quizCard = null;
          render();
        }, 550);
      } else {
        t.classList.add("miss");
        state.quizMisses = (state.quizMisses || 0) + 1;
        if (live) live.textContent = "Wrong valley. Try another pin.";
        HSAudio.wrong();
      }
      return;
    }
    if (t.dataset.place) {
      var place;
      for (var p = 0; p < PICTURE_PLACES.length; p++) if (PICTURE_PLACES[p].id === t.dataset.place) place = PICTURE_PLACES[p];
      if (!place) return;
      var liveP = document.getElementById("live");
      if (liveP) liveP.textContent = place.talk;
      HSAudio.talk(place.talk);
      return;
    }
    if (t.dataset.cap !== undefined) {
      if (state.capLock || !state.capQ) return;
      var capPick = state.capQ.choices[Number(t.dataset.cap)];
      if (capPick === state.capQ.a) {
        state.capLive = "Matched. Next capital.";
        HSAudio.pinDrop();
        HSProgress.addStar();
        state.capLock = true;
        state.capCursor += 1;
        state.capQ = null;
        setTimeout(function () {
          state.capLock = false;
          render();
        }, 450);
      } else {
        state.capLive = "That capital belongs with a different state.";
        HSAudio.wrong();
        var liveC = document.getElementById("live");
        if (liveC) liveC.textContent = state.capLive;
      }
      return;
    }
    if (t.dataset.hot) {
      var hot;
      for (var h = 0; h < HS_BABY_GEO.length; h++) if (HS_BABY_GEO[h].id === t.dataset.hot) hot = HS_BABY_GEO[h];
      if (!hot) return;
      state.babyFound[hot.id] = true;
      if (HSAudio[hot.sound]) HSAudio[hot.sound]();
      HSAudio.talk(hot.talk);
      t.classList.add("found");
      if (HS_BABY_GEO.every(function (x) { return state.babyFound[x.id]; })) {
        HSProgress.addStamp("new-england");
        HSProgress.addPin("new-england");
        HSAudio.celebrate();
        var live2 = document.getElementById("live");
        if (live2) live2.textContent = "First-flight stamp earned!";
      }
    }
  });

  if (document.documentElement.dataset.runner !== "1") {
    var standaloneBase = new URL("./", location.href).href;
    document.documentElement.dataset.appBase = document.documentElement.dataset.appBase || standaloneBase;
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

  state.band = readBand();
  var week = qs().get("week");
  if (state.band === "baby" && !week) {
    state.screen = "baby";
  } else if (pictureBand()) {
    state.screen = "pictures";
  } else if (state.band && week) {
    var match = HS_FLIGHTS.filter(function (f) { return String(f.week) === String(week); })[0];
    if (match && hsBandAtLeast(state.band, match.min)) {
      state.flightId = match.id;
      state.screen = "flight";
    }
  }
  var hashed = readHashScreen();
  if (hashed && state.band && !week) {
    state.screen = hashed;
  }

  window.addEventListener("hashchange", function () {
    var next = readHashScreen();
    if (!state.band) return;
    if (next) state.screen = next;
    else if (state.band === "baby") state.screen = "baby";
    else if (pictureBand()) state.screen = "pictures";
    else state.screen = "hub";
    closeMenu();
    render();
  });

  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape" || !state.menuOpen) return;
    closeMenu();
    render();
    requestAnimationFrame(function () {
      var mb = document.querySelector(".menu-btn");
      if (mb) mb.focus();
    });
  });

  if (window.matchMedia) {
    var mq = window.matchMedia("(min-width: 880px)");
    var onWide = function (e) {
      var matches = e && typeof e.matches === "boolean" ? e.matches : mq.matches;
      if (matches && state.menuOpen) {
        closeMenu();
        render();
      }
    };
    if (mq.addEventListener) mq.addEventListener("change", onWide);
    else if (mq.addListener) mq.addListener(onWide);
  }

  document.body.className = state.band ? "band-" + state.band : "";
  buddyRedraw = render;
  render();
})();
