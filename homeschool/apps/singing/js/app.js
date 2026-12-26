(function () {
  const BANDS = ["baby", "toddler", "preschool", "early", "primary", "upper"];
  const BLURB = {
    baby: "Hear high and low. Tap a bird. Hum if you like.",
    toddler: "Steady beat, echo a call, first hymn tunes.",
    preschool: "Solfege steps, clap a pattern, sing a short hymn.",
    early: "Match a pitch, echo phrases, more hymn verses.",
    primary: "Rhythm names, scale climbs, longer hymns.",
    upper: "Cents-close matching, dotted rhythms, full hymn lines."
  };
  const KEY_BAND = "hs.band";
  function progressKey() {
    if (window.HS && typeof HS.progressKey === "function") return HS.progressKey("singing");
    return "hs.progress.standalone.singing";
  }
  const $ = (s, el) => (el || document).querySelector(s);
  const appEl = $("#app");

  function hashRaw() { return (location.hash || "#home").replace(/^#/, "") || "home"; }
  function hashHead() { return hashRaw().split("/")[0] || "home"; }
  function hashTail() {
    const raw = hashRaw();
    const i = raw.indexOf("/");
    return i >= 0 ? raw.slice(i + 1) : "";
  }
  let applyingHash = false;
  function go(s) {
    applyingHash = true;
    location.hash = s;
    applyingHash = false;
    render();
    window.scrollTo(0, 0);
  }
  function load() {
    try { return JSON.parse(localStorage.getItem(progressKey()) || "{}") || {}; } catch (e) { return {}; }
  }
  function save(p) {
    p.updatedAt = Date.now();
    localStorage.setItem(progressKey(), JSON.stringify(p));
  }
  function reduceMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  const PITCH_START = { baby: "mid", toddler: "high", preschool: "c4", early: "g4", primary: "c5", upper: "e3" };
  const RHYTHM_START = { baby: "ta", toddler: "titi", preschool: "ta-titi", early: "rest", primary: "sync", upper: "dotted" };
  function defaultPitch(b) {
    const list = pitchesFor(b);
    const want = PITCH_START[b];
    return list.find((p) => p.id === want) || list[Math.min(1, list.length - 1)] || list[0];
  }
  function defaultRhythmIndex(b) {
    const list = SINGING.rhythm.filter((r) => ok(r, b));
    const want = RHYTHM_START[b];
    const i = list.findIndex((r) => r.id === want);
    return i >= 0 ? i : 0;
  }
  function prog() {
    const p = load();
    p.birds = p.birds || [];
    p.done = p.done || { pitch: {}, rhythm: {}, solfege: {}, songs: {} };
    p.done.pitch = p.done.pitch || {};
    p.done.rhythm = p.done.rhythm || {};
    p.done.solfege = p.done.solfege || {};
    p.done.songs = p.done.songs || {};
    p.mic = !!p.mic;
    p.band = band() || p.band || "";
    if (window.SingingJourney) {
      SingingJourney.syncFromLegacy(p);
      SingingJourney.sanitizeProg(p);
    }
    if (window.SingingHistory) SingingHistory.sanitizeProg(p);
    return p;
  }
  function journeyOf(p) {
    return window.SingingJourney ? SingingJourney.read(p || prog()) : { xp: 0, streak: 0, done: {}, introSeen: false, onboarded: false, dailyGoal: 5, skill: "", placed: 0 };
  }
  function setProg(mut) { const p = prog(); mut(p); save(p); }
  function band() {
    const q = new URLSearchParams(location.search).get("band");
    if (q && BANDS.includes(q)) return q;
    const s = localStorage.getItem(KEY_BAND);
    return (s && BANDS.includes(s)) ? s : null;
  }
  function setBand(b) {
    localStorage.setItem(KEY_BAND, b);
    const url = new URL(location.href);
    url.searchParams.set("band", b);
    history.replaceState({}, "", url);
    document.body.className = "band-" + b;
    pitchTarget = defaultPitch(b);
    rhythmAt = defaultRhythmIndex(b);
  }
  function from(min) { return BANDS.slice(BANDS.indexOf(min)); }
  function ok(item, b) { return from(item.minBand || "baby").includes(b); }
  function url(path) {
    if (window.HS && window.HS.url) return window.HS.url(path);
    const base = document.documentElement.dataset.appBase || document.baseURI;
    return new URL(path, base).href;
  }
  function img(k) {
    return url(SINGING.images[k] || SINGING.images.forest);
  }
  function guestOpts(guest) {
    if (!guest) return undefined;
    return { guest: guest };
  }

  function guestForUnit(unitId) {
    if (window.SingingJourney && SingingJourney.guestForUnit) return SingingJourney.guestForUnit(unitId) || "";
    return "";
  }

  function guestForItem(item) {
    if (window.SingingJourney && SingingJourney.guestForItem) return SingingJourney.guestForItem(item) || "";
    return "";
  }

  function mascotWrap(pose, extra, opts) {
    if (window.SingingMascot && SingingMascot.wrap) return SingingMascot.wrap(pose, extra, opts);
    return "";
  }

  const BUDDY_APP = "singing";
  const BUDDY_LEAD = "cardinal";
  const BUDDY_NAMES = {
    cardinal: "Cardinal",
    "humpback-whale": "Humpback Whale",
    "tree-frog": "Tree Frog",
    mockingbird: "Mockingbird"
  };

  function buddySitSrc(id) {
    if (!window.SingingMascot) return "";
    if (!id || id === BUDDY_LEAD) return SingingMascot.poseSrc("sit");
    return SingingMascot.guestSrc ? SingingMascot.guestSrc(id, "sit") : "";
  }

  function buddyRoster() {
    if (!window.HSBuddy || !window.SingingMascot) return [];
    const guests = Object.keys(SingingMascot.GUESTS || {}).map((id) => ({
      id: id,
      label: BUDDY_NAMES[id] || id,
      defaultName: BUDDY_NAMES[id] || id,
      sitSrc: buddySitSrc(id)
    }));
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
    if (!window.HSBuddy || !window.SingingMascot) {
      return { characterId: BUDDY_LEAD, name: BUDDY_NAMES[BUDDY_LEAD], isLead: true };
    }
    return HSBuddy.resolve(BUDDY_APP, buddyRoster(), BUDDY_LEAD);
  }

  function journeyBuddy(pose, extra) {
    const pick = journeyPick();
    if (pick.isLead) return mascotWrap(pose, extra);
    return mascotWrap(pose, extra, { guest: pick.characterId });
  }

  function companionBadge() {
    if (!window.HSBuddy || !window.SingingMascot) return "";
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
    if (!window.HSBuddy || !window.SingingMascot) return;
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
    return HSBuddy.menuButtonHTML("singing-buddy-pick", "Pick your character")
      .replace("<button ", '<button data-act="buddy-pick" ');
  }

  function buddyGreetingCTA() {
    if (!window.HSBuddy) return "";
    return HSBuddy.greetingCTAHTML("singing-buddy-greet")
      .replace("<button ", '<button data-act="buddy-greet" ');
  }

  function poseForScreen(screen) {
    if (window.SingingMascot && SingingMascot.poseForScreen) return SingingMascot.poseForScreen(screen);
    return "sit";
  }

  function poseForUnit(unitId) {
    if (window.SingingMascot && SingingMascot.poseForUnit) return SingingMascot.poseForUnit(unitId);
    return "sit";
  }

  function poseForPerch(unitId, perchOrdinal) {
    if (window.SingingMascot && SingingMascot.poseForPerch) return SingingMascot.poseForPerch(unitId, perchOrdinal);
    return poseForUnit(unitId);
  }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* Per-lesson transparent PNGs on the map and lesson headers. Still — no float/wobble. */
  const LESSON_ART_IDS = {
    "loft-start": 1,
    "pitch-low": 1, "pitch-mid": 1, "pitch-high": 1,
    "pitch-c4": 1, "pitch-d4": 1, "pitch-e4": 1, "pitch-g4": 1,
    "pitch-a4": 1, "pitch-c5": 1, "pitch-e3": 1,
    "rhythm-ta": 1, "rhythm-ta-ta": 1, "rhythm-titi": 1, "rhythm-four": 1,
    "rhythm-ta-titi": 1, "rhythm-titi-ta": 1, "rhythm-rest": 1,
    "rhythm-sync": 1, "rhythm-eighths": 1, "rhythm-dotted": 1,
    "solfege-scale": 1,
    "song-jesus-loves-me": 1, "song-hot-cross": 1, "song-are-you-sleeping": 1,
    "song-high-low-bird": 1, "song-bible-book": 1, "song-little-children": 1,
    "song-steady-nest": 1, "song-doxology": 1, "song-joy-heart": 1,
    "song-climb-branch": 1, "song-amazing-grace": 1, "song-fathers-world": 1,
    "song-echo-pines": 1, "song-holy-holy": 1, "song-friend": 1,
    "song-soft-feather": 1, "song-come-thou-fount": 1, "song-fairest": 1,
    "song-morning-choir": 1
  };

  function lessonArtSrc(id) {
    if (!id || !LESSON_ART_IDS[String(id)]) return "";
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

  function nodeBadgeHtml(item, state) {
    const art = lessonArtImg(item && item.id, "node-art", 60);
    if (!art) {
      if (state === "locked") return `<span class="node-badge is-locked">${nodeLockMark()}</span>`;
      return `<span class="node-badge">${state === "done" ? nodeCheckMark() : "·"}</span>`;
    }
    return `<span class="node-badge${state === "locked" ? " is-locked" : ""}${state === "done" ? " is-done" : ""}">${art}${state === "done" ? nodeCheckMark() : ""}${state === "locked" ? `<span class="node-lock-chip" aria-hidden="true">${nodeLockMark()}</span>` : ""}</span>`;
  }

  function lessonHeadHtml(lessonId, kicker, title, lead) {
    const art = lessonArtImg(lessonId, "lesson-head-art", 96);
    return `<div class="lesson-head">${art}<div>${kicker ? `<p class="kicker">${kicker}</p>` : ""}<h2>${title}</h2>${lead ? `<p class="lead">${lead}</p>` : ""}</div></div>`;
  }

  // Public-domain engraved G-clef (Wikimedia GClef.svg; ineligible for copyright).
  const G_CLEF_D = "m12.049 3.5296c0.305 3.1263-2.019 5.6563-4.0772 7.7014-0.9349 0.897-0.155 0.148-0.6437 0.594-0.1022-0.479-0.2986-1.731-0.2802-2.11 0.1304-2.6939 2.3198-6.5875 4.2381-8.0236 0.309 0.5767 0.563 0.6231 0.763 1.8382zm0.651 16.142c-1.232-0.906-2.85-1.144-4.3336-0.885-0.1913-1.255-0.3827-2.51-0.574-3.764 2.3506-2.329 4.9066-5.0322 5.0406-8.5394 0.059-2.232-0.276-4.6714-1.678-6.4836-1.7004 0.12823-2.8995 2.156-3.8019 3.4165-1.4889 2.6705-1.1414 5.9169-0.57 8.7965-0.8094 0.952-1.9296 1.743-2.7274 2.734-2.3561 2.308-4.4085 5.43-4.0046 8.878 0.18332 3.334 2.5894 6.434 5.8702 7.227 1.2457 0.315 2.5639 0.346 3.8241 0.099 0.2199 2.25 1.0266 4.629 0.0925 6.813-0.7007 1.598-2.7875 3.004-4.3325 2.192-0.5994-0.316-0.1137-0.051-0.478-0.252 1.0698-0.257 1.9996-1.036 2.26-1.565 0.8378-1.464-0.3998-3.639-2.1554-3.358-2.262 0.046-3.1904 3.14-1.7356 4.685 1.3468 1.52 3.833 1.312 5.4301 0.318 1.8125-1.18 2.0395-3.544 1.8325-5.562-0.07-0.678-0.403-2.67-0.444-3.387 0.697-0.249 0.209-0.059 1.193-0.449 2.66-1.053 4.357-4.259 3.594-7.122-0.318-1.469-1.044-2.914-2.302-3.792zm0.561 5.757c0.214 1.991-1.053 4.321-3.079 4.96-0.136-0.795-0.172-1.011-0.2626-1.475-0.4822-2.46-0.744-4.987-1.116-7.481 1.6246-0.168 3.4576 0.543 4.0226 2.184 0.244 0.577 0.343 1.197 0.435 1.812zm-5.1486 5.196c-2.5441 0.141-4.9995-1.595-5.6343-4.081-0.749-2.153-0.5283-4.63 0.8207-6.504 1.1151-1.702 2.6065-3.105 4.0286-4.543 0.183 1.127 0.366 2.254 0.549 3.382-2.9906 0.782-5.0046 4.725-3.215 7.451 0.5324 0.764 1.9765 2.223 2.7655 1.634-1.102-0.683-2.0033-1.859-1.8095-3.227-0.0821-1.282 1.3699-2.911 2.6513-3.198 0.4384 2.869 0.9413 6.073 1.3797 8.943-0.5054 0.1-1.0211 0.143-1.536 0.143z";

  const CLEF_SVG = `<svg class="clef" viewBox="0 0 15.186 40.768" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <path fill="currentColor" d="${G_CLEF_D}"/>
    </svg>`;

  function organPipe(x, top, w, h) {
    const foot = Math.min(24, Math.round(h * 0.2));
    const mouthH = 11;
    const mouthY = top + h - foot - mouthH - 2;
    const cx = x + w / 2;
    const shineW = Math.max(1.8, +(w * 0.16).toFixed(1));
    const rx = Math.max(2, +(w * 0.16).toFixed(1));
    return `<g class="pipe">
      <path class="pipe-foot" d="M${x + 1.5} ${top + h - foot} L${cx} ${top + h} L${x + w - 1.5} ${top + h - foot} Z" fill="url(#loft-pipe-foot)"/>
      <rect class="pipe-body" x="${x}" y="${top}" width="${w}" height="${h - foot}" rx="${rx}" fill="url(#loft-pipe)"/>
      <rect class="pipe-shine" x="${x + 1.6}" y="${top + 6}" width="${shineW}" height="${h - foot - 18}" rx="0.8" fill="#eef3f8" opacity="0.38"/>
      <rect x="${x + w - 3}" y="${top + 8}" width="1.4" height="${h - foot - 22}" rx="0.6" fill="#0c121c" opacity="0.32"/>
      <ellipse cx="${cx}" cy="${top + 2.2}" rx="${w / 2 - 0.4}" ry="2.6" fill="#cfd8e6"/>
      <ellipse cx="${cx}" cy="${top + 1.4}" rx="${w / 2 - 2}" ry="1.5" fill="#1a2438" opacity="0.5"/>
      <rect class="pipe-mouth" x="${x + 1.8}" y="${mouthY}" width="${w - 3.6}" height="${mouthH}" rx="1.2" fill="#12192a"/>
      <path d="M${x + 2} ${mouthY + 3.2}h${w - 4}" stroke="#e2c08a" stroke-width="0.7" opacity="0.55"/>
      <path d="M${x + 2} ${mouthY + mouthH - 2}h${w - 4}" stroke="#8aa0b8" stroke-width="0.6" opacity="0.35"/>
    </g>`;
  }

  function loftHero(caption) {
    const pipes = [
      organPipe(40, 42, 14, 112),
      organPipe(58, 30, 16, 124),
      organPipe(80, 16, 20, 138),
      organPipe(106, 30, 16, 124),
      organPipe(128, 42, 14, 112)
    ].join("");
    return `<figure class="loft-hero">
      <div class="loft-hero-art">
      <svg viewBox="0 0 720 200" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true">
        <defs>
          <linearGradient id="loft-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#2a3a56"/>
            <stop offset="0.45" stop-color="#1a2438"/>
            <stop offset="1" stop-color="#0e1420"/>
          </linearGradient>
          <linearGradient id="loft-wall-side" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#0c121c" stop-opacity="0.55"/>
            <stop offset="0.22" stop-color="#0c121c" stop-opacity="0"/>
            <stop offset="0.78" stop-color="#0c121c" stop-opacity="0"/>
            <stop offset="1" stop-color="#0c121c" stop-opacity="0.5"/>
          </linearGradient>
          <radialGradient id="loft-lamp" cx="50%" cy="8%" r="62%">
            <stop offset="0" stop-color="#f7ecd0" stop-opacity="0.42"/>
            <stop offset="0.28" stop-color="#f0c060" stop-opacity="0.28"/>
            <stop offset="0.62" stop-color="#e0a03a" stop-opacity="0.1"/>
            <stop offset="1" stop-color="#1a2438" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="loft-pipe" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stop-color="#d7e0ec"/>
            <stop offset="0.16" stop-color="#9aabc0"/>
            <stop offset="0.48" stop-color="#5a6e88"/>
            <stop offset="0.8" stop-color="#2a3c58"/>
            <stop offset="1" stop-color="#141c28"/>
          </linearGradient>
          <linearGradient id="loft-pipe-foot" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#6a7e96"/>
            <stop offset="1" stop-color="#1a2438"/>
          </linearGradient>
          <linearGradient id="loft-chest" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#e2c08a"/>
            <stop offset="0.35" stop-color="#c48a4a"/>
            <stop offset="1" stop-color="#6e4220"/>
          </linearGradient>
          <linearGradient id="loft-tread" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#f0d8a8"/>
            <stop offset="0.55" stop-color="#e2c08a"/>
            <stop offset="1" stop-color="#c48a4a"/>
          </linearGradient>
          <linearGradient id="loft-riser" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#c48a4a"/>
            <stop offset="0.4" stop-color="#8a5a2e"/>
            <stop offset="1" stop-color="#4a3218"/>
          </linearGradient>
          <linearGradient id="loft-paper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#fbf6ea"/>
            <stop offset="1" stop-color="#e4d8c0"/>
          </linearGradient>
          <linearGradient id="loft-frame" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#e2c08a"/>
            <stop offset="1" stop-color="#8a5a2e"/>
          </linearGradient>
          <linearGradient id="loft-brass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#f0d8a8"/>
            <stop offset="0.45" stop-color="#c48a4a"/>
            <stop offset="1" stop-color="#6e4220"/>
          </linearGradient>
          <radialGradient id="loft-glass" cx="42%" cy="28%" r="78%">
            <stop offset="0" stop-color="#f7ecd0" stop-opacity="0.92"/>
            <stop offset="0.45" stop-color="#f0c060" stop-opacity="0.72"/>
            <stop offset="1" stop-color="#c48a4a" stop-opacity="0.4"/>
          </radialGradient>
          <radialGradient id="loft-pool" cx="50%" cy="50%" r="50%">
            <stop offset="0" stop-color="#f0c060" stop-opacity="0.28"/>
            <stop offset="1" stop-color="#f0c060" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <rect width="720" height="200" fill="url(#loft-wall)"/>
        <g class="loft-masonry" stroke="#e2c08a" stroke-width="0.7" opacity="0.12" fill="none">
          <path d="M184 36 h80 M184 52 h80 M184 68 h80 M264 44 h72 M264 60 h72"/>
          <path d="M480 36 h80 M480 52 h80 M480 68 h80 M456 44 h72 M456 60 h72"/>
        </g>
        <path class="loft-arch" d="M198 168 Q360 28 522 168" fill="none" stroke="#1a2438" stroke-width="18" opacity="0.35"/>
        <path d="M206 168 Q360 44 514 168" fill="none" stroke="#e2c08a" stroke-width="1.3" opacity="0.28"/>
        <path d="M218 168 Q360 58 502 168" fill="none" stroke="#e2c08a" stroke-width="0.7" opacity="0.18"/>
        <rect width="720" height="200" fill="url(#loft-lamp)"/>
        <rect width="720" height="200" fill="url(#loft-wall-side)"/>
        <g class="loft-beam">
          <rect x="0" y="0" width="720" height="16" fill="#2a1c10"/>
          <rect x="0" y="6" width="720" height="12" fill="#4a3218"/>
          <path d="M0 6 H720" stroke="#e2c08a" stroke-width="1.1" opacity="0.4"/>
          <path d="M0 18 H720" stroke="#1a1208" stroke-width="1.6"/>
          <circle cx="96" cy="12" r="1.7" fill="#e2c08a"/><circle cx="240" cy="12" r="1.7" fill="#e2c08a"/>
          <circle cx="480" cy="12" r="1.7" fill="#e2c08a"/><circle cx="624" cy="12" r="1.7" fill="#e2c08a"/>
        </g>
        <g class="organ-case">
          <rect x="26" y="22" width="136" height="132" rx="3" fill="#161e2c"/>
          <path d="M22 28 h144 l-5 9 H27 Z" fill="url(#loft-chest)"/>
          <rect x="26" y="36" width="8" height="118" fill="#4a3218"/>
          <rect x="154" y="36" width="8" height="118" fill="#3a2814"/>
          <path d="M30 40 v110 M158 40 v110" stroke="#e2c08a" stroke-width="0.7" opacity="0.28"/>
          ${pipes}
          <rect x="30" y="148" width="128" height="16" rx="2" fill="url(#loft-chest)"/>
          <rect x="30" y="148" width="128" height="4" fill="#f0d8a8" opacity="0.28"/>
          <path d="M40 156 h108 M40 160 h108" stroke="#6e4220" stroke-width="0.8" opacity="0.55"/>
          <ellipse cx="94" cy="168" rx="60" ry="7" fill="#0c121c" opacity="0.4"/>
        </g>
        <g class="risers">
          <ellipse class="lamp-pool" cx="360" cy="138" rx="96" ry="18" fill="url(#loft-pool)"/>
          <path class="riser-tread" d="M220 168 L500 168 L518 178 L202 178 Z" fill="url(#loft-tread)"/>
          <path d="M202 178 L518 178 L524 182 L196 182 Z" fill="#8a5a2e"/>
          <path class="riser-front" d="M196 182 L524 182 L548 198 L172 198 Z" fill="url(#loft-riser)"/>
          <path d="M208 188 H512 M200 193 H528" stroke="#6e4220" stroke-width="0.8" opacity="0.45"/>
          <path d="M220 168 L500 168" stroke="#f7ecd0" stroke-width="1.1" opacity="0.45"/>
          <path class="riser-tread" d="M248 148 L472 148 L490 158 L230 158 Z" fill="url(#loft-tread)"/>
          <path d="M230 158 L490 158 L496 162 L224 162 Z" fill="#8a5a2e"/>
          <path class="riser-front" d="M224 162 L496 162 L508 168 L212 168 Z" fill="url(#loft-riser)"/>
          <path d="M238 165 H482" stroke="#6e4220" stroke-width="0.7" opacity="0.4"/>
          <path d="M248 148 L472 148" stroke="#f7ecd0" stroke-width="1" opacity="0.5"/>
          <path class="riser-tread" d="M276 128 L444 128 L458 138 L262 138 Z" fill="url(#loft-tread)"/>
          <path d="M262 138 L458 138 L464 142 L256 142 Z" fill="#8a5a2e"/>
          <path class="riser-front" d="M256 142 L464 142 L472 148 L248 148 Z" fill="url(#loft-riser)"/>
          <path d="M276 128 L444 128" stroke="#f7ecd0" stroke-width="1" opacity="0.55"/>
        </g>
        <g class="lantern">
          <path d="M360 18 v10" stroke="#c48a4a" stroke-width="1.7"/>
          <circle cx="360" cy="22" r="1.8" fill="#e2c08a"/>
          <circle cx="360" cy="28" r="1.8" fill="#e2c08a"/>
          <path d="M344 36 L360 26 L376 36 L371 42 L349 42 Z" fill="url(#loft-brass)"/>
          <path d="M349 42 L371 42 L378 72 L342 72 Z" fill="url(#loft-glass)"/>
          <path d="M360 42 V72 M351 50 H369 M349 60 H371" stroke="#8a5a2e" stroke-width="0.9" opacity="0.65"/>
          <path d="M349 42 L371 42 L378 72 L342 72 Z" fill="none" stroke="#c48a4a" stroke-width="1.8"/>
          <ellipse cx="360" cy="56" rx="5.2" ry="9" fill="#f0c060"/>
          <ellipse cx="360" cy="58" rx="2.2" ry="5" fill="#fbf6ea"/>
          <path d="M342 72 L378 72 L373 78 L347 78 Z" fill="url(#loft-brass)"/>
        </g>
        <g class="score-card">
          <rect x="534" y="68" width="132" height="92" rx="6" fill="#0c121c" opacity="0.42"/>
          <rect x="528" y="60" width="132" height="92" rx="6" fill="url(#loft-frame)"/>
          <rect x="534" y="66" width="120" height="80" rx="3" fill="url(#loft-paper)"/>
          <rect x="538" y="70" width="112" height="72" rx="2" fill="none" stroke="#2a241c" stroke-width="0.7" opacity="0.32"/>
          <g class="score-staff" stroke="#2a241c" stroke-width="0.9" opacity="0.5" fill="none">
            <path d="M548 86 h92 M548 98 h92 M548 110 h92 M548 122 h92 M548 134 h92"/>
          </g>
          <path d="M548 86 v48 M640 86 v48" stroke="#2a241c" stroke-width="1.15" opacity="0.7"/>
          <g transform="translate(550 91.2) scale(1.22)">
            <path fill="#1a2438" d="${G_CLEF_D}"/>
          </g>
          <g fill="#1a2438" stroke="#1a2438">
            <ellipse cx="590" cy="122" rx="5.4" ry="3.8" transform="rotate(-18 590 122)" stroke="none"/>
            <path d="M594.8 122 v-26" stroke-width="1.35" fill="none"/>
            <ellipse cx="608" cy="110" rx="5.4" ry="3.8" transform="rotate(-18 608 110)" stroke="none"/>
            <path d="M612.8 110 v-26" stroke-width="1.35" fill="none"/>
            <ellipse cx="626" cy="98" rx="5.4" ry="3.8" transform="rotate(-18 626 98)" stroke="none"/>
            <path d="M630.8 98 v-26" stroke-width="1.35" fill="none"/>
            <path d="M594.8 96 L630.8 72" stroke-width="3.1" stroke-linecap="square" fill="none"/>
          </g>
        </g>
      </svg>
      </div>
      ${caption ? `<figcaption class="caption">${caption}</figcaption>` : ""}
    </figure>`;
  }


  let pitchTarget = null;
  let pitchTimer = null;
  let rhythmTimer = null;
  let rhythmAt = 0;
  let taps = [];
  let expectedTaps = [];
  const heardSong = {};
  let heardPitch = false;
  let solTapped = false;
  let initedBand = null;
  let onboardStep = 0;
  let gateHint = "";
  let gateUnit = null;
  let testOutUnit = null;
  let celebrateHold = false;
  let lastReward = null;
  let starRevealTimers = [];

  function pitchesFor(b) { return SINGING.pitches.filter((p) => ok(p, b)); }
  function rhythmsFor(b) { return SINGING.rhythm.filter((r) => ok(r, b)); }

  function clearStarRevealTimers() {
    while (starRevealTimers.length) clearTimeout(starRevealTimers.pop());
  }

  function scoreMeta(score) {
    if (window.SingingScore && SingingScore.fromScore) return SingingScore.fromScore(score);
    const n = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
    const stars = n >= 92 ? 3 : n >= 85 ? 2 : n >= 75 ? 1 : 0;
    const grade = n >= 97 ? "A+" : n >= 92 ? "A" : n >= 89 ? "B+" : n >= 85 ? "B" : n >= 80 ? "C+" : n >= 75 ? "C" : "";
    return { score: n, stars, grade, passed: stars >= 1 };
  }

  function fillCelebrateStars(stars, grade) {
    const n = Math.max(0, Math.min(3, Number(stars) || 0));
    const row = $("#celebrate-stars");
    const pill = $("#celebrate-grade");
    const wrap = $("#celebrate-score");
    const sparkle = document.querySelector("#celebrate .celebrate-sparkle");
    const confetti = document.querySelector("#celebrate .celebrate-confetti");
    if (!row || !wrap) return;
    let glyphs = "";
    for (let i = 1; i <= 3; i++) {
      glyphs += `<span class="star${i <= n ? " is-on is-reveal" : " is-off"}" data-i="${i}" aria-hidden="true">${i <= n ? "★" : "☆"}</span>`;
    }
    row.innerHTML = glyphs;
    row.setAttribute("data-stars", String(n));
    row.setAttribute("aria-label", n + " of 3 stars");
    wrap.hidden = n < 1 && !grade;
    if (pill) {
      if (grade) {
        pill.hidden = false;
        pill.textContent = grade;
        pill.setAttribute("data-grade", grade);
        pill.setAttribute("aria-label", "Grade " + grade);
        pill.classList.remove("is-shown");
      } else {
        pill.hidden = true;
        pill.textContent = "";
      }
    }
    if (sparkle) sparkle.hidden = n < 2;
    if (confetti) confetti.hidden = n < 3;
  }

  function revealCelebrateStars() {
    clearStarRevealTimers();
    const el = $("#celebrate");
    const row = $("#celebrate-stars");
    const pill = $("#celebrate-grade");
    if (!el || !row) return;
    const stars = row.querySelectorAll(".star.is-on");
    const stagger = 280;
    if (reduceMotion()) {
      el.classList.add("is-stars-done");
      stars.forEach((s) => s.classList.add("is-popped"));
      if (pill && !pill.hidden) pill.classList.add("is-shown");
      return;
    }
    el.classList.add("is-revealing");
    stars.forEach((s, i) => {
      starRevealTimers.push(setTimeout(() => s.classList.add("is-popped"), i * stagger));
    });
    if (pill && !pill.hidden) {
      starRevealTimers.push(setTimeout(() => pill.classList.add("is-shown"), Math.max(0, (stars.length - 1) * stagger + 80)));
    }
    starRevealTimers.push(setTimeout(() => {
      el.classList.add("is-stars-done");
      el.classList.remove("is-revealing");
    }, stars.length * stagger + 120));
  }

  function hideCelebrate() {
    const el = $("#celebrate");
    if (!el) return;
    clearStarRevealTimers();
    el.classList.remove("show", "celebrate-lesson", "celebrate-unit", "celebrate-retry", "celebrate-gate", "is-revealing", "is-stars-done");
    el.removeAttribute("data-kind");
    el.removeAttribute("data-stars");
    el.removeAttribute("data-grade");
    celebrateHold = false;
    const actions = $("#celebrate-actions");
    if (actions) actions.hidden = true;
    const mascot = $("#celebrate-mascot");
    if (mascot) { mascot.hidden = true; mascot.innerHTML = ""; }
    const score = $("#celebrate-score");
    if (score) score.hidden = true;
    const sparkle = el.querySelector(".celebrate-sparkle");
    const confetti = el.querySelector(".celebrate-confetti");
    if (sparkle) sparkle.hidden = true;
    if (confetti) confetti.hidden = true;
    const card = el.querySelector(".card");
    if (card) card.removeAttribute("id");
  }

  function celebrate(title, sub, opts) {
    opts = opts || {};
    const el = $("#celebrate");
    if (!el) return;
    hideCelebrate();
    $("#celebrate-title").textContent = title;
    $("#celebrate-sub").textContent = sub || "";
    const mascot = $("#celebrate-mascot");
    if (opts.pose && mascot) {
      mascot.hidden = false;
      /* Guests cheer/celebrate with the unit; retry encourage stays Cardinal. */
      const retryPose = opts.kind === "retry" || opts.retry;
      mascot.innerHTML = (opts.kind === "retry" || opts.retry)
        ? mascotWrap(opts.pose, "")
        : journeyBuddy(opts.pose, "") + companionBadge();
    }
    if (opts.kind) {
      el.classList.add("celebrate-" + opts.kind);
      el.setAttribute("data-kind", opts.kind);
      el.id = "celebrate";
    }
    const actions = $("#celebrate-actions");
    if (opts.hold && actions) {
      actions.hidden = false;
      celebrateHold = true;
    }
    el.classList.add("show");
    if (opts.kind === "lesson") el.id = "celebrate";
    if (opts.score != null || opts.stars != null) {
      const meta = scoreMeta(opts.score != null ? opts.score : 0);
      const stars = opts.stars != null ? opts.stars : meta.stars;
      const grade = opts.grade != null ? opts.grade : meta.grade;
      el.setAttribute("data-stars", String(stars));
      if (grade) el.setAttribute("data-grade", grade);
      fillCelebrateStars(stars, grade);
      revealCelebrateStars();
      if (ForestSynth.gradeChime) ForestSynth.gradeChime(stars);
      else ForestSynth.chirp();
    } else {
      ForestSynth.chirp();
    }
    if (!opts.hold) {
      setTimeout(() => { if (!celebrateHold) hideCelebrate(); }, reduceMotion() ? 400 : 1400);
    }
  }

  function showClear(reward, title) {
    lastReward = reward || {};
    const unitDone = reward && reward.unitFinished;
    const clearGuest = unitDone
      ? guestForUnit(unitDone.id)
      : (reward && reward.item ? guestForItem(reward.item) : (reward && reward.guest) || "");
    const el = $("#celebrate");
    hideCelebrate();
    const meta = scoreMeta(reward && reward.score != null ? reward.score : 100);
    const stars = reward && reward.stars != null ? reward.stars : meta.stars;
    const grade = reward && reward.grade != null ? reward.grade : meta.grade;
    el.classList.add("show", unitDone ? "celebrate-unit" : "celebrate-lesson");
    el.setAttribute("data-kind", unitDone ? "unit" : "lesson");
    el.setAttribute("data-stars", String(stars));
    if (grade) el.setAttribute("data-grade", grade);
    el.setAttribute("id", "celebrate");
    const card = el.querySelector(".card");
    if (card) card.id = unitDone ? "celebrate-unit" : "celebrate-lesson";
    const mascot = $("#celebrate-mascot");
    if (mascot) {
      mascot.hidden = false;
      mascot.innerHTML = journeyBuddy(unitDone ? "celebrate" : "cheer", "") + companionBadge();
    }
    fillCelebrateStars(stars, grade);
    $("#celebrate-title").textContent = unitDone
      ? ("Unit complete · " + unitDone.title)
      : (stars >= 3 ? (title || "Gold clear") : stars >= 2 ? (title || "Silver clear") : stars >= 1 ? "Passed!" : (title || "Lesson clear"));
    const bits = [];
    if (grade) bits.push(grade);
    if (reward && reward.score != null) bits.push(reward.score + "%");
    if (reward && reward.xpGain) bits.push("+" + reward.xpGain + " XP");
    if (reward && reward.unlockedUnit) bits.push("Unit " + reward.unlockedUnit.id + " open");
    $("#celebrate-sub").textContent = bits.join(" · ") || "A voice joined the loft.";
    const actions = $("#celebrate-actions");
    if (actions) actions.hidden = false;
    celebrateHold = true;
    revealCelebrateStars();
    if (ForestSynth.gradeChime) ForestSynth.gradeChime(stars);
    else ForestSynth.chirp();
  }

  function addBird(id) {
    setProg((p) => { if (!p.birds.includes(id)) p.birds.push(id); });
  }

  function recordRun(entry) {
    setProg((p) => {
      if (window.SingingHistory) SingingHistory.record(p, entry);
    });
  }

  function finishNode(item, extra) {
    extra = extra || {};
    const rawScore = extra.score != null ? extra.score : (extra.passed === false ? 40 : 100);
    const meta = scoreMeta(rawScore);
    const passed = extra.passed != null ? extra.passed !== false : meta.passed;
    let reward = {
      xpGain: 0,
      first: false,
      unitFinished: null,
      unlockedUnit: null,
      passed: passed,
      score: meta.score,
      stars: meta.stars,
      grade: meta.grade
    };
    setProg((p) => {
      p.band = band();
      if (window.SingingHistory) {
        SingingHistory.record(p, {
          id: item && item.id,
          title: (item && item.title) || extra.title || "",
          kind: extra.kind || (item && item.open && item.open.act) || "drill",
          hit: extra.hit,
          need: extra.need,
          score: meta.score,
          passed: passed
        });
      }
      if (window.SingingJourney && item) {
        const applied = SingingJourney.markDone(p, item, {
          passed: passed,
          band: band(),
          testOutUnit: extra.testOutUnit != null ? extra.testOutUnit : testOutUnit
        });
        reward = Object.assign({}, reward, applied.reward || {});
        reward.score = meta.score;
        reward.stars = meta.stars;
        reward.grade = meta.grade;
        reward.passed = passed;
      }
    });
    if (!passed) {
      celebrate("Try that call again.", extra.retry || "Cardinal is cheering you on.", {
        pose: "encourage",
        kind: "retry",
        score: meta.score,
        stars: meta.stars,
        grade: meta.grade
      });
      return reward;
    }
    if (item) addBird(item.id);
    if (testOutUnit != null && reward.placedUnlock) testOutUnit = null;
    reward.item = item || null;
    reward.guest = guestForItem(item);
    showClear(reward, extra.clearTitle || (item && item.title) || "Lesson clear");
    return reward;
  }

  function nodeForPitch(id) {
    return window.SingingJourney ? SingingJourney.findNode("pitch-" + id, band()) : { id: "pitch-" + id, title: id, unit: 1, open: { act: "pitch", id: id } };
  }
  function nodeForRhythm(id) {
    return window.SingingJourney ? SingingJourney.findNode("rhythm-" + id, band()) : { id: "rhythm-" + id, title: id, unit: 2, open: { act: "rhythm", id: id } };
  }
  function nodeForSong(id) {
    return window.SingingJourney ? SingingJourney.findNode("song-" + id, band()) : { id: "song-" + id, title: id, unit: 4, open: { act: "song", id: id } };
  }
  function nodeForSolfege() {
    return window.SingingJourney ? SingingJourney.findNode("solfege-scale", band()) : { id: "solfege-scale", title: "Climb the scale", unit: 3, open: { act: "solfege", id: "scale" } };
  }
  function nodeForIntro() {
    return window.SingingJourney ? SingingJourney.findNode("loft-start", band()) : { id: "loft-start", title: "Open the loft", unit: 0, open: { act: "intro", id: "loft-start" } };
  }

  function openItem(item) {
    if (!item || !item.open) return;
    const act = item.open.act;
    const id = item.open.id;
    if (act === "intro") { go("intro"); return; }
    if (act === "pitch") { go("pitch/" + id); return; }
    if (act === "rhythm") { go("rhythm/" + id); return; }
    if (act === "solfege") { go("solfege"); return; }
    if (act === "song") { go("song/" + id); return; }
  }

  function choirHtml() {
    const n = Math.min(prog().birds.length, 16);
    if (!n) return '<p class="tiny">The loft is quiet. Match a pitch or finish a song and voices will take a pew.</p>';
    let h = '<div class="choir" aria-label="Voices in the loft">';
    for (let i = 0; i < n; i++) h += `<div class="voice" data-seat="${i % 4}"><span class="robe"></span></div>`;
    return h + "</div><p class='tiny'>" + n + (n === 1 ? " voice" : " voices") + " in the loft</p>";
  }

  function screenClass() {
    const head = hashHead();
    const j = journeyOf();
    if (head === "onboard" || ((head === "home" || head === "") && band() && !j.onboarded)) return "is-onboard";
    if (head.startsWith("song") && hashRaw().startsWith("song/")) return "is-song";
    if (head === "pitch") return "is-pitch";
    if (head === "rhythm") return "is-rhythm";
    if (head === "solfege") return "is-solfege";
    if (head === "songs") return "is-songs";
    if (head === "history") return "is-history";
    if (head === "intro") return "is-intro";
    if (head === "testout") return "is-testout";
    return "is-home";
  }

  function pathButtons(screen, extraClass) {
    const sc = screen.startsWith("song/") || screen === "songs" ? "songs"
      : screen.startsWith("pitch") ? "pitch"
      : screen.startsWith("rhythm") ? "rhythm"
      : screen;
    return [
      ["home", "Loft"],
      ["pitch", "Pitch"],
      ["rhythm", "Beat"],
      ["solfege", "Solfege"],
      ["songs", "Songs"]
    ].map(([id, label]) => {
      const on = sc === id || (id === "home" && (sc === "home" || sc === "history" || sc === "intro" || sc === "onboard" || sc === "testout")) ? " on" : "";
      return `<button type="button" class="${extraClass || ""}${on}" data-go="${id}">${label}</button>`;
    }).join("");
  }
  function setMenu(open) {
    const btn = $("#menu");
    const drawer = $("#menu-drawer");
    const back = $("#menu-backdrop");
    if (!btn || !drawer) return;
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    drawer.hidden = !open;
    if (back) back.hidden = !open;
    drawer.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    if (open) {
      const close = drawer.querySelector("[data-act='menu-close']");
      if (close) close.focus();
    } else if (document.contains(btn)) {
      btn.focus();
    }
  }
  function toggleMenu() {
    const btn = $("#menu");
    setMenu(btn && btn.getAttribute("aria-expanded") !== "true");
  }

  function shell(inner) {
    const b = band();
    const label = SINGING.bands.find((x) => x.id === b).label;
    const screen = hashRaw();
    return `<header class="mast">
      <div class="mast-copy">
        <p class="kicker">Solfege studio</p>
        <h1>Choir Loft</h1>
      </div>
      <button class="band-chip touchy mast-band" type="button" data-act="reband">${label}</button>
      <button type="button" id="menu" class="menu-btn touchy" data-act="menu" aria-expanded="false" aria-controls="menu-drawer" aria-label="Open menu">
        <span aria-hidden="true"></span><span aria-hidden="true"></span><span aria-hidden="true"></span>
      </button>
    </header>
    <div id="menu-backdrop" class="menu-backdrop" hidden data-act="menu-close"></div>
    <nav id="menu-drawer" class="menu-drawer" hidden role="dialog" aria-modal="true" aria-label="Loft menu">
      <div class="menu-head">
        <p>Loft menu</p>
        <button type="button" class="btn touchy" data-act="menu-close">Close</button>
      </div>
      <div data-hs-pwa-slot class="hs-pwa-slot"></div>
      <p class="tiny menu-kicker">Paths</p>
      ${pathButtons(screen, "menu-link touchy")}
      <button type="button" class="menu-link touchy" data-go="history">History</button>
      <p class="tiny menu-kicker">Studio hour</p>
      <button type="button" class="btn primary wide touchy" data-act="reband">Change pew · ${label}</button>
      ${buddyMenuButton()}
      <p class="tiny">Mic stays on this device. Public-domain hymns only.</p>
    </nav>
    <main id="main">${inner}</main>
    <nav class="dock" aria-label="Loft paths">
      ${pathButtons(screen, "")}
    </nav>`;
  }

  function wrap(inner) {
    return `<div class="app ${screenClass()}">${shell(inner)}</div>`;
  }

  function picker() {
    document.body.classList.remove("menu-open");
    const rows = SINGING.bands.map((b) =>
      `<button type="button" class="staff-row touchy" data-band="${b.id}">
        <span class="note-cue" aria-hidden="true"></span>
        <span class="row-copy"><strong>${b.label}</strong><span>${BLURB[b.id]}</span></span>
      </button>`
    ).join("");
    appEl.innerHTML = `<div class="app is-home is-pick">
      ${loftHero("A loft for finding your voice")}
      <main id="main">
      <section class="panel score-plate">
        <p class="kicker">Choose a pew</p>
        <h2>Which studio hour?</h2>
        <p class="lead">Stage names only — no marks, no ages on the page.</p>
        <div class="staff-board">
          ${CLEF_SVG}
          <div class="staff-lines" aria-hidden="true"></div>
          <div class="staff-picker">${rows}</div>
        </div>
      </section>
      </main>
    </div>`;
  }

  function trophyIcon() {
    return `<svg class="hud-trophy" viewBox="0 0 32 32" aria-hidden="true"><path d="M10 6 h12 v6 a6 6 0 0 1 -12 0 z" fill="#e0a03a"/><path d="M8 8 h-3 a4 4 0 0 0 4 6" fill="none" stroke="#c48a4a" stroke-width="2"/><path d="M24 8 h3 a4 4 0 0 1 -4 6" fill="none" stroke="#c48a4a" stroke-width="2"/><rect x="14" y="18" width="4" height="5" fill="#8a5a2e"/><rect x="10" y="23" width="12" height="3" rx="1" fill="#6e4220"/></svg>`;
  }

  function windSvg(count) {
    const n = Math.max(1, Number(count) || 1);
    const h = 28 + n * 108;
    const pts = [[150, 10]];
    for (let i = 0; i < n; i++) {
      const side = i % 3;
      const x = side === 0 ? 72 : (side === 2 ? 228 : 150);
      const y = 46 + i * 108;
      pts.push([x, y]);
    }
    pts.push([150, h - 8]);
    let d = "M " + pts[0][0] + " " + pts[0][1];
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const cy = (prev[1] + cur[1]) / 2;
      d += " C " + prev[0] + " " + cy + ", " + cur[0] + " " + cy + ", " + cur[0] + " " + cur[1];
    }
    return `<svg class="unit-wind" viewBox="0 0 300 ${h}" preserveAspectRatio="none" aria-hidden="true">
      <path class="trail-bed" d="${d}"/>
      <path class="trail-road" d="${d}"/>
      <path class="trail-dash" d="${d}"/>
    </svg>`;
  }

  function sceneryHtml(unit) {
    const landmark = (unit && unit.landmark) === "flag" ? "flag" : "sign";
    return `<div class="map-scenery" aria-hidden="true">
      <span class="hill hill-a"></span>
      <span class="hill hill-b"></span>
      <span class="map-${landmark}"></span>
    </div>`;
  }

  function nodeState(item, journey, recId) {
    const locked = window.SingingJourney && SingingJourney.isLocked(item, band(), journey);
    const done = !!(journey.done && journey.done[item.id]);
    if (locked) return "locked";
    if (done) return "done";
    if (item.id === recId) return "active";
    return "open";
  }

  function home() {
    const p = prog();
    const journey = journeyOf(p);
    const b = band();
    const rec = window.SingingJourney ? SingingJourney.nextRecommended(journey, b) : null;
    const recId = rec && rec.item ? rec.item.id : "";
    const units = window.SingingJourney ? SingingJourney.unitsForBand(b) : [];
    const pathProg = window.SingingJourney ? SingingJourney.pathProgress(journey, b) : { done: 0, total: 0, pct: 0 };
    const perch = journey.introSeen ? poseForScreen("map") : poseForScreen("mapIntro");
    const meterLabel = pathProg.endowed
      ? ("Head start · " + pathProg.done + " of " + pathProg.total)
      : (pathProg.done + " of " + pathProg.total);
    let path = "";
    units.forEach((unit, ui) => {
      const unlocked = !window.SingingJourney || SingingJourney.unitUnlocked(journey, unit.id, b);
      const tally = window.SingingJourney ? SingingJourney.unitTally(journey, unit.id, b) : { total: 0, done: 0 };
      const items = window.SingingJourney ? SingingJourney.itemsForUnit(unit.id, b) : [];
      if (ui > 0) {
        path += `<svg class="map-link" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true">
          <path class="trail-bed" d="M 150 0 C 176 12, 124 24, 150 36"/>
          <path class="trail-road" d="M 150 0 C 176 12, 124 24, 150 36"/>
          <path class="trail-dash" d="M 150 0 C 176 12, 124 24, 150 36"/>
        </svg>`;
      }
      const activeUnit = rec && rec.unit && rec.unit.id != null ? rec.unit.id : 0;
      const isPerch = unit.id === activeUnit;
      const isCheckpoint = !isPerch && (unit.id % 2 === 1 || (tally.done === tally.total && tally.total));
      const unitGuest = guestForUnit(unit.id) || unit.guest || "";
      path += `<section class="map-zone journey-unit unit-tone-${unit.id % 4}${unlocked ? "" : " is-locked"}" data-unit="${unit.id}"${unitGuest ? ` data-guest="${esc(unitGuest)}"` : ""}>`;
      path += sceneryHtml(unit);
      path += `<header class="unit-banner unit-tone-${unit.id % 4}">
        <span class="unit-post" aria-hidden="true"></span>
        <span class="unit-num">${unit.id}</span>
        <strong>Unit ${unit.id} · ${esc(unit.title)}</strong>
        <span class="unit-tally">${tally.done}/${tally.total}</span>
      </header>`;
      path += windSvg(items.length);
      if (isPerch) {
        /* Guest units keep a sit companion; lead perches use a topical map pose. */
        const perchPose = unitGuest ? "sit" : perch;
        const pick = journeyPick();
        path += `<div class="map-buddy is-perch${pick.isLead ? "" : " is-guest"}" id="map-buddy">${journeyBuddy(perchPose)}</div>`;
        if (unitGuest) {
          path += `<div class="map-buddy is-unit-guest is-guest" aria-hidden="true">${mascotWrap("sit", "mascot-guest", guestOpts(unitGuest))}</div>`;
        }
      } else if (isCheckpoint) {
        /* Guest units keep a sit companion; encourage (no guest PNG) stays Cardinal. */
        if (unitGuest) {
          path += `<div class="map-buddy is-checkpoint is-guest" aria-hidden="true">${mascotWrap("sit", "", guestOpts(unitGuest))}</div>`;
        } else {
          path += `<div class="map-buddy is-checkpoint">${mascotWrap(unlocked ? poseForUnit(unit.id) : poseForScreen("gate"))}</div>`;
        }
      } else if (unitGuest) {
        path += `<div class="map-buddy is-unit-guest is-guest" aria-hidden="true">${mascotWrap("sit", "mascot-guest", guestOpts(unitGuest))}</div>`;
      } else {
        path += `<div class="map-buddy is-unit-guest" aria-hidden="true">${mascotWrap(poseForUnit(unit.id), "mascot-guest")}</div>`;
      }
      path += `<ol class="unit-nodes">`;
      items.forEach((item, idx) => {
        const state = nodeState(item, journey, recId);
        const side = ["is-left", "is-mid", "is-right"][idx % 3];
        const nodeGuest = guestForItem(item) || unitGuest;
        path += `<li class="journey-node ${side} is-${state}" data-state="${state}" data-id="${esc(item.id)}" data-unit="${unit.id}"${nodeGuest ? ` data-guest="${esc(nodeGuest)}"` : ""}>
          <button type="button" class="node-btn touchy" data-act="${state === "locked" ? "lesson-gate" : "open-node"}" data-id="${esc(item.id)}" data-unit="${unit.id}" aria-label="${esc(item.title)}${state === "locked" ? ". Locked" : ""}">
            ${state === "active" ? '<span class="start-pill">START</span>' : ""}
            ${nodeBadgeHtml(item, state)}
            <span class="node-title">${esc(item.title)}</span>
          </button>
        </li>`;
      });
      path += `</ol></section>`;
    });
    appEl.innerHTML = wrap(`
      <section class="journey-map" id="journey">
        <div class="map-hud" id="map-hud">
          <span class="hud-streak" id="hud-streak" aria-label="Day streak ${journey.streak || 0}">Streak ${journey.streak || 0}</span>
          <span class="hud-xp" id="hud-xp">XP ${journey.xp || 0}</span>
          <div class="hud-meter" id="hud-meter" role="progressbar" aria-valuemin="0" aria-valuemax="${pathProg.total || 0}" aria-valuenow="${pathProg.done || 0}" aria-label="Journey progress">
            <span class="hud-meter-fill" style="--fill-scale:${(Number(pathProg.pct) || 0) / 100}"></span>
            <span class="hud-meter-label">${esc(meterLabel)}</span>
          </div>
          <button type="button" class="hud-history touchy" id="journey-history" data-go="history" aria-label="History">${trophyIcon()}</button>
        </div>
        ${companionBadge()}
        <div class="map-stage">
          ${gateHint ? `<div class="gate-pop" id="gate-pop" role="dialog" aria-label="Locked">
            ${mascotWrap(poseForScreen("gate"))}
            <p class="gate-hint" id="gate-hint" role="status">${esc(gateHint)}</p>
            ${gateUnit != null ? `<button type="button" class="btn amber touchy testout-btn" data-act="unit-testout" data-unit="${gateUnit}">Test out</button>` : ""}
          </div>` : ""}
          <div class="journey-path" id="journey-path">${path}</div>
        </div>
        <details class="loft-extra">
          <summary class="touchy">Studio notes</summary>
          <div class="extra-body">
            <p class="tiny">Mic is ${p.mic && PitchMic.allowed ? "on (local only)" : "off"}. Public-domain hymns plus original learning songs. Daily goal ${journey.dailyGoal || 5} min.</p>
            ${choirHtml()}
          </div>
        </details>
      </section>
    `);
  }

  function onboardScreen() {
    const step = onboardStep;
    let inner = `<section class="panel onboard-stage" id="onboard">
      <button type="button" class="onboard-skip touchy" id="onboard-skip" data-act="onboard-skip">Skip</button>`;
    const pick = journeyPick();
    if (step <= 0) {
      inner += `${journeyBuddy("wave", "mascot-hero")}
        <p class="onboard-kicker">Hi from ${esc(pick.name)}</p>
        <h2>Welcome to the loft</h2>
        <p class="lead">A short path of pitch, beat, solfege, and hymns. Skip anytime.</p>
        ${buddyGreetingCTA()}
        <button type="button" class="btn primary touchy" id="onboard-next" data-act="onboard-next">Continue</button>`;
    } else if (step === 1) {
      inner += `${journeyBuddy("wave")}
        <p class="onboard-kicker">Daily goal</p>
        <h2>How long today?</h2>
        <div class="goal-row" role="group" aria-label="Daily goal">
          ${[3, 5, 10].map((mins) => `<button type="button" class="goal-card touchy" data-act="onboard-goal" data-goal="${mins}"><strong>${mins}</strong><small>min</small></button>`).join("")}
        </div>`;
    } else {
      inner += `${journeyBuddy("wave")}
        <p class="onboard-kicker">Skill</p>
        <h2>Have you sung before?</h2>
        <div class="skill-row" role="group" aria-label="Skill">
          <button type="button" class="skill-card touchy" id="skill-new" data-act="onboard-skill" data-skill="new"><strong>Brand new</strong></button>
          <button type="button" class="skill-card touchy" id="skill-sung" data-act="onboard-skill" data-skill="sung"><strong>I've sung before</strong></button>
        </div>`;
    }
    inner += `</section>`;
    appEl.innerHTML = wrap(inner);
  }

  function skipOnboard() {
    setProg((p) => {
      const j = journeyOf(p);
      j.onboarded = true;
      if (window.SingingJourney) SingingJourney.writeInto(p, j);
    });
    onboardStep = 0;
    go("home");
  }

  function finishOnboard(skill) {
    skill = skill === "sung" ? "sung" : "new";
    setProg((p) => {
      const j = journeyOf(p);
      j.onboarded = true;
      j.skill = skill;
      if (skill === "sung") j.introSeen = true;
      if (window.SingingJourney) SingingJourney.writeInto(p, j);
    });
    onboardStep = 0;
    if (skill === "sung") {
      startTestOut(1);
      return;
    }
    go("home");
  }

  function startTestOut(unit) {
    unit = Number(unit);
    if (!isFinite(unit) || unit < 1) { go("home"); return; }
    const b = band();
    if (window.SingingJourney && !SingingJourney.unitHasContent(unit, b)) {
      gateHint = "No songs in this band for Unit " + unit;
      gateUnit = unit;
      go("home");
      return;
    }
    testOutUnit = unit;
    go("testout");
  }

  function testOutScreen() {
    const unit = testOutUnit != null ? testOutUnit : 1;
    const challenge = window.SingingJourney ? SingingJourney.testOutChallenge(unit, band()) : null;
    const meta = window.SingingJourney ? SingingJourney.unitMeta(unit) : { title: "Pitch rail" };
    appEl.innerHTML = wrap(`
      <section class="panel testout-stage" id="testout">
        <div class="testout-mascots">
          ${mascotWrap(poseForScreen("testout"))}
          ${mascotWrap(poseForScreen("clearRetry"))}
        </div>
        <p class="kicker">Test out</p>
        <h2>Unit ${unit} · ${esc(meta && meta.title)}</h2>
        <p class="lead">Show this stop once. A clear pass opens the trail ahead.</p>
        <button type="button" class="btn primary touchy" data-act="testout-start" data-unit="${unit}">Start the challenge</button>
        <button type="button" class="btn touchy" data-go="home">Back to the map</button>
      </section>
    `);
    if (!challenge) {
      const lead = $(".testout-stage .lead");
      if (lead) lead.textContent = "No challenge is ready for this unit.";
    }
  }

  function introScreen() {
    appEl.innerHTML = wrap(`
      <section class="panel intro-stage" id="intro">
        ${mascotWrap(poseForScreen("intro"), "mascot-hero")}
        ${lessonHeadHtml("loft-start", "Loft start", "Open the score", "Cardinal will perch on the map. Match a call, keep a beat, then climb the hymns.")}
        <button type="button" class="btn primary touchy" data-act="intro-done">Open the loft</button>
      </section>
    `);
  }

  function historyScreen() {
    const p = prog();
    const hist = window.SingingHistory ? SingingHistory.read(p) : { recent: [], best: {} };
    const focus = window.SingingHistory ? SingingHistory.focus(hist) : null;
    const pose = focus && focus.count ? poseForScreen("historyFocus") : poseForScreen("history");
    let rows = "";
    (hist.recent || []).slice(0, 20).forEach((run) => {
      rows += `<li class="hist-row${run.passed ? "" : " is-low"}">
        <strong>${esc(run.title)}</strong>
        <span class="tiny">${esc(run.day)} · ${esc(run.score)}%${run.passed ? "" : " · needs another look"}</span>
      </li>`;
    });
    appEl.innerHTML = wrap(`
      <section class="panel history-stage" id="history">
        ${journeyBuddy(pose)}
        ${companionBadge()}
        <p class="kicker">Past results</p>
        <h2>History</h2>
        ${focus && focus.run ? `<div class="hist-focus" id="hist-focus">
          <p class="tiny">${esc(focus.reason)}</p>
          <p>${esc(focus.run.title)} · ${esc(focus.run.score)}%</p>
        </div>` : `<p class="lead" id="hist-empty">Finish a stop to start a history.</p>`}
        ${rows ? `<ol class="hist-list" id="hist-list">${rows}</ol>` : ""}
        <button type="button" class="btn primary touchy" data-go="home">Back to the map</button>
      </section>
    `);
  }

  function applyHashTargets() {
    const head = hashHead();
    const tail = hashTail();
    const b = band();
    if (head === "pitch" && tail) {
      const found = SINGING.pitches.find((x) => x.id === tail);
      if (found && ok(found, b)) pitchTarget = found;
    }
    if (head === "rhythm" && tail) {
      const list = rhythmsFor(b);
      const i = list.findIndex((r) => r.id === tail);
      if (i >= 0) rhythmAt = i;
    }
  }

  function pitchScreen() {
    const b = band();
    const list = pitchesFor(b);
    const p = prog();
    const t = pitchTarget && list.some((x) => x.id === pitchTarget.id) ? pitchTarget : defaultPitch(b);
    pitchTarget = t;
    const hz = ForestSynth.midiToHz(t.midi);
    const micOn = p.mic && PitchMic.allowed;
    const young = b === "baby" || b === "toddler";
    const meter = micOn
      ? `<div class="pitch-meter" id="meter">
          <div class="target" style="bottom:46%"></div>
          <div class="needle" id="needle" style="bottom:8%"></div>
        </div>
        <p class="pitch-readout" id="readout">Listening · target ${Math.round(hz)} Hz</p>`
      : `<p class="pitch-readout" id="readout">${young ? "Mic off · tap the matching bird" : "Mic off · tap High / Same / Low"}</p>
         <div class="pitch-meter" id="meter" aria-hidden="true">
          <div class="target" style="bottom:46%"></div>
        </div>`;
    appEl.innerHTML = wrap(`
      <section class="panel stage">
        ${lessonHeadHtml("pitch-" + t.id, "Pitch rail", esc(t.label), young ? "Hear the call. Tap the picture of the bird that sang." : "Hear the pitch. Match with your voice, or tap High / Same / Low if the mic stays off.")}
        <img class="story-art" src="${img(t.img)}" alt="">
        ${meter}
        <div class="grid">
          <button class="btn sky touchy" type="button" data-act="hearpitch">Hear the pitch</button>
          <button class="btn amber touchy" type="button" data-act="mic">${micOn ? "Stop mic" : "Allow mic (local)"}</button>
        </div>
        <p class="tiny">${young ? "Which bird sang? (works with no mic)" : "Which call matches? (works with no mic)"}</p>
        <div class="grid ${young ? "birds" : ""}" id="match-birds"></div>
        <details class="loft-extra">
          <summary class="touchy">Mic and pitch list</summary>
          <div class="extra-body">
            <div class="mic-warn">The microphone is optional. If you allow it, sound is measured here only. It is never sent anywhere.</div>
            <div class="list" style="margin-top:10px">
              ${list.map((x) => `<button class="row ${x.id===t.id?"done":""} touchy" type="button" data-pitch="${x.id}">${x.label}</button>`).join("")}
            </div>
          </div>
        </details>
      </section>
    `);
    const box = $("#match-birds");
    if (box && young) {
      const birds = [
        { img: "owl", name: "Owl", midi: 52 },
        { img: "wren", name: "Wren", midi: 60 },
        { img: "cardinal", name: "Cardinal", midi: 72 }
      ];
      box.innerHTML = birds.map((bird) => {
        const midi = bird.img === t.img ? t.midi : bird.midi;
        return `<button class="choice bird-pick touchy" type="button" data-match="${midi}" data-right="${t.midi}"><img src="${img(bird.img)}" alt="${bird.name}"></button>`;
      }).join("");
    } else if (box) {
      const choices = [t.midi - 5, t.midi, t.midi + 7];
      for (let i = choices.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
      box.innerHTML = choices.map((m) => {
        const label = m < t.midi ? "Low" : m > t.midi ? "High" : "Same";
        return `<button class="choice touchy" type="button" data-match="${m}" data-right="${t.midi}">${label}</button>`;
      }).join("");
    }
    startMeter();
    if (b === "baby") {
      heardPitch = true;
      ForestSynth.playNote(t.midi, 0.8);
    }
  }

  function startMeter() {
    if (pitchTimer) cancelAnimationFrame(pitchTimer);
    const needle = $("#needle");
    const readout = $("#readout");
    if (!needle) return;
    const loop = () => {
      if (!PitchMic.allowed || !pitchTarget) return;
      const r = PitchMic.read();
      const target = ForestSynth.midiToHz(pitchTarget.midi);
      if (r.hz && r.confidence > 0.2) {
        const cents = PitchMic.centsOff(r.hz, target);
        const y = Math.max(6, Math.min(88, 46 - cents / 4));
        needle.style.bottom = y + "%";
        readout.textContent = Math.round(r.hz) + " Hz · " + (cents > 0 ? "+" : "") + Math.round(cents) + " cents";
        if (Math.abs(cents) < (band() === "upper" ? 40 : 80) && r.confidence > 0.25) {
          readout.textContent += " · in the loft";
        }
      } else {
        readout.textContent = "Listening… sing toward the amber line";
      }
      pitchTimer = requestAnimationFrame(loop);
    };
    if (PitchMic.allowed) loop();
  }

  function rhythmScreen() {
    const b = band();
    const list = rhythmsFor(b);
    const r = list[Math.min(rhythmAt, list.length - 1)];
    appEl.innerHTML = wrap(`
      <section class="panel stage">
        ${lessonHeadHtml("rhythm-" + r.id, "Pulse", esc(r.name), "Hear the click. Tap the pad on the sounds, rest on the hush.")}
        <p class="tiny">${esc(r.say)}</p>
        <div class="tap-row"><button class="tap-pad touchy" type="button" id="pad" data-act="tap">Tap</button></div>
        <div class="staff" id="rhythm-vis"></div>
        <div class="grid">
          <button class="btn sky touchy" type="button" data-act="playrhythm">Play pattern</button>
          <button class="btn primary touchy" type="button" data-act="checkrhythm">I kept the beat</button>
          <button class="btn touchy" type="button" data-act="prevr">Back</button>
          <button class="btn touchy" type="button" data-act="nextr">Next pattern</button>
        </div>
      </section>
    `);
    drawRhythm(r);
  }
  function drawRhythm(r) {
    const el = $("#rhythm-vis");
    if (!el) return;
    el.innerHTML = r.pattern.map((d, i) => {
      const left = 8 + i * (80 / Math.max(4, r.pattern.length));
      if (d === 0) return "";
      return `<span class="note-dot" style="left:${left}%; top:${d < 1 ? 28 : 48}px"></span>`;
    }).join("");
  }
  function playRhythm() {
    const b = band();
    const list = rhythmsFor(b);
    const r = list[Math.min(rhythmAt, list.length - 1)];
    const bpm = b === "baby" || b === "toddler" ? 70 : 90;
    const beat = 60 / bpm;
    const pad = $("#pad");
    taps = [];
    expectedTaps = [];
    const origin = performance.now() + 40;
    let t = 0;
    r.pattern.forEach((d) => {
      const dur = (d === 0 ? 1 : d) * beat * 1000;
      if (d !== 0) {
        expectedTaps.push(origin + t);
        setTimeout(() => {
          ForestSynth.click(d >= 1);
          if (pad) { pad.classList.add("pulse"); setTimeout(() => pad.classList.remove("pulse"), 120); }
        }, t);
      }
      t += dur;
    });
  }
  function scoreRhythm() {
    if (window.SingingScore && SingingScore.scoreRhythm) {
      return SingingScore.scoreRhythm(expectedTaps, taps, 280);
    }
    const need = expectedTaps.length;
    if (!need || taps.length < need) {
      return { score: 0, stars: 0, grade: "", passed: false, hit: 0, need: need || 0 };
    }
    const got = taps.slice(0, need);
    const g0 = got[0];
    const e0 = expectedTaps[0];
    const tol = 280;
    const okAll = got.every((g, i) => Math.abs((g - g0) - (expectedTaps[i] - e0)) < tol);
    return scoreMeta(okAll ? 100 : 35);
  }

  function solfegeScreen() {
    const b = band();
    let notes = SINGING.solfege;
    if (b === "baby" || b === "toddler") notes = notes.filter((n) => ["Do", "Sol", "high Do"].includes(n.syl) || n.syl === "Mi" && b !== "baby");
    if (b === "baby") notes = SINGING.solfege.filter((n) => ["Do", "Sol"].includes(n.syl));
    if (b === "preschool") notes = SINGING.solfege.filter((n) => ["Do", "Re", "Mi", "Sol", "high Do"].includes(n.syl));
    appEl.innerHTML = wrap(`
      <section class="panel stage">
        ${lessonHeadHtml("solfege-scale", "Solfege studio", "Climb the scale", "Tap a syllable. Hear it. Then climb Do to Do. Original song “Climb the Branch” — not a copyrighted movie lyric.")}
        <div class="solfege">
          ${notes.map((n) => `<button type="button" class="touchy" data-sol="${n.syl}">${n.syl}</button>`).join("")}
        </div>
        <p class="tiny" id="sol-hint">Hand sign waits beside the pew.</p>
        <div class="grid" style="margin-top:10px">
          <button class="btn sky touchy" type="button" data-act="scaleup">Climb up</button>
          <button type="button" class="btn touchy" data-act="scaledown">Climb down</button>
          <button class="btn primary wide touchy" type="button" data-act="solfege-done">The loft learned this</button>
        </div>
      </section>
    `);
  }

  function songsScreen() {
    const b = band();
    const hymns = SINGING.songs.filter((s) => s.kind === "hymn" && ok(s, b));
    if (b === "upper") {
      hymns.sort((a, c) => (a.id === "come-thou-fount" ? -1 : c.id === "come-thou-fount" ? 1 : 0));
    }
    const tunes = SINGING.songs.filter((s) => s.kind === "tune" && ok(s, b));
    const orig = SINGING.songs.filter((s) => s.kind === "original" && ok(s, b));
    const kindLabel = (s) => (s.kind === "hymn" ? "hymn" : s.kind === "tune" ? "teaching tune" : "original");
    const row = (s) => `<button class="row ${prog().done.songs[s.id]?"done":""} touchy" type="button" data-song="${s.id}">
      ${lessonArtImg("song-" + s.id, "lesson-chip", 40)}
      <span class="row-copy"><span>${esc(s.title)}</span><span class="tiny">${kindLabel(s)}</span></span>
    </button>`;
    appEl.innerHTML = wrap(`
      <section class="panel">
        <p class="kicker">Hymn shelf</p>
        <h2>Public-domain hymns</h2>
        <p class="lead">Melodies are played by the device, not by a recording. Lyrics are old enough to share.</p>
        <div class="list">${hymns.map(row).join("")}</div>
      </section>
      ${tunes.length ? `<details class="loft-extra">
        <summary class="touchy">Teaching tunes</summary>
        <div class="extra-body">
          <p class="kicker">Practice stand</p>
          <h2>Teaching tunes</h2>
          <p class="lead">Pitch games, not church hymns.</p>
          <div class="list">${tunes.map(row).join("")}</div>
        </div>
      </details>` : ""}
      <details class="loft-extra">
        <summary class="touchy">Original learning songs</summary>
        <div class="extra-body">
          <p class="kicker">Studio book</p>
          <h2>Original learning songs</h2>
          <div class="list">${orig.map(row).join("")}</div>
        </div>
      </details>
    `);
  }

  function songView(id) {
    const s = SINGING.songs.find((x) => x.id === id);
    if (!s) return songsScreen();
    const kicker = s.kind === "hymn" ? "Hymn" : s.kind === "tune" ? "Teaching tune" : "Original song";
    appEl.innerHTML = wrap(`
      <section class="panel">
        ${lessonHeadHtml("song-" + s.id, kicker, esc(s.title), "")}
        <p class="tiny">${esc(s.source)}</p>
        <p class="lyrics" id="lyrics">${s.lyrics.split("\n").map((ln) => `<span>${esc(ln)}</span>`).join("\n")}</p>
        <div class="grid">
          <button class="btn sky touchy" type="button" data-act="playsong" data-songid="${s.id}">Play melody</button>
          <button class="btn primary touchy" type="button" data-speak="${encodeURIComponent(s.title + ". " + s.lyrics)}">Hear words</button>
          <button class="btn amber wide touchy" type="button" data-songdone="${s.id}">I echoed the call</button>
          <button class="btn wide touchy" type="button" data-go="songs">All songs</button>
        </div>
      </section>
    `);
  }

  function needsOnboard() {
    const j = journeyOf();
    const head = hashHead();
    if (j.onboarded) return false;
    if (head === "onboard") return true;
    if (head === "home" || head === "") return true;
    return false;
  }

  function render() {
    window.scrollTo(0, 0);
    hideCelebrate();
    const b = band();
    if (!b) { picker(); window.__singingReady = true; return; }
    if (initedBand !== b) {
      pitchTarget = defaultPitch(b);
      rhythmAt = defaultRhythmIndex(b);
      initedBand = b;
    }
    document.body.className = "band-" + b;
    applyHashTargets();
    const raw = hashRaw();
    const head = hashHead();
    if (needsOnboard()) {
      onboardScreen();
      window.__singingReady = true;
      return;
    }
    if (raw.startsWith("song/")) songView(raw.slice(5));
    else if (head === "pitch") pitchScreen();
    else if (head === "rhythm") rhythmScreen();
    else if (head === "solfege") solfegeScreen();
    else if (head === "songs") songsScreen();
    else if (head === "history") historyScreen();
    else if (head === "intro") introScreen();
    else if (head === "testout") testOutScreen();
    else if (head === "onboard") onboardScreen();
    else home();
    window.__singingReady = true;
  }

  document.body.addEventListener("click", async (e) => {
    if (window.ForestSynth && ForestSynth.unlock) ForestSynth.unlock();
    const t = e.target.closest("[data-band],[data-go],[data-act],[data-pitch],[data-guess],[data-match],[data-sol],[data-song],[data-songdone],[data-speak],[data-songid],[data-goal],[data-skill],[data-id]");
    if (!t) {
      if (e.target.closest("#pad")) taps.push(performance.now());
      return;
    }
    if (t.dataset.band) {
      setBand(t.dataset.band);
      const j = journeyOf();
      go(j.onboarded ? "home" : "onboard");
      return;
    }
    if (t.dataset.go) {
      document.body.classList.remove("menu-open");
      gateHint = "";
      go(t.dataset.go);
      return;
    }
    if (t.dataset.act === "menu") {
      toggleMenu();
      return;
    }
    if (t.dataset.act === "buddy-pick") {
      setMenu(false);
      openBuddyPicker();
      return;
    }
    if (t.dataset.act === "buddy-greet") {
      openBuddyPicker();
      return;
    }
    if (t.dataset.act === "menu-close") {
      setMenu(false);
      return;
    }
    if (t.dataset.act === "reband") {
      localStorage.removeItem(KEY_BAND);
      const url = new URL(location.href);
      url.searchParams.delete("band");
      history.replaceState({}, "", url);
      picker();
      return;
    }
    if (t.dataset.act === "onboard-next") { onboardStep = 1; onboardScreen(); return; }
    if (t.dataset.act === "onboard-skip") { skipOnboard(); return; }
    if (t.dataset.act === "onboard-goal") {
      setProg((p) => {
        const j = journeyOf(p);
        j.dailyGoal = Number(t.dataset.goal) || 5;
        if (window.SingingJourney) SingingJourney.writeInto(p, j);
      });
      onboardStep = 2;
      onboardScreen();
      return;
    }
    if (t.dataset.act === "onboard-skill") { finishOnboard(t.dataset.skill); return; }
    if (t.dataset.act === "celebrate-continue" || t.dataset.act === "celebrate-pause") {
      hideCelebrate();
      go("home");
      return;
    }
    if (t.dataset.act === "open-node") {
      const item = window.SingingJourney ? SingingJourney.findNode(t.dataset.id, band()) : null;
      gateHint = "";
      openItem(item);
      return;
    }
    if (t.dataset.act === "lesson-gate") {
      const unit = Number(t.dataset.unit);
      gateUnit = unit;
      gateHint = window.SingingJourney ? SingingJourney.gateHint(unit) : "Finish the earlier trail first";
      home();
      return;
    }
    if (t.dataset.act === "unit-testout") { startTestOut(t.dataset.unit); return; }
    if (t.dataset.act === "testout-start") {
      const unit = Number(t.dataset.unit || testOutUnit || 1);
      testOutUnit = unit;
      const challenge = window.SingingJourney ? SingingJourney.testOutChallenge(unit, band()) : null;
      if (challenge) openItem(challenge);
      else go("home");
      return;
    }
    if (t.dataset.act === "intro-done") {
      finishNode(nodeForIntro(), { kind: "intro", clearTitle: "Loft open" });
      return;
    }
    if (t.dataset.act === "tap") {
      taps.push(performance.now());
      return;
    }
    if (t.dataset.act === "hearpitch") {
      heardPitch = true;
      ForestSynth.playNote(pitchTarget.midi, 0.8);
      return;
    }
    if (t.dataset.act === "mic") {
      try {
        if (PitchMic.allowed) {
          PitchMic.stop();
          setProg((p) => { p.mic = false; });
        } else {
          await PitchMic.request();
          setProg((p) => { p.mic = true; });
        }
      } catch (err) {
        const young = band() === "baby" || band() === "toddler";
        celebrate("Mic stayed off.", young ? "You can still tap the matching bird." : "You can still tap High, Same, or Low.", { pose: "encourage", kind: "retry" });
      }
      pitchScreen();
      return;
    }
    if (t.dataset.pitch) {
      pitchTarget = SINGING.pitches.find((x) => x.id === t.dataset.pitch);
      heardPitch = false;
      pitchScreen();
      return;
    }
    if (t.dataset.match) {
      const midi = Number(t.dataset.match);
      ForestSynth.playNote(midi, 0.5);
      if (!heardPitch && !(prog().mic && PitchMic.allowed)) {
        const young = band() === "baby" || band() === "toddler";
        celebrate("Hear the pitch first.", young ? "Echo the call, then tap the matching bird." : "Echo the call, then tap High, Same, or Low.", { pose: "encourage", kind: "retry" });
        return;
      }
      if (midi === Number(t.dataset.right)) {
        t.classList.add("right");
        setProg((p) => { p.done.pitch[pitchTarget.id] = true; });
        finishNode(nodeForPitch(pitchTarget.id), { kind: "pitch", hit: 1, need: 1, score: 100, clearTitle: "Pitch matched" });
      } else {
        t.classList.add("wrong");
        ForestSynth.miss();
        finishNode(nodeForPitch(pitchTarget.id), { passed: false, kind: "pitch", hit: 0, need: 1, score: 30, retry: "Hear the call, then match again." });
      }
      return;
    }
    if (t.dataset.act === "playrhythm") { playRhythm(); return; }
    if (t.dataset.act === "checkrhythm") {
      const list = rhythmsFor(band());
      const r = list[Math.min(rhythmAt, list.length - 1)];
      const rhythm = scoreRhythm();
      if (!rhythm.passed) {
        ForestSynth.miss();
        finishNode(nodeForRhythm(r.id), {
          passed: false,
          kind: "rhythm",
          hit: rhythm.hit || 0,
          need: rhythm.need || expectedTaps.length || 1,
          score: rhythm.score || 35,
          retry: "Hear the pattern, then tap with it."
        });
        return;
      }
      setProg((p) => { p.done.rhythm[String(rhythmAt)] = true; p.done.rhythm[r.id] = true; });
      finishNode(nodeForRhythm(r.id), {
        kind: "rhythm",
        hit: rhythm.hit != null ? rhythm.hit : expectedTaps.length,
        need: rhythm.need != null ? rhythm.need : expectedTaps.length,
        score: rhythm.score,
        clearTitle: "Beat kept"
      });
      return;
    }
    if (t.dataset.act === "nextr") {
      const list = rhythmsFor(band());
      rhythmAt = (rhythmAt + 1) % list.length;
      rhythmScreen();
      return;
    }
    if (t.dataset.act === "prevr") {
      const list = rhythmsFor(band());
      rhythmAt = (rhythmAt - 1 + list.length) % list.length;
      rhythmScreen();
      return;
    }
    if (t.dataset.sol) {
      const n = SINGING.solfege.find((x) => x.syl === t.dataset.sol);
      solTapped = true;
      ForestSynth.playNote(n.midi, 0.55);
      ForestSynth.speak(n.syl);
      const hint = $("#sol-hint");
      if (hint) hint.textContent = n.syl + " — " + n.hint + " " + n.hand;
      document.querySelectorAll(".solfege button").forEach((btn) => btn.classList.toggle("on", btn.dataset.sol === n.syl));
      return;
    }
    if (t.dataset.act === "scaleup") {
      solTapped = true;
      const notes = SINGING.solfege;
      notes.forEach((n, i) => setTimeout(() => ForestSynth.playNote(n.midi, 0.35), i * 380));
      return;
    }
    if (t.dataset.act === "scaledown") {
      solTapped = true;
      const notes = SINGING.solfege.slice().reverse();
      notes.forEach((n, i) => setTimeout(() => ForestSynth.playNote(n.midi, 0.35), i * 380));
      return;
    }
    if (t.dataset.act === "solfege-done") {
      if (!solTapped) {
        celebrate("Climb a scale first.", "Tap a syllable or climb the scale, then a voice may join.", { pose: "encourage", kind: "retry" });
        return;
      }
      setProg((p) => { p.done.solfege.scale = true; });
      finishNode(nodeForSolfege(), { kind: "solfege", hit: 1, need: 1, score: 100, clearTitle: "Scale climbed" });
      return;
    }
    if (t.dataset.song) { go("song/" + t.dataset.song); return; }
    if (t.dataset.act === "playsong") {
      const s = SINGING.songs.find((x) => x.id === t.dataset.songid);
      heardSong[s.id] = true;
      ForestSynth.playMelody(s.melody, s.bpm, (i) => {
        const el = $("#lyrics");
        if (!el) return;
        const lines = s.lyrics.split("\n");
        const line = Math.min(lines.length - 1, Math.floor(i * lines.length / s.melody.length));
        el.innerHTML = lines.map((ln, li) => `<span class="${li === line ? "on" : ""}">${ln}</span>`).join("\n");
      });
      return;
    }
    if (t.dataset.songdone) {
      if (!heardSong[t.dataset.songdone]) {
        celebrate("Hear it first.", "Play the melody, echo the call, then a voice may join.", { pose: "encourage", kind: "retry" });
        return;
      }
      setProg((p) => { p.done.songs[t.dataset.songdone] = true; });
      finishNode(nodeForSong(t.dataset.songdone), { kind: "song", hit: 1, need: 1, score: 100, clearTitle: "Song echoed" });
      return;
    }
    if (t.dataset.speak) {
      ForestSynth.speak(decodeURIComponent(t.dataset.speak));
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });
  window.addEventListener("hashchange", () => { if (!applyingHash) render(); });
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
