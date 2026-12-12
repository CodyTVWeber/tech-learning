(function () {
  "use strict";

  var root = document.getElementById("app");
  var state = {
    band: null,
    screen: "hub",
    stationId: null,
    activity: "fact",
    quizIndex: 0,
    quizLock: false,
    timelinePick: [],
    babyFound: {},
    quizCard: null,
    presQ: null,
    presQueue: null,
    presCursor: 0,
    presRoster: false,
    presPeeked: false,
    presLive: "",
    presSolved: false,
    preambleIndex: 0,
    preambleCard: null,
    preambleLock: false,
    babyOrder: [],
    menuOpen: false,
  };

  function isNarrow() {
    return window.matchMedia("(max-width: 639px)").matches;
  }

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

  function stationsForBand() {
    return HS_HISTORY_STATIONS.filter(function (s) {
      return hsBandAtLeast(state.band, s.min);
    });
  }

  function stationById(id) {
    for (var i = 0; i < HS_HISTORY_STATIONS.length; i++) {
      if (HS_HISTORY_STATIONS[i].id === id) return HS_HISTORY_STATIONS[i];
    }
    return null;
  }

  function factFor(st) {
    var b = state.band;
    return (st.fact && (st.fact[b] || st.fact.early || st.fact.preschool || st.fact.toddler || st.fact.baby)) || "";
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

  function quizzesFor(st) {
    if (!st) return [];
    var pack = HS_HISTORY_QUIZZES[st.id] || {};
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

  function firstGesture() {
    HSAudio.unlock();
    document.removeEventListener("pointerdown", firstGesture);
  }
  document.addEventListener("pointerdown", firstGesture);

  function syncMenu() {
    var open = !!state.menuOpen && isNarrow();
    var btn = document.getElementById("desk-menu-btn");
    var menu = document.getElementById("desk-menu");
    var bar = document.querySelector(".topbar");
    if (btn) btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (menu) menu.hidden = isNarrow() && !open;
    if (bar) bar.classList.toggle("is-menu-open", open);
  }

  function foldBlock(id, label, inner) {
    if (!inner) return "";
    var open = !isNarrow() || inRunner();
    return (
      '<details class="fold" data-fold="' + id + '"' + (open ? " open" : "") + ">" +
        '<summary class="fold-toggle touch">' + label + "</summary>" +
        '<div class="fold-body">' + inner + "</div>" +
      "</details>"
    );
  }

  function header() {
    if (inRunner()) return "";
    var p = HSProgress.load();
    var mute = HSAudio.isMuted();
    var open = !!state.menuOpen && isNarrow();
    var toolsHidden = isNarrow() && !open;
    return (
      '<header class="topbar' + (open ? " is-menu-open" : "") + '">' +
        '<div class="brand">' +
          '<span class="kicker">Chronicle archive</span>' +
          "<strong>Time-Travel Train</strong>" +
          "<small>Tickets and stamps</small>" +
        "</div>" +
        '<button type="button" class="menu-btn icon-btn touch" id="desk-menu-btn" data-act="menu" aria-expanded="' + (open ? "true" : "false") + '" aria-controls="desk-menu" aria-haspopup="true" aria-label="Desk menu">' +
          '<span class="menu-bars" aria-hidden="true"><span></span><span></span><span></span></span>' +
        "</button>" +
        '<nav class="topbar-tools" id="desk-menu" aria-label="Desk tools"' + (toolsHidden ? " hidden" : "") + ">" +
          '<div data-hs-pwa-slot class="hs-pwa-slot"></div>' +
          '<p class="stats" aria-live="polite">' +
            '<span>' + p.tickets.length + ' tix</span>' +
            '<span>' + Object.keys(p.stamps).length + ' stamps</span>' +
            '<span>' + p.stars + ' ★</span>' +
          "</p>" +
          '<button type="button" class="icon-btn touch" data-act="stamps">Stamps</button>' +
          '<button type="button" class="icon-btn touch" data-act="mute" aria-pressed="' + mute + '">' + (mute ? "Off" : "Sound") + "</button>" +
          '<button type="button" class="icon-btn touch" data-act="band">Band</button>' +
        "</nav>" +
      "</header>"
    );
  }

  function bandIcon(id) {
    var icons = {
      baby:
        '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="10" y="14" width="14" height="10" fill="#c4a056"/><rect x="14" y="8" width="6" height="6" fill="#8a6428"/><circle cx="17" cy="6" r="2" fill="#e39a3a"/><rect x="8" y="16" width="4" height="6" fill="#8a6428"/></svg>',
      toddler:
        '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="6" y="10" width="20" height="12" fill="#f3e6cf" stroke="#8c2e32" stroke-width="1.5"/><circle cx="6" cy="16" r="2.2" fill="#322418"/><circle cx="26" cy="16" r="2.2" fill="#322418"/><path d="M12 14 h10 M12 18 h8" stroke="#b8893a" stroke-width="1.4"/></svg>',
      preschool:
        '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="12" y="6" width="8" height="4" fill="#b8893a"/><rect x="11" y="10" width="10" height="12" fill="#e39a3a" stroke="#322418" stroke-width="1.2"/><path d="M16 22 v5" stroke="#b8893a" stroke-width="2"/><circle cx="16" cy="16" r="2" fill="#f6ead4"/></svg>',
      early:
        '<svg viewBox="0 0 32 32" aria-hidden="true"><rect x="3" y="15" width="18" height="9" fill="#8c2e32"/><rect x="13" y="8" width="8" height="7" fill="#243056"/><rect x="21" y="17" width="7" height="5" fill="#b8893a"/><circle cx="9" cy="25" r="3" fill="#1c2438" stroke="#b8893a"/><circle cx="19" cy="25" r="3" fill="#1c2438" stroke="#b8893a"/><rect x="6" y="5" width="3" height="10" fill="#8a6428"/><path d="M7.5 5 q8 -8 12 0" fill="#f3ead6" opacity="0.85"/></svg>',
      primary:
        '<svg viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="#8c2e32"/><circle cx="16" cy="16" r="11" fill="none" stroke="#b8893a" stroke-width="1.6"/><path d="M16 8 l2.2 6.2 h6.5 l-5.2 3.8 2 6.2 -5.5 -3.8 -5.5 3.8 2 -6.2 -5.2 -3.8 h6.5 z" fill="#f3ead6"/></svg>',
      upper:
        '<svg viewBox="0 0 32 32" aria-hidden="true"><polygon points="16,5 28,14 4,14" fill="#b8893a"/><rect x="6" y="14" width="20" height="12" fill="#243056"/><rect x="14" y="18" width="4" height="8" fill="#f3ead6"/><rect x="8" y="16" width="3" height="4" fill="#d4a85a"/><rect x="21" y="16" width="3" height="4" fill="#d4a85a"/></svg>'
    };
    return icons[id] || "";
  }

  function picker() {
    var cards = HS_BANDS.map(function (b) {
      return (
        '<button type="button" class="band-card touch" data-band="' + b.id + '">' +
          '<span class="band-mark" aria-hidden="true">' + bandIcon(b.id) + "</span>" +
          '<span class="band-copy"><strong>' + b.label + "</strong><em>" + b.blurb + "</em></span>" +
        "</button>"
      );
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' +
        header() +
        deskHero("Pick a riding band. The desk holds tickets, wax seals, and the railway of eras.") +
        '<main id="main" class="main picker">' +
          '<p class="kicker">Riding bands</p>' +
          "<h1>Choose a riding band</h1>" +
          '<p class="lede">No grades. Pick the ride that fits. You can change it any time.</p>' +
          '<div class="band-grid">' + cards + "</div>" +
        "</main>" +
      "</div>";
  }

  function deskHero(caption) {
    var cap = caption
      ? "<figcaption>" + caption + "</figcaption>"
      : "";
    return (
      '<figure class="hero">' +
        '<svg class="hero-svg" viewBox="0 0 720 200" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true">' +
          "<defs>" +
            '<linearGradient id="hs-desk" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0" stop-color="#6a4a32"/>' +
              '<stop offset="0.46" stop-color="#4a3426"/>' +
              '<stop offset="1" stop-color="#2a1c12"/>' +
            "</linearGradient>" +
            '<linearGradient id="hs-page" x1="0" y1="0" x2="0.12" y2="1">' +
              '<stop offset="0" stop-color="#fbf3e2"/>' +
              '<stop offset="0.55" stop-color="#f2e4cc"/>' +
              '<stop offset="1" stop-color="#e2d0b0"/>' +
            "</linearGradient>" +
            '<linearGradient id="hs-page-edge" x1="0" y1="0" x2="1" y2="0">' +
              '<stop offset="0" stop-color="#d8c4a0"/>' +
              '<stop offset="1" stop-color="#f6ead4"/>' +
            "</linearGradient>" +
            '<linearGradient id="hs-brass" x1="0" y1="0" x2="1" y2="1">' +
              '<stop offset="0" stop-color="#ead08a"/>' +
              '<stop offset="0.45" stop-color="#d4a85a"/>' +
              '<stop offset="1" stop-color="#8a6428"/>' +
            "</linearGradient>" +
            '<linearGradient id="hs-leather" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0" stop-color="#314068"/>' +
              '<stop offset="1" stop-color="#1a2240"/>' +
            "</linearGradient>" +
            '<radialGradient id="hs-lamp" cx="42%" cy="0%" r="70%">' +
              '<stop offset="0" stop-color="#e6c07a" stop-opacity="0.5"/>' +
              '<stop offset="0.55" stop-color="#d4a85a" stop-opacity="0.16"/>' +
              '<stop offset="1" stop-color="#243056" stop-opacity="0"/>' +
            "</radialGradient>" +
            '<radialGradient id="hs-wax" cx="32%" cy="28%" r="72%">' +
              '<stop offset="0" stop-color="#c45a52"/>' +
              '<stop offset="0.55" stop-color="#8c2e32"/>' +
              '<stop offset="1" stop-color="#5a1c22"/>' +
            "</radialGradient>" +
            '<filter id="hs-paper-shadow" x="-12%" y="-10%" width="128%" height="140%">' +
              '<feDropShadow dx="1.5" dy="5" stdDeviation="3.2" flood-color="#1a120c" flood-opacity="0.42"/>' +
            "</filter>" +
            '<filter id="hs-brass-shadow" x="-20%" y="-20%" width="140%" height="150%">' +
              '<feDropShadow dx="1" dy="2.4" stdDeviation="1.6" flood-color="#1a120c" flood-opacity="0.35"/>' +
            "</filter>" +
            '<pattern id="hs-tooth" width="6" height="6" patternUnits="userSpaceOnUse">' +
              '<path d="M0 6 L6 0" stroke="#c4ae88" stroke-width="0.4" opacity="0.35"/>' +
            "</pattern>" +
          "</defs>" +
          '<rect width="720" height="200" fill="url(#hs-desk)"/>' +
          '<g fill="none" stroke="#1a120c" stroke-width="1.1" opacity="0.28">' +
            '<path d="M0 28 Q160 40 360 26 T720 32"/>' +
            '<path d="M0 64 Q200 76 390 60 T720 70"/>' +
            '<path d="M0 108 Q170 96 400 112 T720 104"/>' +
            '<path d="M0 152 Q220 164 430 148 T720 156"/>' +
            '<path d="M0 188 Q180 176 360 190 T720 182"/>' +
          "</g>" +
          '<rect width="720" height="200" fill="url(#hs-lamp)"/>' +
          '<g>' +
            '<rect x="38" y="20" width="468" height="164" rx="3" fill="url(#hs-leather)"/>' +
            '<rect x="38" y="20" width="468" height="164" rx="3" fill="none" stroke="url(#hs-brass)" stroke-width="1.35"/>' +
            '<rect x="44" y="26" width="456" height="152" rx="2" fill="none" stroke="#ead08a" stroke-width="0.6" opacity="0.45"/>' +
            '<rect x="36" y="18" width="8" height="8" fill="url(#hs-brass)"/>' +
            '<rect x="500" y="18" width="8" height="8" fill="url(#hs-brass)"/>' +
            '<rect x="36" y="176" width="8" height="8" fill="url(#hs-brass)"/>' +
            '<rect x="500" y="176" width="8" height="8" fill="url(#hs-brass)"/>' +
          "</g>" +
          '<g filter="url(#hs-paper-shadow)">' +
            '<path d="M58 40 l392 0 8 8 0 118 -8 8 -392 0 -6 -6 0 -122 z" fill="url(#hs-page-edge)"/>' +
            '<rect x="56" y="38" width="392" height="128" fill="url(#hs-page)"/>' +
            '<rect x="56" y="38" width="392" height="128" fill="url(#hs-tooth)" opacity="0.55"/>' +
            '<path d="M56 38 h392 v128 h-392 z" fill="none" stroke="#2e2418" stroke-width="1.15"/>' +
            '<path d="M96 38 v128" stroke="#8c2e32" stroke-width="1.1" opacity="0.55"/>' +
            '<path d="M92 38 v128" stroke="#b8893a" stroke-width="0.6" opacity="0.7"/>' +
            '<g fill="none" stroke="#2e3850" stroke-width="1.05" stroke-linecap="round" opacity="0.42">' +
              '<path d="M110 64 h300"/>' +
              '<path d="M110 82 h276"/>' +
              '<path d="M110 100 h288"/>' +
              '<path d="M110 118 h248"/>' +
              '<path d="M110 136 h214"/>' +
            "</g>" +
            '<g fill="none" stroke="#1c2438" stroke-width="1.2" stroke-linecap="round" opacity="0.72">' +
              '<path d="M118 60 c18 -8 36 6 52 0 14 -5 28 8 44 1"/>' +
              '<path d="M118 78 c22 -6 40 8 62 2 18 -5 34 7 50 0"/>' +
              '<path d="M118 96 c16 -7 38 4 54 -1 20 -6 32 9 58 2"/>' +
            "</g>" +
          "</g>" +
          '<g filter="url(#hs-brass-shadow)">' +
            '<circle cx="404" cy="72" r="27" fill="url(#hs-wax)"/>' +
            '<circle cx="404" cy="72" r="27" fill="none" stroke="#5a1c22" stroke-width="1.2"/>' +
            '<circle cx="404" cy="72" r="19" fill="none" stroke="#f3ead6" stroke-width="1.6" opacity="0.85"/>' +
            '<path d="M404 58 l3.2 9.2 h9.6 l-7.8 5.6 3 9.2 -8 -5.6 -8 5.6 3 -9.2 -7.8 -5.6 h9.6 z" fill="#f3ead6" opacity="0.9"/>' +
          "</g>" +
          '<g transform="rotate(-8 586 72)" filter="url(#hs-paper-shadow)">' +
            '<rect x="520" y="36" width="132" height="74" fill="#f3e6cf" stroke="#2e2418" stroke-width="1.1"/>' +
            '<g fill="#322418">' +
              '<circle cx="526" cy="46" r="2.1"/>' +
              '<circle cx="526" cy="58" r="2.1"/>' +
              '<circle cx="526" cy="70" r="2.1"/>' +
              '<circle cx="526" cy="82" r="2.1"/>' +
              '<circle cx="526" cy="94" r="2.1"/>' +
            "</g>" +
            '<rect x="534" y="36" width="1.2" height="74" fill="#c4ae88"/>' +
            '<rect x="542" y="46" width="98" height="8" fill="url(#hs-brass)"/>' +
            '<path d="M542 64 h86 M542 74 h70 M542 84 h78" stroke="#8c2e32" stroke-width="1.3" opacity="0.7"/>' +
          "</g>" +
          '<g transform="translate(14 46)">' +
            '<path d="M18 86 h28 l4 48 h-36 z" fill="#1c2438"/>' +
            '<ellipse cx="32" cy="86" rx="16" ry="7" fill="#314068"/>' +
            '<ellipse cx="32" cy="86" rx="10" ry="4" fill="#d4a85a" opacity="0.35"/>' +
            '<rect x="26" y="38" width="12" height="50" fill="url(#hs-brass)"/>' +
            '<path d="M16 38 h32 l-6 14 h-20 z" fill="#8a6428"/>' +
            '<path d="M32 8 c-10 14 -8 26 0 30 c8 -4 10 -16 0 -30 z" fill="#f3ead6" opacity="0.88"/>' +
            '<path d="M32 8 c-10 14 -8 26 0 30 c8 -4 10 -16 0 -30 z" fill="none" stroke="#8a6428" stroke-width="1"/>' +
          "</g>" +
          '<g transform="translate(12 128)">' +
            '<rect x="8" y="18" width="38" height="40" rx="3" fill="#1c2438" stroke="url(#hs-brass)" stroke-width="1.4"/>' +
            '<rect x="14" y="24" width="26" height="16" fill="#314068"/>' +
            '<path d="M20 8 h14 l4 12 h-22 z" fill="url(#hs-brass)"/>' +
            '<path d="M48 6 q18 10 8 28" fill="none" stroke="#1c2438" stroke-width="1.4" stroke-linecap="round"/>' +
            '<path d="M56 4 l18 6" stroke="#8a6428" stroke-width="2.2" stroke-linecap="round"/>' +
          "</g>" +
          '<g transform="translate(626 118)" filter="url(#hs-brass-shadow)">' +
            '<circle cx="28" cy="36" r="30" fill="#1c2438"/>' +
            '<circle cx="28" cy="36" r="30" fill="none" stroke="url(#hs-brass)" stroke-width="4.5"/>' +
            '<circle cx="28" cy="36" r="24" fill="none" stroke="#ead08a" stroke-width="0.7" opacity="0.55"/>' +
            '<g stroke="#d4a85a" stroke-width="1.4" stroke-linecap="round">' +
              '<path d="M28 12 v5 M28 55 v5 M4 36 h5 M47 36 h5"/>' +
            "</g>" +
            '<path d="M28 36 L28 18" stroke="#f3ead6" stroke-width="2.1" stroke-linecap="round"/>' +
            '<path d="M28 36 L46 36" stroke="#d4a85a" stroke-width="1.8" stroke-linecap="round"/>' +
            '<circle cx="28" cy="36" r="3.2" fill="#d4a85a"/>' +
          "</g>" +
          '<g transform="translate(508 118)" filter="url(#hs-brass-shadow)">' +
            '<rect x="2" y="22" width="92" height="24" fill="#8c2e32" stroke="#2e2418" stroke-width="1"/>' +
            '<rect x="48" y="6" width="36" height="20" fill="#243056" stroke="#2e2418" stroke-width="1"/>' +
            '<rect x="80" y="26" width="22" height="14" fill="url(#hs-brass)"/>' +
            '<circle cx="24" cy="48" r="11" fill="#1c2438" stroke="url(#hs-brass)" stroke-width="2"/>' +
            '<circle cx="64" cy="48" r="11" fill="#1c2438" stroke="url(#hs-brass)" stroke-width="2"/>' +
            '<circle cx="24" cy="48" r="2" fill="#d4a85a"/>' +
            '<circle cx="64" cy="48" r="2" fill="#d4a85a"/>' +
            '<rect x="12" y="2" width="9" height="22" fill="#8a6428"/>' +
            '<path d="M16 2 q14 -16 24 0" fill="#f3ead6" opacity="0.82"/>' +
            '<path d="M16 2 q14 -16 24 0" fill="none" stroke="#8a6428" stroke-width="0.8"/>' +
          "</g>" +
        "</svg>" +
        cap +
      "</figure>"
    );
  }

  function engineSvg() {
    return (
      '<svg class="engine" viewBox="0 0 160 80" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
        '<rect x="8" y="40" width="110" height="28" fill="#8c2e32" stroke="#8a6428" stroke-width="1.6"/>' +
        '<rect x="70" y="18" width="40" height="24" fill="#243056" stroke="#d4a85a" stroke-width="1.3"/>' +
        '<rect x="76" y="24" width="12" height="10" fill="#f3ead6" opacity="0.35"/>' +
        '<circle cx="36" cy="70" r="12" fill="#1c2438" stroke="#d4a85a" stroke-width="2"/>' +
        '<circle cx="88" cy="70" r="12" fill="#1c2438" stroke="#d4a85a" stroke-width="2"/>' +
        '<circle cx="36" cy="70" r="2.4" fill="#d4a85a"/>' +
        '<circle cx="88" cy="70" r="2.4" fill="#d4a85a"/>' +
        '<rect x="118" y="48" width="28" height="16" fill="#b8893a" stroke="#8a6428" stroke-width="1"/>' +
        '<rect x="20" y="10" width="10" height="30" fill="#8a6428"/>' +
        '<path d="M24 10 q16 -18 28 0" fill="#f3ead6" opacity="0.82"/>' +
        '<path d="M24 10 q16 -18 28 0" fill="none" stroke="#8a6428" stroke-width="0.8"/>' +
      "</svg>"
    );
  }

  function hub() {
    var list = stationsForBand();
    var p = HSProgress.load();
    var week = qs().get("week");
    var stops = list.map(function (s) {
      var stamped = p.stamps[s.id] ? " stamped" : "";
      var rec = String(s.week) === String(week) ? " aria-current=\"true\"" : "";
      return (
        '<button type="button" class="station-stop touch' + stamped + '" data-station="' + s.id + '"' + rec + ">" +
          '<span class="sign">' + s.sign + '<span class="year">' + s.year + "</span></span>" +
          '<span class="post"></span>' +
        "</button>"
      );
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        deskHero("All aboard. Each stop is an era. Collect tickets and brass stamps.") +
        '<main id="main" class="main hub">' +
          '<p class="kicker">Time-traveler’s desk</p>' +
          '<h1 class="board-title">Railway of American eras</h1>' +
          (hidesLede() ? "" : '<p class="lede">Original station quizzes aligned to Cycle 3 U.S. history <em>topics</em>. Public-domain documents are quoted; memory-work sentences are not.</p>') +
          '<div class="track-wrap"><div class="track">' + engineSvg() + stops +
            '<span class="track-end" aria-hidden="true"></span></div></div>' +
          '<div class="actions">' +
            (state.band === "baby" ? '<button type="button" class="brass-btn touch" data-act="baby">Play car</button>' : "") +
            (pictureBand() ? '<button type="button" class="brass-btn touch" data-act="pictures">Picture tickets</button>' : "") +
            (state.band !== "baby" ? '<button type="button" class="brass-btn touch" data-act="timeline">Timeline car</button>' : "") +
          "</div>" +
          foldBlock("cars", "More cars",
            '<div class="actions">' +
              (hsBandAtLeast(state.band, "early") ? '<button type="button" class="brass-btn secondary touch" data-act="preamble">Preamble fill-in</button>' : "") +
              (hsBandAtLeast(state.band, "primary") ? '<button type="button" class="brass-btn secondary touch" data-act="presidents">Presidents car</button>' : "") +
              '<button type="button" class="brass-btn secondary touch" data-act="songs">Song car</button>' +
              (window.HS && HS.inRunner ? '<button type="button" class="brass-btn secondary touch" data-act="stamps">Stamps</button>' : "") +
            "</div>"
          ) +
          (inRunner() ? "" : foldBlock("photos", "Desk photos",
            '<div class="photo-row">' +
              '<img src="' + assetUrl("images/tickets.jpg") + '" alt="Antique railway tickets and a brass punch on a wooden counter">' +
              '<img src="' + assetUrl("images/stamp-album.jpg") + '" alt="Open leather stamp album with wax seals">' +
            "</div>"
          )) +
        "</main></div>";
    HSAudio.chuff();
  }

  function stationView() {
    var st = stationById(state.stationId);
    if (!st) { state.screen = "hub"; hub(); return; }
    HSProgress.addTicket(st.id);
    var fact = factFor(st);
    var extra = "";
    if (st.id === "preamble" && hsBandAtLeast(state.band, "early")) {
      extra = '<blockquote class="source-block">' + HS_PREAMBLE + "</blockquote>";
    }
    if (st.id === "bill" && hsBandAtLeast(state.band, "early")) {
      extra = "<ol class=\"source-block\">" + HS_BILL.map(function (x) { return "<li>" + x + "</li>"; }).join("") + "</ol>";
    }
    var img = st.img ? '<img class="station-photo" src="' + assetUrl("images/" + st.img) + '" alt="">' : "";
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main station">' +
          '<p class="muted"><button type="button" class="brass-btn secondary touch" data-act="hub">Back to the railway</button> · Week ' + st.week + " · " + st.topic + "</p>" +
          "<h1>" + st.sign + "</h1>" +
          img +
          '<section class="fact-card">' +
            "<h2>Conductor’s note</h2>" +
            "<p>" + fact + "</p>" + extra +
            '<div class="actions">' +
              '<button type="button" class="brass-btn touch" data-act="talk" data-text="' + encodeURIComponent(fact) + '">Read aloud</button>' +
              (state.band === "baby" || !quizzesFor(st).length ? "" : '<button type="button" class="brass-btn touch" data-act="quiz">Ticket quiz</button>') +
            "</div>" +
            foldBlock("station-more", "More at this stop",
              '<div class="actions">' +
                (state.band === "baby" ? "" : '<button type="button" class="brass-btn secondary touch" data-act="timeline">Timeline</button>') +
                (hsBandAtLeast(state.band, "early") ? '<button type="button" class="brass-btn secondary touch" data-act="preamble">Preamble fill-in</button>' : "") +
                '<button type="button" class="brass-btn secondary touch" data-act="songs">Song</button>' +
              "</div>"
            ) +
          "</section>" +
        "</main></div>";
  }

  function quizView() {
    var st = stationById(state.stationId);
    var items = quizzesFor(st);
    if (!items.length) {
      state.screen = "station";
      stationView();
      return;
    }
    if (state.quizIndex >= items.length) {
      celebrateStamp(st);
      state.activity = "fact";
      stationView();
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
        '<main id="main" class="main">' +
          '<p class="muted"><button type="button" class="brass-btn secondary touch" data-act="station">Back</button></p>' +
          '<section class="quiz-card">' +
            "<h2>Ticket " + (state.quizIndex + 1) + " of " + items.length + "</h2>" +
            "<p>" + item.q + "</p>" +
            choices +
            '<p class="live" id="live" aria-live="polite"></p>' +
            '<button type="button" class="brass-btn touch" data-act="talk" data-text="' + encodeURIComponent(item.q) + '">Read the question</button>' +
          "</section>" +
        "</main></div>";
    HSAudio.talk(item.q);
  }

  function celebrateStamp(st) {
    var fresh = HSProgress.addStamp(st.id);
    HSProgress.mark(st.id, "quiz");
    HSAudio.punch();
    HSAudio.celebrate();
    if (fresh) HSAudio.bell();
  }

  function timelineView() {
    var pool = HS_HISTORY_TIMELINE.filter(function (t) {
      var st = stationById(t.id);
      return st && hsBandAtLeast(state.band, st.min);
    });
    var n = state.band === "early" ? 3 : state.band === "primary" ? 4 : 5;
    if (!hsBandAtLeast(state.band, "early")) n = 3;
    var pick = pool.slice().sort(function () { return Math.random() - 0.5; }).slice(0, n);
    pick.sort(function (a, b) { return a.year - b.year; });
    state.timelineAnswer = pick.map(function (x) { return x.id; });
    var shuffled = pick.slice().sort(function () { return Math.random() - 0.5; });
    state.timelinePick = [];
    var cards = shuffled.map(function (t) {
      return '<button type="button" class="tl-card touch" data-tl="' + t.id + '">' + t.label + "</button>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="muted"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          '<section class="quiz-card">' +
            "<h2>Line the cars in time order</h2>" +
            "<p>Tap the earliest event first, then the next, down the track.</p>" +
            '<div class="timeline-row" id="tl-source">' + cards + "</div>" +
            '<p>Your train:</p>' +
            '<div class="timeline-row" id="tl-dest"></div>' +
            '<p class="live" id="live" aria-live="polite"></p>' +
            '<button type="button" class="brass-btn touch" data-act="tl-check">Punch the order</button>' +
          "</section>" +
        "</main></div>";
  }

  function songView(id) {
    var songs = HS_HISTORY_SONGS.filter(function (s) { return hsBandAtLeast(state.band, s.min); });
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
          '<p class="muted"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          '<section class="song-card">' +
            "<h2>" + song.title + "</h2>" +
            '<p class="lyrics">' + song.lyrics + "</p>" +
            '<div class="actions">' +
              '<button type="button" class="brass-btn touch" data-act="melody" data-song="' + song.id + '">Play the tune</button>' +
              '<button type="button" class="brass-btn touch" data-act="talk" data-text="' + encodeURIComponent(song.lyrics) + '">Read the words</button>' +
            "</div>" +
            '<p class="muted">Original words and tune — not a recitation song from any curriculum.</p>' +
            (songs.length > 1 ? foldBlock("songs", "Other songs", '<div class="actions">' + tabs + "</div>") : "") +
          "</section>" +
        "</main></div>";
  }

  function babyView() {
    var spots = HS_BABY_HOTS.map(function (h) {
      var found = state.babyFound[h.id] ? " found" : "";
      return '<button type="button" class="hot touch' + found + '" data-hot="' + h.id + '">' + h.label + "</button>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="muted"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          "<h1>Play car</h1>" +
          '<p class="lede">Tap each part of the train. Hear the whistle. Collect a first-ride stamp when every part sings.</p>' +
          foldBlock("baby-photos", "Engine photos",
            '<div class="photo-row">' +
              '<img src="' + assetUrl("images/wheels-steam.jpg") + '" alt="Steam locomotive wheels and coupling rods">' +
              '<img src="' + assetUrl("images/lantern.jpg") + '" alt="Brass railroad lantern glowing on a platform">' +
            "</div>"
          ) +
          '<div class="hotspots">' + spots + "</div>" +
          "<h2>Which comes first?</h2>" +
          "<p>Tap the ship, then the lantern.</p>" +
          '<div class="actions">' +
            '<button type="button" class="choice touch" data-order="ship">Ship</button>' +
            '<button type="button" class="choice touch" data-order="lantern">Lantern</button>' +
          "</div>" +
          '<p class="live" id="live" aria-live="polite"></p>' +
        "</main></div>";
  }

  function picturesView() {
    var tickets = stationsForBand().filter(function (s) { return s.img; }).map(function (s) {
      return '<button type="button" class="picture-ticket touch" data-pic="' + s.id + '">' +
        '<img src="' + assetUrl("images/" + s.img) + '" alt="">' +
        "<span>" + esc(s.sign) + "</span></button>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          "<h1>Picture tickets</h1>" +
          "<p>Tap a picture. The station signs are a later stop.</p>" +
          '<div class="picture-grid">' + tickets + "</div>" +
          '<p class="live" id="live" aria-live="polite"></p>' +
          '<div class="actions">' +
            '<button type="button" class="brass-btn touch" data-act="timeline">Line up three cars</button>' +
            '<button type="button" class="brass-btn secondary touch" data-act="hub">All the station signs</button>' +
          "</div>" +
        "</main></div>";
  }

  var PREAMBLE_SETS = {
    early: [
      { q: "We the ___ of the United States", choices: ["People", "States", "Citizens"], a: 0 },
      { q: "in Order to form a more perfect ___", choices: ["Union", "Nation", "Congress"], a: 0 }
    ],
    primary: [
      { q: "establish ___", choices: ["Justice", "Commerce", "Union"], a: 0 },
      { q: "insure domestic ___", choices: ["Tranquility", "Welfare", "Liberty"], a: 0 }
    ],
    upper: [
      { q: "provide for the common ___", choices: ["defence", "welfare", "liberty"], a: 0 },
      { q: "secure the Blessings of ___ to ourselves and our Posterity", choices: ["Liberty", "Union", "Justice"], a: 0 }
    ]
  };

  function preambleItems() {
    if (state.band === "upper") return PREAMBLE_SETS.upper;
    if (state.band === "primary") return PREAMBLE_SETS.primary;
    return PREAMBLE_SETS.early;
  }

  function preambleView() {
    var items = preambleItems();
    if (state.preambleIndex >= items.length) {
      state.screen = "hub";
      hub();
      return;
    }
    var raw = items[state.preambleIndex];
    if (!state.preambleCard || state.preambleCard.index !== state.preambleIndex) {
      state.preambleCard = { index: state.preambleIndex, item: shuffledChoices(raw) };
    }
    var item = state.preambleCard.item;
    var choices = item.choices.map(function (c, i) {
      return '<button type="button" class="choice touch" data-preamble="' + i + '">' + esc(c) + "</button>";
    }).join("");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="muted"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          '<section class="quiz-card">' +
            "<h2>Preamble fill-in</h2>" +
            "<p>Blank " + (state.preambleIndex + 1) + " of " + items.length + ". The words are from the Preamble.</p>" +
            "<p><strong>" + esc(item.q) + "</strong></p>" +
            choices +
            '<p class="live" id="live" aria-live="polite"></p>' +
          "</section>" +
        "</main></div>";
  }

  function stampBook() {
    var p = HSProgress.load();
    var seals = HS_HISTORY_STATIONS.map(function (s) {
      var got = p.stamps[s.id] ? " got" : "";
      return '<div class="seal' + got + '" title="' + s.topic + '">' + s.stamp + "<br>" + s.year + "</div>";
    }).join("");
    var tix = p.tickets.map(function (id) {
      var s = stationById(id);
      return s ? s.sign : id;
    }).join(" · ");
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="muted"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          '<section class="stamp-book">' +
            "<h2>Stamp book</h2>" +
            '<p>Stars collected: ' + p.stars + '. Tickets: ' + (tix || "none yet") + ".</p>" +
            '<img src="' + assetUrl("images/stamp-album.jpg") + '" alt="Leather stamp album">' +
            '<div class="stamp-grid">' + seals + "</div>" +
          "</section>" +
        "</main></div>";
  }

  function nearbyPresidents(index) {
    var out = [];
    var step = 1;
    while (out.length < 2 && step < HS_PRESIDENTS.length) {
      [index - step, index + step].forEach(function (i) {
        if (out.length >= 2) return;
        if (i < 0 || i >= HS_PRESIDENTS.length) return;
        if (HS_PRESIDENTS[i][1] === HS_PRESIDENTS[index][1]) return;
        out.push(HS_PRESIDENTS[i]);
      });
      step += 1;
    }
    return out;
  }

  function buildPresQuestion() {
    var index = state.presQueue[state.presCursor];
    var row = HS_PRESIDENTS[index];
    var decoys = nearbyPresidents(index);
    var numberToName = state.presCursor % 2 === 0;
    var q;
    var answer;
    var choices;
    if (numberToName) {
      q = "Who was president number " + row[0] + " (" + row[2] + ")?";
      answer = row[1];
      choices = shuffleInPlace([row[1]].concat(decoys.map(function (r) { return r[1]; })));
    } else {
      q = "What number was " + row[1] + " (" + row[2] + ")?";
      answer = String(row[0]);
      choices = shuffleInPlace([String(row[0])].concat(decoys.map(function (r) { return String(r[0]); })));
    }
    state.presQ = { q: q, a: answer, choices: choices };
    state.presSolved = false;
    state.presPeeked = false;
  }

  function presidentsView() {
    if (!state.presQueue) {
      state.presQueue = shuffleInPlace(HS_PRESIDENTS.map(function (_, i) { return i; }));
      state.presCursor = 0;
    }
    var done = state.presCursor >= state.presQueue.length;
    if (!done && !state.presQ) buildPresQuestion();
    var rows = HS_PRESIDENTS.map(function (r) {
      return "<tr><td>" + r[0] + "</td><td>" + esc(r[1]) + "</td><td>" + esc(r[2]) + "</td></tr>";
    }).join("");
    var ask = "";
    if (!done && state.presQ) {
      var guesses = state.presQ.choices.map(function (n) {
        return '<button type="button" class="choice touch" data-pres-guess="' + esc(n) + '">' + esc(n) + "</button>";
      }).join("");
      ask = "<p>Name " + (state.presCursor + 1) + " of " + state.presQueue.length + ".</p>" +
        "<p><strong>" + esc(state.presQ.q) + "</strong></p>" +
        guesses +
        '<button type="button" class="brass-btn secondary touch" data-act="pres-reveal">Show the name</button>';
    } else {
      ask = "<p>You worked the whole 1–47 line, number to name and name to number.</p>";
    }
    root.innerHTML =
      '<div class="app-shell">' + header() +
        '<main id="main" class="main">' +
          '<p class="muted"><button type="button" class="brass-btn secondary touch" data-act="hub">Back</button></p>' +
          '<section class="fact-card">' +
            "<h2>Presidents car</h2>" +
            "<p>Nearby numbers only. The full roster stays covered until you peek or finish the line.</p>" +
            ask +
            '<p class="live" id="live" aria-live="polite">' + esc(state.presLive || "") + "</p>" +
            (state.presRoster || done
              ? '<div class="pres-table-wrap"><table class="source-block">' +
                "<thead><tr><th>#</th><th>Name</th><th>Years</th></tr></thead><tbody>" + rows + "</tbody></table></div>"
              : "") +
          "</section>" +
        "</main></div>";
  }

  function render() {
    window.scrollTo(0, 0);
    if (!state.band) { picker(); return; }
    document.body.className = "band-" + state.band;
    if (state.screen === "picker") { picker(); return; }
    if (state.screen === "stamps") { stampBook(); return; }
    if (state.screen === "baby") { babyView(); return; }
    if (state.screen === "pictures") { picturesView(); return; }
    if (state.screen === "songs") { songView(state.songId); return; }
    if (state.screen === "timeline") { timelineView(); return; }
    if (state.screen === "preamble") { preambleView(); return; }
    if (state.screen === "presidents") { presidentsView(); return; }
    if (state.screen === "quiz") { quizView(); return; }
    if (state.screen === "station") { stationView(); return; }
    hub();
  }

  root.addEventListener("click", function (ev) {
    var t = ev.target.closest("button");
    if (!t) return;
    HSAudio.unlock();

    if (t.dataset.band) {
      setBand(t.dataset.band);
      state.screen = t.dataset.band === "baby" ? "baby" : (t.dataset.band === "toddler" || t.dataset.band === "preschool" ? "pictures" : "hub");
      HSAudio.whistle();
      render();
      return;
    }
    var act = t.dataset.act;
    if (act === "menu") {
      state.menuOpen = !state.menuOpen;
      syncMenu();
      return;
    }
    if (act === "mute") {
      if (window.HS && typeof HS.toggleMute === "function") HS.toggleMute();
      else HSAudio.setMuted(!HSAudio.isMuted());
      render();
      return;
    }
    if (act === "band") { state.menuOpen = false; state.band = null; state.screen = "picker"; render(); return; }
    if (act === "stamps") { state.menuOpen = false; state.screen = "stamps"; render(); return; }
    if (act === "hub") { state.screen = "hub"; HSAudio.stopTalk(); render(); return; }
    if (act === "baby") { state.screen = "baby"; state.babyOrder = []; render(); return; }
    if (act === "pictures") { state.screen = "pictures"; render(); return; }
    if (act === "songs") { state.screen = "songs"; render(); return; }
    if (act === "timeline") { state.screen = "timeline"; render(); return; }
    if (act === "preamble") {
      state.screen = "preamble";
      state.preambleIndex = 0;
      state.preambleCard = null;
      state.preambleLock = false;
      render();
      return;
    }
    if (act === "presidents") {
      state.screen = "presidents";
      state.presQ = null;
      state.presQueue = null;
      state.presCursor = 0;
      state.presRoster = false;
      state.presPeeked = false;
      state.presLive = "";
      state.presSolved = false;
      render();
      return;
    }
    if (act === "station") { state.screen = "station"; render(); return; }
    if (act === "quiz") {
      state.screen = "quiz";
      state.quizIndex = 0;
      state.quizLock = false;
      state.quizCard = null;
      render();
      return;
    }
    if (act === "talk") {
      HSAudio.talk(decodeURIComponent(t.dataset.text || ""));
      return;
    }
    if (act === "melody") {
      var songs = HS_HISTORY_SONGS;
      var song = songs[0];
      for (var i = 0; i < songs.length; i++) if (songs[i].id === t.dataset.song) song = songs[i];
      HSAudio.playMelody(song.melody);
      return;
    }
    if (t.dataset.song) { state.songId = t.dataset.song; state.screen = "songs"; render(); return; }
    if (t.dataset.station) {
      state.stationId = t.dataset.station;
      state.screen = "station";
      HSAudio.bell();
      render();
      return;
    }
    if (t.dataset.choice !== undefined) {
      if (state.quizLock) return;
      var st = stationById(state.stationId);
      var items = quizzesFor(st);
      var raw = items[state.quizIndex];
      var item = (state.quizCard && state.quizCard.item) || shuffledChoices(raw);
      var pick = Number(t.dataset.choice);
      var live = document.getElementById("live");
      if (pick === item.a) {
        t.classList.add("correct");
        if (live) live.textContent = "Ticket punched. On to the next car.";
        HSAudio.punch();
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
        if (live) live.textContent = "Wrong track. Try another ticket.";
        HSAudio.wrong();
      }
      return;
    }
    if (t.dataset.pic) {
      var pic = stationById(t.dataset.pic);
      if (!pic) return;
      var livePic = document.getElementById("live");
      if (livePic) livePic.textContent = pic.sign;
      HSAudio.talk(pic.sign);
      return;
    }
    if (t.dataset.order) {
      state.babyOrder.push(t.dataset.order);
      var liveOrder = document.getElementById("live");
      if (state.babyOrder.join(",") === "ship,lantern") {
        if (liveOrder) liveOrder.textContent = "Ship, then lantern. That order is set.";
        HSAudio.celebrate();
        if (!state.babyOrderStar) {
          state.babyOrderStar = true;
          HSProgress.addStar();
        }
        state.babyOrder = [];
      } else if (state.babyOrder[0] !== "ship") {
        if (liveOrder) liveOrder.textContent = "Start with the ship.";
        HSAudio.wrong();
        state.babyOrder = [];
      } else if (liveOrder) {
        liveOrder.textContent = "Ship is first. Now the lantern.";
      }
      return;
    }
    if (t.dataset.preamble !== undefined) {
      if (state.preambleLock || !state.preambleCard) return;
      var pItem = state.preambleCard.item;
      var pPick = Number(t.dataset.preamble);
      var livePre = document.getElementById("live");
      if (pPick === pItem.a) {
        if (livePre) livePre.textContent = "That word belongs in the Preamble.";
        HSAudio.punch();
        HSProgress.addStar();
        state.preambleLock = true;
        setTimeout(function () {
          state.preambleIndex += 1;
          state.preambleCard = null;
          state.preambleLock = false;
          if (state.preambleIndex >= preambleItems().length) {
            HSProgress.addStamp("preamble");
            HSAudio.celebrate();
            state.screen = "hub";
          }
          render();
        }, 500);
      } else {
        if (livePre) livePre.textContent = "Try another word from the Preamble.";
        HSAudio.wrong();
      }
      return;
    }
    if (t.dataset.hot) {
      var hot;
      for (var h = 0; h < HS_BABY_HOTS.length; h++) if (HS_BABY_HOTS[h].id === t.dataset.hot) hot = HS_BABY_HOTS[h];
      if (!hot) return;
      state.babyFound[hot.id] = true;
      if (HSAudio[hot.sound]) HSAudio[hot.sound]();
      HSAudio.talk(hot.talk);
      var all = HS_BABY_HOTS.every(function (x) { return state.babyFound[x.id]; });
      if (all) {
        HSProgress.addStamp("columbus");
        HSProgress.addTicket("columbus");
        HSAudio.celebrate();
        var live2 = document.getElementById("live");
        if (live2) live2.textContent = "First-ride stamp earned!";
      }
      t.classList.add("found");
      return;
    }
    if (t.dataset.tl) {
      state.timelinePick.push(t.dataset.tl);
      t.disabled = true;
      var dest = document.getElementById("tl-dest");
      if (dest) dest.appendChild(t.cloneNode(true));
      return;
    }
    if (act === "tl-check") {
      var live3 = document.getElementById("live");
      var ok = state.timelinePick.join(",") === (state.timelineAnswer || []).join(",");
      if (ok) {
        if (live3) live3.textContent = "The cars are in time order. Stamp earned.";
        HSAudio.celebrate();
        HSProgress.addStamp("timeline");
        HSProgress.addStar();
      } else {
        if (live3) live3.textContent = "Not yet. Reset your eyes and try the order again.";
        HSAudio.wrong();
        state.screen = "timeline";
        setTimeout(render, 700);
      }
      return;
    }
    if (t.dataset.presGuess) {
      if (!state.presQ) return;
      if (t.dataset.presGuess === state.presQ.a) {
        if (!state.presPeeked && !state.presSolved) {
          state.presSolved = true;
          HSAudio.celebrate();
          HSProgress.addStar();
        }
        state.presLive = "Correct. Next president.";
        state.presCursor += 1;
        state.presQ = null;
        state.presPeeked = false;
      } else {
        state.presLive = "Not that one. Try a nearby name or number.";
        HSAudio.wrong();
      }
      render();
      return;
    }
    if (act === "pres-reveal") {
      if (!state.presQ) return;
      state.presPeeked = true;
      state.presRoster = true;
      state.presLive = state.presQ.a;
      HSAudio.talk(state.presQ.a);
      render();
      return;
    }
  });

  if (document.documentElement.dataset.runner !== "1") {
    var standaloneBase = new URL("./", location.href).href;
    document.documentElement.dataset.appBase = document.documentElement.dataset.appBase || standaloneBase;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {});
    }
  }

  state.band = readBand();
  var week = qs().get("week");
  if (state.band === "baby" && !week) {
    state.screen = "baby";
  } else if (pictureBand()) {
    state.screen = "pictures";
  } else if (state.band && week) {
    var match = HS_HISTORY_STATIONS.filter(function (s) { return String(s.week) === String(week); })[0];
    if (match && hsBandAtLeast(state.band, match.min)) {
      state.stationId = match.id;
      state.screen = "station";
    }
  }
  document.body.className = state.band ? "band-" + state.band : "";

  function onViewportChange() {
    if (!isNarrow()) state.menuOpen = false;
    syncMenu();
    document.querySelectorAll("details.fold").forEach(function (el) {
      el.open = !isNarrow() || inRunner();
    });
  }
  var layoutMq = window.matchMedia("(max-width: 639px)");
  if (layoutMq.addEventListener) layoutMq.addEventListener("change", onViewportChange);
  else if (layoutMq.addListener) layoutMq.addListener(onViewportChange);

  document.addEventListener("keydown", function (ev) {
    if (ev.key !== "Escape" || !state.menuOpen) return;
    state.menuOpen = false;
    syncMenu();
  });

  document.addEventListener("pointerdown", function (ev) {
    if (!state.menuOpen || !isNarrow()) return;
    var node = ev.target;
    if (node && node.closest && node.closest("#desk-menu, #desk-menu-btn")) return;
    state.menuOpen = false;
    syncMenu();
  });

  render();
})();
