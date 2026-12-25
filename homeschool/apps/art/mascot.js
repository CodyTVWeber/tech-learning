(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  /* Topical guests that only ship sit/cheer/celebrate fall back to Chameleon for other poses. */
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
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
      dir: "assets/mascot/guests/kingfisher/",
      fullPoses: true
    },
    peacock: {
      id: "peacock",
      label: "Peacock companion",
      dir: "assets/mascot/guests/peacock/",
      fullPoses: false
    }
  };

  function resolvePose(pose) {
    pose = String(pose || "sit");
    if (ALIAS[pose]) pose = ALIAS[pose];
    return POSES.indexOf(pose) >= 0 ? pose : "sit";
  }

  function guestMeta(guestId) {
    if (!guestId) return null;
    return GUESTS[String(guestId)] || null;
  }

  function guestHasPose(meta, pose) {
    if (!meta) return false;
    pose = resolvePose(pose);
    if (meta.fullPoses) return POSES.indexOf(pose) >= 0;
    return GUEST_POSES.indexOf(pose) >= 0;
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function poseSrc(pose, guestId) {
    pose = resolvePose(pose);
    var meta = guestMeta(guestId);
    if (meta && guestHasPose(meta, pose)) {
      return new URL(meta.dir + pose + ".png", assetBase()).href;
    }
    return new URL(LEAD.dir + pose + ".png", assetBase()).href;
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
    img.classList.remove("studio-guest", "is-guest", "kingfisher", "peacock");
    img.classList.add("chameleon", "is-" + pose, "is-lead");
    img.setAttribute("data-mascot", LEAD.id);
    img.removeAttribute("data-guest");
    if (wrap) {
      wrap.classList.remove("is-guest", "is-guest-kingfisher", "is-guest-peacock");
      wrap.classList.add("is-lead");
      wrap.setAttribute("data-mascot", LEAD.id);
    }
  }

  /* Static PNG poses only — callers swap pose/guest; CSS must not animate these images. */
  function art(pose, extraClass, guestId) {
    pose = resolvePose(pose);
    var meta = guestMeta(guestId);
    var useGuest = !!(meta && guestHasPose(meta, pose));
    var who = useGuest ? meta : LEAD;
    var cls = "studio-buddy is-" + pose +
      (useGuest ? " studio-guest is-guest is-guest-" + who.id : " is-lead") +
      (extraClass ? " " + extraClass : "");
    /* Keep .kingfisher / .chameleon as legacy aliases for older selectors. */
    if (!useGuest) cls += " chameleon";
    else cls += " " + who.id;
    return '<img class="' + cls + '" src="' + poseSrc(pose, useGuest ? who.id : null) +
      '" width="132" height="132" alt="' + who.label + '" decoding="async"' +
      ' data-mascot="' + who.id + '" data-pose="' + pose + '"' +
      (useGuest
        ? ' data-guest="' + who.id +
          '" onerror="window.ArtMascot&&ArtMascot.fallback(this)"'
        : "") +
      ">";
  }

  function wrap(pose, extraClass, guestId) {
    pose = resolvePose(pose);
    var meta = guestMeta(guestId);
    var useGuest = !!(meta && guestHasPose(meta, pose));
    var who = useGuest ? meta : LEAD;
    var cls = "mascot-wrap is-" + pose +
      (useGuest ? " is-guest is-guest-" + who.id : " is-lead") +
      (extraClass ? " " + extraClass : "");
    return '<div class="' + cls + '" data-pose="' + pose + '" data-mascot="' + who.id + '"' +
      (useGuest ? ' data-guest="' + who.id + '"' : "") + ">" +
      art(pose, extraClass, useGuest ? who.id : null) + "</div>";
  }

  function guestOrLead(pose, extraClass, guestId) {
    if (guestMeta(guestId) && guestHasPose(guestMeta(guestId), pose)) {
      return wrap(pose, extraClass, guestId);
    }
    return wrap(pose, extraClass);
  }

  global.ArtMascot = {
    POSES: POSES,
    GUEST_POSES: GUEST_POSES,
    LEAD: LEAD,
    GUESTS: GUESTS,
    resolvePose: resolvePose,
    guestMeta: guestMeta,
    guestHasPose: guestHasPose,
    poseSrc: poseSrc,
    fallback: fallback,
    art: art,
    wrap: wrap,
    guestOrLead: guestOrLead
  };
})(window);
