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
    return new URL("./", global.location.href).href;
  }

  function poseSrc(pose) {
    return new URL("assets/mascot/" + resolvePose(pose) + ".png", assetBase()).href;
  }

  /* Static PNG poses only — callers swap pose; CSS must not animate these images. */
  function art(pose, extraClass) {
    pose = resolvePose(pose);
    var cls = "kingfisher is-" + pose + (extraClass ? " " + extraClass : "");
    return '<img class="' + cls + '" src="' + poseSrc(pose) +
      '" width="132" height="132" alt="Kingfisher studio buddy" decoding="async">';
  }

  function wrap(pose, extraClass) {
    pose = resolvePose(pose);
    return '<div class="mascot-wrap is-' + pose + (extraClass ? " " + extraClass : "") +
      '" data-pose="' + pose + '">' + art(pose, extraClass) + "</div>";
  }

  global.ArtMascot = {
    POSES: POSES,
    resolvePose: resolvePose,
    poseSrc: poseSrc,
    art: art,
    wrap: wrap
  };
})(window);
