(function (global) {
  "use strict";

  var CORE_POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Lead-only topical poses (Panther Chameleon). Guests never claim these files. */
  var EXTRA_POSES = [
    "watercolor",
    "charcoal-sketch",
    "sculpting-clay",
    "color-wheel",
    "mixing-palette",
    "framing-canvas"
  ];
  var POSES = CORE_POSES.concat(EXTRA_POSES);
  /* Topical guests that only ship sit/cheer/celebrate fall back to Chameleon for other poses. */
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = {
    fanfare: "celebrate",
    idle: "sit",
    journey: "color-wheel",
    palette: "mixing-palette",
    canvas: "framing-canvas",
    clay: "sculpting-clay",
    charcoal: "charcoal-sketch",
    watercolor: "watercolor"
  };
  var LEAD = {
    id: "chameleon",
    label: "Chameleon studio guide",
    dir: "assets/mascot/",
    fullPoses: true
  };
  var GUESTS = {
    kingfisher: {
      id: "kingfisher",
      label: "Belted Kingfisher companion",
      dir: "assets/mascot/guests/kingfisher/",
      fullPoses: true
    },
    bowerbird: {
      id: "bowerbird",
      label: "Bowerbird companion",
      dir: "assets/mascot/guests/bowerbird/",
      fullPoses: false
    },
    peacock: {
      id: "peacock",
      label: "Peacock companion",
      dir: "assets/mascot/guests/peacock/",
      fullPoses: false
    }
  };

  /* Distinct lead poses by Harbor Studio unit id. */
  var UNIT_POSE = {
    0: "color-wheel",
    1: "charcoal-sketch",
    2: "mixing-palette",
    3: "watercolor",
    4: "framing-canvas",
    5: "sculpting-clay",
    6: "watercolor",
    7: "framing-canvas"
  };

  var SCREEN_POSE = {
    onboard0: "watercolor",
    onboard1: "mixing-palette",
    onboard2: "framing-canvas",
    map: "color-wheel",
    mapIntro: "wave",
    gate: "encourage",
    history: "charcoal-sketch",
    historyEmpty: "encourage",
    clear: "cheer",
    clearUnit: "celebrate",
    clearRetry: "encourage",
    testout: "sculpting-clay"
  };

  function resolvePose(pose) {
    pose = String(pose || "sit");
    if (ALIAS[pose]) pose = ALIAS[pose];
    return POSES.indexOf(pose) >= 0 ? pose : "sit";
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function guestMeta(guestId) {
    if (!guestId) return null;
    return GUESTS[String(guestId)] || null;
  }

  function guestHasPose(meta, pose) {
    if (!meta) return false;
    pose = resolvePose(pose);
    /* Full guests ship the five core poses only — extras stay Chameleon. */
    if (meta.fullPoses) return CORE_POSES.indexOf(pose) >= 0;
    return GUEST_POSES.indexOf(pose) >= 0;
  }

  function resolveWho(guestId, pose) {
    var meta = guestMeta(guestId);
    if (!meta) return LEAD;
    if (pose == null || guestHasPose(meta, pose)) return meta;
    return LEAD;
  }

  function poseSrc(pose, guestId) {
    var who = resolveWho(guestId, pose);
    return new URL(who.dir + resolvePose(pose) + ".png", assetBase()).href;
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

  /* When a limited guest PNG is missing, swap back to the Chameleon pose. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose(
      (wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit"
    );
    img.src = poseSrc(pose);
    img.alt = LEAD.label;
    img.className = "studio-buddy is-" + pose + " is-lead chameleon";
    img.setAttribute("data-mascot", LEAD.id);
    img.setAttribute("data-pose", pose);
    img.removeAttribute("data-guest");
    if (wrap) {
      wrap.classList.remove("is-guest", "is-guest-kingfisher", "is-guest-bowerbird", "is-guest-peacock");
      wrap.classList.add("is-lead", "is-" + pose);
      wrap.setAttribute("data-mascot", LEAD.id);
      wrap.setAttribute("data-pose", pose);
    }
  }

  /* Static PNG poses only — callers swap pose/guest; CSS must not animate these images. */
  function art(pose, extraClass, guestId) {
    pose = resolvePose(pose);
    var who = resolveWho(guestId, pose);
    var isGuest = who !== LEAD;
    var cls = "studio-buddy is-" + pose +
      (isGuest ? " studio-guest is-guest is-guest-" + who.id : " is-lead") +
      " " + who.id +
      (extraClass ? " " + extraClass : "");
    /* Keep .kingfisher as a legacy alias so older selectors still find the kingfisher buddy. */
    if (who.id === "kingfisher" && cls.indexOf(" kingfisher") < 0) cls += " kingfisher";
    if (!isGuest && cls.indexOf(" chameleon") < 0) cls += " chameleon";
    return '<img class="' + cls + '" src="' + poseSrc(pose, guestId) +
      '" width="132" height="132" alt="' + who.label + '" decoding="async"' +
      ' data-mascot="' + who.id + '" data-pose="' + pose + '"' +
      (isGuest ? ' data-guest="' + who.id + '" onerror="window.ArtMascot&&ArtMascot.fallback(this)"' : "") +
      ">";
  }

  function wrap(pose, extraClass, guestId) {
    pose = resolvePose(pose);
    var who = resolveWho(guestId, pose);
    var isGuest = who !== LEAD;
    var cls = "mascot-wrap is-" + pose +
      (isGuest ? " is-guest is-guest-" + who.id : " is-lead") +
      (extraClass ? " " + extraClass : "");
    return '<div class="' + cls + '" data-pose="' + pose + '" data-mascot="' + who.id + '"' +
      (isGuest ? ' data-guest="' + who.id + '"' : "") + ">" +
      art(pose, extraClass, guestId) + "</div>";
  }

  function guestOrLead(pose, extraClass, guestId) {
    if (guestMeta(guestId)) return wrap(pose, extraClass, guestId);
    return wrap(pose, extraClass);
  }

  global.ArtMascot = {
    POSES: POSES,
    CORE_POSES: CORE_POSES,
    EXTRA_POSES: EXTRA_POSES,
    GUEST_POSES: GUEST_POSES,
    LEAD: LEAD,
    GUESTS: GUESTS,
    UNIT_POSE: UNIT_POSE,
    SCREEN_POSE: SCREEN_POSE,
    resolvePose: resolvePose,
    guestMeta: guestMeta,
    guestHasPose: guestHasPose,
    poseSrc: poseSrc,
    poseForUnit: poseForUnit,
    poseForScreen: poseForScreen,
    poseForPerch: poseForPerch,
    fallback: fallback,
    art: art,
    wrap: wrap,
    guestOrLead: guestOrLead
  };
})(window);
