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
  function celebrate(msg) {
    const el = document.getElementById("garden-celebrate");
    const p = document.getElementById("garden-celebrate-msg");
    if (!el || !p) return;
    p.textContent = msg || "That plot is tended.";
    el.hidden = false;
    setTimeout(function () {
      el.hidden = true;
    }, 1200);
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
      if ("serviceWorker" in navigator) navigator.serviceWorker.register("./sw.js", { scope: "./" });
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
    const [data, manifest, catalog] = await Promise.all([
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

    function save() {
      progress.updatedAt = new Date().toISOString();
      if (hs().writeProgress) hs().writeProgress(SUBJECT, progress);
      else {
        try {
          const key = hs().progressKey ? hs().progressKey(SUBJECT) : "hs.progress.standalone." + SUBJECT;
          localStorage.setItem(key, JSON.stringify(progress));
        } catch (e) {}
      }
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
    function finishBed(bed) {
      progress.bedsDone[bed.id] = true;
      if (bed.id === "sounds") progress.soundsDone = true;
      progress.blooms += 1;
      addStamp(bed.id);
      save();
      cue("bloom");
      celebrate((bed.title || "That plot") + " blooms.");
      setTimeout(home, wait() + 400);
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
    function bindDeskChrome() {
      bindMenu();
      bindMute();
      bindSwitch();
    }

    function home() {
      window.scrollTo(0, 0);
      silence();
      host.className = "garden band-" + b;
      const stamps = (progress.stamps || [])
        .slice(-12)
        .map(function (s) {
          return '<span class="garden-stamp">' + esc(s) + "</span>";
        })
        .join("");
      let plots = "";
      (data.beds || []).forEach(function (bed) {
        const lock = bedLocked(bed);
        const bid = bed.id === "sounds" ? "go-sounds" : "go-" + bed.id;
        plots +=
          '<div class="garden-plot' +
          (lock ? " is-locked" : "") +
          '">' +
          img(bed.slot) +
          '<button type="button" id="' +
          bid +
          '"' +
          (lock ? " disabled" : "") +
          ">" +
          esc(bed.title) +
          (lock ? " — " + esc(lock) : "") +
          "</button></div>";
      });
      const extrasOpen = !phoneChrome();
      const extrasInner = stamps
        ? '<div class="garden-stamps">' + stamps + "</div>"
        : "";
      const deskTools = extrasOpen ? extraBtns() : "";
      host.innerHTML =
        (extrasOpen ? "" : topChrome("")) +
        '<div class="garden-home">' +
        '<header class="garden-mast">' +
        img("hero", "garden-hero") +
        "</header>" +
        '<div class="garden-desk-copy">' +
        lampMark() +
        "<h1>" +
        esc(data.title) +
        "</h1><p>" +
        esc(data.intro.body) +
        '</p><p class="garden-blooms">' +
        bloomLabel(progress.blooms) +
        " · " +
        stampLabel(progress.stamps.length || 0) +
        (progress.totalMinutes ? " · " + progress.totalMinutes + " min in the sundial" : "") +
        "</p>" +
        (deskTools ? '<div class="garden-desk-tools">' + deskTools + "</div>" : "") +
        (extrasInner
          ? '<details class="garden-extras"' +
            (extrasOpen ? " open" : "") +
            "><summary>Stamps and notes</summary>" +
            extrasInner +
            "</details>"
          : "") +
        "</div>" +
        '<div class="garden-path">' +
        plots +
        "</div></div>";
      bindDeskChrome();
      (data.beds || []).forEach(function (bed) {
        const bid = bed.id === "sounds" ? "go-sounds" : "go-" + bed.id;
        const btn = document.getElementById(bid);
        if (!btn || btn.disabled) return;
        btn.onclick = function () {
          speak(bed.audioText || bed.title);
          if (bed.kind === "books") listBooks();
          else if (bed.kind === "timer") timer(bed);
          else if (bed.kind === "comprehend") startComprehend();
          else startItems(bed);
        };
      });
      speak(data.intro.audioText);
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
        const item = items[itemIndex];
        if (!item) {
          finishBed(bed);
          return;
        }
        const expect = item.answer || item.blend;
        const isSound = bed.kind === "sounds" || (!item.kind && item.phoneme);
        const isBlend = !!(item.sounds && item.sounds.length) && !item.kind;
        host.className = "garden band-" + b;

        if (isBlend) {
          const sounds = item.sounds || [];
          const line = phonemeLine(sounds);
          host.innerHTML =
            chrome("Hear the sounds") +
            '<div class="garden-prompt"><h2>Blend</h2><p>Tap each seed in order, then blend.</p></div>' +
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
            "<h2>Helper word</h2><p>" +
            esc(item.prompt || "Look and say. This word is not sounded out letter by letter.") +
            "</p>";
          autoSpeak = item.audioText || expect;
          hearLabel = "Hear it";
        } else if (item.kind === "vocab" || bed.kind === "vocab") {
          promptHtml =
            "<h2>" +
            esc(item.word || "Vocabulary bloom") +
            "</h2><p>" +
            esc(item.prompt || "What does this garden word mean?") +
            "</p>";
          autoSpeak = item.audioText || item.word;
          hearLabel = "Hear the word";
        } else {
          promptHtml = "<h2>" + esc(bed.title || "Garden") + "</h2><p>" + esc(item.prompt || "") + "</p>";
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
        '<div class="garden-intro"><h1>Garden books</h1><p>The next book is on the path. Tap a word to hear it.</p></div>' +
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
          save();
          cue("bloom");
          celebrate(titleOfBook(id) + " is tended.");
          setTimeout(listBooks, 900);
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
          '<div class="garden-intro"><h1>Sundial reading</h1><p class="garden-timer">' +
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
              save();
              cue("bloom");
              celebrate("The sundial is done.");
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
