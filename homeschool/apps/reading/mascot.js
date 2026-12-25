(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  var GUEST_POSES = ["sit", "cheer", "celebrate"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit" };

  /* Optional per-unit guests. Art: assets/mascot/guests/<id>/{sit,cheer,celebrate}.png */
  var GUESTS = {
    hedgehog: {
      id: "hedgehog",
      label: "Hedgehog garden companion",
      topics: "word plots / hedges"
    },
    raven: {
      id: "raven",
      label: "Raven reading companion",
      topics: "books / stories"
    }
  };

  /* Word-plot beds where the hedgehog may perch or cheer. */
  var GUEST_BEDS = {
    hedgehog: {
      cvc: true,
      helpers: true,
      blends: true,
      digraphs: true,
      "silent-e": true,
      teams: true,
      "r-controlled": true,
      multisyllable: true,
      vocab: true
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
          label: raw.label || "Garden companion",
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
    return { id: id, label: "Garden companion", topics: "" };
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

  function guestForBed(bed) {
    var id;
    var key;
    if (!bed) return "";
    id = String(bed.id || bed || "");
    if (!id) return "";
    for (key in GUEST_BEDS) {
      if (Object.prototype.hasOwnProperty.call(GUEST_BEDS, key) && GUEST_BEDS[key][id]) {
        return key;
      }
    }
    return "";
  }

  function guestForUnit(unit) {
    if (!unit) return "";
    if (unit.guest) return String(unit.guest);
    if (String(unit.title || "") === "Word plots") return "hedgehog";
    if (String(unit.title || "") === "Books and bench") return "raven";
    return "";
  }

  /* When a guest PNG is missing, swap back to the Great Horned Owl pose for this wrap. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose((wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit");
    img.src = poseSrc(pose);
    img.alt = "Great Horned Owl reading buddy";
    img.classList.remove("reading-guest", "owl-guest", "is-guest");
    img.classList.add("owl-buddy", "is-" + pose);
    img.removeAttribute("data-guest");
    if (wrap) wrap.classList.remove("is-guest");
  }

  function attrsFromOpts(opts) {
    if (!opts || typeof opts !== "object") return {};
    return opts;
  }

  /* Static PNG poses only — callers re-render to change pose; no CSS bounce. */
  function art(pose, extraClass, opts) {
    var guest;
    var gPose;
    var cls;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    gPose = guest ? guestPose(pose) : null;
    /* Guests only ship sit/cheer/celebrate; wave/encourage stay Great Horned Owl. */
    if (guest && gPose) {
      cls =
        "owl-buddy reading-guest is-guest is-" +
        gPose +
        (extraClass ? " " + extraClass : "");
      return (
        '<img class="' +
        cls +
        '" src="' +
        guestSrc(guest, gPose) +
        '" width="132" height="132" alt="' +
        guest.label +
        '" decoding="async" data-guest="' +
        guest.id +
        '" data-pose="' +
        gPose +
        '" onerror="window.ReadingMascot&&ReadingMascot.fallback(this)">'
      );
    }
    cls = "owl-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return (
      '<img class="' +
      cls +
      '" src="' +
      poseSrc(pose) +
      '" width="132" height="132" alt="Great Horned Owl reading buddy" decoding="async">'
    );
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

  global.ReadingMascot = {
    POSES: POSES,
    GUEST_POSES: GUEST_POSES,
    GUESTS: GUESTS,
    GUEST_BEDS: GUEST_BEDS,
    resolvePose: resolvePose,
    guestPose: guestPose,
    resolveGuest: resolveGuest,
    poseSrc: poseSrc,
    guestSrc: guestSrc,
    guestForBed: guestForBed,
    guestForUnit: guestForUnit,
    fallback: fallback,
    art: art,
    wrap: wrap
  };
})(window);
