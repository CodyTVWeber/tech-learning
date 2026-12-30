(function (global) {
  "use strict";

  var CORE_POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Lead-only topical poses (Otter). Guests never claim these files. */
  var EXTRA_POSES = [
    "field-journal",
    "specimen-jar",
    "binoculars",
    "collecting-shell",
    "measuring-beaker",
    "satchel-rock"
  ];
  var POSES = CORE_POSES.concat(EXTRA_POSES);
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = {
    fanfare: "celebrate",
    idle: "sit",
    journey: "satchel-rock",
    journal: "field-journal",
    beaker: "measuring-beaker",
    shell: "collecting-shell"
  };

  /* Optional per-unit/topic guests. Art: assets/mascot/guests/<id>/{sit,cheer,celebrate}.png */
  var GUESTS = {
    "bombardier-beetle": {
      id: "bombardier-beetle",
      label: "Bombardier beetle guest",
      topics: "chemistry / reactions"
    },
    firefly: {
      id: "firefly",
      label: "Firefly guest",
      topics: "light / energy / bioluminescence"
    },
    cuttlefish: {
      id: "cuttlefish",
      label: "Cuttlefish guest",
      topics: "optics / adaptation / marine"
    },
    "pistol-shrimp": {
      id: "pistol-shrimp",
      label: "Pistol shrimp guest",
      topics: "fluid physics / sound / pressure"
    },
    "electric-eel": {
      id: "electric-eel",
      label: "Electric eel guest",
      topics: "electricity / circuits"
    }
  };

  /* Distinct lead poses by Field Expedition unit id. */
  var UNIT_POSE = {
    0: "satchel-rock",
    1: "collecting-shell",
    2: "specimen-jar",
    3: "measuring-beaker",
    4: "wave",
    5: "sit",
    6: "field-journal",
    7: "cheer",
    8: "binoculars",
    9: "field-journal"
  };

  var SCREEN_POSE = {
    onboard0: "satchel-rock",
    onboard1: "specimen-jar",
    onboard2: "binoculars",
    map: "field-journal",
    mapIntro: "wave",
    history: "collecting-shell",
    historyFocus: "encourage",
    clear: "cheer",
    clearUnit: "celebrate",
    clearRetry: "encourage"
  };

  function resolvePose(pose) {
    pose = String(pose || "sit");
    if (ALIAS[pose]) pose = ALIAS[pose];
    return POSES.indexOf(pose) >= 0 ? pose : "sit";
  }

  function guestPose(pose) {
    pose = resolvePose(pose);
    return GUEST_POSES.indexOf(pose) >= 0 ? pose : null;
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    if (global.HS && typeof global.HS.url === "function") {
      try { return global.HS.url("./"); } catch (e) { /* fall through */ }
    }
    return new URL("./", global.location.href).href;
  }

  function poseSrc(pose) {
    return new URL("assets/mascot/" + resolvePose(pose) + ".png", assetBase()).href;
  }

  function resolveGuest(raw) {
    var key;
    var id;
    var parts;
    if (raw == null) return null;
    if (typeof raw === "object") {
      if (raw.id && GUESTS[raw.id]) return GUESTS[raw.id];
      if (raw.id) {
        return {
          id: String(raw.id),
          label: raw.label || "Science guest",
          topics: raw.topics || ""
        };
      }
      return null;
    }
    key = String(raw).trim();
    if (!key) return null;
    if (GUESTS[key]) return GUESTS[key];
    /* Accept guests/<id>/sit.png or <id>/sit.png or bare <id>. */
    parts = key.replace(/\\/g, "/").split("/");
    id = parts[parts.length - 1] || "";
    if (/\.png$/i.test(id)) {
      if (GUEST_POSES.indexOf(id.replace(/\.png$/i, "")) >= 0 && parts.length >= 2) {
        id = parts[parts.length - 2];
      } else {
        id = id.replace(/\.png$/i, "");
      }
    }
    if (GUESTS[id]) return GUESTS[id];
    if (!id) return null;
    return { id: id, label: "Science guest", topics: "" };
  }

  function guestRelPath(guest, pose) {
    var g = resolveGuest(guest);
    var gPose;
    if (!g) return "";
    gPose = guestPose(pose) || "sit";
    return "assets/mascot/guests/" + g.id + "/" + gPose + ".png";
  }

  function guestSrc(guest, pose) {
    var rel = guestRelPath(guest, pose);
    if (!rel) return "";
    return new URL(rel, assetBase()).href;
  }

  function guestPath(guest, pose) {
    return guestRelPath(guest, pose);
  }

  function poseForUnit(unitId) {
    var id = Number(unitId);
    if (Object.prototype.hasOwnProperty.call(UNIT_POSE, id)) return UNIT_POSE[id];
    if (Object.prototype.hasOwnProperty.call(UNIT_POSE, String(unitId))) {
      return UNIT_POSE[String(unitId)];
    }
    return "sit";
  }

  function poseForScreen(screen) {
    screen = String(screen || "");
    if (SCREEN_POSE[screen]) return SCREEN_POSE[screen];
    return "sit";
  }

  /* When a guest PNG is missing, swap back to the Otter pose for this wrap. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose((wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit");
    img.src = poseSrc(pose);
    img.alt = "Otter field buddy";
    img.classList.remove("science-guest", "is-guest");
    img.classList.add("is-" + pose);
    img.removeAttribute("data-guest");
    if (wrap) wrap.classList.remove("is-guest");
  }

  function attrsFromOpts(opts) {
    if (!opts || typeof opts !== "object") return {};
    return opts;
  }

  /* Swap pose/guest files or this helper to change art; callers keep using wrap(). */
  function art(pose, extraClass, opts) {
    var guest;
    var gPose;
    var cls;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    gPose = guest ? guestPose(pose) : null;
    /* Guests only ship sit/cheer/celebrate; wave/encourage/extras stay Otter. */
    if (guest && gPose) {
      cls = "science-buddy science-guest is-guest is-" + gPose +
        (extraClass ? " " + extraClass : "");
      return '<img class="' + cls + '" src="' + guestSrc(guest, gPose) +
        '" width="132" height="148" alt="' + guest.label +
        '" decoding="async" data-guest="' + guest.id +
        '" data-pose="' + gPose +
        '" onerror="window.ScienceMascot&&ScienceMascot.fallback(this)">';
    }
    cls = "science-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose) +
      '" width="132" height="148" alt="Otter field buddy" decoding="async">';
  }

  function wrap(pose, extraClass, opts) {
    var guest;
    var gPose;
    var useGuest;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    gPose = guest ? guestPose(pose) : null;
    useGuest = !!(guest && gPose);
    return '<div class="mascot-wrap is-' + (useGuest ? gPose : pose) +
      (useGuest ? " is-guest" : "") +
      (extraClass ? " " + extraClass : "") +
      '" data-pose="' + (useGuest ? gPose : pose) + '"' +
      (useGuest ? ' data-guest="' + guest.id + '"' : "") +
      ">" + art(pose, extraClass, opts) + "</div>";
  }

  global.ScienceMascot = {
    POSES: POSES,
    CORE_POSES: CORE_POSES,
    EXTRA_POSES: EXTRA_POSES,
    GUEST_POSES: GUEST_POSES,
    GUESTS: GUESTS,
    UNIT_POSE: UNIT_POSE,
    SCREEN_POSE: SCREEN_POSE,
    resolvePose: resolvePose,
    guestPose: guestPose,
    resolveGuest: resolveGuest,
    poseSrc: poseSrc,
    guestSrc: guestSrc,
    guestPath: guestPath,
    poseForUnit: poseForUnit,
    poseForScreen: poseForScreen,
    fallback: fallback,
    svg: art,
    art: art,
    wrap: wrap
  };
})(window);
