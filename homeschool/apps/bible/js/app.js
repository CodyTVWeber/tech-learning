(function () {
  const BANDS = ["baby", "toddler", "preschool", "early", "primary", "upper"];
  const BAND_BLURB = {
    baby: "Listen, tap a sheep, hear a short verse.",
    toddler: "Short verses, one missing word, story pictures.",
    preschool: "Fill the blank, first books, kind neighbors.",
    early: "Hide the word in your heart. Gospels and the Law.",
    primary: "Longer verses, all sixty-six books, character flock.",
    upper: "Passages, story order, and the whole hillside."
  };
  const KEY_BAND = "hs.band";

  function progressKey() {
    if (window.HS && typeof HS.progressKey === "function") return HS.progressKey("bible");
    return "hs.progress.standalone.bible";
  }

  const $ = (sel, el) => (el || document).querySelector(sel);
  const appEl = $("#app");

  let memCursor = 0;
  let storyQuizAt = 1;
  let onboardStep = 0;
  let gateHint = "";
  let gateUnit = null;
  let clearFlash = null;
  let menuOpen = false;

  function params() {
    return new URLSearchParams(location.search);
  }
  function hashScreen() {
    const h = (location.hash || "#journey").replace("#", "");
    return h || "journey";
  }
  function go(screen) {
    const target = String(screen || "journey");
    menuOpen = false;
    if (hashScreen() === target) render();
    else location.hash = target;
    window.scrollTo(0, 0);
  }

  function loadProg() {
    try {
      return JSON.parse(localStorage.getItem(progressKey()) || "{}") || {};
    } catch (e) {
      return {};
    }
  }
  function saveProg(p) {
    p.updatedAt = Date.now();
    localStorage.setItem(progressKey(), JSON.stringify(p));
  }
  function reduceMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function prog() {
    const p = loadProg();
    p.sheep = p.sheep || [];
    p.lanterns = p.lanterns || 0;
    p.stars = p.stars || 0;
    p.done = p.done || { memory: {}, stories: {}, books: {}, character: {} };
    p.done.memory = p.done.memory || {};
    p.done.stories = p.done.stories || {};
    p.done.books = p.done.books || {};
    p.done.character = p.done.character || {};
    p.translation = p.translation === "web" ? "web" : "kjv";
    p._band = band() || "early";
    if (!p.journey && window.BibleJourney) {
      BibleJourney.writeInto(p, BibleJourney.empty());
    }
    return p;
  }
  function setProg(mut) {
    const p = prog();
    mut(p);
    saveProg(p);
  }
  function journeyOf(p) {
    return window.BibleJourney ? BibleJourney.read(p || prog()) : { xp: 0, streak: 0, onboarded: false };
  }

  function band() {
    const q = params().get("band");
    if (q && BANDS.includes(q)) return q;
    const stored = localStorage.getItem(KEY_BAND);
    if (stored && BANDS.includes(stored)) return stored;
    return null;
  }
  function setBand(b) {
    localStorage.setItem(KEY_BAND, b);
    const url = new URL(location.href);
    url.searchParams.set("band", b);
    history.replaceState({}, "", url);
    document.body.className = "band-" + b;
  }

  function okFor(item, b) {
    const list = item.bands || (item.minBand ? BANDS.slice(BANDS.indexOf(item.minBand)) : BANDS);
    return list.includes(b);
  }
  function versesFor(b) {
    return BIBLE.verses.filter((v) => okFor(v, b));
  }
  function storiesFor(b) {
    return BIBLE.stories.filter((s) => okFor(s, b)).sort((a, c) => a.order - c.order);
  }
  function booksFor(b) {
    const all = BIBLE.books;
    if (b === "baby") return all.filter((x) => ["Genesis", "Matthew", "Psalms"].includes(x.name));
    if (b === "toddler") return all.filter((x) => x.n <= 5 || ["Matthew", "Mark", "Luke", "John", "Psalms", "Proverbs"].includes(x.name));
    if (b === "preschool") return all.filter((x) => x.n <= 5 || ["Matthew", "Mark", "Luke", "John", "Acts", "Psalms", "Proverbs"].includes(x.name));
    if (b === "early") {
      return all.filter((x) =>
        (x.testament === "OT" && (x.group === "Law" || x.group === "History")) ||
        x.group === "Gospels" ||
        ["Psalms", "Proverbs", "Acts"].includes(x.name)
      );
    }
    return all;
  }
  function qualitiesFor(b) {
    return BIBLE.qualities.filter((q) => okFor(q, b));
  }
  function verseById(id) {
    return BIBLE.verses.find((v) => v.id === id);
  }
  function url(path) {
    if (window.HS && window.HS.url) return HS.url(path);
    const base = document.documentElement.dataset.appBase || document.baseURI;
    return new URL(path, base).href;
  }
  function img(key) {
    return url(BIBLE.images[key] || BIBLE.images.hillside);
  }
  function textOf(v, p) {
    return (p.translation === "web" ? v.web : v.kjv) || v.kjv;
  }
  function esc(text) {
    return String(text == null ? "" : text).replace(/[&<>"]/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  }

  function mascot(pose, extra, opts) {
    if (window.BibleMascot && BibleMascot.wrap) return BibleMascot.wrap(pose, extra, opts);
    return "";
  }

  const SUBJECT = "bible";
  const LEAD_ID = "lion";

  function buddyRoster() {
    if (!window.HSBuddy || !window.BibleMascot) return [];
    const M = BibleMascot;
    const names = {
      lion: "Lion",
      lamb: "Lamb",
      donkey: "Donkey",
      dove: "Dove"
    };
    const guests = Object.keys(M.GUESTS || {}).map((id) => ({
      id: id,
      label: names[id] || id,
      defaultName: names[id] || id,
      sitSrc: M.guestSrc(id, "sit")
    }));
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
    if (!window.HSBuddy || !window.BibleMascot) {
      return { characterId: LEAD_ID, name: "Lion", isLead: true };
    }
    return HSBuddy.resolve(SUBJECT, buddyRoster(), LEAD_ID);
  }
  /* Chosen journey buddy for greetings, map lead, and celebrations (not live play). */
  function journeyBuddy(pose, extra) {
    const pick = journeyPick();
    if (pick.isLead) return mascot(pose, extra);
    let usePose = pose;
    if (BibleMascot.guestPose && !BibleMascot.guestPose(pose)) usePose = "sit";
    return mascot(usePose, extra, { guest: pick.characterId });
  }
  function companionBadge() {
    if (!window.HSBuddy || !window.BibleMascot) return "";
    const pick = journeyPick();
    const src = pick.isLead
      ? BibleMascot.poseSrc("sit")
      : BibleMascot.guestSrc(pick.characterId, "sit");
    return HSBuddy.badgeHTML({
      src: src,
      name: pick.name,
      alt: pick.name,
      kicker: "Hillside buddy"
    });
  }
  let buddyRedraw = null;
  function openBuddyPicker() {
    if (!window.HSBuddy || !window.BibleMascot) return;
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


  function guestOpts(guest) {
    if (!guest) return undefined;
    return { guest: guest };
  }

  function guestForUnit(unitId) {
    if (BibleJourney && BibleJourney.guestForUnit) return BibleJourney.guestForUnit(unitId) || "";
    return "";
  }

  function guestForItem(item) {
    if (BibleJourney && BibleJourney.guestForItem) return BibleJourney.guestForItem(item) || "";
    return "";
  }

  function hideCelebrate() {
    const el = $("#celebrate");
    if (!el) return;
    el.classList.remove("show");
    el.hidden = true;
    clearFlash = null;
  }

  function celebrateFlash(title, sub, pose, opts) {
    opts = opts || {};
    clearFlash = {
      title: title,
      sub: sub || "",
      pose: pose || "cheer",
      unit: !!opts.unit,
      progress: opts.progress || null,
      guest: opts.guest || "",
      lessonId: opts.lessonId || ""
    };
    const el = $("#celebrate");
    if (!el) return;
    const kicker = $("#celebrate-kicker");
    if (kicker) kicker.textContent = opts.unit ? "Unit complete" : (opts.retry ? "Keep going" : "Lesson clear");
    $("#celebrate-title").textContent = title;
    $("#celebrate-sub").textContent = sub || "";
    const host = el.querySelector(".celebrate-mascot");
    if (host) host.innerHTML = journeyBuddy(pose || "cheer") + companionBadge();
    const artHost = $("#celebrate-art");
    if (artHost) {
      const art = (!opts.retry && opts.lessonId) ? lessonArtImg(opts.lessonId, "lesson-clear-png", 96) : "";
      artHost.innerHTML = art ? `<div class="lesson-clear-art">${art}</div>` : "";
      artHost.hidden = !art;
    }
    const meter = $("#celebrate-meter");
    const fill = $("#celebrate-meter-fill");
    const label = $("#celebrate-meter-label");
    if (meter && opts.progress && opts.progress.total) {
      const pct = Math.max(0, Math.min(1, (opts.progress.silver || opts.progress.done || 0) / opts.progress.total));
      meter.hidden = false;
      meter.setAttribute("aria-valuemax", String(opts.progress.total));
      meter.setAttribute("aria-valuenow", String(opts.progress.silver || opts.progress.done || 0));
      if (fill) fill.style.setProperty("--fill-scale", String(pct));
      if (label) {
        label.textContent = (opts.progress.silver || opts.progress.done || 0) + " of " +
          opts.progress.total + " Silver+";
      }
    } else if (meter) {
      meter.hidden = true;
    }
    const stop = $("#celebrate-stop");
    if (stop) stop.hidden = !opts.unit;
    const cont = $("#celebrate-continue");
    if (cont) cont.textContent = opts.unit ? "Continue" : "Continue";
    el.hidden = false;
    el.classList.add("show");
    /* Peak-end: hold until Continue (and Stop on unit win). No auto-dismiss. */
  }

  function recordClear(item, rewardKind) {
    setProg((p) => {
      const result = BibleJourney ? BibleJourney.markCleared(p, item) : { xpGain: 0 };
      if (window.BibleHistory && item) {
        BibleHistory.push(p, {
          id: item.id,
          title: item.title,
          kind: item.kind,
          xp: result.xpGain || 0
        });
      }
      p._lastClear = result;
    });
    const p = prog();
    const result = p._lastClear || {};
    const progress = result.unitProgress || null;
    if (result.unitFinished) {
      celebrateFlash(
        result.unitFinished.title,
        "Savor it — then continue or pause.",
        "celebrate",
        {
          unit: true,
          progress: progress,
          guest: guestForUnit(result.unitFinished.id),
          lessonId: item && item.id
        }
      );
      return result;
    }
    let sub = "";
    if (rewardKind === "sheep") {
      sub = result.xpGain ? ("+" + result.xpGain + " XP · a sheep came home") : "A sheep came home.";
    } else if (rewardKind === "lantern") {
      sub = result.xpGain ? ("+" + result.xpGain + " XP · a lantern is lit") : "A lantern is lit.";
    } else if (rewardKind === "star") {
      sub = result.xpGain ? ("+" + result.xpGain + " XP · a star hangs") : "A star over the fold.";
    } else {
      sub = result.xpGain ? ("+" + result.xpGain + " XP") : "";
    }
    celebrateFlash("Lesson clear", sub, result.tier === "gold" ? "cheer" : "cheer", {
      progress: progress,
      guest: guestForItem(item),
      lessonId: item && item.id
    });
    return result;
  }

  function gatherSheep(id) {
    setProg((p) => {
      if (!p.sheep.includes(id)) p.sheep.push(id);
      p.done.memory[id] = true;
    });
    HillSFX.bleat();
    HillSFX.chime();
    const item = { id: "mem-" + id, title: (verseById(id) || {}).ref || id, kind: "memory", contentId: id, unitId: 1 };
    recordClear(item, "sheep");
  }
  function addLantern(storyId) {
    setProg((p) => {
      p.lanterns += 1;
      if (storyId) p.done.stories[storyId] = true;
    });
    HillSFX.lantern();
    const item = storyId
      ? { id: "story-" + storyId, title: (BIBLE.stories.find((s) => s.id === storyId) || {}).title || storyId, kind: "stories", contentId: storyId, unitId: 2 }
      : { id: "story-quiz-" + storyQuizAt, title: "Story quiz", kind: "stories", contentId: "quiz", unitId: 2 };
    recordClear(item, "lantern");
  }
  function addStar(bookOrQual, kind) {
    setProg((p) => {
      p.stars += 1;
      if (kind === "book" && bookOrQual) p.done.books[bookOrQual] = true;
      if (kind === "character" && bookOrQual) p.done.character[bookOrQual] = true;
    });
    HillSFX.star();
    let item;
    if (kind === "character") {
      item = { id: "qual-" + bookOrQual, title: (BIBLE.qualities.find((q) => q.id === bookOrQual) || {}).name || bookOrQual, kind: "character", contentId: bookOrQual, unitId: 4 };
    } else {
      item = {
        id: "book-" + String(bookOrQual || "fold").toLowerCase().replace(/\s+/g, "-"),
        title: bookOrQual || "Book fold",
        kind: "books",
        contentId: bookOrQual,
        unitId: 3
      };
    }
    recordClear(item, "star");
  }

  function setMenu(open) {
    menuOpen = !!open;
    const drawer = $("#hill-menu");
    const backdrop = $(".menu-backdrop");
    if (!drawer) return;
    drawer.hidden = !open;
    if (backdrop) backdrop.hidden = !open;
    document.querySelectorAll(".menu-btn").forEach((b) => {
      b.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.body.classList.toggle("menu-open", !!open);
  }

  function menuBtn(where) {
    const slot = where || "mast";
    return `<button type="button" class="menu-btn menu-btn-${slot}" data-act="menu" aria-label="Menu" aria-expanded="${menuOpen ? "true" : "false"}" aria-controls="hill-menu">
      <span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>
    </button>`;
  }

  function menuPanel(screen) {
    const b = band();
    const label = (BIBLE.bands.find((x) => x.id === b) || {}).label || "";
    return `<div class="menu-backdrop" data-act="closemenu" ${menuOpen ? "" : "hidden"}></div>
      <nav id="hill-menu" class="menu-drawer" ${menuOpen ? "" : "hidden"} role="dialog" aria-modal="true" aria-label="Hillside menu">
        <div class="menu-head">
          <p>Hillside paths</p>
          <button type="button" class="btn action-btn" data-act="closemenu" aria-label="Close menu">Close</button>
        </div>
        <div data-hs-pwa-slot class="hs-pwa-slot"></div>
        <button type="button" data-go="journey" class="${screen === "journey" ? "on" : ""}">Journey map</button>
        <button type="button" data-go="memory">Memory pasture</button>
        <button type="button" data-go="stories">Stories</button>
        <button type="button" data-go="books">Books</button>
        <button type="button" data-go="character">Heart</button>
        <button type="button" data-go="history">Past results</button>
        <button type="button" data-act="reband">Change path${label ? " · " + esc(label) : ""}</button>
        ${window.HSBuddy ? HSBuddy.menuButtonHTML("bible-buddy-pick", "Pick your character") : ""}
      </nav>`;
  }

  function mapHud(p, j) {
    const path = BibleJourney ? BibleJourney.pathProgress(j, band(), p) : { done: 0, total: 1, pct: 0 };
    return `<div class="map-hud" role="group" aria-label="Journey status">
      <span class="streak-chip" aria-label="Day streak ${esc(j.streak || 0)}"><span class="streak-mark" aria-hidden="true"></span>${esc(j.streak || 0)}</span>
      <span class="xp-chip">XP ${esc(j.xp || 0)}</span>
      <div class="hud-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${esc(path.total)}" aria-valuenow="${esc(path.done)}" aria-label="Path progress ${esc(path.pct)} percent">
        <span class="hud-progress-fill" style="--fill-scale:${esc((path.pct || 0) / 100)}"></span>
        <span class="hud-progress-label">${esc(path.done)}/${esc(path.total)}</span>
      </div>
      <button type="button" class="hud-history" data-go="history" aria-label="Past results and trophies" title="Past results">
        <svg class="hud-trophy" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 3h10v5a5 5 0 0 1-10 0V3z" fill="#4a3424"/><path d="M5 5H3a3 3 0 0 0 3 5M19 5h2a3 3 0 0 1-3 5" fill="none" stroke="#4a3424" stroke-width="1.8"/><rect x="10.5" y="13" width="3" height="4" fill="#4a3424"/><rect x="7" y="17" width="10" height="2.5" rx="1" fill="#4a3424"/></svg>
      </button>
    </div>`;
  }

  function fold(kind, title, inner) {
    const wide = window.matchMedia && window.matchMedia("(min-width: 720px)").matches;
    return `<details class="fold ${kind}"${wide ? " open" : ""}>
      <summary>${title}</summary>
      <div class="fold-body">${inner}</div>
    </details>`;
  }
  function folioRule() {
    return `<p class="rule" aria-hidden="true"></p>`;
  }
  function verseCard(ref, body, id) {
    const attr = id ? ` id="${id}"` : "";
    const cite = ref ? `<p class="ref">${ref}</p>` : "";
    return `<figure class="verse-card">${cite}<p class="verse"${attr}>${body}</p></figure>`;
  }

  function studyShell(inner) {
    const screen = hashScreen();
    return `<div class="app study-app">
      <header class="mast study-mast">
        <button type="button" class="home-back action-btn" data-go="journey" aria-label="Back to journey">Map</button>
        <div class="mast-copy">
          <p class="kicker">Shepherd’s Hillside</p>
          <h1 class="visually-hidden">Shepherd’s Hillside</h1>
        </div>
        ${menuBtn("mast")}
      </header>
      <main id="stage" class="study-stage">${menuBtn("dock")}${inner}<p class="colophon">Untested, awaiting parent test.</p></main>
      ${menuPanel(screen)}
    </div>`;
  }

  function sheepSvg() {
    const p = prog();
    const count = Math.min(p.sheep.length, 12);
    let html = '<div class="flock" aria-label="gathered sheep">';
    for (let i = 0; i < count; i++) {
      html += '<div class="sheep" title="gathered sheep"><span class="wool"></span><span class="head"></span><span class="leg a"></span><span class="leg b"></span></div>';
    }
    if (!count) html += '<p class="tiny">No sheep yet. Memorize a verse and they will wander in.</p>';
    html += "</div>";
    return html;
  }

  function windSvg(count) {
    const n = Math.max(1, Number(count) || 1);
    const h = 28 + n * 108;
    const pts = [];
    let i;
    for (i = 0; i < n; i++) {
      const side = i % 4;
      const x = side === 0 ? 72 : (side === 2 ? 228 : 150);
      const y = 46 + i * 108;
      pts.push([x, y]);
    }
    let d = "M " + pts[0][0] + " " + pts[0][1];
    for (i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const cy = (prev[1] + cur[1]) / 2;
      d += " C " + prev[0] + " " + cy + ", " + cur[0] + " " + cy + ", " + cur[0] + " " + cur[1];
    }
    return '<svg class="unit-wind" viewBox="0 0 300 ' + h + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '"/></svg>';
  }

  function mapLandmarks() {
    return `<div class="map-landmarks" aria-hidden="true">
      <svg class="landmark landmark-hills" viewBox="0 0 360 120" preserveAspectRatio="none">
        <path d="M0 90 Q40 40 90 70 T180 50 T270 75 T360 40 V120 H0 Z" fill="#3f4a32" opacity="0.35"/>
        <path d="M0 100 Q60 55 120 85 T240 60 T360 90 V120 H0 Z" fill="#4a3424" opacity="0.28"/>
      </svg>
      <svg class="signpost sign-a" viewBox="0 0 24 24" width="18" height="18"><path d="M12 2l2.2 6.8H21l-5.4 4 2.1 6.7L12 15.8 6.3 19.5l2.1-6.7L3 8.8h6.8z" fill="#8a6a32"/></svg>
      <svg class="signpost sign-b" viewBox="0 0 24 24" width="18" height="18"><path d="M6 3v18M6 4h10l-2 3 2 3H6" fill="none" stroke="#8a6a32" stroke-width="2"/><circle cx="6" cy="21" r="1.5" fill="#8a6a32"/></svg>
      <span class="map-flag flag-a"></span>
      <span class="map-flag flag-b"></span>
    </div>`;
  }

  /* Per-lesson transparent PNGs on the map and lesson headers. Still — no float/wobble. */
  const LESSON_ART = {
    "welcome-fold": 1,
    "mem-gen1-1": 1, "mem-num6-24": 1, "mem-ps23-1": 1, "mem-ps100-1": 1,
    "mem-gen1-3": 1, "mem-ps23-2": 1, "mem-ps56-3": 1, "mem-ex20-12": 1,
    "mem-ps19-1": 1, "mem-gen1-27": 1, "mem-deut6-5": 1, "mem-josh1-9": 1,
    "mem-1sam16-7": 1,
    "story-creation": 1, "story-birth": 1, "story-lost-sheep": 1, "story-noah": 1,
    "story-exodus": 1, "story-david-goliath": 1, "story-jonah": 1, "story-storm": 1,
    "story-abraham": 1, "story-joseph": 1, "story-moses": 1, "story-joshua": 1,
    "story-samuel": 1, "story-fall": 1, "story-isaac": 1, "story-jacob": 1,
    "book-genesis": 1, "book-psalms": 1, "book-matthew": 1, "book-exodus": 1,
    "book-leviticus": 1, "book-numbers": 1, "book-deuteronomy": 1, "book-quiz": 1,
    "book-proverbs": 1, "book-mark": 1, "book-john": 1, "book-1-samuel": 1,
    "book-1-chronicles": 1, "book-esther": 1, "book-2-kings": 1, "book-isaiah": 1,
    "book-nahum": 1, "book-romans": 1, "book-titus": 1,
    "qual-love": 1, "qual-joy": 1, "qual-peace": 1, "qual-kindness": 1,
    "qual-gratitude": 1, "qual-obedience": 1, "qual-patience": 1, "qual-goodness": 1,
    "qual-gentleness": 1, "qual-courage": 1, "qual-faith": 1
  };

  function lessonArtSrc(id) {
    if (!id || !LESSON_ART[String(id)]) return "";
    return url("assets/lessons/" + encodeURIComponent(String(id)) + ".png");
  }

  function lessonArtImg(id, extraClass, size) {
    const src = lessonArtSrc(id);
    if (!src) return "";
    const dim = size || 72;
    return `<img class="lesson-art${extraClass ? " " + extraClass : ""}" src="${src}" alt="" width="${dim}" height="${dim}" decoding="async" loading="eager" draggable="false">`;
  }

  function nodeCheckMark() {
    return `<img class="node-check" src="${url("assets/ui/ui-check-badge.png")}" width="28" height="28" alt="" decoding="async">`;
  }

  function nodeLockMark() {
    return `<img class="node-lock" src="${url("assets/ui/ui-lock.png")}" width="16" height="16" alt="" decoding="async">`;
  }

  function nodeBadgeHtml(item, done, locked) {
    const state = locked ? "locked" : (done ? "done" : "open");
    const art = lessonArtImg(item && item.id, "node-art", 60);
    if (!art) {
      if (state === "locked") return `<span class="node-badge is-locked">${nodeLockMark()}</span>`;
      return `<span class="node-badge">${state === "done" ? nodeCheckMark() : "·"}</span>`;
    }
    return `<span class="node-badge${state === "locked" ? " is-locked" : ""}${state === "done" ? " is-done" : ""}${item && item.unitFinale ? " is-finale" : ""}">${art}${state === "done" ? nodeCheckMark() : ""}${state === "locked" ? `<span class="node-lock-chip" aria-hidden="true">${nodeLockMark()}</span>` : ""}</span>`;
  }

  function lessonHeadHtml(lessonId, kicker, titleHtml, leadHtml) {
    const art = lessonArtImg(lessonId, "lesson-head-art", 96);
    return `<div class="lesson-head">${art}<div>${kicker ? `<p class="kicker folio-index">${kicker}</p>` : ""}${titleHtml || ""}${leadHtml || ""}</div></div>`;
  }

  function bookLessonId(name) {
    return "book-" + String(name || "").toLowerCase().replace(/\s+/g, "-");
  }

  function openItem(item) {
    if (!item) return go("journey");
    if (item.kind === "welcome") {
      setProg((p) => {
        const j = BibleJourney.read(p);
        j.introSeen = true;
        BibleJourney.writeInto(p, j);
        BibleJourney.markCleared(p, item);
      });
      celebrateFlash("Welcome to the fold", "The hillside is ready.", "wave", { lessonId: "welcome-fold" });
      go("journey");
      return;
    }
    if (item.kind === "memory") {
      const list = versesFor(band());
      const idx = list.findIndex((v) => v.id === item.contentId);
      memCursor = idx >= 0 ? idx : 0;
      go("memory");
      return;
    }
    if (item.kind === "stories") {
      go("story/" + item.contentId);
      return;
    }
    if (item.kind === "books") {
      go("book/" + encodeURIComponent(item.contentId));
      return;
    }
    if (item.kind === "bookquiz") {
      go("bookquiz");
      return;
    }
    if (item.kind === "character") {
      go("qual/" + item.contentId);
      return;
    }
    go("journey");
  }

  function picker() {
    const buttons = BIBLE.bands.map((b) =>
      `<button type="button" data-band="${b.id}" class="path path-${b.id}${b.id === "upper" ? " summit" : ""}"><strong>${b.label}</strong><span>${BAND_BLURB[b.id]}</span></button>`
    ).join("");
    appEl.innerHTML = `<div class="app pick">
      <main id="stage" class="onboard-stage">
        <div class="panel journey-sheet">
          ${mascot("wave", "mascot-hero")}
          <p class="kicker">Choose a path</p>
          <h2>How high is this climb?</h2>
          ${folioRule()}
          <p class="lead">Paths use stage names, not marks. You can change this later.</p>
          <div class="picker">${buttons}</div>
          <p class="colophon">Untested, awaiting parent test.</p>
        </div>
      </main>
    </div>`;
  }

  function onboard() {
    const step = onboardStep;
    const pick = journeyPick();
    const greetCta =
      window.HSBuddy && step <= 0
        ? HSBuddy.greetingCTAHTML("bible-buddy-greet")
        : "";
    let body = "";
    if (step <= 0) {
      body = `${journeyBuddy("wave", "mascot-hero")}
        <p class="onboard-kicker">Hi</p>
        <p class="lead">Walk the hillside with ${esc(pick.name)}. Hide a verse. Gather sheep. Light lanterns.</p>
        ${greetCta}
        <button type="button" class="btn-primary" data-act="onboard-next">Continue</button>`;
    } else if (step === 1) {
      body = `${journeyBuddy("sit")}
        <p class="onboard-kicker">Daily goal</p>
        <div class="goal-row" role="group" aria-label="Daily goal">
          <button type="button" class="goal-card" data-act="onboard-goal" data-goal="3"><strong>3</strong><small>min</small></button>
          <button type="button" class="goal-card" data-act="onboard-goal" data-goal="5"><strong>5</strong><small>min</small></button>
          <button type="button" class="goal-card" data-act="onboard-goal" data-goal="10"><strong>10</strong><small>min</small></button>
        </div>`;
    } else {
      body = `${journeyBuddy("wave")}
        <p class="onboard-kicker">Ready?</p>
        <p class="lead">Start on the scenic map. ${esc(pick.name)} waits at the bends.</p>
        <button type="button" class="btn-primary" data-act="onboard-done">Open the map</button>`;
    }
    appEl.innerHTML = `<div class="app">
      <header class="mast map-mast">
        ${menuBtn("mast")}
        <div class="mast-copy">
          <p class="kicker">Shepherd’s Hillside</p>
          <h1 class="visually-hidden">Welcome</h1>
        </div>
      </header>
      <main id="stage" class="onboard-stage">
        <div class="sheet journey-sheet" id="onboard">
          ${menuBtn("dock")}
          <button type="button" class="onboard-skip" data-act="onboard-skip">Skip</button>
          ${body}
          <p class="colophon">Untested, awaiting parent test.</p>
        </div>
      </main>
      ${menuPanel("onboard")}
    </div>`;
  }

  function finishOnboard(goal) {
    setProg((p) => {
      const j = BibleJourney.read(p);
      j.onboarded = true;
      j.introSeen = true;
      if (goal) j.dailyGoal = Number(goal) || 5;
      BibleJourney.writeInto(p, j);
    });
    go("journey");
  }

  function journeyView() {
    const p = prog();
    const j = journeyOf(p);
    if (!j.onboarded) {
      onboard();
      return;
    }
    const b = band();
    const units = BibleJourney.unitsForBand(b);
    const rec = BibleJourney.nextRecommended(j, b, p);
    const review = BibleJourney.foldCheck(j, b, p);
    const activeId = rec && rec.item ? rec.item.id : "";
    let reviewHtml = "";
    if (review && review.items && review.items.length) {
      reviewHtml = `<section class="journey-unit is-review" data-unit="review" aria-label="Fold check">
        <header class="unit-banner unit-tone-1">
          <span class="unit-num">↻</span>
          <strong>Fold check</strong>
          <span class="unit-tally">${review.items.length}</span>
        </header>
        <p class="review-teaser">${esc(review.reason)}</p>
        <ol class="unit-nodes">`;
      review.items.forEach((item, idx) => {
        const side = ["is-left", "is-mid", "is-right"][idx % 3];
        reviewHtml += `<li class="journey-node ${side} is-review" data-state="review" data-id="${esc(item.id)}">
          ${idx === 0 ? `<div class="journey-mascot perch">${mascot("encourage")}</div>` : ""}
          <button type="button" class="node-btn is-review" data-act="pick-node" data-id="${esc(item.id)}" data-unit="${item.unitId}" aria-label="Review ${esc(item.title)}">
            <span class="start-pill">REVIEW</span>
            ${nodeBadgeHtml(item, true, false)}
            <span class="node-title">${esc(item.title)}</span>
          </button>
        </li>`;
      });
      reviewHtml += "</ol></section>";
    }
    let unitsHtml = reviewHtml;
    units.forEach((unit) => {
      const unlocked = BibleJourney.unitUnlocked(j, unit.id, b, p);
      const tally = BibleJourney.unitTally(j, unit.id, b, p);
      const items = BibleJourney.itemsForUnit(unit.id, b);
      const unitGuest = guestForUnit(unit.id);
      unitsHtml += `<section class="journey-unit${unlocked ? "" : " is-locked"}" data-unit="${unit.id}"${unitGuest ? ` data-guest="${esc(unitGuest)}"` : ""}>
        <header class="unit-banner unit-tone-${unit.tone != null ? unit.tone : (unit.id % 4)}">
          <span class="unit-num">${unit.id}</span>
          <strong>${esc(unit.title)}</strong>
          <span class="unit-tally">${tally.done}/${tally.total}</span>
        </header>
        ${windSvg(items.length)}
        <ol class="unit-nodes">`;
      items.forEach((item, idx) => {
        const done = BibleJourney.isCleared(j, item, p);
        const locked = !unlocked;
        const active = !locked && !done && item.id === activeId;
        const side = ["is-left", "is-mid", "is-right", "is-mid"][idx % 4];
        const state = locked ? "locked" : (done ? "done" : (active ? "active" : "open"));
        const perchGuest = guestForItem(item) || unitGuest;
        const perch = (idx === 1 || idx === items.length - 1) && !locked
          ? `<div class="journey-mascot perch">${mascot(done ? "cheer" : "sit", "", guestOpts(perchGuest))}</div>`
          : "";
        unitsHtml += `<li class="journey-node ${side} is-${state}${item.unitFinale ? " is-finale" : ""}" data-state="${state}" data-id="${esc(item.id)}"${perchGuest ? ` data-guest="${esc(perchGuest)}"` : ""}>
          ${perch}
          <button type="button" class="node-btn" data-act="${locked ? "lesson-gate" : "pick-node"}" data-id="${esc(item.id)}" data-unit="${unit.id}" aria-label="${esc(item.title)}${locked ? ". Locked" : ""}">
            ${active ? '<span class="start-pill">START</span>' : ""}
            ${nodeBadgeHtml(item, done, locked)}
            <span class="node-title">${esc(item.title)}</span>
            <span class="node-state visually-hidden">${locked ? "Locked" : (done ? "Completed" : "In progress")}</span>
          </button>
        </li>`;
      });
      unitsHtml += "</ol></section>";
    });

    const gate = gateHint
      ? `<div class="gate-pop" id="gate-pop" role="dialog" aria-label="Locked">
          <p class="gate-hint" id="gate-hint" role="status">${esc(gateHint)}</p>
          ${mascot("encourage")}
          ${gateUnit != null ? `<button type="button" class="testout-btn btn-secondary" data-act="unit-testout" data-unit="${esc(gateUnit)}">Test out</button>` : ""}
          <button type="button" class="btn-secondary" data-act="clear-gate">Back to the path</button>
        </div>`
      : "";

    appEl.innerHTML = `<div class="app journey-app">
      <header class="mast map-mast">
        ${menuBtn("mast")}
        <div class="mast-copy">
          <p class="kicker">Shepherd’s Hillside</p>
          <h1>Journey</h1>
        </div>
        <button type="button" class="band-chip touchy" data-act="reband">${esc((BIBLE.bands.find((x) => x.id === b) || {}).label || b)}</button>
      </header>
      ${mapHud(p, j)}
      <main id="stage" class="journey-stage">
        <div class="journey-sheet sheet" id="journey">
          ${menuBtn("dock")}
          ${mapLandmarks()}
          <div class="journey-lead">
            <button type="button" class="history-link" data-go="history">Past results</button>
            <div class="journey-mascot">${journeyBuddy(j.introSeen ? "sit" : "wave")}</div>
            ${companionBadge()}
          </div>
          <h2 class="visually-hidden">Come, gather the sheep</h2>
          <p class="lead journey-lede">Walk the winding path. Hide a verse. A sheep comes home.</p>
          ${gate}
          <div class="journey-path-wrap">
            <div class="journey-path" id="journey-path">${unitsHtml}</div>
          </div>
          ${fold("extras", "Flock and lanterns", sheepSvg() + `<p class="tiny counts">${p.sheep.length} sheep · ${p.lanterns} lanterns · ${p.stars} stars</p>`)}
          <p class="colophon">Untested, awaiting parent test.</p>
        </div>
      </main>
      ${menuPanel("journey")}
    </div>`;
    gateHint = "";
    gateUnit = null;
  }

  function historyView() {
    const p = prog();
    const hist = BibleHistory ? BibleHistory.read(p) : { recent: [] };
    const j = journeyOf(p);
    const due = BibleJourney ? BibleJourney.foldCheck(j, band(), p) : null;
    const focus = BibleHistory
      ? BibleHistory.focus(hist, due && due.items && due.items[0]
        ? { dueItem: due.items[0], reason: due.reason }
        : {})
      : null;
    const pose = hist.recent && hist.recent.length ? "sit" : "encourage";
    let rows = "";
    if (!hist.recent.length) {
      rows = '<p class="hist-empty" id="hist-empty">Walk a lesson to start building your history.</p>';
    } else {
      rows = '<ol class="hist-list" id="hist-list">';
      hist.recent.slice(0, 20).forEach((run) => {
        rows += `<li class="hist-row">
          <button type="button" class="hist-btn" data-act="history-jump" data-id="${esc(run.id)}" data-kind="${esc(run.kind)}">
            <span class="hist-top"><strong>${esc(run.title)}</strong><span class="hist-score">+${esc(run.xp || 0)} XP</span></span>
            <span class="hist-meta">${esc(run.day)} · ${esc(run.kind)}</span>
          </button>
        </li>`;
      });
      rows += "</ol>";
    }
    appEl.innerHTML = `<div class="app">
      <main id="stage" class="history-stage">
        <div class="sheet journey-sheet" id="history">
          <button type="button" class="btn-secondary" data-go="journey">Back to map</button>
          ${journeyBuddy(pose)}
          ${companionBadge()}
          <h1>Past results</h1>
          <p class="lede">See how you did and jump back onto the path.</p>
          ${focus && focus.run ? `<div class="hist-focus" role="status">
            <p class="celebrate-kicker">What to work on</p>
            <h2 class="hist-focus-title">${esc(focus.run.title)}</h2>
            <p class="hist-focus-reason">${esc(focus.reason)}</p>
            <button type="button" class="btn-primary" data-act="history-jump" data-id="${esc(focus.run.id)}" data-kind="${esc(focus.run.kind)}">Practice again</button>
          </div>` : ""}
          <h2 class="hist-list-title">Recent steps</h2>
          ${rows}
          <p class="colophon">Untested, awaiting parent test.</p>
        </div>
      </main>
      ${menuPanel("history")}
    </div>`;
  }

  function escapeRe(word) {
    return word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  function plainWords(text) {
    return String(text).replace(/[’‘]/g, "'");
  }
  function wordTokens(text) {
    return plainWords(text).match(/[A-Za-z']{4,}/g) || [];
  }
  function hasWord(text, word) {
    if (!word) return false;
    return new RegExp("\\b" + escapeRe(word) + "\\b", "i").test(plainWords(text));
  }
  const BLANK_ALIASES = {
    Saviour: ["Savior", "Saviour"],
    charity: ["love", "charity"],
    gospel: ["gospel", "Good"],
    courage: ["courage", "courageous"],
    joyful: ["joyful", "joy"],
    soft: ["soft", "gentle"],
    also: ["also", "exactly"],
    care: ["care", "worries", "cares"]
  };
  function blankWord(v, text) {
    const hint = v.blank || "";
    const tries = [hint].concat(BLANK_ALIASES[hint] || []);
    for (let i = 0; i < tries.length; i++) {
      if (hasWord(text, tries[i])) return tries[i];
    }
    const stop = /^(that|this|with|from|unto|them|they|shall|thou|thee|your|have|been|into|upon)$/i;
    const words = wordTokens(text).filter((w) => !stop.test(w.replace(/'/g, "")));
    return words[Math.min(2, words.length - 1)] || words[0] || hint || "word";
  }
  function blanked(text, word) {
    const norm = plainWords(text);
    const re = new RegExp("\\b" + escapeRe(word) + "\\b", "i");
    const m = norm.match(re);
    if (!m) return text + ' <span class="blank">____</span>';
    return text.slice(0, m.index) + '<span class="blank">____</span>' + text.slice(m.index + m[0].length);
  }
  function distractors(correct, pool, p) {
    const words = new Set();
    pool.forEach((v) => {
      wordTokens(textOf(v, p)).forEach((w) => {
        if (w.toLowerCase() !== correct.toLowerCase()) words.add(w);
      });
    });
    const arr = Array.from(words);
    const out = [];
    while (out.length < 3 && arr.length) {
      const i = Math.floor(Math.random() * arr.length);
      const w = arr.splice(i, 1)[0];
      if (!out.some((x) => x.toLowerCase() === w.toLowerCase())) out.push(w);
    }
    const choices = [correct, ...out].slice(0, 4);
    for (let i = choices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [choices[i], choices[j]] = [choices[j], choices[i]];
    }
    return choices;
  }

  function memory() {
    const b = band();
    const p = prog();
    const list = versesFor(b);
    if (!list.length) return;
    memCursor = memCursor % list.length;
    const v = list[memCursor];
    const t = textOf(v, p);
    const baby = b === "baby";
    const firstLetters = b === "upper" || b === "primary";
    const word = blankWord(v, t);
    const first = t.split(/\s+/).map((w) => w[0] + w.slice(1).replace(/[A-Za-z]/g, "·")).join(" ");
    const verseHtml = baby
      ? t
      : (firstLetters
        ? `<span class="first-letters">${first}</span>`
        : blanked(t, word));
    const choices = baby ? [] : distractors(word, list, p);
    appEl.innerHTML = studyShell(`
      <section class="panel">
        ${lessonHeadHtml(
          "mem-" + v.id,
          `Memory pasture · ${memCursor + 1} of ${list.length}`,
          `<h2>${esc(v.ref)}</h2>`
        )}
        ${folioRule()}
        ${fold("settings", "Translation", `<div class="toggle">
          <button type="button" class="${p.translation === "kjv" ? "on" : ""}" data-tr="kjv">KJV</button>
          <button type="button" class="${p.translation === "web" ? "on" : ""}" data-tr="web">WEB</button>
        </div>`)}
        <img class="story-art" src="${img(v.img)}" alt="">
        ${verseCard(v.ref, verseHtml, "verse-full")}
        ${baby ? `<p class="tiny">Tap Hear when you are ready to listen. Then tap the sheep when you have heard it.</p>` : `<p class="tiny">${firstLetters ? "First letters hide the words. Hear, then fill the hillside word." : "One word is hidden. Hear the verse, then pick that word."}</p>`}
        <div class="grid ${baby ? "one" : ""}" id="choices">
          ${baby
            ? `<button class="btn lantern wide touchy" type="button" data-sheep="${v.id}">The sheep heard it</button>`
            : choices.map((c) => `<button class="choice touchy" type="button" data-pick="${c.replace(/"/g, "&quot;")}" data-right="${word.replace(/"/g, "&quot;")}">${c}</button>`).join("")}
        </div>
        <div class="grid actions">
          <button class="btn olive touchy" type="button" data-speak="${encodeURIComponent(v.ref + ". " + t)}">Hear</button>
          <button class="btn touchy" type="button" data-reveal="1">Show verse</button>
          <button class="btn touchy" type="button" data-mem="-1">Back</button>
          <button class="btn primary touchy" type="button" data-mem="1">Next pasture</button>
        </div>
      </section>
    `);
  }

  function stories() {
    const b = band();
    const list = storiesFor(b);
    const p = prog();
    const rows = list.map((s, i) => {
      const done = p.done.stories[s.id];
      const n = b === "baby" || b === "toddler" || b === "preschool" ? i + 1 : s.order;
      const chip = lessonArtImg("story-" + s.id, "lesson-chip", 40);
      return `<button class="row ${done ? "done" : ""} touchy" type="button" data-story="${s.id}">
        ${chip}
        <span class="row-copy"><span><span class="num">${n}</span> ${s.title}</span>
        <span class="tiny">${s.ref}</span></span>
      </button>`;
    }).join("");
    appEl.innerHTML = studyShell(`
      <section class="panel">
        <p class="kicker">The path of stories</p>
        <h2>From the first light to the Lamb</h2>
        ${folioRule()}
        <p class="lead">Walk them in order. Original tellings; each one leans on public-domain Scripture.</p>
        <div class="list">${rows}</div>
        ${b === "early" || b === "primary" || b === "upper" ? `<p style="margin-top:12px"><button class="btn-primary" type="button" data-act="storyquiz">What happened next?</button></p>` : ""}
      </section>
    `);
  }

  function storyView(id) {
    const s = BIBLE.stories.find((x) => x.id === id);
    if (!s) return stories();
    const v = verseById(s.verseId);
    const p = prog();
    const t = v ? textOf(v, p) : "";
    const b = band();
    const list = storiesFor(b);
    const at = list.findIndex((x) => x.id === s.id);
    const n = (b === "baby" || b === "toddler" || b === "preschool") && at >= 0 ? at + 1 : s.order;
    appEl.innerHTML = studyShell(`
      <section class="panel">
        ${lessonHeadHtml(
          "story-" + s.id,
          `Story ${n}`,
          `<h2>${esc(s.title)}</h2>`,
          `<p class="ref">${esc(s.ref)}</p>`
        )}
        ${folioRule()}
        <img class="story-art" src="${img(s.img)}" alt="">
        <p class="lead">${s.text}</p>
        ${v ? verseCard("", t) : ""}
        <div class="grid">
          <button class="btn olive touchy" type="button" data-speak="${encodeURIComponent(s.title + ". " + s.text + (t ? " " + s.ref + ". " + t : ""))}">Hear</button>
          <button class="btn lantern touchy" type="button" data-storydone="${s.id}">I walked this path</button>
          <button class="btn-secondary" type="button" data-go="stories">Back to the path</button>
        </div>
      </section>
    `);
  }

  function storyQuiz() {
    const list = storiesFor(band());
    if (list.length < 3) return stories();
    storyQuizAt = Math.min(Math.max(storyQuizAt, 1), list.length - 1);
    const prev = list[storyQuizAt - 1];
    const right = list[storyQuizAt];
    const pool = list.filter((s) => s.id !== right.id && s.id !== prev.id);
    const opts = [right];
    while (opts.length < 3 && pool.length) opts.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    appEl.innerHTML = studyShell(`
      <section class="panel">
        <p class="kicker">What happened next?</p>
        <h2>After “${prev.title}”</h2>
        <div class="list">
          ${opts.map((o) => `<button class="choice touchy" type="button" data-nextstory="${o.id}" data-right="${right.id}">${o.title}</button>`).join("")}
        </div>
        <p style="margin-top:10px"><button class="btn-secondary" type="button" data-go="stories">Back</button></p>
      </section>
    `);
  }

  function books() {
    const b = band();
    const list = booksFor(b);
    const p = prog();
    const groups = {};
    list.forEach((bk) => {
      const k = bk.testament + " · " + bk.group;
      (groups[k] = groups[k] || []).push(bk);
    });
    const blocks = Object.keys(groups).map((g) => {
      const items = groups[g].map((bk) => {
        const chip = lessonArtImg(bookLessonId(bk.name), "lesson-chip", 40);
        return `<button class="row ${p.done.books[bk.name] ? "done" : ""} touchy" type="button" data-book="${bk.name}">
          ${chip}
          <span class="row-copy"><span><span class="num">${bk.n}</span> ${bk.name}</span>
          <span class="tiny">${bk.testament}</span></span>
        </button>`;
      }).join("");
      return `<p class="kicker">${g}</p><div class="list">${items}</div>`;
    }).join("");
    appEl.innerHTML = studyShell(`
      <section class="panel">
        <p class="kicker">The names of the fold</p>
        <h2>Books of the Bible</h2>
        ${folioRule()}
        <p class="lead">${list.length === 66 ? "Sixty-six books, in order." : list.length + " books for this path, in order."} Tap a name, then name the next book.</p>
        <p><button class="btn-primary" type="button" data-act="bookquiz">What comes next?</button></p>
        ${blocks}
      </section>
    `);
  }

  function bookView(name) {
    const bk = BIBLE.books.find((x) => x.name === name);
    if (!bk) return books();
    const list = booksFor(band());
    const idx = list.findIndex((x) => x.name === bk.name);
    const next = idx >= 0 && idx < list.length - 1 ? list[idx + 1] : null;
    let quiz = "";
    if (next) {
      const pool = list.filter((x) => x.name !== next.name && x.name !== bk.name);
      const opts = [next];
      while (opts.length < 3 && pool.length) opts.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
      for (let i = opts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      quiz = `<p class="tiny">Which book comes after ${bk.name}?</p>
        <div class="grid">
          ${opts.map((o) => `<button class="choice touchy" type="button" data-stampbook="${bk.name}" data-nextbook="${o.name}" data-right="${next.name}">${o.name}</button>`).join("")}
        </div>`;
    } else {
      quiz = `<button class="btn lantern wide touchy" type="button" data-bookdone="${bk.name}">This is the last book on this path</button>`;
    }
    appEl.innerHTML = studyShell(`
      <section class="panel">
        ${lessonHeadHtml(
          bookLessonId(bk.name),
          `${esc(bk.testament)} · ${esc(bk.group)} · book ${bk.n}`,
          `<h2>${esc(bk.name)}</h2>`,
          `<p class="lead">${esc(bk.blurb)}</p>`
        )}
        <div class="grid">
          <button class="btn olive touchy" type="button" data-speak="${encodeURIComponent(bk.name + ". " + bk.blurb)}">Hear</button>
          <button class="btn-secondary" type="button" data-go="books">All books</button>
        </div>
        ${quiz}
      </section>
    `);
  }

  function bookQuiz() {
    const list = booksFor(band());
    if (list.length < 4) return books();
    const i = 1 + Math.floor(Math.random() * (list.length - 1));
    const prev = list[i - 1];
    const right = list[i];
    const pool = list.filter((x) => x.name !== right.name && x.name !== prev.name);
    const opts = [right];
    while (opts.length < 4 && pool.length) opts.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    for (let x = opts.length - 1; x > 0; x--) {
      const j = Math.floor(Math.random() * (x + 1));
      [opts[x], opts[j]] = [opts[j], opts[x]];
    }
    appEl.innerHTML = studyShell(`
      <section class="panel">
        ${lessonHeadHtml(
          "book-quiz",
          "Book fold",
          `<h2>After ${esc(prev.name)} comes…</h2>`
        )}
        <div class="grid">
          ${opts.map((o) => `<button class="choice touchy" type="button" data-nextbook="${o.name}" data-right="${right.name}">${o.name}</button>`).join("")}
        </div>
        <p style="margin-top:10px"><button class="btn-secondary" type="button" data-go="books">Back</button></p>
      </section>
    `);
  }

  function character() {
    const list = qualitiesFor(band());
    const p = prog();
    const rows = list.map((q) => {
      const chip = lessonArtImg("qual-" + q.id, "lesson-chip", 40);
      return `<button class="row ${p.done.character[q.id] ? "done" : ""} touchy" type="button" data-qual="${q.id}">
        ${chip}
        <span class="row-copy"><span>${q.name}</span><span class="tiny">${p.done.character[q.id] ? "stamped" : "walk this"}</span></span>
      </button>`;
    }).join("");
    appEl.innerHTML = studyShell(`
      <section class="panel">
        <p class="kicker">Heart of the hillside</p>
        <h2>Character qualities</h2>
        ${folioRule()}
        <p class="lead">Fruit of the Spirit and other good paths, each tied to a public-domain verse. Original notes — not a copied chart.</p>
        <div class="list">${rows}</div>
      </section>
    `);
  }

  function qualView(id) {
    const q = BIBLE.qualities.find((x) => x.id === id);
    if (!q) return character();
    const v = verseById(q.verseId);
    const p = prog();
    const others = qualitiesFor(band()).filter((x) => x.id !== id);
    const opts = [q];
    while (opts.length < 3 && others.length) opts.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    appEl.innerHTML = studyShell(`
      <section class="panel">
        ${lessonHeadHtml(
          "qual-" + q.id,
          "A quality of the heart",
          `<h2>${esc(q.name)}</h2>`,
          `<p class="lead">${esc(q.note)}</p>`
        )}
        ${folioRule()}
        <img class="story-art" src="${img("olives")}" alt="Olive trees on a stone terrace">
        ${v ? verseCard(v.ref, textOf(v, p)) : ""}
        <p class="tiny">Which quality is this note describing?</p>
        <div class="grid">
          ${opts.map((o) => `<button class="choice touchy" type="button" data-qualpick="${o.id}" data-right="${q.id}">${o.name}</button>`).join("")}
        </div>
        <p style="margin-top:10px"><button class="btn olive touchy" type="button" data-speak="${encodeURIComponent(q.name + ". " + q.note + (v ? " " + v.ref + ". " + textOf(v, p) : ""))}">Hear</button>
        <button class="btn-secondary" type="button" data-go="character">All qualities</button></p>
      </section>
    `);
  }

  function findItemById(id) {
    const b = band();
    const units = BibleJourney.unitsForBand(b);
    for (let u = 0; u < units.length; u++) {
      const items = BibleJourney.itemsForUnit(units[u].id, b);
      for (let i = 0; i < items.length; i++) {
        if (items[i].id === id) return items[i];
      }
    }
    return null;
  }

  function render() {
    window.scrollTo(0, 0);
    const b = band();
    if (!b) {
      picker();
      return;
    }
    document.body.className = "band-" + b;
    const screen = hashScreen();
    if (screen === "home") return go("journey");
    if (screen === "onboard") return onboard();
    if (screen === "history") return historyView();
    if (screen === "journey") return journeyView();
    if (screen.startsWith("story/")) return storyView(screen.slice(6));
    if (screen.startsWith("book/")) return bookView(decodeURIComponent(screen.slice(5)));
    if (screen.startsWith("qual/")) return qualView(screen.slice(5));
    if (screen === "memory") return memory();
    if (screen === "stories") return stories();
    if (screen === "storyquiz") return storyQuiz();
    if (screen === "books") return books();
    if (screen === "bookquiz") return bookQuiz();
    if (screen === "character") return character();
    journeyView();
  }

  document.body.addEventListener("click", (e) => {
    const buddyHit = e.target.closest("#bible-buddy-pick, #bible-buddy-greet");
    if (buddyHit) {
      if (buddyHit.id === "bible-buddy-pick") setMenu(false);
      openBuddyPicker();
      return;
    }
    const t = e.target.closest("[data-band],[data-go],[data-act],[data-tr],[data-speak],[data-pick],[data-sheep],[data-mem],[data-reveal],[data-story],[data-storydone],[data-nextstory],[data-book],[data-bookdone],[data-nextbook],[data-qual],[data-qualpick]");
    if (!t) return;
    if (t.dataset.band) {
      setBand(t.dataset.band);
      onboardStep = 0;
      go("journey");
      return;
    }
    if (t.dataset.go) { go(t.dataset.go); return; }
    if (t.dataset.act === "menu") {
      const drawer = $("#hill-menu");
      setMenu(drawer ? drawer.hidden : true);
      return;
    }
    if (t.dataset.act === "closemenu") { setMenu(false); return; }
    if (t.dataset.act === "reband") {
      localStorage.removeItem(KEY_BAND);
      const url = new URL(location.href);
      url.searchParams.delete("band");
      history.replaceState({}, "", url);
      picker();
      return;
    }
    if (t.dataset.act === "onboard-next") {
      onboardStep = Math.min(2, onboardStep + 1);
      onboard();
      return;
    }
    if (t.dataset.act === "onboard-goal") {
      onboardStep = 2;
      setProg((p) => {
        const j = BibleJourney.read(p);
        j.dailyGoal = Number(t.dataset.goal) || 5;
        BibleJourney.writeInto(p, j);
      });
      onboard();
      return;
    }
    if (t.dataset.act === "onboard-done" || t.dataset.act === "onboard-skip") {
      finishOnboard();
      return;
    }
    if (t.dataset.act === "celebrate-continue") {
      const wasUnit = clearFlash && clearFlash.unit;
      hideCelebrate();
      if (wasUnit) go("journey");
      else render();
      return;
    }
    if (t.dataset.act === "celebrate-stop") {
      hideCelebrate();
      go("journey");
      return;
    }
    if (t.dataset.act === "pick-node") {
      openItem(findItemById(t.dataset.id));
      return;
    }
    if (t.dataset.act === "lesson-gate") {
      gateHint = "Clear half of the earlier unit (or Test out) to open this stretch of the path.";
      gateUnit = Number(t.dataset.unit);
      go("journey");
      return;
    }
    if (t.dataset.act === "clear-gate") {
      gateHint = "";
      gateUnit = null;
      render();
      return;
    }
    if (t.dataset.act === "unit-testout") {
      const unitId = Number(t.dataset.unit);
      setProg((p) => { BibleJourney.placeOut(p, unitId); });
      gateHint = "";
      gateUnit = null;
      celebrateFlash("Path opened", "Test-out unlock — walk on.", "wave");
      go("journey");
      return;
    }
    if (t.dataset.act === "history-jump") {
      const item = findItemById(t.dataset.id);
      if (item) openItem(item);
      else if (t.dataset.kind === "memory") go("memory");
      else if (t.dataset.kind === "stories") go("stories");
      else if (t.dataset.kind === "books" || t.dataset.kind === "bookquiz") go("books");
      else if (t.dataset.kind === "character") go("character");
      else go("journey");
      return;
    }
    if (t.dataset.act === "storyquiz") { go("storyquiz"); return; }
    if (t.dataset.act === "bookquiz") { go("bookquiz"); return; }
    if (t.dataset.tr) {
      setProg((p) => { p.translation = t.dataset.tr; });
      memory();
      return;
    }
    if (t.dataset.speak) {
      const spoken = HillSFX.speak(decodeURIComponent(t.dataset.speak));
      if (!spoken) t.textContent = "Read it aloud together";
      return;
    }
    if (t.dataset.reveal) {
      const v = versesFor(band())[memCursor];
      const p = prog();
      const el = $("#verse-full");
      if (el) el.textContent = textOf(v, p);
      return;
    }
    if (t.dataset.mem) {
      const list = versesFor(band());
      memCursor = (memCursor + Number(t.dataset.mem) + list.length) % list.length;
      memory();
      return;
    }
    if (t.dataset.sheep) {
      gatherSheep(t.dataset.sheep);
      return;
    }
    if (t.dataset.pick != null) {
      const right = t.dataset.right;
      if (t.dataset.pick.toLowerCase() === right.toLowerCase()) {
        t.classList.add("right");
        const v = versesFor(band())[memCursor];
        gatherSheep(v.id);
      } else {
        t.classList.add("wrong");
        HillSFX.miss();
        celebrateFlash("Try again", "The lion is cheering you on.", "encourage", { retry: true });
      }
      return;
    }
    if (t.dataset.story) { go("story/" + t.dataset.story); return; }
    if (t.dataset.storydone) {
      addLantern(t.dataset.storydone);
      return;
    }
    if (t.dataset.nextstory) {
      if (t.dataset.nextstory === t.dataset.right) {
        t.classList.add("right");
        storyQuizAt += 1;
        addLantern();
        setTimeout(storyQuiz, 700);
      } else {
        t.classList.add("wrong");
        HillSFX.miss();
        celebrateFlash("Try again", "Walk the story path once more.", "encourage", { retry: true });
      }
      return;
    }
    if (t.dataset.book) { go("book/" + encodeURIComponent(t.dataset.book)); return; }
    if (t.dataset.bookdone) {
      addStar(t.dataset.bookdone, "book");
      return;
    }
    if (t.dataset.nextbook) {
      if (t.dataset.nextbook === t.dataset.right) {
        t.classList.add("right");
        const stamped = t.dataset.stampbook || t.dataset.nextbook;
        addStar(stamped, "book");
        if (!t.dataset.stampbook) setTimeout(bookQuiz, reduceMotion() ? 200 : 700);
      } else {
        t.classList.add("wrong");
        HillSFX.miss();
        celebrateFlash("Try again", "Name the next book when you are ready.", "encourage", { retry: true });
      }
      return;
    }
    if (t.dataset.qual) { go("qual/" + t.dataset.qual); return; }
    if (t.dataset.qualpick) {
      if (t.dataset.qualpick === t.dataset.right) {
        t.classList.add("right");
        addStar(t.dataset.right, "character");
      } else {
        t.classList.add("wrong");
        HillSFX.miss();
        celebrateFlash("Try again", "The heart path is still open.", "encourage", { retry: true });
      }
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });
  window.addEventListener("hashchange", render);

  if (window.HS && typeof HS.followMute === "function") {
    HS.followMute(function (on) {
      document.documentElement.dataset.appQuiet = on ? "1" : "0";
      if (window.HillSFX && HillSFX.setMuted) HillSFX.setMuted(on);
    });
  }

  if (document.documentElement.dataset.runner !== "1" && "serviceWorker" in navigator) {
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
      .catch(() => {});
  }
  buddyRedraw = render;
  render();
})();
