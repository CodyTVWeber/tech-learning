(function (global) {
  "use strict";

  var POSES = [
    "sit", "wave", "cheer", "celebrate", "encourage",
    "woodpecker-rimshot", "woodpecker-metronome", "woodpecker-listening",
    "woodpecker-brushes", "woodpecker-rudiment", "woodpecker-tuning",
    "woodpecker-marching", "woodpecker-reading-chart", "woodpecker-stick-trick",
    "woodpecker-quiet-tap", "woodpecker-cymbal-crash", "woodpecker-practice-pad",
    "woodpecker-stretching", "woodpecker-bowing", "woodpecker-nodding-beat",
    "woodpecker-resting-perch"
  ];
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit" };

  /* Optional per-unit guests. Art: assets/mascot/guests/<id>/{sit,cheer,celebrate}.png */
  var GUESTS = {
    "palm-cockatoo": {
      id: "palm-cockatoo",
      label: "Palm Cockatoo drum companion",
      topics: "stick / stick-control / grooves / rudiments"
    },
    "kangaroo-rat": {
      id: "kangaroo-rat",
      label: "Kangaroo Rat drum companion",
      topics: "foot-drumming / fast pulses / tempo / subdivision"
    }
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
          label: raw.label || "Drum companion",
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
    return { id: id, label: "Drum companion", topics: "" };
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

  /* When a guest PNG is missing, swap back to the Woodpecker pose for this wrap. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose((wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit");
    img.src = poseSrc(pose);
    img.alt = "Woodpecker drum buddy";
    img.classList.remove("drum-guest", "is-guest");
    img.classList.add("is-" + pose);
    img.removeAttribute("data-guest");
    if (wrap) wrap.classList.remove("is-guest");
  }

  function attrsFromOpts(opts) {
    if (!opts || typeof opts !== "object") return {};
    return opts;
  }

  /* Swap pose/guest files or this helper to change art; callers keep using wrap(). */
  function art(pose, extraClass, opts) {
    var guest;
    var gPose;
    var cls;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    gPose = guest ? guestPose(pose) : null;
    /* Guests only ship sit/cheer/celebrate; wave/encourage and journey poses stay Woodpecker. */
    if (guest && gPose) {
      cls = "drum-buddy drum-guest is-guest is-" + gPose +
        (extraClass ? " " + extraClass : "");
      return '<img class="' + cls + '" src="' + guestSrc(guest, gPose) +
        '" width="132" height="148" alt="' + guest.label +
        '" decoding="async" data-guest="' + guest.id +
        '" data-pose="' + gPose +
        '" onerror="window.DrumMascot&&DrumMascot.fallback(this)">';
    }
    cls = "drum-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose) +
      '" width="132" height="148" alt="Woodpecker drum buddy" decoding="async">';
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

  global.DrumMascot = {
    POSES: POSES,
    GUEST_POSES: GUEST_POSES,
    GUESTS: GUESTS,
    resolvePose: resolvePose,
    guestPose: guestPose,
    resolveGuest: resolveGuest,
    poseSrc: poseSrc,
    guestSrc: guestSrc,
    fallback: fallback,
    svg: art,
    art: art,
    wrap: wrap
  };
})(window);
