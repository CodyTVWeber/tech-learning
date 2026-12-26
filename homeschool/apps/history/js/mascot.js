(function (global) {
  "use strict";

  var CORE_POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Lead-only topical poses (Elephant). Guests never claim these files. */
  var EXTRA_POSES = [
    "scroll-trunk",
    "hourglass",
    "lantern-walk",
    "chronicle-book",
    "pointing-map",
    "resting-wisdom"
  ];
  var POSES = CORE_POSES.concat(EXTRA_POSES);
  /* Tortoise ships sit/cheer/celebrate only; Badger keeps the five core poses. */
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = {
    fanfare: "celebrate",
    idle: "sit",
    journey: "chronicle-book",
    retry: "encourage",
    scroll: "scroll-trunk",
    lantern: "lantern-walk",
    chronicle: "chronicle-book",
    map: "pointing-map",
    rest: "resting-wisdom"
  };
  var LEAD = "elephant";
  var GUESTS = {
    badger: {
      id: "badger",
      label: "Badger archive companion",
      folder: "guests/badger",
      fullPoses: true
    },
    tortoise: {
      id: "tortoise",
      label: "Tortoise archive companion",
      folder: "guests/tortoise",
      fullPoses: false
    }
  };

  /* Digging / early-era / mid-trail units where Badger may perch or cheer. */
  var BADGER_UNITS = { 1: 1, 3: 1, 4: 1 };
  /* Slow eras and enduring documents — Tortoise guest. */
  var TORTOISE_UNITS = { 2: 1, 5: 1, 6: 1 };
  var GUEST_UNITS = {
    badger: BADGER_UNITS,
    tortoise: TORTOISE_UNITS
  };

  /* Distinct lead poses by era unit so the railway rarely reuses one look. */
  var UNIT_POSE = {
    0: "lantern-walk",
    1: "scroll-trunk",
    2: "pointing-map",
    3: "hourglass",
    4: "chronicle-book",
    5: "resting-wisdom",
    6: "scroll-trunk"
  };

  var SCREEN_POSE = {
    onboard0: "wave",
    onboard1: "hourglass",
    onboard2: "pointing-map",
    map: "chronicle-book",
    mapIntro: "lantern-walk",
    history: "resting-wisdom",
    historyFocus: "encourage",
    clear: "cheer",
    clearUnit: "celebrate",
    clearRetry: "encourage",
    testout: "scroll-trunk",
    hub: "pointing-map"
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

  function resolveGuest(guest) {
    if (!guest) return null;
    guest = String(guest).toLowerCase();
    return GUESTS[guest] || null;
  }

  function guestHasPose(info, pose) {
    if (!info) return false;
    pose = resolvePose(pose);
    /* Full-pose guests still never claim lead-only topical extras. */
    if (info.fullPoses) return CORE_POSES.indexOf(pose) >= 0;
    return GUEST_POSES.indexOf(pose) >= 0;
  }

  function guestForUnit(unitId) {
    var n = Number(unitId);
    var key;
    if (!isFinite(n)) return null;
    for (key in GUEST_UNITS) {
      if (Object.prototype.hasOwnProperty.call(GUEST_UNITS, key) && GUEST_UNITS[key][n]) {
        return key;
      }
    }
    return null;
  }

  function poseSrc(pose, guest) {
    pose = resolvePose(pose);
    var info = resolveGuest(guest);
    if (info && guestHasPose(info, pose)) {
      return new URL("assets/mascot/" + info.folder + "/" + pose + ".png", assetBase()).href;
    }
    return new URL("assets/mascot/" + pose + ".png", assetBase()).href;
  }

  function altFor(guest) {
    var info = resolveGuest(guest);
    return info ? info.label : "Elephant archive guide";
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

  /* When a limited guest PNG is missing, swap back to the Elephant pose. */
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
    img.alt = altFor(null);
    img.classList.remove("is-badger", "is-tortoise", "is-guest");
    img.classList.add("is-" + pose, "is-" + LEAD, "is-lead");
    img.setAttribute("data-mascot", LEAD);
    if (wrap) {
      wrap.classList.remove("is-badger", "is-tortoise", "is-guest");
      wrap.classList.add("is-" + LEAD, "is-lead");
      wrap.setAttribute("data-mascot", LEAD);
    }
  }

  /* Static transparent PNGs — pose/guest file swaps only; never CSS-bounce the img. */
  function art(pose, extraClass, guest) {
    pose = resolvePose(pose);
    var info = resolveGuest(guest);
    var useGuest = !!(info && guestHasPose(info, pose));
    var who = useGuest ? info.id : LEAD;
    var cls = "history-buddy is-" + pose + " is-" + who +
      (useGuest ? " is-guest" : " is-lead") +
      (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose, useGuest ? who : null) +
      '" width="160" height="160" alt="' + altFor(useGuest ? who : null) +
      '" data-mascot="' + who + '" data-pose="' + pose + '" decoding="async"' +
      (useGuest
        ? ' onerror="window.HSHistoryMascot&&HSHistoryMascot.fallback(this)"'
        : "") +
      ">";
  }

  function wrap(pose, extraClass, guest) {
    pose = resolvePose(pose);
    var info = resolveGuest(guest);
    var useGuest = !!(info && guestHasPose(info, pose));
    var who = useGuest ? info.id : LEAD;
    /* Unknown guest ids or missing poses fall back to Elephant lead. */
    return '<div class="mascot-wrap is-' + pose + " is-" + who +
      (useGuest ? " is-guest" : " is-lead") +
      (extraClass ? " " + extraClass : "") +
      '" data-pose="' + pose + '" data-mascot="' + who + '">' +
      art(pose, extraClass, useGuest ? who : null) + "</div>";
  }

  global.HSHistoryMascot = {
    POSES: POSES,
    CORE_POSES: CORE_POSES,
    EXTRA_POSES: EXTRA_POSES,
    GUEST_POSES: GUEST_POSES,
    LEAD: LEAD,
    GUESTS: GUESTS,
    BADGER_UNITS: BADGER_UNITS,
    TORTOISE_UNITS: TORTOISE_UNITS,
    GUEST_UNITS: GUEST_UNITS,
    UNIT_POSE: UNIT_POSE,
    SCREEN_POSE: SCREEN_POSE,
    resolvePose: resolvePose,
    resolveGuest: resolveGuest,
    guestHasPose: guestHasPose,
    guestForUnit: guestForUnit,
    poseSrc: poseSrc,
    poseForUnit: poseForUnit,
    poseForScreen: poseForScreen,
    poseForPerch: poseForPerch,
    altFor: altFor,
    fallback: fallback,
    art: art,
    wrap: wrap
  };
})(window);
