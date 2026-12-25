(function (global) {
  "use strict";

  function svg(pose, extraClass) {
    pose = pose || "sit";
    var cls = "drum-buddy is-" + pose + (extraClass ? " " + extraClass : "");
    return '<svg class="' + cls + '" viewBox="0 0 160 180" width="132" height="148" role="img" aria-label="Drum buddy" focusable="false">' +
      '<ellipse class="buddy-shadow" cx="80" cy="168" rx="42" ry="8" fill="#1b2a4a" opacity="0.18"/>' +
      '<g class="buddy-body">' +
      '<ellipse cx="80" cy="118" rx="46" ry="28" fill="#c4a15a"/>' +
      '<rect x="34" y="78" width="92" height="44" rx="8" fill="#f3e2c0"/>' +
      '<ellipse cx="80" cy="78" rx="46" ry="18" fill="#fbf6ea" stroke="#c4a15a" stroke-width="4"/>' +
      '<ellipse cx="80" cy="78" rx="34" ry="12" fill="#efe0c4"/>' +
      '<rect x="38" y="118" width="84" height="10" rx="3" fill="#8a6230"/>' +
      '<circle cx="48" cy="100" r="4" fill="#c4a15a"/>' +
      '<circle cx="112" cy="100" r="4" fill="#c4a15a"/>' +
      "</g>" +
      '<g class="buddy-face">' +
      '<ellipse class="buddy-eye buddy-eye-l" cx="64" cy="74" rx="7" ry="8" fill="#1b2a4a"/>' +
      '<ellipse class="buddy-eye buddy-eye-r" cx="96" cy="74" rx="7" ry="8" fill="#1b2a4a"/>' +
      '<circle cx="66" cy="72" r="2.2" fill="#fbf6ea"/>' +
      '<circle cx="98" cy="72" r="2.2" fill="#fbf6ea"/>' +
      '<path class="buddy-mouth" d="M68 90 Q80 100 92 90" fill="none" stroke="#7a4318" stroke-width="3" stroke-linecap="round"/>' +
      '<ellipse cx="54" cy="86" rx="6" ry="3.5" fill="#e8a090" opacity="0.7"/>' +
      '<ellipse cx="106" cy="86" rx="6" ry="3.5" fill="#e8a090" opacity="0.7"/>' +
      "</g>" +
      '<g class="buddy-arm buddy-arm-l">' +
      '<path d="M40 96 Q18 88 22 62" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
      '<rect class="buddy-stick" x="16" y="28" width="7" height="40" rx="3" fill="#d8b06a" transform="rotate(-18 19 48)"/>' +
      '<circle cx="18" cy="28" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
      "</g>" +
      '<g class="buddy-arm buddy-arm-r">' +
      '<path d="M120 96 Q142 88 138 62" fill="none" stroke="#b57438" stroke-width="7" stroke-linecap="round"/>' +
      '<rect class="buddy-stick" x="136" y="28" width="7" height="40" rx="3" fill="#d8b06a" transform="rotate(18 139 48)"/>' +
      '<circle cx="142" cy="28" r="5" fill="#fbf6ea" stroke="#c4a15a" stroke-width="2"/>' +
      "</g>" +
      '<g class="buddy-spark" aria-hidden="true">' +
      '<circle cx="28" cy="40" r="3" fill="#d4a24a"/>' +
      '<circle cx="132" cy="36" r="2.5" fill="#c4a15a"/>' +
      '<circle cx="80" cy="18" r="2.5" fill="#fbf6ea"/>' +
      "</g>" +
      "</svg>";
  }

  function wrap(pose, extraClass) {
    return '<div class="mascot-wrap is-' + (pose || "sit") + (extraClass ? " " + extraClass : "") +
      '" data-pose="' + (pose || "sit") + '">' + svg(pose, extraClass) + "</div>";
  }

  global.DrumMascot = { svg: svg, wrap: wrap };
})(window);
