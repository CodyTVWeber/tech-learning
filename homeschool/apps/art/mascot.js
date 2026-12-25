(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit" };
  var LEAD = {
    id: "chameleon",
    label: "Chameleon studio guide",
    dir: "assets/mascot/"
  };
  var GUESTS = {
    kingfisher: {
      id: "kingfisher",
      label: "Belted Kingfisher companion",
      dir: "assets/mascot/guests/kingfisher/"
    }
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

  function poseSrc(pose, guestId) {
    var meta = guestMeta(guestId) || LEAD;
    return new URL(meta.dir + resolvePose(pose) + ".png", assetBase()).href;
  }

  /* Static PNG poses only — callers swap pose/guest; CSS must not animate these images. */
  function art(pose, extraClass, guestId) {
    pose = resolvePose(pose);
    var meta = guestMeta(guestId);
    var isGuest = !!meta;
    var who = meta || LEAD;
    var cls = "studio-buddy is-" + pose +
      (isGuest ? " studio-guest is-guest-" + who.id : " is-lead") +
      (extraClass ? " " + extraClass : "");
    /* Keep .kingfisher as a legacy alias so older selectors still find a buddy image. */
    if (!isGuest) cls += " chameleon";
    else cls += " kingfisher";
    return '<img class="' + cls + '" src="' + poseSrc(pose, guestId) +
      '" width="132" height="132" alt="' + who.label + '" decoding="async"' +
      ' data-mascot="' + who.id + '" data-pose="' + pose + '">';
  }

  function wrap(pose, extraClass, guestId) {
    pose = resolvePose(pose);
    var meta = guestMeta(guestId);
    var who = meta || LEAD;
    var cls = "mascot-wrap is-" + pose +
      (meta ? " is-guest is-guest-" + who.id : " is-lead") +
      (extraClass ? " " + extraClass : "");
    return '<div class="' + cls + '" data-pose="' + pose + '" data-mascot="' + who.id + '">' +
      art(pose, extraClass, guestId) + "</div>";
  }

  function guestOrLead(pose, extraClass, guestId) {
    if (guestMeta(guestId)) return wrap(pose, extraClass, guestId);
    return wrap(pose, extraClass);
  }

  global.ArtMascot = {
    POSES: POSES,
    LEAD: LEAD,
    GUESTS: GUESTS,
    resolvePose: resolvePose,
    guestMeta: guestMeta,
    poseSrc: poseSrc,
    art: art,
    wrap: wrap,
    guestOrLead: guestOrLead
  };
})(window);
