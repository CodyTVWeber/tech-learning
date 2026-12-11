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
    return (
      '<div class="' +
      esc(cls || "voyage-hero-art") +
      '" aria-hidden="true">' +
      '<svg viewBox="0 0 720 360" preserveAspectRatio="xMidYMid slice">' +
      "<defs>" +
      '<linearGradient id="voyage-sky" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#c5e8ee"/>' +
      '<stop offset="0.58" stop-color="#7ebcc6"/>' +
      '<stop offset="1" stop-color="#3a8a96"/>' +
      "</linearGradient>" +
      '<linearGradient id="voyage-sea" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#1a6a78"/>' +
      '<stop offset="1" stop-color="#041c24"/>' +
      "</linearGradient>" +
      '<radialGradient id="voyage-sun-glow" cx="50%" cy="50%" r="50%">' +
      '<stop offset="0" stop-color="#fff8e4" stop-opacity="0.9"/>' +
      '<stop offset="0.38" stop-color="#f3d789" stop-opacity="0.42"/>' +
      '<stop offset="1" stop-color="#f3d789" stop-opacity="0"/>' +
      "</radialGradient>" +
      '<radialGradient id="voyage-sun-core" cx="38%" cy="34%" r="62%">' +
      '<stop offset="0" stop-color="#fff6d2"/>' +
      '<stop offset="0.55" stop-color="#efd07c"/>' +
      '<stop offset="1" stop-color="#c9a227"/>' +
      "</radialGradient>" +
      "</defs>" +
      '<rect width="720" height="188" fill="url(#voyage-sky)"/>' +
      '<circle cx="560" cy="86" r="92" fill="url(#voyage-sun-glow)"/>' +
      '<circle cx="560" cy="86" r="24" fill="url(#voyage-sun-core)"/>' +
      '<ellipse cx="96" cy="250" rx="42" ry="10" fill="#d7b56a" opacity=".55"/>' +
      '<path d="M68 250c8-14 22-22 36-18 6 12-8 22-22 22-8 0-14-2-14-4z" fill="#2f6b45"/>' +
      '<ellipse cx="624" cy="256" rx="48" ry="11" fill="#d7b56a" opacity=".4"/>' +
      '<rect y="188" width="720" height="172" fill="url(#voyage-sea)"/>' +
      '<path class="voyage-wake" d="M0 246c80-10 140 10 220 0s160 12 240 0 160 10 260 0v114H0z" fill="#0a3d48"/>' +
      '<g transform="translate(48 96)">' +
      '<path d="M54 118h252l-32 22H86z" fill="#5c3317" stroke="#1c150c" stroke-width="2"/>' +
      '<path d="M70 118h220l-12-16H82z" fill="#7a4520"/>' +
      '<rect x="168" y="42" width="7" height="76" fill="#1c150c"/>' +
      '<rect x="112" y="58" width="5" height="52" fill="#1c150c"/>' +
      '<path d="M175 44l58 48H175z" fill="#f4ead4" stroke="#1c150c"/>' +
      '<path d="M175 58l-38 34h38z" fill="#ecd6b0" stroke="#1c150c"/>' +
      '<path d="M117 60l28 32h-28z" fill="#f7efe0" stroke="#1c150c"/>' +
      '<rect x="156" y="96" width="28" height="16" fill="#4a2414" stroke="#1c150c"/>' +
      '<circle cx="248" cy="108" r="5" fill="#c9a227" stroke="#1c150c"/>' +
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
      return '<path d="M' + x + " 78h120l-16 16H" + (x + 16) + 'z" fill="#5c3317" stroke="#1c150c"/>' + '<path d="M' + (x + 50) + " 30l28 40h-28z\" fill=\"#f4ead4\" stroke=\"#1c150c\"/>";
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
