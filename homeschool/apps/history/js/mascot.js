(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit", retry: "encourage" };
  var LEAD = "elephant";
  var GUESTS = {
    badger: {
      id: "badger",
      label: "Badger archive companion",
      folder: "guests/badger"
    }
  };

  /* Digging / early-era / mid-trail units where Badger may perch or cheer. */
  var BADGER_UNITS = { 1: 1, 3: 1, 4: 1 };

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

  function guestForUnit(unitId) {
    var n = Number(unitId);
    if (!isFinite(n)) return null;
    return BADGER_UNITS[n] ? "badger" : null;
  }

  function poseSrc(pose, guest) {
    pose = resolvePose(pose);
    var info = resolveGuest(guest);
    var path = info
      ? ("assets/mascot/" + info.folder + "/" + pose + ".png")
      : ("assets/mascot/" + pose + ".png");
    return new URL(path, assetBase()).href;
  }

  function altFor(guest) {
    var info = resolveGuest(guest);
    return info ? info.label : "Elephant archive guide";
  }

  /* Static transparent PNGs — pose/guest file swaps only; never CSS-bounce the img. */
  function art(pose, extraClass, guest) {
    pose = resolvePose(pose);
    var info = resolveGuest(guest);
    var who = info ? info.id : LEAD;
    var cls = "history-buddy is-" + pose + " is-" + who +
      (info ? " is-guest" : " is-lead") +
      (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose, guest) +
      '" width="160" height="160" alt="' + altFor(guest) +
      '" data-mascot="' + who + '" decoding="async">';
  }

  function wrap(pose, extraClass, guest) {
    pose = resolvePose(pose);
    var info = resolveGuest(guest);
    var who = info ? info.id : LEAD;
    /* Unknown guest ids fall back to Elephant lead. */
    if (guest && !info) guest = null;
    return '<div class="mascot-wrap is-' + pose + " is-" + who +
      (info ? " is-guest" : " is-lead") +
      (extraClass ? " " + extraClass : "") +
      '" data-pose="' + pose + '" data-mascot="' + who + '">' +
      art(pose, extraClass, guest) + "</div>";
  }

  global.HSHistoryMascot = {
    POSES: POSES,
    LEAD: LEAD,
    GUESTS: GUESTS,
    BADGER_UNITS: BADGER_UNITS,
    resolvePose: resolvePose,
    resolveGuest: resolveGuest,
    guestForUnit: guestForUnit,
    poseSrc: poseSrc,
    altFor: altFor,
    art: art,
    wrap: wrap
  };
})(window);
