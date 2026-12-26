(function (global) {
  "use strict";

  var CORE_POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Lead-only topical poses (Peregrine Falcon). Guests never claim these files. */
  var EXTRA_POSES = [
    "compass",
    "spyglass",
    "rolled-map",
    "globe-perch",
    "mountain-watch",
    "gliding-map"
  ];
  var POSES = CORE_POSES.concat(EXTRA_POSES);
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = {
    fanfare: "celebrate",
    idle: "sit",
    journey: "rolled-map",
    map: "rolled-map",
    globe: "globe-perch",
    mountain: "mountain-watch",
    glide: "gliding-map"
  };

  /* Optional per-unit guests. Art: assets/mascot/guests/<id>/{sit,cheer,celebrate}.png */
  var GUESTS = {
    "sea-turtle": {
      id: "sea-turtle",
      label: "Sea turtle expedition companion",
      topics: "oceans / coasts / bays"
    },
    "monarch-butterfly": {
      id: "monarch-butterfly",
      label: "Monarch butterfly expedition companion",
      topics: "migration / trails / heartland"
    },
    camel: {
      id: "camel",
      label: "Camel expedition companion",
      topics: "deserts / arid west / landmarks"
    }
  };

  /* Distinct lead poses by expedition unit id. */
  var UNIT_POSE = {
    0: "spyglass",
    1: "rolled-map",
    2: "mountain-watch",
    3: "gliding-map",
    4: "globe-perch"
  };

  var SCREEN_POSE = {
    onboard: "compass",
    onboard0: "compass",
    map: "rolled-map",
    mapIntro: "wave",
    gate: "encourage",
    history: "spyglass",
    historyEmpty: "encourage",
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
          label: raw.label || "Expedition companion",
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
    return { id: id, label: "Expedition companion", topics: "" };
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

  /* When a guest PNG is missing, swap back to the Peregrine Falcon pose for this wrap. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose((wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit");
    img.src = poseSrc(pose);
    img.alt = "Peregrine Falcon expedition guide";
    img.classList.remove("geo-guest", "is-guest");
    img.classList.add("geo-falcon", "is-" + pose);
    img.removeAttribute("data-guest");
    if (wrap) wrap.classList.remove("is-guest");
  }

  function attrsFromOpts(opts) {
    if (!opts || typeof opts !== "object") return {};
    return opts;
  }

  /* Static PNG poses only — no CSS bounce/wobble on the image. */
  function art(pose, extraClass, opts) {
    var guest;
    var gPose;
    var cls;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    gPose = guest ? guestPose(pose) : null;
    /* Guests only ship sit/cheer/celebrate; wave/encourage/extras stay Peregrine Falcon. */
    if (guest && gPose) {
      cls = "geo-falcon geo-guest is-guest is-" + gPose +
        (extraClass ? " " + extraClass : "");
      return '<img class="' + cls + '" src="' + guestSrc(guest, gPose) +
        '" width="132" height="132" alt="' + guest.label +
        '" decoding="async" data-guest="' + guest.id +
        '" data-pose="' + gPose +
        '" onerror="window.GeoMascot&&GeoMascot.fallback(this)">';
    }
    cls = "geo-falcon is-" + pose + (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose) +
      '" width="132" height="132" alt="Peregrine Falcon expedition guide" decoding="async">';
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

  global.GeoMascot = {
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
    fallback: fallback,
    art: art,
    wrap: wrap
  };
})(window);
