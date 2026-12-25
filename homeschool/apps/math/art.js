(function (global) {
  const CREW = {
    pip: { hat: "#c9a227", scarf: "#f4ead4" },
    reed: { hat: "#2f6b45", scarf: "#d7eef2" },
    moss: { hat: "#8a4a2b", scarf: "#e8c56a" },
    cal: { hat: "#1a4a6b", scarf: "#f4ead4" },
    nell: { hat: "#7a3a4a", scarf: "#f4ead4" },
    kit: { hat: "#4a5a2a", scarf: "#e8c56a" },
    bram: { hat: "#3a3a5a", scarf: "#d7eef2" },
    oat: { hat: "#5c3317", scarf: "#ecd6b0" },
    wren: { hat: "#0a3d48", scarf: "#f4ead4" },
    sol: { hat: "#c9a227", scarf: "#1a4a6b" },
    pike: { hat: "#4a2414", scarf: "#c9a227" },
  };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function coin() {
    return (
      '<svg class="voyage-coin-svg" viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle class="c-rim" cx="32" cy="32" r="30"/>' +
      '<circle class="c-inner" cx="32" cy="32" r="23"/>' +
      '<path class="c-hull" d="M18 40h28l-6 8H24z"/>' +
      '<path class="c-mast" d="M32 16v24"/>' +
      '<path class="c-sail" d="M32 16l14 18H32z"/>' +
      "</svg>"
    );
  }

  function ship(cls) {
    const ink = "#1c150c";
    const sail = "#f7efe0";
    const sailShade = "#ecd6b0";
    const teak = "#5c3317";
    const teakLit = "#7a4520";
    return (
      '<div class="' +
      esc(cls || "voyage-hero-art") +
      '" aria-hidden="true">' +
      '<svg class="voyage-schooner" viewBox="0 0 720 360" preserveAspectRatio="xMinYMid slice">' +
      "<defs>" +
      '<linearGradient id="voyage-sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#d7eef2"/>' +
      '<stop offset="0.52" stop-color="#8fc4cc"/>' +
      '<stop offset="1" stop-color="#3a8a96"/>' +
      "</linearGradient>" +
      '<linearGradient id="voyage-sea" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#1a6a78"/>' +
      '<stop offset="0.45" stop-color="#0a3d48"/>' +
      '<stop offset="1" stop-color="#041c24"/>' +
      "</linearGradient>" +
      '<radialGradient id="voyage-sun-glow" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0" stop-color="#fff8e4" stop-opacity="0.88"/>' +
      '<stop offset="0.4" stop-color="#f3d789" stop-opacity="0.36"/>' +
      '<stop offset="1" stop-color="#f3d789" stop-opacity="0"/>' +
      "</radialGradient>" +
      '<radialGradient id="voyage-sun-core" cx="38%" cy="34%" r="62%">' +
      '<stop offset="0" stop-color="#fff6d2"/>' +
      '<stop offset="0.55" stop-color="#efd07c"/>' +
      '<stop offset="1" stop-color="#c9a227"/>' +
      "</radialGradient>" +
      '<linearGradient id="voyage-hull" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' +
      teakLit +
      '"/>' +
      '<stop offset="0.55" stop-color="' +
      teak +
      '"/>' +
      '<stop offset="1" stop-color="#3a1c0c"/>' +
      "</linearGradient>" +
      '<pattern id="voyage-hull-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">' +
      '<path d="M0 0h5" stroke="#2a160c" stroke-width=".65" opacity=".38"/>' +
      "</pattern>" +
      '<pattern id="voyage-sail-hatch" width="7" height="7" patternUnits="userSpaceOnUse">' +
      '<path d="M0 0v7" stroke="#c9b48a" stroke-width=".45" opacity=".4"/>' +
      "</pattern>" +
      "</defs>" +
      '<rect width="720" height="204" fill="url(#voyage-sky)"/>' +
      '<path d="M0 64h720M0 108h720M0 152h720" fill="none" stroke="#1a4a6b" stroke-width=".45" opacity=".16"/>' +
      '<circle cx="568" cy="78" r="96" fill="url(#voyage-sun-glow)"/>' +
      '<circle cx="568" cy="78" r="22" fill="url(#voyage-sun-core)"/>' +
      '<ellipse cx="86" cy="252" rx="46" ry="9" fill="#d7b56a" opacity=".5"/>' +
      '<path d="M62 250c7-12 20-20 34-16 5 11-8 20-20 20-7 0-14-2-14-4z" fill="#2f6b45"/>' +
      '<ellipse cx="638" cy="258" rx="52" ry="10" fill="#d7b56a" opacity=".38"/>' +
      '<rect y="200" width="720" height="160" fill="url(#voyage-sea)"/>' +
      '<path d="M0 200h720" fill="none" stroke="#f4ead4" stroke-width=".7" opacity=".28"/>' +
      '<g class="voyage-wake" fill="none" stroke-linecap="round">' +
      '<path d="M8 236c78-9 148 8 228 1 82-8 150 10 236 2 78-7 152 8 240 0" stroke="#d7eef2" stroke-width="1.15" opacity=".42"/>' +
      '<path d="M0 248c92-7 168 9 262 1 88-7 164 9 248 0 86-8 140 6 210 1" stroke="#9fd4dc" stroke-width="1.05" opacity=".35"/>' +
      '<path d="M24 260c86-6 160 8 246 0 94-8 168 8 252 1 80-6 130 6 190 0" stroke="#0a3d48" stroke-width="1.35" opacity=".7"/>' +
      '<path d="M12 274c100-5 188 7 286 0 96-7 176 8 258 0 72-5 112 5 164 1" stroke="#d7eef2" stroke-width=".8" opacity=".22"/>' +
      '<path d="M40 288c110-4 200 6 310 0 92-6 168 7 250 0" stroke="#041c24" stroke-width="1.2" opacity=".45"/>' +
      "</g>" +
      '<g class="voyage-schooner-draw" transform="translate(-48 14) scale(0.78)">' +
      '<g fill="none" stroke="' +
      ink +
      '" stroke-linecap="round" stroke-linejoin="round">' +
      '<path d="M198 40L430 220" stroke-width=".9" opacity=".85"/>' +
      '<path d="M312 76L438 216" stroke-width=".75" opacity=".75"/>' +
      '<path d="M198 42L318 226" stroke-width=".7" opacity=".5"/>' +
      '<path d="M198 42L118 232" stroke-width=".85" opacity=".72"/>' +
      '<path d="M200 82L132 68" stroke-width="1.2"/>' +
      '<path d="M206 226L126 222" stroke-width="1.25"/>' +
      '<path d="M314 104L246 94" stroke-width="1.1"/>' +
      '<path d="M318 226L228 222" stroke-width="1.15"/>' +
      '<path d="M188 50L176 226M198 42L206 226M214 54L222 226" stroke-width=".7" opacity=".82"/>' +
      '<path d="M302 84L292 226M312 76L320 226M328 88L338 226" stroke-width=".65" opacity=".82"/>' +
      '<path d="M180 90h30M176 126h36M180 164h32M294 120h28M292 158h32" stroke-width=".55" opacity=".55"/>' +
      "</g>" +
      '<path d="M200 42L144 72 200 82z" fill="' +
      sailShade +
      '" stroke="' +
      ink +
      '" stroke-width="1.05" stroke-linejoin="round"/>' +
      '<path d="M200 82C168 74 144 72 132 68C124 118 120 168 126 222L206 226Z" fill="' +
      sail +
      '" stroke="' +
      ink +
      '" stroke-width="1.2" stroke-linejoin="round"/>' +
      '<path d="M200 82C168 74 144 72 132 68C124 118 120 168 126 222L206 226Z" fill="url(#voyage-sail-hatch)" opacity=".5"/>' +
      '<path d="M162 90l6 122" fill="none" stroke="#c9b48a" stroke-width=".7" opacity=".7"/>' +
      '<path d="M314 104C278 98 258 96 246 94C236 140 230 182 228 222L318 226Z" fill="' +
      sail +
      '" stroke="' +
      ink +
      '" stroke-width="1.15" stroke-linejoin="round"/>' +
      '<path d="M314 104C278 98 258 96 246 94C236 140 230 182 228 222L318 226Z" fill="url(#voyage-sail-hatch)" opacity=".45"/>' +
      '<path d="M274 110l6 104" fill="none" stroke="#c9b48a" stroke-width=".65" opacity=".65"/>' +
      '<path d="M312 78L438 216 392 224z" fill="' +
      sailShade +
      '" stroke="' +
      ink +
      '" stroke-width="1.05" stroke-linejoin="round"/>' +
      '<path d="M312 88L418 220 384 224z" fill="' +
      sail +
      '" stroke="' +
      ink +
      '" stroke-width=".95" stroke-linejoin="round" opacity=".92"/>' +
      '<path d="M196 38l-20-7v14z" fill="' +
      sail +
      '" stroke="' +
      ink +
      '" stroke-width=".9" stroke-linejoin="round"/>' +
      '<path d="M206 226L196 38" stroke="' +
      ink +
      '" stroke-width="3.3" stroke-linecap="round"/>' +
      '<path d="M318 226L312 74" stroke="' +
      ink +
      '" stroke-width="2.6" stroke-linecap="round"/>' +
      '<path d="M392 230L448 214" stroke="' +
      ink +
      '" stroke-width="1.8" stroke-linecap="round"/>' +
      '<path d="M116 232L124 226C168 214 228 212 286 216C336 220 372 224 392 232L412 248 400 258C364 272 304 278 244 276C184 274 140 262 120 248L114 240Z" fill="url(#voyage-hull)" stroke="' +
      ink +
      '" stroke-width="1.6" stroke-linejoin="round"/>' +
      '<path d="M116 232L124 226C168 214 228 212 286 216C336 220 372 224 392 232L412 248 400 258C364 272 304 278 244 276C184 274 140 262 120 248L114 240Z" fill="url(#voyage-hull-hatch)"/>' +
      '<path d="M122 234C166 220 230 218 292 222C340 226 372 230 394 236" fill="none" stroke="#c9a227" stroke-width="1.1" opacity=".85"/>' +
      '<path d="M128 246C176 260 250 268 322 264C368 262 396 254 410 248" fill="none" stroke="' +
      ink +
      '" stroke-width=".75" opacity=".4"/>' +
      '<rect x="148" y="214" width="40" height="14" rx="1.5" fill="#4a2414" stroke="' +
      ink +
      '" stroke-width="1.05"/>' +
      '<path d="M152 214h32l-3-7h-26z" fill="' +
      teakLit +
      '" stroke="' +
      ink +
      '" stroke-width=".85"/>' +
      '<circle cx="128" cy="228" r="3.2" fill="#c9a227" stroke="' +
      ink +
      '" stroke-width=".8"/>' +
      '<path d="M136 226h16" stroke="' +
      ink +
      '" stroke-width="1.15" stroke-linecap="round"/>' +
      "</g></svg></div>"
    );
  }

  function chest(open, cls) {
    return (
      '<div class="' +
      esc(cls || "") +
      '"><div class="voyage-chest-box' +
      (open ? " is-open" : "") +
      '" aria-hidden="true"></div></div>'
    );
  }

  function crew(id, cls) {
    const c = CREW[id] || CREW.pip;
    return (
      '<div class="' +
      esc(cls || "voyage-porthole") +
      '" aria-hidden="true"><svg class="voyage-crew-svg" viewBox="0 0 64 64">' +
      '<circle cx="32" cy="32" r="30" fill="#1a6a78"/>' +
      '<circle cx="32" cy="36" r="16" fill="#f3d2a8" stroke="#1c150c" stroke-width="2"/>' +
      '<circle cx="26" cy="34" r="2.4" fill="#1c150c"/>' +
      '<circle cx="38" cy="34" r="2.4" fill="#1c150c"/>' +
      '<path d="M26 42c2.4 2.6 9.6 2.6 12 0" fill="none" stroke="#1c150c" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M14 28h36l-5-14H19z" fill="' +
      c.hat +
      '" stroke="#1c150c" stroke-width="2"/>' +
      '<rect x="18" y="48" width="28" height="10" rx="3" fill="' +
      c.scarf +
      '" stroke="#1c150c" stroke-width="2"/>' +
      "</svg></div>"
    );
  }

  const LESSON_IDS = [
    "bond",
    "count",
    "dec",
    "facts",
    "frac",
    "laws",
    "long",
    "match",
    "measure",
    "mix",
    "money",
    "next",
    "peek",
    "place",
    "regroup",
    "rock",
    "rows",
    "sense",
    "shape",
    "share",
    "skip",
    "story",
    "tide",
    "time",
    "times",
  ];

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function lessonKind(slotOrId) {
    var s = String(slotOrId || "")
      .replace(/^island-/, "")
      .toLowerCase();
    return LESSON_IDS.indexOf(s) >= 0 ? s : "count";
  }

  function lessonSrc(slotOrId) {
    return new URL("assets/lessons/" + lessonKind(slotOrId) + ".png", assetBase()).href;
  }

  /* Still PNG islands — pose/kind swaps only; no CSS float/wobble. */
  function island(slot, cls, opts) {
    opts = opts || {};
    if (slot === "hero" || slot === "cabin" || slot === "paper") return ship(cls);
    if (slot === "chest") return chest(false, cls);
    if (slot === "chest-open") return chest(true, cls);
    if (slot && slot.indexOf("crew-") === 0) return crew(slot.slice(5), cls);
    const id = lessonKind(opts.id || slot || "");
    const dim = opts.size || (String(cls || "").indexOf("voyage-hero-art") >= 0 ? 128 : 72);
    return (
      '<img class="voyage-isle lesson-island ' +
      esc(cls || "") +
      '" data-isle="' +
      esc(id) +
      '" src="' +
      lessonSrc(id) +
      '" width="' +
      dim +
      '" height="' +
      dim +
      '" alt="" decoding="async" draggable="false" aria-hidden="true">'
    );
  }

  function compass(cls) {
    return (
      '<svg class="' +
      esc(cls || "voyage-compass") +
      '" viewBox="0 0 72 72" aria-hidden="true">' +
      '<circle cx="36" cy="36" r="34" fill="#f4ead4" stroke="#5c3317" stroke-width="3"/>' +
      '<circle cx="36" cy="36" r="26" fill="none" stroke="#c9a227" stroke-width="2"/>' +
      '<path d="M36 10l6 26-6 26-6-26z" fill="#8a3a32"/>' +
      '<path d="M10 36l26 6 26-6-26-6z" fill="#1a4a6b"/>' +
      '<circle cx="36" cy="36" r="5" fill="#c9a227" stroke="#1c150c"/>' +
      "</svg>"
    );
  }

  global.VoyageArt = {
    coin: coin,
    ship: ship,
    chest: chest,
    crew: crew,
    island: island,
    compass: compass,
    lessonKind: lessonKind,
    lessonSrc: lessonSrc,
  };
})(window);
