(function (global) {
  "use strict";

  var CORE_POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Lead-only topical poses (Golden Lion). Guests never claim these files. */
  var EXTRA_POSES = [
    "shepherd-staff",
    "oil-lamp",
    "open-scroll",
    "harp-listening",
    "lantern-path",
    "resting-hillside"
  ];
  var POSES = CORE_POSES.concat(EXTRA_POSES);
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = {
    fanfare: "celebrate",
    idle: "sit",
    journey: "lantern-path",
    retry: "encourage",
    staff: "shepherd-staff",
    lamp: "oil-lamp",
    scroll: "open-scroll",
    harp: "harp-listening",
    lantern: "lantern-path",
    rest: "resting-hillside"
  };

  /* Optional per-unit guests. Art: assets/mascot/guests/<id>/{sit,cheer,celebrate}.png */
  var GUESTS = {
    lamb: {
      id: "lamb",
      label: "Lamb hillside companion",
      topics: "memory / pasture"
    },
    donkey: {
      id: "donkey",
      label: "Donkey hillside companion",
      topics: "stories / journey"
    },
    dove: {
      id: "dove",
      label: "Dove hillside companion",
      topics: "character / peace"
    }
  };

  /* Distinct lead poses by Shepherd’s Hillside unit id. */
  var UNIT_POSE = {
    0: "resting-hillside",
    1: "open-scroll",
    2: "lantern-path",
    3: "oil-lamp",
    4: "harp-listening"
  };

  var SCREEN_POSE = {
    picker: "shepherd-staff",
    onboard0: "shepherd-staff",
    onboard1: "oil-lamp",
    onboard2: "open-scroll",
    map: "lantern-path",
    mapIntro: "wave",
    gate: "encourage",
    history: "harp-listening",
    historyEmpty: "encourage",
    clear: "cheer",
    clearUnit: "celebrate",
    clearRetry: "encourage",
    review: "resting-hillside"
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
          label: raw.label || "Hillside companion",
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
    return { id: id, label: "Hillside companion", topics: "" };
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

  /* When a guest PNG is missing, swap back to the Golden Lion pose for this wrap. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose((wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit");
    img.src = poseSrc(pose);
    img.alt = "Golden Lion hillside buddy";
    img.classList.remove("bible-guest", "is-guest");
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
    /* Guests only ship sit/cheer/celebrate; wave/encourage/extras stay Golden Lion. */
    if (guest && gPose) {
      cls = "lion-buddy bible-guest is-guest is-" + gPose +
        (extraClass ? " " + extraClass : "");
      return '<img class="' + cls + '" src="' + guestSrc(guest, gPose) +
        '" width="160" height="160" alt="' + guest.label +
        '" decoding="async" data-guest="' + guest.id +
        '" data-pose="' + gPose +
        '" onerror="window.BibleMascot&&BibleMascot.fallback(this)">';
    }
    cls = "lion-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose) +
      '" width="160" height="160" alt="Golden Lion hillside buddy" decoding="async">';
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

  global.BibleMascot = {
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
