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

  function hashScreen() { return (location.hash || "#home").replace("#", "") || "home"; }
  function go(s) { location.hash = s; render(); window.scrollTo(0, 0); }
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
    p.mic = !!p.mic;
    return p;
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

  const CLEF_SVG = `<svg class="clef" viewBox="0 0 28 100" aria-hidden="true" focusable="false">
      <path fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round"
        d="M15.2 7.2
           C18.6 24.5 6.2 32.5 7.4 53
           C8.4 69.5 19.8 74.2 22.6 62.2
           C24.8 52.4 14.2 50.6 11.6 60.4
           C9.2 69.8 16.4 77.2 23 76.4
           M15.2 7.2
           C13.6 2.8 10.4 4.2 11.6 10.8
           M17.8 84.5
           C10.4 86.2 8.2 78.6 14.4 75.2"/>
      <circle cx="11.2" cy="90.6" r="3.6" fill="currentColor"/>
    </svg>`;

  function loftHero(caption) {
    return `<figure class="loft-hero">
      <div class="loft-hero-art">
      <svg viewBox="0 0 720 200" preserveAspectRatio="xMidYMid meet" focusable="false" aria-hidden="true">
        <defs>
          <linearGradient id="loft-wall" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#24324c"/>
            <stop offset="1" stop-color="#12192a"/>
          </linearGradient>
          <radialGradient id="loft-lamp" cx="50%" cy="0%" r="70%">
            <stop offset="0" stop-color="#f0c060" stop-opacity="0.55"/>
            <stop offset="0.45" stop-color="#e0a03a" stop-opacity="0.18"/>
            <stop offset="1" stop-color="#1a2438" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="loft-maple" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#e2c08a"/>
            <stop offset="1" stop-color="#8a5a2e"/>
          </linearGradient>
          <linearGradient id="loft-paper" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stop-color="#f4efe4"/>
            <stop offset="1" stop-color="#e8dfcc"/>
          </linearGradient>
        </defs>
        <rect width="720" height="200" fill="url(#loft-wall)"/>
        <rect width="720" height="200" fill="url(#loft-lamp)"/>
        <g fill="#2a3c58">
          <rect x="42" y="38" width="14" height="118" rx="3"/>
          <rect x="62" y="28" width="16" height="128" rx="3"/>
          <rect x="84" y="18" width="18" height="138" rx="3"/>
          <rect x="108" y="28" width="16" height="128" rx="3"/>
          <rect x="130" y="38" width="14" height="118" rx="3"/>
        </g>
        <g fill="#c48a4a">
          <rect x="36" y="148" width="116" height="10" rx="2"/>
          <ellipse cx="94" cy="164" rx="58" ry="8"/>
        </g>
        <path d="M220 168 L500 168 L548 198 L172 198 Z" fill="url(#loft-maple)"/>
        <path d="M248 148 L472 148 L508 168 L212 168 Z" fill="#c48a4a"/>
        <path d="M276 130 L444 130 L472 148 L248 148 Z" fill="#e2c08a"/>
        <g>
          <rect x="528" y="62" width="132" height="92" rx="8" fill="url(#loft-paper)"/>
          <path d="M548 86 h92 M548 102 h92 M548 118 h92 M548 134 h92" stroke="#2a241c" stroke-width="1.4" opacity="0.45"/>
          <ellipse cx="568" cy="116" rx="8" ry="6" fill="#1a2438" transform="rotate(-18 568 116)"/>
          <path d="M574 116 L574 86" stroke="#1a2438" stroke-width="2"/>
        </g>
        <circle cx="360" cy="22" r="10" fill="#f0c060"/>
        <path d="M360 32 L352 46 L368 46 Z" fill="#e0a03a"/>
      </svg>
      </div>
      ${caption ? `<figcaption class="caption">${caption}</figcaption>` : ""}
    </figure>`;
  }

  function celebrate(title, sub) {
    $("#celebrate-title").textContent = title;
    $("#celebrate-sub").textContent = sub;
    $("#celebrate").classList.add("show");
    ForestSynth.chirp();
    setTimeout(() => $("#celebrate").classList.remove("show"), reduceMotion() ? 400 : 1400);
  }
  function addBird(id) {
    setProg((p) => { if (!p.birds.includes(id)) p.birds.push(id); });
    celebrate("A voice joined the loft.", "The pews are filling.");
  }

  function choirHtml() {
    const n = Math.min(prog().birds.length, 16);
    if (!n) return '<p class="tiny">The loft is quiet. Match a pitch or finish a song and voices will take a pew.</p>';
    let h = '<div class="choir" aria-label="Voices in the loft">';
    for (let i = 0; i < n; i++) h += `<div class="voice" data-seat="${i % 4}"><span class="robe"></span></div>`;
    return h + "</div><p class='tiny'>" + n + (n === 1 ? " voice" : " voices") + " in the loft</p>";
  }

  function screenClass() {
    const sc = hashScreen();
    if (sc.startsWith("song/")) return "is-song";
    if (sc === "pitch") return "is-pitch";
    if (sc === "rhythm") return "is-rhythm";
    if (sc === "solfege") return "is-solfege";
    if (sc === "songs") return "is-songs";
    return "is-home";
  }

  function pathButtons(screen, extraClass) {
    const sc = screen.startsWith("song/") ? "songs" : screen;
    return [
      ["home", "Loft"],
      ["pitch", "Pitch"],
      ["rhythm", "Beat"],
      ["solfege", "Solfege"],
      ["songs", "Songs"]
    ].map(([id, label]) => {
      const on = sc === id ? " on" : "";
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
    const screen = hashScreen();
    const showHero = screen === "home";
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
      <p class="tiny menu-kicker">Paths</p>
      ${pathButtons(screen, "menu-link touchy")}
      <p class="tiny menu-kicker">Studio hour</p>
      <button type="button" class="btn primary wide touchy" data-act="reband">Change pew · ${label}</button>
      <p class="tiny">Mic stays on this device. Public-domain hymns only.</p>
    </nav>
    ${showHero ? loftHero("Voices join the loft as skills grow") : ""}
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

  function home() {
    const p = prog();
    appEl.innerHTML = wrap(`
      <section class="panel">
        <p class="kicker">The loft</p>
        <h2>Open the score. Lift the tone.</h2>
        <p class="lead">Match a pitch, keep a beat, climb Do–Re–Mi, and sing public-domain hymns. Original studio songs teach the skills. Nothing is uploaded. The mic stays on this device, and only if you allow it.</p>
        ${choirHtml()}
        <div class="grid grove" style="margin-top:12px">
          <button class="tile touchy" type="button" data-go="pitch"><span class="ico">Pitch rail</span><strong>Pitch matching</strong></button>
          <button class="tile touchy" type="button" data-go="rhythm"><span class="ico">Pulse</span><strong>Rhythm</strong></button>
          <button class="tile touchy" type="button" data-go="solfege"><span class="ico">Scale</span><strong>Solfege</strong></button>
          <button class="tile touchy" type="button" data-go="songs"><span class="ico">Shelf</span><strong>Hymns &amp; songs</strong></button>
        </div>
      </section>
      <details class="loft-extra">
        <summary class="touchy">Studio notes</summary>
        <div class="extra-body">
          <p class="tiny">Mic is ${p.mic && PitchMic.allowed ? "on (local only)" : "off"}. Public-domain hymns plus original learning songs. No class-copyrighted lyrics.</p>
        </div>
      </details>
    `);
  }

  let pitchTarget = null;
  let pitchTimer = null;
  function pitchesFor(b) { return SINGING.pitches.filter((p) => ok(p, b)); }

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
        <p class="kicker">Pitch rail</p>
        <h2>${t.label}</h2>
        <img class="story-art" src="${img(t.img)}" alt="">
        <p class="lead">${young ? "Hear the call. Tap the picture of the bird that sang." : "Hear the pitch. Match with your voice, or tap High / Same / Low if the mic stays off."}</p>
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

  let rhythmTimer = null;
  function rhythmScreen() {
    const b = band();
    const list = SINGING.rhythm.filter((r) => ok(r, b));
    const r = list[Math.min(rhythmAt, list.length - 1)];
    appEl.innerHTML = wrap(`
      <section class="panel stage">
        <p class="kicker">Pulse</p>
        <h2>${r.name}</h2>
        <p class="lead">Hear the click. Tap the pad on the sounds, rest on the hush.</p>
        <p class="tiny">${r.say}</p>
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
  let rhythmAt = 0;
  let taps = [];
  let expectedTaps = [];
  const heardSong = {};
  let heardPitch = false;
  let solTapped = false;
  let initedBand = null;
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
    const list = SINGING.rhythm.filter((r) => ok(r, b));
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
    const need = expectedTaps.length;
    if (!need || taps.length < need) return false;
    const got = taps.slice(0, need);
    const g0 = got[0];
    const e0 = expectedTaps[0];
    const tol = 280;
    return got.every((g, i) => Math.abs((g - g0) - (expectedTaps[i] - e0)) < tol);
  }

  function solfegeScreen() {
    const b = band();
    let notes = SINGING.solfege;
    if (b === "baby" || b === "toddler") notes = notes.filter((n) => ["Do", "Sol", "high Do"].includes(n.syl) || n.syl === "Mi" && b !== "baby");
    if (b === "baby") notes = SINGING.solfege.filter((n) => ["Do", "Sol"].includes(n.syl));
    if (b === "preschool") notes = SINGING.solfege.filter((n) => ["Do", "Re", "Mi", "Sol", "high Do"].includes(n.syl));
    appEl.innerHTML = wrap(`
      <section class="panel stage">
        <p class="kicker">Solfege studio</p>
        <h2>Climb the scale</h2>
        <img class="story-art" src="${img("path")}" alt="Sunlit path toward the loft">
        <p class="lead">Tap a syllable. Hear it. Then climb Do to Do. Original song “Climb the Branch” — not a copyrighted movie lyric.</p>
        <div class="solfege">
          ${notes.map((n) => `<button type="button" class="touchy" data-sol="${n.syl}">${n.syl}</button>`).join("")}
        </div>
        <p class="tiny" id="sol-hint">Hand sign waits beside the pew.</p>
        <div class="grid" style="margin-top:10px">
          <button class="btn sky touchy" type="button" data-act="scaleup">Climb up</button>
          <button class="btn touchy" type="button" data-act="scaledown">Climb down</button>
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
      <span>${s.title}</span><span class="tiny">${kindLabel(s)}</span>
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
    appEl.innerHTML = wrap(`
      <section class="panel">
        <p class="kicker">${s.kind === "hymn" ? "Hymn" : s.kind === "tune" ? "Teaching tune" : "Original song"}</p>
        <img class="story-art" src="${img(s.img)}" alt="">
        <h2>${s.title}</h2>
        <p class="tiny">${s.source}</p>
        <p class="lyrics" id="lyrics">${s.lyrics.split("\n").map((ln) => `<span>${ln}</span>`).join("\n")}</p>
        <div class="grid">
          <button class="btn sky touchy" type="button" data-act="playsong" data-songid="${s.id}">Play melody</button>
          <button class="btn primary touchy" type="button" data-speak="${encodeURIComponent(s.title + ". " + s.lyrics)}">Hear words</button>
          <button class="btn amber wide touchy" type="button" data-songdone="${s.id}">I echoed the call</button>
          <button class="btn wide touchy" type="button" data-go="songs">All songs</button>
        </div>
      </section>
    `);
  }

  function render() {
    window.scrollTo(0, 0);
    const b = band();
    if (!b) { picker(); return; }
    if (initedBand !== b) {
      pitchTarget = defaultPitch(b);
      rhythmAt = defaultRhythmIndex(b);
      initedBand = b;
    }
    document.body.className = "band-" + b;
    const sc = hashScreen();
    if (sc.startsWith("song/")) return songView(sc.slice(5));
    if (sc === "pitch") return pitchScreen();
    if (sc === "rhythm") return rhythmScreen();
    if (sc === "solfege") return solfegeScreen();
    if (sc === "songs") return songsScreen();
    home();
  }

  document.body.addEventListener("click", async (e) => {
    if (window.ForestSynth && ForestSynth.unlock) ForestSynth.unlock();
    const t = e.target.closest("[data-band],[data-go],[data-act],[data-pitch],[data-guess],[data-match],[data-sol],[data-song],[data-songdone],[data-speak],[data-songid]");
    if (!t) {
      if (e.target.closest("#pad")) taps.push(performance.now());
      return;
    }
    if (t.dataset.band) { setBand(t.dataset.band); go("home"); return; }
    if (t.dataset.go) {
      document.body.classList.remove("menu-open");
      go(t.dataset.go);
      return;
    }
    if (t.dataset.act === "menu") {
      toggleMenu();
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
        celebrate("Mic stayed off.", young ? "You can still tap the matching bird." : "You can still tap High, Same, or Low.");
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
        celebrate("Hear the pitch first.", young ? "Echo the call, then tap the matching bird." : "Echo the call, then tap High, Same, or Low.");
        return;
      }
      if (midi === Number(t.dataset.right)) {
        t.classList.add("right");
        setProg((p) => { p.done.pitch[pitchTarget.id] = true; });
        addBird("pitch-" + pitchTarget.id);
      } else {
        t.classList.add("wrong");
        ForestSynth.miss();
      }
      return;
    }
    if (t.dataset.act === "playrhythm") { playRhythm(); return; }
    if (t.dataset.act === "checkrhythm") {
      if (!scoreRhythm()) {
        ForestSynth.miss();
        celebrate("Keep the click’s beat.", "Hear the pattern, then tap with it.");
        return;
      }
      setProg((p) => { p.done.rhythm[String(rhythmAt)] = true; });
      addBird("rhythm-" + rhythmAt);
      return;
    }
    if (t.dataset.act === "nextr") {
      const list = SINGING.rhythm.filter((r) => ok(r, band()));
      rhythmAt = (rhythmAt + 1) % list.length;
      rhythmScreen();
      return;
    }
    if (t.dataset.act === "prevr") {
      const list = SINGING.rhythm.filter((r) => ok(r, band()));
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
        celebrate("Climb a scale first.", "Tap a syllable or climb the scale, then a voice may join.");
        return;
      }
      setProg((p) => { p.done.solfege.scale = true; });
      addBird("solfege");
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
        celebrate("Hear it first.", "Play the melody, echo the call, then a voice may join.");
        return;
      }
      setProg((p) => { p.done.songs[t.dataset.songdone] = true; });
      addBird(t.dataset.songdone);
      return;
    }
    if (t.dataset.speak) {
      ForestSynth.speak(decodeURIComponent(t.dataset.speak));
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") setMenu(false);
  });
  window.addEventListener("hashchange", render);
  if (document.documentElement.dataset.runner !== "1" && "serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
  render();
})();
