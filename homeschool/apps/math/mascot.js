(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit", hello: "wave" };
  var LEAD = "octopus";
  var GUESTS = { beaver: true };
  /* Topical units where Beaver may perch or cheer as a guest companion. */
  var BEAVER_UNITS = {
    measure: true,
    shape: true,
    share: true,
    frac: true,
    long: true,
  };

  function resolvePose(pose) {
    pose = String(pose || "sit");
    if (ALIAS[pose]) pose = ALIAS[pose];
    return POSES.indexOf(pose) >= 0 ? pose : "sit";
  }

  function resolveCharacter(character) {
    character = String(character || LEAD).toLowerCase();
    if (character === LEAD) return LEAD;
    if (GUESTS[character]) return character;
    return LEAD;
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function poseSrc(pose, character) {
    pose = resolvePose(pose);
    character = resolveCharacter(character);
    var rel =
      character === LEAD
        ? "assets/mascot/" + pose + ".png"
        : "assets/mascot/guests/" + character + "/" + pose + ".png";
    return new URL(rel, assetBase()).href;
  }

  function altFor(character) {
    character = resolveCharacter(character);
    if (character === "beaver") return "Beaver voyage companion";
    return "Octopus voyage buddy";
  }

  /* Static PNG poses only — no CSS bounce/wobble/float on the image. */
  function art(pose, extraClass, character) {
    pose = resolvePose(pose);
    character = resolveCharacter(character);
    var cls =
      "math-buddy is-" +
      pose +
      " is-" +
      character +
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
      '" decoding="async">'
    );
  }

  function wrap(pose, extraClass, character) {
    pose = resolvePose(pose);
    character = resolveCharacter(character);
    return (
      '<div class="mascot-wrap is-' +
      pose +
      " is-" +
      character +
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
    if (id && BEAVER_UNITS[id]) return "beaver";
    return null;
  }

  /**
   * Mid-trail perches: topical Beaver units, or every other perch milestone.
   * Returns "beaver" or null (caller falls back to Octopus lead).
   */
  function guestForPerch(island, perchOrdinal) {
    var topical = guestForIsland(island);
    if (topical) return topical;
    var n = Number(perchOrdinal);
    if (isFinite(n) && n >= 0 && n % 2 === 1) return "beaver";
    return null;
  }

  global.MathMascot = {
    POSES: POSES,
    LEAD: LEAD,
    GUESTS: GUESTS,
    BEAVER_UNITS: BEAVER_UNITS,
    resolvePose: resolvePose,
    resolveCharacter: resolveCharacter,
    poseSrc: poseSrc,
    guestForIsland: guestForIsland,
    guestForPerch: guestForPerch,
    art: art,
    wrap: wrap,
  };
})(window);
