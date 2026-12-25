(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit" };

  /* Optional per-unit/topic guests. PNGs live under assets/mascot/guests/. */
  var GUESTS = {
    "bombardier-beetle": {
      id: "bombardier-beetle",
      file: "bombardier-beetle.png",
      label: "Bombardier beetle guest",
      topics: "chemistry / reactions"
    },
    firefly: {
      id: "firefly",
      file: "firefly.png",
      label: "Firefly guest",
      topics: "light / energy / bioluminescence"
    },
    cuttlefish: {
      id: "cuttlefish",
      file: "cuttlefish.png",
      label: "Cuttlefish guest",
      topics: "optics / adaptation / marine"
    },
    "pistol-shrimp": {
      id: "pistol-shrimp",
      file: "pistol-shrimp.png",
      label: "Pistol shrimp guest",
      topics: "fluid physics / sound / pressure"
    },
    "electric-eel": {
      id: "electric-eel",
      file: "electric-eel.png",
      label: "Electric eel guest",
      topics: "electricity / circuits"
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
    if (global.HS && typeof global.HS.url === "function") {
      try { return global.HS.url("./"); } catch (e) { /* fall through */ }
    }
    return new URL("./", global.location.href).href;
  }

  function poseSrc(pose) {
    return new URL("assets/mascot/" + resolvePose(pose) + ".png", assetBase()).href;
  }

  function resolveGuest(raw) {
    var key;
    var file;
    var id;
    if (raw == null) return null;
    if (typeof raw === "object") {
      if (raw.id && GUESTS[raw.id]) return GUESTS[raw.id];
      if (raw.file) {
        file = String(raw.file).replace(/^.*\//, "");
        id = file.replace(/\.png$/i, "");
        return GUESTS[id] || {
          id: id,
          file: /\.png$/i.test(file) ? file : file + ".png",
          label: raw.label || "Science guest",
          topics: raw.topics || ""
        };
      }
      return null;
    }
    key = String(raw).trim();
    if (!key) return null;
    if (GUESTS[key]) return GUESTS[key];
    file = key.replace(/^.*\//, "");
    if (!file) return null;
    if (!/\.png$/i.test(file)) file = file + ".png";
    id = file.replace(/\.png$/i, "");
    if (GUESTS[id]) return GUESTS[id];
    return { id: id, file: file, label: "Science guest", topics: "" };
  }

  function guestSrc(guest) {
    var g = resolveGuest(guest);
    if (!g) return "";
    return new URL("assets/mascot/guests/" + g.file, assetBase()).href;
  }

  function guestPath(guest) {
    var g = resolveGuest(guest);
    if (!g) return "";
    return "assets/mascot/guests/" + g.file;
  }

  /* When a guest PNG is missing, swap back to the Otter pose for this wrap. */
  function fallback(img) {
    var wrap;
    var pose;
    if (!img || img.dataset.fallen === "1") return;
    img.dataset.fallen = "1";
    img.onerror = null;
    wrap = img.closest(".mascot-wrap");
    pose = resolvePose((wrap && wrap.getAttribute("data-pose")) || img.getAttribute("data-pose") || "sit");
    img.src = poseSrc(pose);
    img.alt = "Otter field buddy";
    img.classList.remove("science-guest", "is-guest");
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
    var cls;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    if (guest) {
      cls = "science-buddy science-guest is-guest" + (extraClass ? " " + extraClass : "");
      return '<img class="' + cls + '" src="' + guestSrc(guest) +
        '" width="132" height="148" alt="' + guest.label +
        '" decoding="async" data-guest="' + guest.id +
        '" data-pose="' + pose +
        '" onerror="window.ScienceMascot&&ScienceMascot.fallback(this)">';
    }
    cls = "science-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose) +
      '" width="132" height="148" alt="Otter field buddy" decoding="async">';
  }

  function wrap(pose, extraClass, opts) {
    var guest;
    pose = resolvePose(pose);
    opts = attrsFromOpts(opts);
    guest = resolveGuest(opts.guest);
    return '<div class="mascot-wrap is-' + pose +
      (guest ? " is-guest" : "") +
      (extraClass ? " " + extraClass : "") +
      '" data-pose="' + pose + '"' +
      (guest ? ' data-guest="' + guest.id + '"' : "") +
      ">" + art(pose, extraClass, opts) + "</div>";
  }

  global.ScienceMascot = {
    POSES: POSES,
    GUESTS: GUESTS,
    resolvePose: resolvePose,
    resolveGuest: resolveGuest,
    poseSrc: poseSrc,
    guestSrc: guestSrc,
    guestPath: guestPath,
    fallback: fallback,
    svg: art,
    art: art,
    wrap: wrap
  };
})(window);
