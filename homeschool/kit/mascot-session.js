/* Shared mascot splash hide + once-per-session encouraging greeting.
   Configure via <html data-hs-app data-hs-title data-hs-splash-bg> and optional
   window.__HS_MASCOT_SESSION. Tests may pre-set sessionStorage keys or
   window.__HS_SKIP_WELCOME = true. */
(function (global) {
  "use strict";

  var HS = (global.HS = global.HS || {});
  /* Dismiss once the interactive shell is ready — never wait on window.load
     (images/audio/fonts) or SW background fill. Max wait is a hard fallback. */
  var SPLASH_MIN_MS = 220;
  var SPLASH_MAX_MS = 2800;
  var POSE_FALLBACKS = ["encourage", "wave", "sit", "cheer", "celebrate"];
  var SPLASH_PHASES = {
    init: { label: "Initializing app…", pct: 12 },
    lessons: { label: "Loading lessons…", pct: 42 },
    assets: { label: "Loading assets…", pct: 68 },
    offline: { label: "Caching offline assets…", pct: 82 },
    ready: { label: "Ready…", pct: 100 }
  };

  /* Subject tips keyed by unit id (or island/bed id for math/reading). */
  var TIPS = {
    art: {
      "0": {
        topic: "Color Dock",
        tip: "Name three harbor colors out loud, then find each one on your paper before you paint."
      },
      "1": {
        topic: "Shape Harbor",
        tip: "Build with big shapes first—circles, triangles, rectangles—then add the small details."
      },
      "2": {
        topic: "Mix Pan",
        tip: "Mix two primaries slowly. Stop when you see the new color; don’t keep stirring it muddy."
      },
      "3": {
        topic: "Pier Lessons",
        tip: "Watch the demo once, then copy the steps on paper—eyes up, then pencil down."
      },
      "4": {
        topic: "Looking Wall",
        tip: "Pick one masterpiece. Ask: what is the biggest shape? Where is the darkest dark?"
      },
      "5": {
        topic: "Studio Challenges",
        tip: "For value work, squint. Lights and darks jump out when details soften."
      },
      "6": {
        topic: "Open Canvas",
        tip: "Free paint: fill the page with one strong idea, then stop before it gets crowded."
      },
      "7": {
        topic: "Postcard Rack",
        tip: "Keep postcard art simple—one subject, one clear color story, one bold stamp."
      },
      _default: {
        topic: "Harbor Studio",
        tip: "Look first, mix second, then finish on paper. Your chameleon is ready when you are."
      }
    },
    bible: {
      "0": {
        topic: "First steps",
        tip: "Meet the hillside gently. Read the verse once slowly, then say it back without peeking."
      },
      "1": {
        topic: "Memory pasture",
        tip: "Hide the word in your heart: say the verse, cover one phrase, then say the whole line."
      },
      "2": {
        topic: "Story path",
        tip: "Walk the story in order—who, what happened next, and how God cared for them."
      },
      "3": {
        topic: "Book fold",
        tip: "Name books in small groups. Clap once per book so the list stays steady."
      },
      "4": {
        topic: "Heart qualities",
        tip: "Pick one fruit of the Spirit and name one kind action you can practice today."
      },
      _default: {
        topic: "Shepherd’s Hillside",
        tip: "Start with one short verse. Speak it kindly, then walk the path one step at a time."
      }
    },
    drums: {
      "0": {
        topic: "How to play",
        tip: "Start soft on the pad. Keep wrists loose and count out loud: 1, 2, 3, 4."
      },
      "1": {
        topic: "Grip and strokes",
        tip: "Hold the stick like a relaxed handshake. Bounce from the fulcrum, not a tight fist."
      },
      "2": {
        topic: "Single strokes",
        tip: "Even hands first. Slow is strong—match Left and Right before you add speed."
      },
      "3": {
        topic: "Doubles and buzz",
        tip: "For open doubles, let the stick rebound twice. Keep both notes clear, not rushed."
      },
      "4": {
        topic: "Flams",
        tip: "Grace note soft and close, main stroke clear. Think “tap—TAP,” not two equal hits."
      },
      "5": {
        topic: "Drags",
        tip: "Two quiet grace notes, then the main stroke. Stay relaxed so the drag doesn’t stiffen."
      },
      "6": {
        topic: "Paradiddles",
        tip: "Say R L R R · L R L L while you play. Accents stay strong; diddles stay light."
      },
      "7": {
        topic: "Measured rolls",
        tip: "Count every note in the roll. Even spacing matters more than raw speed today."
      },
      "8": {
        topic: "Compound and mastery",
        tip: "Combine cleanly: one idea at a time—flam, then diddle, then put them together slowly."
      },
      _default: {
        topic: "Drum Line Shed",
        tip: "Warm up soft and even. Count out loud, then play—Woodpecker keeps time with you."
      }
    },
    geography: {
      "0": {
        topic: "Atlantic coast",
        tip: "Trace the coast with your finger. Name one state, then the water beside it."
      },
      "1": {
        topic: "Heartland west",
        tip: "Find the plains first, then slide west to the Pacific. Say each region once."
      },
      "2": {
        topic: "High country",
        tip: "Mountains and lakes: point to a range, then name a Great Lake before you quiz."
      },
      "3": {
        topic: "Waters and trails",
        tip: "Follow a river or trail on the map. Ask where it starts and where it leads."
      },
      "4": {
        topic: "Landmark summit",
        tip: "Pick one famous feature. Say its name, then the region it sits in."
      },
      _default: {
        topic: "Hot-Air Balloon Expedition",
        tip: "Open the chart, find north, then place one region before you take a quiz flight."
      }
    },
    history: {
      "0": {
        topic: "All aboard",
        tip: "Claim your first ticket. Say the era name, then one reason that stop matters."
      },
      "1": {
        topic: "Crossing seas",
        tip: "Ocean voyages: who came, why they sailed, and what harbor they hoped to find."
      },
      "2": {
        topic: "Revolution",
        tip: "Tea, independence, first president—put the three events in time order out loud."
      },
      "3": {
        topic: "Growing nation",
        tip: "Rivers and bargains changed the map. Name one purchase or trail that widened the land."
      },
      "4": {
        topic: "Civil War era",
        tip: "Split, war, reunion. Ask: what problem divided the nation, and what repaired it?"
      },
      "5": {
        topic: "Industry and wars",
        tip: "Factories, neighbors, and world wars—pick one story and say how daily life changed."
      },
      "6": {
        topic: "Modern & documents",
        tip: "Read founding words slowly. Circle a phrase, then explain it in your own words."
      },
      _default: {
        topic: "Time-Travel Train",
        tip: "All aboard: pick one station, say when it happened, then take the quiz with care."
      }
    },
    math: {
      facts: {
        topic: "Fact Dock",
        tip: "Use doubles, plus-one, and make-ten. Say the strategy before you write the answer."
      },
      place: {
        topic: "Ten Crates",
        tip: "Bundle tens first. 3 tens and 4 ones is 34—not 43. Draw the crates if you need them."
      },
      money: {
        topic: "Coin Cove",
        tip: "Count coins from largest to smallest. Touch each coin once so none get double-counted."
      },
      time: {
        topic: "Clock Harbor",
        tip: "Hour hand first, then minutes. Say “o’clock” or “thirty” before you mark the clock."
      },
      paper: {
        topic: "Paper Anchor",
        tip: "Technique in the app, then finish on paper. Show your work—digits in neat columns."
      },
      _default: {
        topic: "Treasure Voyage",
        tip: "Chart one island at a time. Try the technique aloud, then drop anchor on paper."
      }
    },
    movement: {
      "0": {
        topic: "Warm-up ring",
        tip: "Watch once, then bounce gently in place. Soft knees keep the warm-up safe and fun."
      },
      "1": {
        topic: "Parade trail",
        tip: "March with tall posture, then freeze like a statue when the call says stop."
      },
      "2": {
        topic: "Count call",
        tip: "Count the steps out loud. Match your feet to the numbers—no rushing the last beat."
      },
      "3": {
        topic: "Style tracks",
        tip: "Ballet, tap, or street: pick one style, make the shape clear, then hold it still."
      },
      "4": {
        topic: "Lead the show",
        tip: "Build a short sequence: start pose, travel, end pose. Practice it twice slowly."
      },
      "5": {
        topic: "Ribbon board",
        tip: "Collect stamps with clean form—quality beats speed on every ribbon."
      },
      _default: {
        topic: "Circus Parade",
        tip: "Warm up, then move with control. Cheetah loves clear shapes and soft landings."
      }
    },
    reading: {
      cvc: {
        topic: "Short word plot",
        tip: "Say each sound, then blend: /c/ /a/ /t/ → cat. Finger under the letters as you go."
      },
      helpers: {
        topic: "Helper signs",
        tip: "Helper words are look-and-say. Point, say it, then find it again in the line."
      },
      blends: {
        topic: "Blend hedge",
        tip: "Keep the first two consonants glued: bl-, st-, tr-. Then add the vowel."
      },
      digraphs: {
        topic: "Trellis teams",
        tip: "Two letters, one sound—sh, ch, th, ck, ng. Whisper the team, then read the word."
      },
      silent: {
        topic: "Silent e row",
        tip: "Magic e makes the vowel say its name. Cover the e, then uncover and compare."
      },
      teams: {
        topic: "Vowel orchard",
        tip: "Vowel teams stick together. Spot the team first, then read through the word."
      },
      _default: {
        topic: "Garden reading",
        tip: "Walk one bed at a time. Sound → blend → word. Owl is proud of careful reading."
      }
    },
    science: {
      "0": {
        topic: "Trail start",
        tip: "Meet Otter on the path. Look closely, name what you see, then jot one field note."
      },
      "1": {
        topic: "Habitats",
        tip: "Walk a place in your mind: who lives there, what do they need, what would you stamp?"
      },
      "2": {
        topic: "Tin and lens",
        tip: "Collect one plate, then look closer. Notice edges, texture, and tiny parts."
      },
      "3": {
        topic: "Lab tent",
        tip: "Home experiments stay safe: ask a parent, measure carefully, clean up when done."
      },
      "4": {
        topic: "Body station",
        tip: "Senses and systems—point to where you feel or hear, then name the body part."
      },
      "5": {
        topic: "Machines",
        tip: "Levers, ramps, wheels: find one simple machine at home and say how it helps."
      },
      "6": {
        topic: "Weather hill",
        tip: "Sky notes today: clouds, wind, or rain. Link it to the water cycle in one sentence."
      },
      "7": {
        topic: "Sort table",
        tip: "Sort by one rule at a time—size, kind, or parts—then check a partner’s sort."
      },
      "8": {
        topic: "Lookout",
        tip: "Creation notes: wonder out loud, then write one careful observation."
      },
      "9": {
        topic: "Journal",
        tip: "Write what you saw in complete sentences. Date the page so the trail stays clear."
      },
      _default: {
        topic: "Field Expedition",
        tip: "Observe, wonder, then record. Otter’s tip: one careful note beats ten rushed ones."
      }
    },
    singing: {
      "0": {
        topic: "Loft start",
        tip: "Stand tall, soft knees, easy breath. Hum once before you open the score."
      },
      "1": {
        topic: "Pitch rail",
        tip: "Hear the call first, then match it. If you miss, slide gently—don’t shout the note."
      },
      "2": {
        topic: "Pulse",
        tip: "Tap the beat in your lap. Keep the pulse steady while you sing short phrases."
      },
      "3": {
        topic: "Solfege",
        tip: "Climb Do–Re–Mi slowly. Hand signs or steps help the pitch ladder stay clear."
      },
      "4": {
        topic: "Hymn shelf",
        tip: "Read the words once spoken, then sing one phrase. Breathe at the commas."
      },
      _default: {
        topic: "Choir Loft",
        tip: "Breath, listen, then sing. Cardinal likes clear tone more than loud tone."
      }
    }
  };

  function inRunner() {
    var el = document.documentElement;
    return !!(
      el &&
      (el.dataset.runner === "1" || (el.classList && el.classList.contains("hs-runner")))
    );
  }

  function cfg() {
    var el = document.documentElement;
    var extra = global.__HS_MASCOT_SESSION || {};
    return {
      appId: String(extra.appId || (el && el.getAttribute("data-hs-app")) || "").toLowerCase(),
      title: String(extra.title || (el && el.getAttribute("data-hs-title")) || document.title || "Let’s learn"),
      splashBg: String(extra.splashBg || (el && el.getAttribute("data-hs-splash-bg")) || ""),
      splashPose: String(extra.splashPose || (el && el.getAttribute("data-hs-splash-pose")) || "wave"),
      greetPose: String(extra.greetPose || (el && el.getAttribute("data-hs-greet-pose")) || "encourage")
    };
  }

  function sessionKey(appId) {
    return "hs.session.welcome." + appId;
  }

  function welcomeSeen(appId) {
    try {
      if (global.__HS_SKIP_WELCOME) return true;
      if (sessionStorage.getItem("hs.session.welcome.__skip") === "1") return true;
      /* Automation skips unless a test sets hs.session.welcome.force=1. */
      if (
        global.navigator &&
        global.navigator.webdriver &&
        sessionStorage.getItem("hs.session.welcome.force") !== "1"
      ) {
        return true;
      }
      return sessionStorage.getItem(sessionKey(appId)) === "1";
    } catch (e) {
      return false;
    }
  }

  function markWelcomeSeen(appId) {
    try {
      sessionStorage.setItem(sessionKey(appId), "1");
    } catch (e) {}
  }

  function poseUrl(pose) {
    return "./assets/mascot/" + pose + ".png";
  }

  function buddyChoice(appId) {
    try {
      if (global.HSBuddy && typeof global.HSBuddy.load === "function") {
        return global.HSBuddy.load(appId) || { characterId: null, name: "" };
      }
      var raw = localStorage.getItem("hs.buddy." + appId);
      if (!raw) return { characterId: null, name: "" };
      var data = JSON.parse(raw);
      return {
        characterId: data && data.characterId ? String(data.characterId) : null,
        name: data && data.name ? String(data.name).trim() : ""
      };
    } catch (e) {
      return { characterId: null, name: "" };
    }
  }

  function buddyPoseUrl(characterId, pose) {
    var id = String(characterId || "").replace(/[^a-z0-9_-]/gi, "");
    var p = pickPose(pose);
    if (!id) return poseUrl(p);
    /* Guests usually ship sit/cheer/celebrate; encourage falls back via onerror. */
    if (p === "wave" || p === "encourage") p = "sit";
    return "./assets/mascot/guests/" + id + "/" + p + ".png";
  }

  function prettyBuddyName(characterId, custom) {
    if (custom) return custom;
    if (!characterId) return "";
    return String(characterId)
      .split("-")
      .map(function (part) {
        return part ? part.charAt(0).toUpperCase() + part.slice(1) : "";
      })
      .join(" ");
  }

  function pickPose(preferred) {
    var list = [preferred].concat(POSE_FALLBACKS);
    var seen = {};
    var i;
    var p;
    for (i = 0; i < list.length; i++) {
      p = String(list[i] || "").replace(/[^a-z0-9_-]/gi, "");
      if (!p || seen[p]) continue;
      seen[p] = 1;
      return p;
    }
    return "sit";
  }

  function readRawProgress(appId) {
    var folder;
    var key;
    var raw;
    var i;
    var k;
    try {
      if (HS.readProgress) {
        raw = HS.readProgress(appId);
        if (raw && typeof raw === "object" && Object.keys(raw).length) return raw;
      }
    } catch (e) {}
    try {
      folder = HS.learnerFolder ? HS.learnerFolder() : "standalone";
      key = "hs.progress." + folder + "." + appId;
      raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch (e2) {}
    try {
      for (i = 0; i < localStorage.length; i++) {
        k = localStorage.key(i);
        if (k && k.indexOf("hs.progress.") === 0 && k.slice(-(appId.length + 1)) === "." + appId) {
          raw = localStorage.getItem(k);
          if (raw) return JSON.parse(raw);
        }
      }
    } catch (e3) {}
    try {
      raw = localStorage.getItem("hs.progress." + appId);
      if (raw) return JSON.parse(raw);
    } catch (e4) {}
    return {};
  }

  function unitKeyFromProgress(appId, prog) {
    var journey = (prog && prog.journey) || prog || {};
    var placed = journey.placed;
    var keys;
    var i;
    var order;

    if (typeof placed === "number" && isFinite(placed)) {
      return String(Math.max(0, Math.floor(placed)));
    }

    if (appId === "math") {
      order = ["facts", "place", "money", "time", "paper", "measure", "fractions", "multiply", "divide"];
      placed = journey.placed || prog.chests || {};
      for (i = 0; i < order.length; i++) {
        if (!placed[order[i]] && !placed["chest-" + order[i]]) return order[i];
      }
      keys = Object.keys(placed || {});
      return keys.length ? keys[keys.length - 1] : "facts";
    }

    if (appId === "reading") {
      order = ["cvc", "helpers", "blends", "digraphs", "silent", "teams", "books"];
      placed = journey.placed || {};
      for (i = 0; i < order.length; i++) {
        if (!placed[order[i]]) return order[i];
      }
      return "cvc";
    }

    if (placed && typeof placed === "object") {
      keys = Object.keys(placed);
      if (keys.length) return keys.sort()[0];
    }

    return "0";
  }

  function tipFor(appId, unitKey) {
    var catalog = TIPS[appId] || {};
    var entry = catalog[unitKey] || catalog._default || {
      topic: cfg().title,
      tip: "You are ready. Take one careful step, then celebrate the progress."
    };
    return {
      topic: entry.topic,
      tip: entry.tip,
      unitKey: unitKey
    };
  }

  function hideSplash(splash) {
    if (!splash || splash.getAttribute("data-hs-done") === "1") return;
    splash.setAttribute("data-hs-done", "1");
    splash.classList.add("is-done");
    window.setTimeout(function () {
      if (splash.parentNode) splash.parentNode.removeChild(splash);
    }, 320);
  }

  function lockWelcome(on) {
    document.documentElement.classList.toggle("hs-welcome-lock", !!on);
  }

  function dismissWelcome(root, appId) {
    markWelcomeSeen(appId);
    lockWelcome(false);
    if (root && root.parentNode) root.parentNode.removeChild(root);
  }

  function showWelcome(meta) {
    var appId = meta.appId;
    var tip;
    var root;
    var card;
    var img;
    var kicker;
    var topic;
    var body;
    var btn;
    var pose;
    var prog;

    if (!appId || welcomeSeen(appId)) return;
    if (document.documentElement.dataset.runner === "1") {
      markWelcomeSeen(appId);
      return;
    }

    prog = readRawProgress(appId);
    tip = tipFor(appId, unitKeyFromProgress(appId, prog));
    pose = pickPose(meta.greetPose);
    var buddy = buddyChoice(appId);
    var buddyName = prettyBuddyName(buddy.characterId, buddy.name);

    root = document.createElement("div");
    root.id = "hs-mascot-welcome";
    root.className = "hs-mascot-welcome";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-labelledby", "hs-mascot-welcome-topic");
    root.setAttribute("data-hs-welcome", "1");
    root.setAttribute("data-hs-unit", tip.unitKey);

    card = document.createElement("div");
    card.className = "hs-mascot-welcome-card";

    img = document.createElement("img");
    img.width = 132;
    img.height = 132;
    img.decoding = "async";
    img.setAttribute("data-hs-pose", pose);
    if (buddy.characterId) {
      img.src = buddyPoseUrl(buddy.characterId, pose);
      img.alt = buddyName || "";
      img.onerror = function () {
        img.onerror = function () {
          var next = pickPose("wave");
          pose = next;
          img.setAttribute("data-hs-pose", pose);
          img.src = poseUrl(pose);
        };
        img.src = poseUrl(pose);
      };
    } else {
      img.src = poseUrl(pose);
      img.alt = "";
      img.onerror = function () {
        var next = pickPose("wave");
        if (next !== pose) {
          pose = next;
          img.setAttribute("data-hs-pose", pose);
          img.src = poseUrl(pose);
        }
      };
    }

    kicker = document.createElement("p");
    kicker.className = "hs-mascot-welcome-kicker";
    kicker.textContent = buddyName
      ? meta.title + " · with " + buddyName
      : meta.title;

    topic = document.createElement("h2");
    topic.id = "hs-mascot-welcome-topic";
    topic.className = "hs-mascot-welcome-topic";
    topic.textContent = tip.topic;

    body = document.createElement("p");
    body.className = "hs-mascot-welcome-tip";
    body.textContent = tip.tip;

    btn = document.createElement("button");
    btn.type = "button";
    btn.className = "hs-mascot-welcome-go";
    btn.id = "hs-mascot-welcome-go";
    btn.textContent = "Let's go";
    btn.addEventListener("click", function () {
      dismissWelcome(root, appId);
    });

    var pickBtn = document.createElement("button");
    pickBtn.type = "button";
    pickBtn.className = "hs-mascot-welcome-pick";
    pickBtn.id = "hs-mascot-welcome-pick";
    pickBtn.textContent = "Pick your character";
    pickBtn.addEventListener("click", function () {
      dismissWelcome(root, appId);
      window.setTimeout(function () {
        if (typeof global.__HS_BUDDY_OPEN === "function") {
          try {
            global.__HS_BUDDY_OPEN();
          } catch (e) {}
        }
      }, 40);
    });

    card.appendChild(img);
    card.appendChild(kicker);
    card.appendChild(topic);
    card.appendChild(body);
    card.appendChild(btn);
    card.appendChild(pickBtn);
    root.appendChild(card);
    document.body.appendChild(root);
    lockWelcome(true);
    markWelcomeSeen(appId);
    window.setTimeout(function () {
      try {
        btn.focus();
      } catch (e) {}
    }, 30);
  }

  function setSplashPhase(splash, phaseKey) {
    var phase = SPLASH_PHASES[phaseKey] || SPLASH_PHASES.init;
    var status = splash.querySelector(".hs-mascot-splash-status");
    var track = splash.querySelector(".hs-mascot-splash-track");
    var bar = splash.querySelector(".hs-mascot-splash-bar");
    splash.setAttribute("data-hs-phase", phaseKey);
    if (status) status.textContent = phase.label;
    if (track) {
      track.setAttribute("aria-valuenow", String(phase.pct));
      track.setAttribute("aria-valuetext", phase.label);
    }
    if (bar) bar.style.width = phase.pct + "%";
  }

  function applySplashMascot(splash, meta) {
    var pose = pickPose(meta.splashPose);
    var img = splash.querySelector("img");
    var buddy;
    var buddyName;
    if (!img) return;
    img.classList.add("hs-mascot-splash-mascot");
    img.setAttribute("data-hs-pose", pose);
    img.width = 300;
    img.height = 300;
    buddy = buddyChoice(meta.appId);
    buddyName = prettyBuddyName(buddy.characterId, buddy.name);
    if (buddy.characterId) {
      img.src = buddyPoseUrl(buddy.characterId, pose);
      img.alt = buddyName || "";
      img.onerror = function () {
        img.onerror = function () {
          var next = pickPose("sit");
          img.src = poseUrl(next);
          img.setAttribute("data-hs-pose", next);
        };
        img.src = poseUrl(pose);
      };
    } else {
      if (!img.getAttribute("src")) img.src = poseUrl(pose);
      img.alt = "";
      img.onerror = function () {
        var next = pickPose("sit");
        img.src = poseUrl(next);
        img.setAttribute("data-hs-pose", next);
      };
    }
  }

  function shellIsInteractive() {
    var state = document.readyState;
    return state === "interactive" || state === "complete";
  }

  function wireSplash(meta) {
    var splash = document.getElementById("hs-mascot-splash");
    var title;
    var done = false;
    var maxTimer;
    var minTimer;
    var minElapsed = false;
    var shellReady = false;
    var finishCb = null;
    var startedAt = Date.now();

    if (!splash) return function (cb) {
      if (cb) cb();
    };

    if (meta.splashBg) {
      splash.style.setProperty("--hs-splash-bg", meta.splashBg);
    }

    applySplashMascot(splash, meta);
    title = splash.querySelector(".hs-mascot-splash-title");
    if (title && meta.title) title.textContent = meta.title;

    /* Ensure status/progress markup exists even if an older inline splash remains. */
    if (!splash.querySelector(".hs-mascot-splash-load")) {
      var load = document.createElement("div");
      load.className = "hs-mascot-splash-load";
      load.innerHTML =
        '<p class="hs-mascot-splash-status" id="hs-mascot-splash-status">Initializing app…</p>' +
        '<div class="hs-mascot-splash-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="12" aria-labelledby="hs-mascot-splash-status">' +
        '<div class="hs-mascot-splash-bar" style="width:12%"></div></div>' +
        '<div class="hs-mascot-splash-spinner" aria-hidden="true"></div>';
      splash.appendChild(load);
    }

    setSplashPhase(splash, "init");

    function tryFinish() {
      if (done) return;
      if (!shellReady || !minElapsed) return;
      /* Tests may set __HS_HOLD_SPLASH to inspect splash geometry/status. */
      if (global.__HS_HOLD_SPLASH) {
        splash.setAttribute("data-hs-hold", "1");
        return;
      }
      done = true;
      if (maxTimer) window.clearTimeout(maxTimer);
      if (minTimer) window.clearTimeout(minTimer);
      setSplashPhase(splash, "ready");
      hideSplash(splash);
      if (finishCb) window.setTimeout(finishCb, 40);
    }

    function markShellReady(phaseKey) {
      if (shellReady) return;
      shellReady = true;
      setSplashPhase(splash, phaseKey || "assets");
      /* One paint after interactive so the shell can appear under the fade. */
      window.requestAnimationFrame(function () {
        window.requestAnimationFrame(tryFinish);
      });
    }

    function finish(cb) {
      /* Boot registers the post-splash callback here; dismiss stays gated on
         shellReady + SPLASH_MIN_MS (or SPLASH_MAX_MS fallback). */
      if (typeof cb === "function") finishCb = cb;
      tryFinish();
    }

    minTimer = window.setTimeout(function () {
      minElapsed = true;
      tryFinish();
    }, SPLASH_MIN_MS);

    maxTimer = window.setTimeout(function () {
      /* Hard fallback: never hang on a flaky phone, even if shell signals stall. */
      shellReady = true;
      minElapsed = true;
      setSplashPhase(splash, "ready");
      tryFinish();
    }, SPLASH_MAX_MS);

    /* Real phases: init → lessons (DOM interactive) → assets (shell paint) → dismiss.
       Shell readiness comes from DOMContentLoaded / interactive — NOT from waiting
       on every image/font/audio. window.load may skip the min-hold once the shell
       is already ready (so automation after waitUntil:"load" is not blocked by the
       overlay), but load itself never gates readiness.
       Do NOT wait on SW ensure-apps / fill-assets; those continue in the background. */
    function onShellInteractive() {
      setSplashPhase(splash, "lessons");
      window.setTimeout(function () {
        markShellReady("assets");
      }, 40);
    }

    if (shellIsInteractive()) {
      onShellInteractive();
    } else {
      document.addEventListener("DOMContentLoaded", onShellInteractive, { once: true });
    }

    function onWindowLoad() {
      /* Load finished: drop the cosmetic min-hold so the overlay cannot eat clicks
         after waitUntil:"load". Still requires shellReady (already true by then). */
      minElapsed = true;
      if (!shellReady) markShellReady("assets");
      else tryFinish();
    }

    if (document.readyState === "complete") {
      window.setTimeout(onWindowLoad, 0);
    } else {
      global.addEventListener("load", onWindowLoad, { once: true });
    }

    /* Optional: if SW fill is already running while splash is still up, show it —
       never block dismissal on it. */
    if (global.navigator && global.navigator.serviceWorker) {
      try {
        global.navigator.serviceWorker.ready.then(function () {
          if (done) return;
          var ctl = global.navigator.serviceWorker.controller;
          if (!ctl) return;
          /* Soft status only; shell readiness still owns dismiss. */
          if (!shellReady) setSplashPhase(splash, "offline");
        });
      } catch (e) {}
    }

    splash.setAttribute("data-hs-splash-started", String(startedAt));
    return finish;
  }

  function boot() {
    var meta = cfg();
    var splash = document.getElementById("hs-mascot-splash");
    var finishSplash;
    if (inRunner()) {
      if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
      return;
    }
    if (!meta.appId) {
      /* Safety: never leave a stuck overlay if config is missing. */
      if (splash) hideSplash(splash);
      return;
    }
    finishSplash = wireSplash(meta);
    finishSplash(function () {
      showWelcome(meta);
    });
  }

  HS.mascotSession = {
    boot: boot,
    tipFor: tipFor,
    unitKeyFromProgress: unitKeyFromProgress,
    sessionKey: sessionKey,
    SPLASH_MIN_MS: SPLASH_MIN_MS,
    SPLASH_MAX_MS: SPLASH_MAX_MS,
    phases: SPLASH_PHASES,
    dismissWelcome: function () {
      var root = document.getElementById("hs-mascot-welcome");
      var meta = cfg();
      if (root) dismissWelcome(root, meta.appId);
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})(window);
