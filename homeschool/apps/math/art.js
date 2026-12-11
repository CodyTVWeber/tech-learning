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

  function isleScene(id) {
    const scenes = {
      count: '<rect x="36" y="28" width="248" height="62" rx="8" fill="#f7f1dc" stroke="#1c150c" stroke-width="3"/>' + dots(48, 40, 5, 2, 46, 28),
      tide: '<path d="M20 78c30-16 50 16 80 0s50 16 80 0 50 16 80 0 40 8 60 0" fill="none" stroke="#f4ead4" stroke-width="6"/>' + mark(150, 48),
      facts: '<rect x="24" y="70" width="272" height="14" fill="#5c3317" stroke="#1c150c"/>' + mark(70, 40) + mark(118, 40) + '<path d="M170 36h70" stroke="#8a3a32" stroke-width="8"/>' + mark(250, 40),
      regroup: '<rect x="36" y="34" width="70" height="54" fill="#5c3317" stroke="#1c150c" stroke-width="3"/>' + '<path d="M48 40l46 42M94 40L48 82" stroke="#e8c56a" stroke-width="4"/>' + mark(150, 48) + mark(198, 56) + mark(246, 44),
      place: crate(40, 30) + crate(120, 30) + crate(200, 30),
      match: mark(40, 48) + mark(88, 48) + mark(136, 48) + '<rect x="190" y="30" width="90" height="58" rx="6" fill="#f7f1dc" stroke="#1c150c" stroke-width="3"/>' + dots(204, 42, 3, 2, 22, 20),
      skip: buoy(70, 70, 18) + buoy(150, 52, 26) + buoy(240, 34, 34),
      money: '<ellipse cx="160" cy="64" rx="70" ry="36" fill="#7a3a4a" stroke="#1c150c" stroke-width="3"/>' + '<rect x="118" y="40" width="84" height="16" rx="6" fill="#c9a227" stroke="#1c150c"/>' + mark(160, 72),
      time: '<circle cx="160" cy="58" r="40" fill="#f7f1dc" stroke="#1c150c" stroke-width="4"/>' + '<path d="M160 58V30M160 58l22 10" stroke="#1c150c" stroke-width="4" stroke-linecap="round"/>',
      measure: '<path d="M24 70h272" stroke="#c9a227" stroke-width="8"/>' + '<path d="M24 58v24M96 62v16M168 58v24M240 62v16M296 58v24" stroke="#1c150c" stroke-width="3"/>',
      shape: '<polygon points="70,90 120,28 170,90" fill="#2f6b45" stroke="#1c150c" stroke-width="3"/>' + '<rect x="200" y="40" width="70" height="50" fill="#1a4a6b" stroke="#1c150c" stroke-width="3"/>',
      story: '<path d="M70 28h80v64H70z" fill="#f4ead4" stroke="#1c150c" stroke-width="3"/>' + '<path d="M150 28h80v64h-80z" fill="#ecd6b0" stroke="#1c150c" stroke-width="3"/>' + '<path d="M86 44h48M86 58h48M166 44h48M166 58h40" stroke="#5c3317" stroke-width="3"/>',
      rows: dots(50, 36, 4, 3, 56, 24),
      times: '<rect x="70" y="22" width="180" height="78" fill="#0a3d48" stroke="#f4ead4" stroke-width="3"/>' + dots(86, 32, 3, 3, 52, 22),
      share: hull(40) + hull(180),
      frac: '<rect x="40" y="40" width="240" height="40" fill="#ecd6b0" stroke="#1c150c" stroke-width="3"/>' + '<rect x="40" y="40" width="120" height="40" fill="#c9a227" stroke="#1c150c" stroke-width="3"/>',
      dec: '<text x="70" y="78" font-size="48" font-family="Trebuchet MS,sans-serif" fill="#f7f1dc" stroke="#1c150c" stroke-width="2">0</text>' + '<circle cx="160" cy="70" r="8" fill="#c9a227" stroke="#1c150c"/>' + '<text x="190" y="78" font-size="48" font-family="Trebuchet MS,sans-serif" fill="#e8c56a" stroke="#1c150c" stroke-width="2">3</text>',
      long: '<path d="M90 24h160M90 24v70" fill="none" stroke="#f4ead4" stroke-width="6"/>' + '<text x="110" y="72" font-size="28" font-family="Trebuchet MS,sans-serif" fill="#f7f1dc">145</text>',
      mix: '<rect x="48" y="22" width="100" height="70" fill="#f7f1dc" stroke="#1c150c" stroke-width="3"/>' + '<rect x="172" y="22" width="100" height="70" fill="#e8c56a" stroke="#1c150c" stroke-width="3"/>',
      laws: '<rect x="36" y="30" width="100" height="60" fill="#2f6b45" stroke="#1c150c"/>' + dots(48, 38, 3, 2, 28, 24) + '<rect x="180" y="24" width="70" height="78" fill="#1a4a6b" stroke="#1c150c"/>' + dots(192, 32, 2, 3, 28, 22),
      bond: '<rect x="50" y="28" width="220" height="64" rx="6" fill="#f7f1dc" stroke="#5c3317" stroke-width="4"/>' + dots(66, 38, 5, 2, 40, 28),
      sense: mark(70, 62) + mark(108, 50) + mark(146, 66) + mark(250, 58),
      next: mark(90, 56) + '<path d="M160 40v36M142 58h36" stroke="#f4ead4" stroke-width="8"/>' + mark(230, 56),
      peek: '<rect x="90" y="40" width="140" height="52" fill="#5c3317" stroke="#1c150c" stroke-width="3"/>' + '<path d="M90 40h140l-16-16H106z" fill="#c9a227" stroke="#1c150c"/>',
      rock: '<path d="M40 80h240l-30 16H70z" fill="#5c3317" stroke="#1c150c"/>' + '<path d="M160 20l50 48h-50z" fill="#f4ead4" stroke="#1c150c"/>',
    };
    return scenes[id] || scenes.count;
    function mark(x, y) {
      return '<circle cx="' + x + '" cy="' + y + '" r="16" fill="#e8c56a" stroke="#1c150c" stroke-width="3"/>';
    }
    function dots(x, y, cols, rows, dx, dy) {
      let s = "";
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) s += mark(x + c * dx, y + r * dy);
      }
      return s;
    }
    function crate(x, y) {
      return '<rect x="' + x + '" y="' + y + '" width="64" height="52" fill="#8a5a2b" stroke="#1c150c" stroke-width="3"/>' + '<path d="M' + x + " " + (y + 26) + "h64M" + (x + 32) + " " + y + "v52\" stroke=\"#e8c56a\" stroke-width=\"3\"/>";
    }
    function buoy(x, y, r) {
      return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="#c4493c" stroke="#1c150c" stroke-width="3"/>' + '<rect x="' + (x - 3) + '" y="' + (y + r) + '" width="6" height="16" fill="#1c150c"/>';
    }
    function hull(x) {
      const bow = x + 108;
      return (
        '<path d="M' +
        (x + 8) +
        " 78C" +
        (x + 18) +
        " 70 " +
        (x + 48) +
        " 68 " +
        (x + 70) +
        " 70C" +
        (x + 90) +
        " 72 " +
        (x + 100) +
        " 74 " +
        bow +
        " 80C" +
        (x + 104) +
        " 86 " +
        (x + 88) +
        " 94 " +
        (x + 62) +
        " 96C" +
        (x + 36) +
        " 96 " +
        (x + 16) +
        " 90 " +
        (x + 8) +
        ' 84Z" fill="#5c3317" stroke="#1c150c" stroke-width="1.4"/>' +
        '<path d="M' +
        (x + 42) +
        " 72L" +
        (x + 38) +
        ' 36" stroke="#1c150c" stroke-width="1.6"/>' +
        '<path d="M' +
        (x + 70) +
        " 74L" +
        (x + 68) +
        ' 46" stroke="#1c150c" stroke-width="1.4"/>' +
        '<path d="M' +
        (x + 38) +
        " 44L" +
        (x + 18) +
        " 40 " +
        (x + 14) +
        " 72 " +
        (x + 42) +
        ' 74Z" fill="#f4ead4" stroke="#1c150c" stroke-width="1.1"/>' +
        '<path d="M' +
        (x + 68) +
        " 50L" +
        (x + 48) +
        " 48 " +
        (x + 44) +
        " 72 " +
        (x + 70) +
        ' 74Z" fill="#f7efe0" stroke="#1c150c" stroke-width="1.1"/>' +
        '<path d="M' +
        (x + 70) +
        " 48L" +
        (x + 100) +
        " 72 " +
        (x + 88) +
        ' 76Z" fill="#ecd6b0" stroke="#1c150c" stroke-width="1"/>'
      );
    }
  }

  function island(slot, cls, opts) {
    opts = opts || {};
    if (slot === "hero" || slot === "cabin" || slot === "paper") return ship(cls);
    if (slot === "chest") return chest(false, cls);
    if (slot === "chest-open") return chest(true, cls);
    if (slot && slot.indexOf("crew-") === 0) return crew(slot.slice(5), cls);
    const id = opts.id || "";
    const stowed = !!opts.stowed;
    const flag = stowed
      ? '<polygon points="236,10 236,52 292,30" fill="#c9a227" stroke="#1c150c" stroke-width="2"/>' +
        '<rect x="232" y="8" width="5" height="78" fill="#1c150c"/>' +
        '<rect x="168" y="72" width="40" height="26" rx="2" fill="#5c3317" stroke="#f4ead4" stroke-width="2"/>' +
        '<path d="M168 72h40l-6-10h-28z" fill="#e8c56a" stroke="#1c150c"/>' +
        '<circle cx="28" cy="28" r="16" fill="#f3d2a8" stroke="#1c150c" stroke-width="2"/>' +
        '<circle cx="23" cy="26" r="2" fill="#1c150c"/><circle cx="33" cy="26" r="2" fill="#1c150c"/>' +
        '<path d="M22 33c2 2 8 2 10 0" fill="none" stroke="#1c150c" stroke-width="2"/>'
      : "";
    return (
      '<div class="voyage-isle ' +
      esc(cls || "") +
      '" data-isle="' +
      esc(id || slot || "") +
      '" aria-hidden="true"><svg viewBox="0 0 320 112" preserveAspectRatio="xMidYMid slice">' +
      '<rect width="320" height="112" fill="#1a6a78"/>' +
      '<path d="M0 78c40-18 70 10 110 0s70 12 110 0 60 8 100 0v34H0z" fill="#0a3d48"/>' +
      '<ellipse cx="160" cy="86" rx="120" ry="22" fill="#e2c48a" stroke="#c9a227" stroke-width="3"/>' +
      isleScene(id || slot || "") +
      flag +
      "</svg></div>"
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

  global.VoyageArt = { coin: coin, ship: ship, chest: chest, crew: crew, island: island, compass: compass };
})(window);
