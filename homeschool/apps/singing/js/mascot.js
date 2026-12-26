(function (global) {
  "use strict";

  var CORE_POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Lead-only topical poses (Northern Cardinal). Guests never claim these files. */
  var EXTRA_POSES = [
    "singing-branch",
    "tuning-fork",
    "listening-headtilt",
    "sheet-stand",
    "warmup-breath",
    "conducting-wing"
  ];
  var POSES = CORE_POSES.concat(EXTRA_POSES);
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = {
    fanfare: "celebrate",
    idle: "sit",
    journey: "singing-branch",
    retry: "encourage",
    tune: "tuning-fork",
    listen: "listening-headtilt",
    sheet: "sheet-stand",
    warmup: "warmup-breath",
    conduct: "conducting-wing"
  };

  /* Optional per-unit guests. Art: assets/mascot/guests/<id>/{sit,cheer,celebrate}.png */
  var GUESTS = {
    "humpback-whale": {
      id: "humpback-whale",
      label: "Humpback whale loft companion",
      topics: "long breath / low resonance / sustained phrases / pitch glides"
    },
    "tree-frog": {
      id: "tree-frog",
      label: "Tree frog loft companion",
      topics: "chorus / harmony / rhythm / pitch calls"
    },
    mockingbird: {
      id: "mockingbird",
      label: "Mockingbird loft companion",
      topics: "echo / mimic / melody-copy"
    }
  };

  /* Distinct lead poses by loft unit so the path rarely reuses one look. */
  var UNIT_POSE = {
    0: "singing-branch",
    1: "tuning-fork",
    2: "warmup-breath",
    3: "sheet-stand",
    4: "conducting-wing"
  };

  var SCREEN_POSE = {
    onboard0: "wave",
    onboard1: "warmup-breath",
    onboard2: "tuning-fork",
    map: "singing-branch",
    mapIntro: "listening-headtilt",
    gate: "encourage",
    history: "sheet-stand",
    historyFocus: "encourage",
    clear: "cheer",
    clearUnit: "celebrate",
    clearRetry: "encourage",
    testout: "conducting-wing",
    intro: "singing-branch"
  };

  var LEAD_ALT = "Northern Cardinal choir buddy";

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
          label: raw.label || "Loft companion",
          topics: raw.topics || ""
        };
      }
      return null;
    }
    key = String(raw).trim();
    if (!key) return null;
    if (GUESTS[key]) return GUESTS[key];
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
    return { id: id, label: "Loft companion", topics: "" };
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

  function poseForPerch(unitId, perchOrdinal) {
    var n = Number(perchOrdinal);
    if (isFinite(n) && n >= 0) {
      return EXTRA_POSES[n % EXTRA_POSES.length];
    }
    return poseForUnit(unitId);
  }

  /* When a guest PNG is missing, swap back to the Northern Cardinal pose for this wrap. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose((wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit");
    img.src = poseSrc(pose);
    img.alt = LEAD_ALT;
    img.classList.remove("singing-guest", "is-guest");
    img.classList.add("is-" + pose);
    img.removeAttribute("data-guest");
    if (wrap) wrap.classList.remove("is-guest");
  }

  function attrsFromOpts(opts) {
    if (!opts || typeof opts !== "object") return {};
    return opts;
  }

  /* Static PNG poses only — CSS must not bounce/wobble/float these images. */
  function art(pose, extraClass, opts) {
    var guest;
    var gPose;
    var cls;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    gPose = guest ? guestPose(pose) : null;
    /* Guests only ship sit/cheer/celebrate; wave/encourage/extras stay Northern Cardinal. */
    if (guest && gPose) {
      cls = "choir-buddy singing-guest is-guest is-" + gPose +
        (extraClass ? " " + extraClass : "");
      return '<img class="' + cls + '" src="' + guestSrc(guest, gPose) +
        '" width="132" height="132" alt="' + guest.label +
        '" decoding="async" data-guest="' + guest.id +
        '" data-pose="' + gPose +
        '" onerror="window.SingingMascot&&SingingMascot.fallback(this)">';
    }
    cls = "choir-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose) +
      '" width="132" height="132" alt="' + LEAD_ALT + '" decoding="async">';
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

  global.SingingMascot = {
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
    poseForUnit: poseForUnit,
    poseForScreen: poseForScreen,
    poseForPerch: poseForPerch,
    fallback: fallback,
    art: art,
    wrap: wrap
  };
})(window);
