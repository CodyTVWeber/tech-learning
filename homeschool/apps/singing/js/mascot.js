(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit" };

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

  /* Static PNG poses only — callers re-render to change pose; no CSS bounce. */
  function art(pose, extraClass) {
    pose = resolvePose(pose);
    var cls = "choir-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return (
      '<img class="' +
      cls +
      '" src="' +
      poseSrc(pose) +
      '" width="132" height="132" alt="Northern Cardinal choir buddy" decoding="async">'
    );
  }

  function wrap(pose, extraClass) {
    pose = resolvePose(pose);
    return (
      '<div class="mascot-wrap is-' +
      pose +
      (extraClass ? " " + extraClass : "") +
      '" data-pose="' +
      pose +
      '">' +
      art(pose) +
      "</div>"
    );
  }

  global.SingingMascot = {
    POSES: POSES,
    resolvePose: resolvePose,
    poseSrc: poseSrc,
    art: art,
    wrap: wrap
  };
})(window);
