(function (global) {
  "use strict";

  var POSES = ["sit", "wave", "cheer", "celebrate", "encourage"];
  var ALIAS = { fanfare: "celebrate", idle: "sit", journey: "sit" };

  function resolvePose(pose) {
    pose = String(pose || "sit");
    if (ALIAS[pose]) pose = ALIAS[pose];
    return POSES.indexOf(pose) >= 0 ? pose : "sit";
  }

  function face(pose) {
    var mouth = pose === "encourage"
      ? "M70 94 Q80 90 90 94"
      : (pose === "celebrate" || pose === "cheer"
        ? "M64 86 Q80 108 96 86"
        : "M66 88 Q80 104 94 88");
    var eyeRy = pose === "encourage" ? 7 : 8;
    return '<g class="buddy-face">' +
      '<ellipse class="buddy-eye buddy-eye-l" cx="64" cy="74" rx="7" ry="' + eyeRy + '" fill="#1b2a4a"/>' +
      '<ellipse class="buddy-eye buddy-eye-r" cx="96" cy="74" rx="7" ry="' + eyeRy + '" fill="#1b2a4a"/>' +
      '<circle cx="66" cy="72" r="2.2" fill="#fbf6ea"/>' +
      '<circle cx="98" cy="72" r="2.2" fill="#fbf6ea"/>' +
      '<path class="buddy-mouth" d="' + mouth + '" fill="none" stroke="#7a4318" stroke-width="3.2" stroke-linecap="round"/>' +
      '<ellipse cx="54" cy="86" rx="7" ry="4" fill="#f0a090" opacity="0.85"/>' +
      '<ellipse cx="106" cy="86" rx="7" ry="4" fill="#f0a090" opacity="0.85"/>' +
      "</g>";
  }

  function arms(pose) {
    if (pose === "sit") {
      return '<g class="buddy-arm buddy-arm-l">' +
        '<path d="M42 100 Q28 118 36 138" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
        '<rect class="buddy-stick" x="30" y="128" width="7" height="34" rx="3" fill="#d8b06a" transform="rotate(18 33 145)"/>' +
        '<circle cx="38" cy="160" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
        "</g>" +
        '<g class="buddy-arm buddy-arm-r">' +
        '<path d="M118 100 Q132 118 124 138" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
        '<rect class="buddy-stick" x="123" y="128" width="7" height="34" rx="3" fill="#d8b06a" transform="rotate(-18 126 145)"/>' +
        '<circle cx="122" cy="160" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
        "</g>";
    }
    if (pose === "wave") {
      return '<g class="buddy-arm buddy-arm-l">' +
        '<path d="M42 100 Q28 118 36 138" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
        '<rect class="buddy-stick" x="30" y="128" width="7" height="34" rx="3" fill="#d8b06a" transform="rotate(18 33 145)"/>' +
        '<circle cx="38" cy="160" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
        "</g>" +
        '<g class="buddy-arm buddy-arm-r">' +
        '<path d="M120 96 Q142 78 138 48" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
        '<rect class="buddy-stick" x="136" y="16" width="7" height="40" rx="3" fill="#d8b06a" transform="rotate(18 139 36)"/>' +
        '<circle cx="142" cy="16" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
        "</g>";
    }
    if (pose === "encourage") {
      return '<g class="buddy-arm buddy-arm-l">' +
        '<path d="M42 100 Q22 108 18 92" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
        '<rect class="buddy-stick" x="12" y="58" width="7" height="36" rx="3" fill="#d8b06a" transform="rotate(-28 15 76)"/>' +
        '<circle cx="10" cy="56" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
        "</g>" +
        '<g class="buddy-arm buddy-arm-r">' +
        '<path d="M118 100 Q132 118 124 138" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
        '<rect class="buddy-stick" x="123" y="128" width="7" height="34" rx="3" fill="#d8b06a" transform="rotate(-18 126 145)"/>' +
        '<circle cx="122" cy="160" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
        "</g>";
    }
    var lift = pose === "celebrate" ? 8 : 0;
    return '<g class="buddy-arm buddy-arm-l">' +
      '<path d="M40 96 Q18 88 22 ' + (62 - lift) + '" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
      '<rect class="buddy-stick" x="16" y="' + (28 - lift) + '" width="7" height="40" rx="3" fill="#d8b06a" transform="rotate(-18 19 ' + (48 - lift) + ')"/>' +
      '<circle cx="18" cy="' + (28 - lift) + '" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
      "</g>" +
      '<g class="buddy-arm buddy-arm-r">' +
      '<path d="M120 96 Q142 88 138 ' + (62 - lift) + '" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
      '<rect class="buddy-stick" x="136" y="' + (28 - lift) + '" width="7" height="40" rx="3" fill="#d8b06a" transform="rotate(18 139 ' + (48 - lift) + ')"/>' +
      '<circle cx="142" cy="' + (28 - lift) + '" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
      "</g>";
  }

  function sparks(pose) {
    if (pose === "sit" || pose === "encourage") {
      return '<g class="buddy-spark" aria-hidden="true">' +
        '<circle cx="80" cy="18" r="2.2" fill="#fbf6ea"/>' +
        "</g>";
    }
    var extra = pose === "celebrate"
      ? '<circle cx="46" cy="22" r="2.4" fill="#d4a24a"/><circle cx="114" cy="20" r="2.4" fill="#f0c86a"/>'
      : "";
    return '<g class="buddy-spark" aria-hidden="true">' +
      '<circle cx="28" cy="40" r="3" fill="#d4a24a"/>' +
      '<circle cx="132" cy="36" r="2.5" fill="#c4a15a"/>' +
      '<circle cx="80" cy="18" r="2.5" fill="#fbf6ea"/>' +
      extra +
      "</g>";
  }

  /* Swap this helper to return <img> PNG art later; callers keep using wrap(). */
  function art(pose, extraClass) {
    pose = resolvePose(pose);
    var cls = "drum-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    var hop = pose === "celebrate" ? ' transform="translate(0 -6)"' : "";
    return '<svg class="' + cls + '" viewBox="0 0 160 180" width="132" height="148" role="img" aria-label="Drum buddy" focusable="false">' +
      '<ellipse class="buddy-shadow" cx="80" cy="168" rx="42" ry="8" fill="#1b2a4a" opacity="0.18"/>' +
      "<g" + hop + ">" +
      '<g class="buddy-body">' +
      '<ellipse cx="80" cy="118" rx="46" ry="28" fill="#c4a15a"/>' +
      '<rect x="34" y="78" width="92" height="44" rx="8" fill="#f3e2c0"/>' +
      '<ellipse cx="80" cy="78" rx="46" ry="18" fill="#fbf6ea" stroke="#c4a15a" stroke-width="4"/>' +
      '<ellipse cx="80" cy="78" rx="34" ry="12" fill="#efe0c4"/>' +
      '<rect x="38" y="118" width="84" height="10" rx="3" fill="#8a6230"/>' +
      '<circle cx="48" cy="100" r="4" fill="#c4a15a"/>' +
      '<circle cx="112" cy="100" r="4" fill="#c4a15a"/>' +
      "</g>" +
      face(pose) +
      arms(pose) +
      sparks(pose) +
      "</g>" +
      "</svg>";
  }

  function wrap(pose, extraClass) {
    pose = resolvePose(pose);
    return '<div class="mascot-wrap is-' + pose + (extraClass ? " " + extraClass : "") +
      '" data-pose="' + pose + '">' + art(pose, extraClass) + "</div>";
  }

  global.DrumMascot = {
    POSES: POSES,
    resolvePose: resolvePose,
    svg: art,
    art: art,
    wrap: wrap
  };
})(window);
