(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Topical guests that only ship sit/cheer/celebrate fall back to Octopus for other poses. */
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit", hello: "wave" };
  var LEAD = "octopus";
  var GUESTS = {
    beaver: { fullPoses: true },
    honeybee: { fullPoses: false },
    nautilus: { fullPoses: false }
  };
  /* Topical islands where a guest may perch or cheer. */
  var GUEST_UNITS = {
    beaver: {
      measure: true,
      money: true,
      time: true
    },
    honeybee: {
      shape: true,
      count: true,
      skip: true,
      sense: true
    },
    nautilus: {
      frac: true,
      long: true,
      share: true,
      dec: true,
      times: true
    }
  };
  /* Legacy alias kept for callers that still read BEAVER_UNITS. */
  var BEAVER_UNITS = GUEST_UNITS.beaver;

  function resolvePose(pose) {
    pose = String(pose || "sit");
    if (ALIAS[pose]) pose = ALIAS[pose];
    return POSES.indexOf(pose) >= 0 ? pose : "sit";
  }

  function guestHasPose(character, pose) {
    var meta = GUESTS[character];
    if (!meta) return false;
    pose = resolvePose(pose);
    if (meta.fullPoses) return POSES.indexOf(pose) >= 0;
    return GUEST_POSES.indexOf(pose) >= 0;
  }

  function resolveCharacter(character, pose) {
    character = String(character || LEAD).toLowerCase();
    if (character === LEAD) return LEAD;
    if (GUESTS[character]) {
      if (pose == null || guestHasPose(character, pose)) return character;
      return LEAD;
    }
    return LEAD;
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function poseSrc(pose, character) {
    pose = resolvePose(pose);
    character = resolveCharacter(character, pose);
    var rel =
      character === LEAD
        ? "assets/mascot/" + pose + ".png"
        : "assets/mascot/guests/" + character + "/" + pose + ".png";
    return new URL(rel, assetBase()).href;
  }

  function altFor(character) {
    character = resolveCharacter(character);
    if (character === "beaver") return "Beaver voyage companion";
    if (character === "honeybee") return "Honeybee voyage companion";
    if (character === "nautilus") return "Nautilus voyage companion";
    return "Octopus voyage buddy";
  }

  /* When a limited guest PNG is missing, swap back to the Octopus pose. */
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
    img.src = poseSrc(pose, LEAD);
    img.alt = altFor(LEAD);
    img.classList.remove("is-beaver", "is-honeybee", "is-nautilus", "is-guest");
    img.classList.add("is-" + pose, "is-" + LEAD);
    img.setAttribute("data-character", LEAD);
    if (wrap) {
      wrap.classList.remove("is-beaver", "is-honeybee", "is-nautilus", "is-guest");
      wrap.classList.add("is-" + LEAD);
      wrap.setAttribute("data-character", LEAD);
    }
  }

  /* Static PNG poses only — no CSS bounce/wobble/float on the image. */
  function art(pose, extraClass, character) {
    pose = resolvePose(pose);
    character = resolveCharacter(character, pose);
    var isGuest = character !== LEAD;
    var cls =
      "math-buddy is-" +
      pose +
      " is-" +
      character +
      (isGuest ? " is-guest" : "") +
      (extraClass ? " " + extraClass : "");
    return (
      '<img class="' +
      cls +
      '" src="' +
      poseSrc(pose, character) +
      '" width="160" height="160" alt="' +
      altFor(character) +
      '" data-character="' +
      character +
      '" data-pose="' +
      pose +
      '" decoding="async"' +
      (isGuest
        ? ' onerror="window.MathMascot&&MathMascot.fallback(this)"'
        : "") +
      ">"
    );
  }

  function wrap(pose, extraClass, character) {
    pose = resolvePose(pose);
    character = resolveCharacter(character, pose);
    var isGuest = character !== LEAD;
    return (
      '<div class="mascot-wrap is-' +
      pose +
      " is-" +
      character +
      (isGuest ? " is-guest" : "") +
      (extraClass ? " " + extraClass : "") +
      '" data-pose="' +
      pose +
      '" data-character="' +
      character +
      '">' +
      art(pose, "", character) +
      "</div>"
    );
  }

  function guestForIsland(island) {
    if (!island) return null;
    var id = typeof island === "string" ? island : island.id;
    var key;
    if (!id) return null;
    for (key in GUEST_UNITS) {
      if (Object.prototype.hasOwnProperty.call(GUEST_UNITS, key) && GUEST_UNITS[key][id]) {
        return key;
      }
    }
    return null;
  }

  /**
   * Mid-trail perches: topical guest units, or every other perch milestone.
   * Returns a guest id or null (caller falls back to Octopus lead).
   */
  function guestForPerch(island, perchOrdinal) {
    var topical = guestForIsland(island);
    var n;
    var cycle;
    if (topical) return topical;
    n = Number(perchOrdinal);
    if (!isFinite(n) || n < 0 || n % 2 !== 1) return null;
    cycle = ["beaver", "honeybee", "nautilus"];
    return cycle[Math.floor(n / 2) % cycle.length];
  }

  global.MathMascot = {
    POSES: POSES,
    GUEST_POSES: GUEST_POSES,
    LEAD: LEAD,
    GUESTS: GUESTS,
    GUEST_UNITS: GUEST_UNITS,
    BEAVER_UNITS: BEAVER_UNITS,
    resolvePose: resolvePose,
    resolveCharacter: resolveCharacter,
    guestHasPose: guestHasPose,
    poseSrc: poseSrc,
    guestForIsland: guestForIsland,
    guestForPerch: guestForPerch,
    fallback: fallback,
    art: art,
    wrap: wrap
  };
})(window);
