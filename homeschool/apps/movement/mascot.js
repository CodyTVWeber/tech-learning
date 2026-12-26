(function (global) {
  "use strict";

  var CORE_POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Lead-only topical poses (Cheetah). Guests never claim these files. */
  var EXTRA_POSES = [
    "stretching",
    "balancing-log",
    "sprinting-stride",
    "high-knees",
    "cool-down",
    "jumping-arc"
  ];
  var POSES = CORE_POSES.concat(EXTRA_POSES);
  /* Mountain Goat ships the five core poses; kangaroo/gibbon ship sit/cheer/celebrate. */
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = {
    fanfare: "celebrate",
    idle: "sit",
    journey: "sprinting-stride",
    hello: "wave",
    stretch: "stretching",
    balance: "balancing-log",
    sprint: "sprinting-stride",
    jump: "jumping-arc"
  };

  /* Optional per-unit guests. Art: assets/mascot/guests/<id>/{pose}.png */
  var GUESTS = {
    "mountain-goat": {
      id: "mountain-goat",
      label: "Mountain Goat companion",
      topics: "balance / climbing / strength / agility",
      fullPoses: true
    },
    kangaroo: {
      id: "kangaroo",
      label: "Kangaroo companion",
      topics: "jumping / hopping / bounce / rhythm",
      fullPoses: false
    },
    gibbon: {
      id: "gibbon",
      label: "Gibbon companion",
      topics: "swinging / arm-reach / balance / coordination",
      fullPoses: false
    }
  };

  /* Distinct lead poses by parade unit so the trail rarely reuses one look. */
  var UNIT_POSE = {
    0: "stretching",
    1: "balancing-log",
    2: "high-knees",
    3: "jumping-arc",
    4: "sprinting-stride",
    5: "cool-down"
  };

  var SCREEN_POSE = {
    picker: "jumping-arc",
    onboard0: "wave",
    onboard1: "stretching",
    onboard2: "high-knees",
    map: "sprinting-stride",
    mapIntro: "wave",
    history: "cool-down",
    historyFocus: "encourage",
    clear: "cheer",
    clearUnit: "celebrate",
    clearRetry: "encourage",
    testout: "balancing-log"
  };

  function resolvePose(pose) {
    pose = String(pose || "sit");
    if (ALIAS[pose]) pose = ALIAS[pose];
    return POSES.indexOf(pose) >= 0 ? pose : "sit";
  }

  function guestPose(guest, pose) {
    var g = typeof guest === "object" ? guest : GUESTS[guest];
    pose = resolvePose(pose);
    if (!g) return null;
    /* Full-pose guests still never claim lead-only topical extras. */
    if (g.fullPoses) return CORE_POSES.indexOf(pose) >= 0 ? pose : null;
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
          label: raw.label || "Parade companion",
          topics: raw.topics || "",
          fullPoses: !!raw.fullPoses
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
      if ((GUEST_POSES.indexOf(id.replace(/\.png$/i, "")) >= 0 ||
          CORE_POSES.indexOf(id.replace(/\.png$/i, "")) >= 0) && parts.length >= 2) {
        id = parts[parts.length - 2];
      } else {
        id = id.replace(/\.png$/i, "");
      }
    }
    if (GUESTS[id]) return GUESTS[id];
    if (!id) return null;
    return { id: id, label: "Parade companion", topics: "", fullPoses: false };
  }

  function guestRelPath(guest, pose) {
    var g = resolveGuest(guest);
    var gPose;
    if (!g) return "";
    gPose = guestPose(g, pose) || "sit";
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

  /* When a guest PNG is missing, swap back to the Cheetah pose for this wrap. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose((wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit");
    img.src = poseSrc(pose);
    img.alt = "Cheetah parade guide";
    img.classList.remove("movement-guest", "is-guest", "goat-buddy");
    img.classList.add("cheetah-buddy", "is-" + pose);
    img.removeAttribute("data-guest");
    if (wrap) wrap.classList.remove("is-guest");
  }

  function attrsFromOpts(opts) {
    if (!opts || typeof opts !== "object") return {};
    return opts;
  }

  /* Static PNG poses only — no CSS bounce/wobble/float on the image. */
  function art(pose, extraClass, opts) {
    var guest;
    var gPose;
    var cls;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    gPose = guest ? guestPose(guest, pose) : null;
    if (guest && gPose) {
      cls = "cheetah-buddy movement-guest is-guest is-" + gPose +
        (extraClass ? " " + extraClass : "");
      return (
        '<img class="' +
        cls +
        '" src="' +
        guestSrc(guest, gPose) +
        '" width="160" height="160" alt="' +
        guest.label +
        '" decoding="async" data-guest="' +
        guest.id +
        '" data-pose="' +
        gPose +
        '" onerror="window.MovementMascot&&MovementMascot.fallback(this)">'
      );
    }
    cls = "cheetah-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return (
      '<img class="' +
      cls +
      '" src="' +
      poseSrc(pose) +
      '" width="160" height="160" alt="Cheetah parade guide" decoding="async">'
    );
  }

  function wrap(pose, extraClass, opts) {
    var guest;
    var gPose;
    var useGuest;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    gPose = guest ? guestPose(guest, pose) : null;
    useGuest = !!(guest && gPose);
    return (
      '<div class="mascot-wrap is-' +
      (useGuest ? gPose : pose) +
      (useGuest ? " is-guest" : "") +
      (extraClass ? " " + extraClass : "") +
      '" data-pose="' +
      (useGuest ? gPose : pose) +
      '"' +
      (useGuest ? ' data-guest="' + guest.id + '"' : "") +
      ">" +
      art(pose, extraClass, opts) +
      "</div>"
    );
  }

  global.MovementMascot = {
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
    guestPath: guestRelPath,
    poseForUnit: poseForUnit,
    poseForScreen: poseForScreen,
    poseForPerch: poseForPerch,
    fallback: fallback,
    art: art,
    wrap: wrap
  };
})(window);
