(function (global) {
  const LEAF = "#2f5d3a";
  const SOIL = "#6b3f24";
  const SUN = "#d4893a";
  const CLAY = "#b55238";
  const SKY = "#f3dcb0";
  const POND = "#4a7a8a";
  const WALNUT = "#3a2416";
  const LINEN = "#f7f0e4";
  const FLOWERS = {
    s: "#e8d36a",
    m: "#7a9e6e",
    a: "#e08a6a",
    t: "#d4a574",
    p: "#d48aa0",
    i: "#8fbfd4",
    n: "#c4b07a",
    d: "#a9845c",
    g: "#5e8f55",
    o: "#c46a48",
    c: "#c9a06a",
    k: "#b08968",
    e: "#d07a54",
    u: "#6a8f5a",
    r: "#c45a4a",
    h: "#8a9e6e",
    b: "#e6b33a",
    f: "#6b4a62",
    l: "#4f7a48",
    j: "#c47a3a",
    v: "#5a7a48",
    w: "#6a8aaa",
    x: "#8a7a5a",
    y: "#d4b45a",
    z: "#6a9e6a",
    qu: "#7a6aaa",
    sh: "#8a6a4a",
    ch: "#b04a32",
    th: "#cfc4a8",
    ck: "#e6b33a",
    ng: "#5c3b22",
  };

  function esc(s) {
    return String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  }

  function wrap(svg, cls, alt) {
    return (
      '<div class="garden-art ' +
      (cls || "") +
      '" role="img" aria-label="' +
      esc(alt) +
      '">' +
      svg +
      "</div>"
    );
  }

  function inkStem(d, w) {
    return (
      '<path d="' +
      d +
      '" fill="none" stroke="#243a28" stroke-width="' +
      (w || 1.35) +
      '" stroke-linecap="round" stroke-linejoin="round"/>'
    );
  }

  function veinLeaf(cx, cy, rx, ry, rot, fill) {
    return (
      '<g transform="rotate(' +
      rot +
      " " +
      cx +
      " " +
      cy +
      ')">' +
      '<ellipse cx="' +
      cx +
      '" cy="' +
      cy +
      '" rx="' +
      rx +
      '" ry="' +
      ry +
      '" fill="' +
      (fill || "#3d7348") +
      '" stroke="#243a28" stroke-width="0.9"/>' +
      '<path d="M' +
      cx +
      " " +
      (cy - ry + 1) +
      " L" +
      cx +
      " " +
      (cy + ry - 1) +
      '" fill="none" stroke="#2a4a32" stroke-width="0.55" opacity="0.75"/>' +
      "</g>"
    );
  }

  function sunflowerHead(cx, cy, r) {
    let s = "";
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const px = cx + Math.cos(a) * r * 0.72;
      const py = cy + Math.sin(a) * r * 0.72;
      s +=
        '<ellipse cx="' +
        px.toFixed(1) +
        '" cy="' +
        py.toFixed(1) +
        '" rx="' +
        (r * 0.38).toFixed(1) +
        '" ry="' +
        (r * 0.2).toFixed(1) +
        '" transform="rotate(' +
        ((a * 180) / Math.PI).toFixed(1) +
        " " +
        px.toFixed(1) +
        " " +
        py.toFixed(1) +
        ')" fill="#e6b33a" stroke="#3a2416" stroke-width="0.7"/>';
    }
    s +=
      '<circle cx="' +
      cx +
      '" cy="' +
      cy +
      '" r="' +
      (r * 0.42).toFixed(1) +
      '" fill="#6b3f24" stroke="#3a2416" stroke-width="0.8"/>' +
      '<circle cx="' +
      cx +
      '" cy="' +
      cy +
      '" r="' +
      (r * 0.2).toFixed(1) +
      '" fill="#4a2c18"/>';
    return s;
  }

  function plateFrame(w, h, pad) {
    const o = pad || 7;
    const i = o + 5;
    return (
      '<rect id="gh-plate" x="' +
      o +
      '" y="' +
      o +
      '" width="' +
      (w - o * 2) +
      '" height="' +
      (h - o * 2) +
      '" fill="none" stroke="#3a2416" stroke-width="3.4"/>' +
      '<rect x="' +
      i +
      '" y="' +
      i +
      '" width="' +
      (w - i * 2) +
      '" height="' +
      (h - i * 2) +
      '" fill="none" stroke="#c4a06a" stroke-width="1.15"/>' +
      veinLeaf(o + 18, o + 18, 7, 12, -42, "#3f7a45") +
      veinLeaf(w - o - 18, o + 18, 7, 12, 42, "#2f5d3a") +
      veinLeaf(o + 18, h - o - 18, 7, 12, -138, "#3f7a45") +
      veinLeaf(w - o - 18, h - o - 18, 7, 12, 138, "#2f5d3a")
    );
  }

  function soundGlyph(g) {
    const pics = {
      s:
        inkStem("M60 108 C 59 92 61 78 60 70", 2) +
        veinLeaf(48, 88, 7, 13, -48, "#3f7a45") +
        sunflowerHead(60, 48, 22),
      m:
        inkStem("M38 100 C 36 78 40 62 38 48", 1.6) +
        inkStem("M60 102 C 58 74 62 52 60 40", 1.7) +
        inkStem("M84 100 C 86 76 82 58 84 46", 1.6) +
        veinLeaf(38, 52, 11, 20, -22, "#3f7a45") +
        veinLeaf(60, 44, 12, 22, 4, "#6b8f4e") +
        veinLeaf(84, 50, 11, 20, 20, "#2c5a32"),
      a:
        inkStem("M60 100 C 61 78 59 58 60 40", 1.7) +
        veinLeaf(76, 48, 9, 14, 38, "#2c5a32") +
        '<circle cx="60" cy="68" r="22" fill="#b04a32" stroke="#3a2416" stroke-width="1.2"/>' +
        '<circle cx="52" cy="62" r="6" fill="#e08a6a" opacity="0.55"/>',
      t:
        inkStem("M86 102 C 80 86 74 70 70 52", 1.6) +
        '<path d="M32 40 h42 v12 h-14 v32 h-12 v-32 h-16 z" fill="#8aa4b0" stroke="#3a2416" stroke-width="1.15" stroke-linejoin="round"/>' +
        '<path d="M74 78 h8 v18 h-8 z M82 88 h8 v12 h-8 z M90 96 h8 v8 h-8 z" fill="#4a7a8a" stroke="#3a2416" stroke-width="0.9"/>',
      p:
        inkStem("M60 108 C 58 88 62 70 60 52", 1.8) +
        veinLeaf(78, 78, 8, 14, 50, "#3f7a45") +
        '<ellipse cx="60" cy="56" rx="16" ry="28" fill="#6b8f4e" stroke="#3a2416" stroke-width="1.15"/>' +
        '<ellipse cx="60" cy="40" rx="5" ry="6" fill="#d9c89a" stroke="#3a2416" stroke-width="0.8"/>' +
        '<ellipse cx="60" cy="56" rx="5" ry="6" fill="#d9c89a" stroke="#3a2416" stroke-width="0.8"/>' +
        '<ellipse cx="60" cy="72" rx="5" ry="6" fill="#d9c89a" stroke="#3a2416" stroke-width="0.8"/>',
      i:
        inkStem("M28 86 Q 60 28 92 82", 2.2) +
        veinLeaf(44, 58, 7, 12, -30, "#3f7a45") +
        veinLeaf(78, 54, 7, 12, 28, "#2c5a32") +
        '<circle cx="32" cy="82" r="3.2" fill="#1c1712"/>' +
        '<circle cx="90" cy="78" r="3.2" fill="#1c1712"/>',
      n:
        inkStem("M28 92 C 40 70 80 68 96 90", 1.6) +
        '<ellipse cx="62" cy="72" rx="32" ry="16" fill="#8a6239" stroke="#3a2416" stroke-width="1.15"/>' +
        '<ellipse cx="62" cy="68" rx="20" ry="8" fill="#c4b07a" stroke="#3a2416" stroke-width="0.8"/>' +
        '<circle cx="50" cy="66" r="4.2" fill="#f6f1e4" stroke="#3a2416" stroke-width="0.7"/>' +
        '<circle cx="64" cy="64" r="4.2" fill="#f6f1e4" stroke="#3a2416" stroke-width="0.7"/>' +
        '<circle cx="76" cy="68" r="4.2" fill="#f6f1e4" stroke="#3a2416" stroke-width="0.7"/>',
      d:
        inkStem("M40 108 H 108", 1.4) +
        '<rect x="68" y="22" width="7" height="64" rx="1.5" fill="#a07040" stroke="#3a2416" stroke-width="1.1"/>' +
        '<polygon points="64,86 86,86 76,106" fill="#5c3b22" stroke="#3a2416" stroke-width="1"/>' +
        '<rect x="18" y="100" width="84" height="10" fill="#5c3b22" stroke="#3a2416" stroke-width="0.9"/>',
      g:
        inkStem("M42 96 C 40 78 44 62 42 50", 1.5) +
        inkStem("M68 94 C 70 72 66 54 68 40", 1.6) +
        inkStem("M88 98 C 90 80 86 66 88 56", 1.4) +
        veinLeaf(42, 54, 12, 16, -12, "#2c5a32") +
        veinLeaf(68, 46, 13, 18, 8, "#3f7a45") +
        veinLeaf(88, 60, 10, 14, 18, "#6b8f4e"),
      o:
        inkStem("M88 96 C 96 80 92 64 84 56", 1.4) +
        veinLeaf(92, 62, 7, 12, 40, "#2c5a32") +
        '<rect x="34" y="52" width="50" height="36" rx="4" fill="#c46a48" stroke="#3a2416" stroke-width="1.2"/>' +
        '<rect x="28" y="42" width="62" height="12" rx="2" fill="#8a4030" stroke="#3a2416" stroke-width="1.1"/>' +
        '<ellipse cx="60" cy="48" rx="14" ry="5" fill="#5c3b22"/>',
      c:
        '<path d="M86 42 A26 26 0 1 0 86 82" fill="none" stroke="#c9a06a" stroke-width="8" stroke-linecap="round"/>' +
        '<path d="M86 42 A26 26 0 1 0 86 82" fill="none" stroke="#3a2416" stroke-width="1.2" opacity="0.35"/>' +
        '<rect x="48" y="94" width="24" height="8" rx="1" fill="#8a6239" stroke="#3a2416" stroke-width="0.9"/>',
      k:
        inkStem("M28 78 H 44", 2) +
        '<ellipse cx="64" cy="60" rx="26" ry="16" fill="#8a8a8a" stroke="#3a2416" stroke-width="1.15"/>' +
        '<rect x="30" y="52" width="14" height="9" rx="1" fill="#5c3b22" stroke="#3a2416" stroke-width="0.9"/>' +
        '<path d="M42 72 Q 64 98 86 72" fill="none" stroke="#4a4a4a" stroke-width="3.2" stroke-linecap="round"/>',
      e:
        inkStem("M40 88 C 36 70 42 58 48 50", 1.4) +
        '<ellipse cx="56" cy="70" rx="24" ry="14" fill="#e6d2a0" stroke="#3a2416" stroke-width="1.15"/>' +
        '<circle cx="84" cy="60" r="11" fill="#e6d2a0" stroke="#3a2416" stroke-width="1.1"/>' +
        '<polygon points="94,56 108,60 94,66" fill="#e6b33a" stroke="#3a2416" stroke-width="0.9"/>' +
        '<polygon points="76,50 82,42 86,52" fill="#b04a32" stroke="#3a2416" stroke-width="0.8"/>',
      u:
        inkStem("M44 52 v12 M54 48 v14", 1.6) +
        '<ellipse cx="60" cy="70" rx="20" ry="13" fill="#2c5a32" stroke="#3a2416" stroke-width="1.15"/>' +
        '<circle cx="78" cy="62" r="7" fill="#1c1712" stroke="#3a2416" stroke-width="0.8"/>' +
        veinLeaf(40, 56, 6, 10, -20, "#3f7a45"),
      r:
        inkStem("M26 28 v74", 2.4) +
        '<rect x="30" y="36" width="62" height="7" rx="1" fill="#8a4030" stroke="#3a2416" stroke-width="1"/>' +
        '<rect x="36" y="44" width="5" height="28" fill="#8a4030" stroke="#3a2416" stroke-width="0.8"/>' +
        '<rect x="52" y="44" width="5" height="28" fill="#8a4030" stroke="#3a2416" stroke-width="0.8"/>' +
        '<rect x="68" y="44" width="5" height="28" fill="#8a4030" stroke="#3a2416" stroke-width="0.8"/>',
      h:
        inkStem("M40 28 v76", 2.2) +
        '<rect x="44" y="36" width="40" height="7" rx="1" fill="#8a7a5a" stroke="#3a2416" stroke-width="1"/>' +
        '<polygon points="84,36 102,48 84,48" fill="#8a7a5a" stroke="#3a2416" stroke-width="0.9"/>',
      b:
        inkStem("M92 40 C 104 36 110 44 108 52", 1.2) +
        '<ellipse cx="56" cy="66" rx="20" ry="15" fill="#e6b33a" stroke="#3a2416" stroke-width="1.15"/>' +
        '<rect x="46" y="52" width="5" height="26" fill="#1c1712"/>' +
        '<rect x="60" y="52" width="5" height="26" fill="#1c1712"/>' +
        '<ellipse cx="82" cy="48" rx="13" ry="7" fill="#f6f1e4" stroke="#3a2416" stroke-width="1"/>',
      f:
        inkStem("M60 108 C 58 80 62 52 60 36", 1.8) +
        veinLeaf(46, 54, 8, 13, -40, "#3f7a45") +
        '<ellipse cx="60" cy="66" rx="15" ry="24" fill="#5c364e" stroke="#3a2416" stroke-width="1.15"/>',
      l:
        inkStem("M42 108 C 40 96 44 90 46 84", 1.7) +
        veinLeaf(64, 56, 18, 30, 8, "#3f7a45") +
        veinLeaf(48, 70, 10, 16, -24, "#2c5a32"),
      j:
        inkStem("M50 30 H 76 V 70 Q 76 96 52 96 Q 36 96 36 82", 3.2) +
        veinLeaf(88, 48, 7, 12, 30, "#3f7a45"),
      v:
        inkStem("M32 100 Q 60 22 90 72", 2) +
        veinLeaf(88, 66, 8, 13, 20, "#6b8f4e") +
        veinLeaf(52, 70, 7, 12, -36, "#2c5a32"),
      w:
        inkStem("M40 96 C 38 80 44 70 48 64", 1.4) +
        '<rect x="30" y="42" width="46" height="26" rx="3" fill="#4a7a8a" stroke="#3a2416" stroke-width="1.15"/>' +
        '<rect x="70" y="50" width="20" height="7" rx="1" fill="#8aa4b0" stroke="#3a2416" stroke-width="0.9"/>' +
        '<polygon points="34,70 76,70 68,94 42,94" fill="#2c5a32" stroke="#3a2416" stroke-width="1"/>',
      x:
        inkStem("M36 96 L 84 40 M 36 40 L 84 96", 3.2) +
        veinLeaf(60, 68, 8, 12, 0, "#6b8f4e"),
      y:
        inkStem("M60 100 C 62 84 58 70 56 58", 1.6) +
        '<ellipse cx="60" cy="70" rx="20" ry="15" fill="#c47a3a" stroke="#3a2416" stroke-width="1.15"/>' +
        '<ellipse cx="78" cy="62" rx="9" ry="7" fill="#a06028" stroke="#3a2416" stroke-width="0.9"/>',
      z:
        inkStem("M60 108 C 58 84 62 58 60 40", 1.8) +
        veinLeaf(60, 62, 14, 28, 4, "#3f7a45") +
        '<rect x="50" y="36" width="20" height="8" rx="1" fill="#6b8f4e" stroke="#3a2416" stroke-width="0.9"/>',
      qu:
        inkStem("M60 100 C 59 82 61 70 60 48", 1.6) +
        veinLeaf(78, 46, 8, 12, 32, "#2c5a32") +
        sunflowerHead(60, 60, 20),
      sh:
        inkStem("M96 96 C 104 80 100 64 92 56", 1.4) +
        '<rect x="34" y="60" width="52" height="30" rx="2" fill="#78502a" stroke="#3a2416" stroke-width="1.15"/>' +
        '<polygon points="28,60 60,34 92,60" fill="#b04a32" stroke="#3a2416" stroke-width="1.1" stroke-linejoin="round"/>',
      ch:
        inkStem("M28 92 H 96", 1.4) +
        '<rect x="24" y="72" width="72" height="13" rx="1" fill="#6b8f4e" stroke="#3a2416" stroke-width="1.1"/>' +
        '<rect x="36" y="56" width="18" height="16" rx="1" fill="#3f7a45" stroke="#3a2416" stroke-width="0.9"/>' +
        '<rect x="60" y="50" width="16" height="22" rx="1" fill="#2c5a32" stroke="#3a2416" stroke-width="0.9"/>',
      th:
        inkStem("M60 96 C 58 84 62 76 60 68", 1.5) +
        '<ellipse cx="48" cy="62" rx="15" ry="10" fill="#cfc4a8" stroke="#3a2416" stroke-width="1.1"/>' +
        '<ellipse cx="74" cy="62" rx="15" ry="10" fill="#cfc4a8" stroke="#3a2416" stroke-width="1.1"/>' +
        '<ellipse cx="60" cy="68" rx="5" ry="11" fill="#5c3b22" stroke="#3a2416" stroke-width="0.9"/>',
      ck:
        inkStem("M40 88 C 36 72 42 62 48 54", 1.4) +
        '<ellipse cx="56" cy="72" rx="22" ry="13" fill="#e6b33a" stroke="#3a2416" stroke-width="1.15"/>' +
        '<circle cx="82" cy="62" r="9" fill="#e6b33a" stroke="#3a2416" stroke-width="1.1"/>' +
        '<polygon points="90,60 104,64 90,68" fill="#e08a6a" stroke="#3a2416" stroke-width="0.8"/>',
      ng:
        inkStem("M60 40 v18", 2) +
        '<circle cx="60" cy="66" r="24" fill="#c4b07a" stroke="#3a2416" stroke-width="1.2"/>' +
        '<circle cx="60" cy="66" r="8" fill="#5c3b22" stroke="#3a2416" stroke-width="0.9"/>' +
        '<rect x="56" y="22" width="8" height="16" rx="1" fill="#8a6239" stroke="#3a2416" stroke-width="0.9"/>',
    };
    return pics[g] || pics.s;
  }

  function flower(g, cls, alt) {
    const svg =
      '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<rect width="120" height="120" fill="#f4edd8"/>' +
      '<rect x="5" y="5" width="110" height="110" fill="none" stroke="#3a2416" stroke-width="1.8"/>' +
      '<rect x="9" y="9" width="102" height="102" fill="none" stroke="#c4a06a" stroke-width="0.85"/>' +
      soundGlyph(g) +
      "</svg>";
    const name = (cls ? cls + " " : "") + "garden-sound";
    return wrap(svg, name, alt || "A picture of a garden sound");
  }

  function bee(cls, alt) {
    const svg =
      '<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<ellipse cx="78" cy="38" rx="22" ry="14" fill="#f3eee0" stroke="' +
      WALNUT +
      '" stroke-width="2"/>' +
      '<ellipse cx="52" cy="62" rx="34" ry="22" fill="' +
      SUN +
      '"/>' +
      '<rect x="44" y="44" width="8" height="36" fill="' +
      WALNUT +
      '"/>' +
      '<rect x="58" y="44" width="8" height="36" fill="' +
      WALNUT +
      '"/>' +
      '<circle cx="78" cy="58" r="4" fill="' +
      WALNUT +
      '"/>' +
      "</svg>";
    return wrap(svg, cls || "garden-bee", alt || "A honeybee");
  }

  function lamp(cls, alt) {
    const svg =
      '<svg viewBox="0 0 56 56" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      '<defs><radialGradient id="garden-lamp-glow" cx="50%" cy="42%" r="55%">' +
      '<stop offset="0" stop-color="#f6e2b0"/><stop offset="1" stop-color="' +
      LINEN +
      '"/></radialGradient></defs>' +
      '<rect width="56" height="56" rx="8" fill="url(#garden-lamp-glow)" stroke="' +
      WALNUT +
      '" stroke-width="1.4"/>' +
      '<ellipse cx="28" cy="48" rx="10" ry="3" fill="' +
      WALNUT +
      '" opacity="0.18"/>' +
      '<rect x="26" y="30" width="4" height="14" rx="1" fill="' +
      WALNUT +
      '"/>' +
      '<path d="M17 31h22l-3.5-15H20.5z" fill="' +
      SUN +
      '" stroke="' +
      WALNUT +
      '" stroke-width="1.2"/>' +
      '<path d="M21 18h14" stroke="#f6e7c4" stroke-width="1.5" opacity="0.7"/>' +
      '<circle cx="28" cy="16" r="2.4" fill="#f7efe0"/>' +
      "</svg>";
    return wrap(svg, cls || "garden-lamp", alt || "A desk lamp");
  }

  function hero(cls, alt) {
    const svg =
      '<svg viewBox="0 0 720 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' +
      "<defs>" +
      '<linearGradient id="gh-paper" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#f7ecd0"/><stop offset="0.45" stop-color="#ead9b0"/><stop offset="1" stop-color="#dcc49a"/>' +
      "</linearGradient>" +
      '<linearGradient id="gh-desk" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#8a542e"/><stop offset="1" stop-color="#3a2416"/>' +
      "</linearGradient>" +
      '<radialGradient id="gh-sun" cx="76%" cy="20%" r="32%">' +
      '<stop offset="0" stop-color="#fbf3dc"/><stop offset="0.3" stop-color="#e6b33a" stop-opacity="0.78"/><stop offset="1" stop-color="#e6b33a" stop-opacity="0"/>' +
      "</radialGradient>" +
      '<pattern id="gh-grain" width="8" height="8" patternUnits="userSpaceOnUse">' +
      '<circle cx="1.4" cy="2.2" r="0.45" fill="#3a2416" opacity="0.08"/>' +
      '<circle cx="5.6" cy="6.1" r="0.35" fill="#3a2416" opacity="0.055"/>' +
      "</pattern>" +
      "</defs>" +
      '<rect width="720" height="200" fill="url(#gh-paper)"/>' +
      '<rect width="720" height="200" fill="url(#gh-sun)"/>' +
      '<rect width="720" height="200" fill="url(#gh-grain)"/>' +
      '<circle cx="548" cy="42" r="22" fill="#f7efe0" stroke="#c4a06a" stroke-width="1.1"/>' +
      '<path d="M548 18 v8 M548 58 v8 M524 42 h8 M564 42 h8 M532 26 l5 5 M559 53 l5 5 M559 26 l-5 5 M532 53 l-5 5" fill="none" stroke="#d4893a" stroke-width="1.05" stroke-linecap="round" opacity="0.7"/>' +
      veinLeaf(88, 96, 11, 20, -22, "#4f7a48") +
      veinLeaf(110, 90, 12, 22, 8, "#2f5d3a") +
      veinLeaf(132, 98, 10, 18, 18, "#3d7348") +
      veinLeaf(154, 92, 11, 20, -10, "#2c5a32") +
      veinLeaf(176, 100, 9, 16, 24, "#4f7a48") +
      veinLeaf(198, 94, 11, 19, -16, "#2f5d3a") +
      veinLeaf(248, 98, 10, 18, 12, "#3f7a45") +
      veinLeaf(270, 90, 12, 22, -8, "#2c5a32") +
      veinLeaf(292, 96, 10, 18, 20, "#4f7a48") +
      '<path d="M36 136 C 110 126, 184 142, 258 132 L 258 160 L 34 160 Z" fill="#6b3f24" stroke="#3a2416" stroke-width="1.05"/>' +
      '<path d="M50 144 H 244 M 58 150 H 236" fill="none" stroke="#5a331c" stroke-width="0.8" opacity="0.45"/>' +
      '<path d="M430 134 C 500 124, 568 140, 636 130 L 636 160 L 428 160 Z" fill="#6b3f24" stroke="#3a2416" stroke-width="1.05"/>' +
      '<path d="M444 142 H 622 M 452 148 H 614" fill="none" stroke="#5a331c" stroke-width="0.8" opacity="0.45"/>' +
      inkStem("M72 158 C 70 122 74 88 70 54", 1.55) +
      sunflowerHead(70, 48, 17) +
      veinLeaf(56, 98, 8, 14, -52, "#3f7a45") +
      veinLeaf(86, 110, 7, 13, 48, "#2f5d3a") +
      inkStem("M118 158 C 116 128 120 102 118 78", 1.35) +
      veinLeaf(118, 76, 9, 16, 6, "#3d7348") +
      veinLeaf(104, 92, 7, 12, -40, "#2c5a32") +
      inkStem("M168 158 C 166 124 172 96 164 70", 1.4) +
      '<ellipse cx="164" cy="66" rx="8" ry="12" fill="#5c364e" stroke="#3a2416" stroke-width="0.95"/>' +
      veinLeaf(178, 90, 7, 12, 38, "#2f5d3a") +
      inkStem("M214 158 C 216 130 212 108 220 86", 1.3) +
      '<ellipse cx="224" cy="118" rx="9" ry="7" fill="#c46a2a" stroke="#3a2416" stroke-width="0.95"/>' +
      veinLeaf(208, 100, 7, 12, -28, "#3f7a45") +
      '<path d="M318 78 v70 M356 78 v70 M394 78 v70" fill="none" stroke="#8a6239" stroke-width="3.4" stroke-linecap="round"/>' +
      '<path d="M312 96 H400 M312 114 H400" fill="none" stroke="#6b8f4e" stroke-width="2.2"/>' +
      inkStem("M322 96 C 338 62 356 58 370 90", 1.45) +
      inkStem("M340 114 C 360 86 382 92 396 118", 1.25) +
      '<ellipse cx="352" cy="78" rx="6" ry="8" fill="#78405e" stroke="#3a2416" stroke-width="0.85"/>' +
      '<ellipse cx="376" cy="96" rx="5" ry="7" fill="#5c364e" stroke="#3a2416" stroke-width="0.85"/>' +
      veinLeaf(334, 108, 6, 11, -30, "#3f7a45") +
      veinLeaf(388, 104, 6, 11, 32, "#2c5a32") +
      inkStem("M484 158 C 482 122 488 90 484 58", 1.5) +
      sunflowerHead(484, 54, 15) +
      veinLeaf(468, 96, 8, 14, -50, "#2f5d3a") +
      veinLeaf(500, 108, 7, 13, 44, "#3f7a45") +
      inkStem("M538 158 C 540 132 534 110 542 88", 1.3) +
      '<ellipse cx="546" cy="118" rx="10" ry="7" fill="#c46a2a" stroke="#3a2416" stroke-width="0.95"/>' +
      veinLeaf(528, 102, 7, 12, -24, "#3d7348") +
      '<ellipse cx="196" cy="52" rx="11" ry="6" fill="#f3eee0" stroke="#3a2416" stroke-width="0.95"/>' +
      '<ellipse cx="176" cy="62" rx="15" ry="8" fill="#d4893a" stroke="#3a2416" stroke-width="0.95"/>' +
      '<rect x="171" y="56" width="3" height="12" fill="#3a2416"/>' +
      '<path d="M0 162 H720 V200 H0 Z" fill="url(#gh-desk)"/>' +
      '<path d="M0 162 H720" stroke="#d8c4a0" stroke-width="1.8" opacity="0.4"/>' +
      '<path d="M392 152 l122 4 4 24 -126 2z" fill="#f6eedc" stroke="#3a2416" stroke-width="1.15"/>' +
      '<path d="M454 152 v28" stroke="#3a2416" stroke-width="1"/>' +
      '<path d="M400 158 h44 M400 166 h38 M462 158 h42 M462 166 h34" fill="none" stroke="#cbb392" stroke-width="1.05"/>' +
      '<path d="M528 146 v30" fill="none" stroke="#3a2416" stroke-width="3.6" stroke-linecap="round"/>' +
      '<path d="M510 146 h40 l-5 -16 h-30z" fill="#d4893a" stroke="#3a2416" stroke-width="1.1"/>' +
      '<path d="M622 150 c12 0 22 8 22 18 h-36 c0-10 8-18 14-18z" fill="#b55238" stroke="#8a4030" stroke-width="1.1"/>' +
      inkStem("M628 150 C 626 138 632 128 624 118", 1.2) +
      veinLeaf(624, 122, 6, 10, -36, "#2c5a32") +
      plateFrame(720, 200, 6) +
      "</svg>";
    return wrap(svg, cls || "garden-hero", alt || "A kitchen garden in morning light, seen from a reading desk");
  }

  function bedSoil() {
    return (
      '<path d="M8 78 C 48 62, 96 70, 132 64 C 176 56, 214 68, 232 78 L 232 88 L 8 88 Z" fill="' +
      SOIL +
      '"/>' +
      '<path d="M16 78 C 60 68, 110 74, 160 66 C 196 62, 220 72, 228 78" fill="none" stroke="#5a331c" stroke-width="1.1" opacity="0.4"/>'
    );
  }

  function bedFrame(id, inner) {
    return (
      '<svg viewBox="0 0 240 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' +
      "<defs>" +
      '<linearGradient id="gb-' +
      id +
      '-wash" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#f3e7c2"/><stop offset="1" stop-color="#e7f0df"/>' +
      "</linearGradient></defs>" +
      '<rect width="240" height="90" fill="url(#gb-' +
      id +
      '-wash)"/>' +
      '<circle cx="208" cy="18" r="10" fill="#e6b33a" opacity="0.55"/>' +
      bedSoil() +
      inner +
      "</svg>"
    );
  }

  function bedScene(kind) {
    const scenes = {
      sounds:
        '<path d="M52 70 C 62 40, 86 38, 94 70" fill="#2c5a32"/>' +
        '<circle cx="74" cy="36" r="11" fill="' +
        SUN +
        '"/><circle cx="74" cy="36" r="4" fill="#5c3b22"/>' +
        '<ellipse cx="132" cy="42" rx="12" ry="7" fill="#f3eee0" stroke="' +
        WALNUT +
        '"/><ellipse cx="118" cy="54" rx="16" ry="9" fill="' +
        SUN +
        '"/>' +
        '<ellipse cx="176" cy="66" rx="10" ry="14" fill="#6b8f4e"/>',
      cvc:
        '<path d="M54 72 C 58 48, 70 48, 74 72" fill="#3f7a45"/>' +
        '<path d="M108 74 C 114 42, 130 42, 136 74" fill="#2c5a32"/>' +
        '<path d="M164 72 C 170 50, 182 50, 188 72" fill="#6b8f4e"/>' +
        '<circle cx="64" cy="46" r="4" fill="' +
        CLAY +
        '"/><circle cx="122" cy="40" r="4" fill="' +
        SUN +
        '"/><circle cx="176" cy="48" r="4" fill="#78405e"/>',
      helpers:
        '<rect x="58" y="36" width="8" height="40" fill="#8a6239"/>' +
        '<rect x="48" y="28" width="28" height="16" rx="2" fill="#e7d7a8" stroke="' +
        WALNUT +
        '"/>' +
        '<rect x="118" y="40" width="8" height="36" fill="#8a6239"/>' +
        '<rect x="108" y="30" width="28" height="16" rx="2" fill="#f6eedc" stroke="' +
        WALNUT +
        '"/>' +
        '<rect x="176" y="44" width="8" height="32" fill="#8a6239"/>',
      blends:
        '<path d="M70 74 C 86 36, 118 34, 132 74" fill="#2c5a32"/>' +
        '<path d="M118 74 C 136 40, 168 38, 184 74" fill="#3f7a45" opacity="0.92"/>' +
        '<circle cx="104" cy="42" r="6" fill="' +
        CLAY +
        '"/><circle cx="150" cy="40" r="6" fill="' +
        SUN +
        '"/>',
      digraphs:
        '<path d="M86 30 v48" stroke="#8a6239" stroke-width="5"/>' +
        '<path d="M154 30 v48" stroke="#8a6239" stroke-width="5"/>' +
        '<path d="M86 42 H154" stroke="#6b8f4e" stroke-width="3"/>' +
        '<path d="M86 58 H154" stroke="#6b8f4e" stroke-width="3"/>' +
        '<circle cx="112" cy="36" r="6" fill="#78405e"/><circle cx="132" cy="50" r="6" fill="#5c364e"/>',
      "silent-e":
        '<rect x="116" y="48" width="6" height="28" fill="#2c5a32"/>' +
        '<circle cx="119" cy="42" r="12" fill="' +
        CLAY +
        '"/><circle cx="119" cy="42" r="6" fill="#e08a6a"/>' +
        '<path d="M90 70 Q 119 22 150 70" fill="none" stroke="#2c5a32" stroke-width="3"/>',
      teams:
        '<ellipse cx="86" cy="52" rx="8" ry="20" fill="#e6b33a"/>' +
        '<ellipse cx="118" cy="48" rx="8" ry="22" fill="#d4a017"/>' +
        '<ellipse cx="150" cy="54" rx="8" ry="18" fill="#e6b33a"/>' +
        '<path d="M70 70 H166" stroke="#2c5a32" stroke-width="3"/>',
      books:
        '<path d="M78 38 l40 -8 40 8 v34 l-40 8 -40 -8z" fill="#f6eedc" stroke="' +
        WALNUT +
        '"/>' +
        '<path d="M118 30 v42" stroke="' +
        WALNUT +
        '" stroke-width="1.6"/>' +
        '<path d="M90 44 h20 M90 52 h18" stroke="#cbb392" stroke-width="1.2"/>',
      vocab:
        '<circle cx="86" cy="40" r="10" fill="' +
        SUN +
        '"/><circle cx="124" cy="34" r="12" fill="' +
        CLAY +
        '"/><circle cx="162" cy="42" r="9" fill="#78405e"/>' +
        '<rect x="84" y="48" width="4" height="24" fill="#2c5a32"/>' +
        '<rect x="122" y="44" width="4" height="28" fill="#2c5a32"/>' +
        '<rect x="160" y="50" width="4" height="22" fill="#2c5a32"/>',
      "r-controlled":
        '<rect x="94" y="50" width="6" height="26" fill="#2c5a32"/>' +
        '<circle cx="97" cy="44" r="11" fill="#b04a32"/><circle cx="97" cy="44" r="5" fill="#e08a6a"/>' +
        '<rect x="136" y="54" width="6" height="22" fill="#2c5a32"/>' +
        '<circle cx="139" cy="48" r="9" fill="#b04a32"/>',
      multisyllable:
        '<rect x="116" y="40" width="6" height="38" fill="#2c5a32"/>' +
        '<circle cx="119" cy="28" r="16" fill="' +
        SUN +
        '"/><circle cx="119" cy="28" r="6" fill="#5c3b22"/>' +
        '<path d="M92 52 Q 119 40 146 56" fill="none" stroke="#3f7a45" stroke-width="4"/>',
      timer:
        '<ellipse cx="120" cy="48" rx="28" ry="10" fill="#c4b07a"/>' +
        '<circle cx="120" cy="40" r="18" fill="#e7d7a8" stroke="' +
        WALNUT +
        '"/>' +
        '<path d="M120 40 L120 28 M120 40 L132 46" stroke="' +
        WALNUT +
        '" stroke-width="2" stroke-linecap="round"/>',
      comprehend:
        '<path d="M70 70 H176" stroke="#8a6239" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M84 70 v-16 h20 v16 M140 70 v-16 h20 v16" fill="#a07040"/>' +
        '<ellipse cx="120" cy="48" rx="22" ry="8" fill="#6b8f4e"/>',
    };
    return scenes[kind] || scenes.sounds;
  }

  function bed(cls, alt, slot) {
    const kind = String(slot || "").replace(/^bed-/, "") || "sounds";
    const id = kind.replace(/[^a-z0-9-]/g, "");
    const svg = bedFrame(id, bedScene(kind));
    return wrap(svg, cls || "garden-bed-art", alt || "A soil bed");
  }

  function motif(slot) {
    const s = String(slot || "").toLowerCase();
    if (s.indexOf("fig") !== -1 || s.indexOf("vine") !== -1)
      return '<ellipse cx="100" cy="70" rx="18" ry="26" fill="#5c364e"/><rect x="96" y="28" width="8" height="36" fill="' + LEAF + '"/>';
    if (s.indexOf("pot") !== -1 || s.indexOf("cake") !== -1)
      return '<rect x="78" y="62" width="44" height="28" fill="' + CLAY + '"/><rect x="70" y="56" width="60" height="10" fill="#8a4030"/>';
    if (s.indexOf("bug") !== -1)
      return '<ellipse cx="100" cy="78" rx="16" ry="10" fill="' + LEAF + '"/><circle cx="118" cy="76" r="6" fill="#1c1712"/>';
    if (s.indexOf("plum") !== -1)
      return '<circle cx="108" cy="68" r="18" fill="#78405e"/>';
    if (s.indexOf("frog") !== -1 || s.indexOf("pond") !== -1)
      return '<ellipse cx="100" cy="88" rx="54" ry="16" fill="' + POND + '"/><ellipse cx="84" cy="74" rx="16" ry="10" fill="' + LEAF + '"/>';
    if (s.indexOf("shed") !== -1)
      return '<rect x="70" y="50" width="60" height="40" fill="#78502a"/><polygon points="64,50 100,28 136,50" fill="' + CLAY + '"/>';
    if (s.indexOf("duck") !== -1)
      return '<ellipse cx="96" cy="78" rx="20" ry="12" fill="' + SUN + '"/><circle cx="118" cy="72" r="8" fill="' + SUN + '"/>';
    if (s.indexOf("moth") !== -1)
      return '<ellipse cx="86" cy="70" rx="16" ry="10" fill="#cfc4a8"/><ellipse cx="114" cy="70" rx="16" ry="10" fill="#cfc4a8"/><ellipse cx="100" cy="72" rx="6" ry="10" fill="#1c1712"/>';
    if (s.indexOf("rose") !== -1)
      return '<rect x="96" y="70" width="8" height="28" fill="' + LEAF + '"/><circle cx="100" cy="64" r="14" fill="' + CLAY + '"/>';
    if (s.indexOf("mule") !== -1)
      return '<ellipse cx="96" cy="78" rx="24" ry="12" fill="#826448"/><rect x="118" y="58" width="10" height="24" fill="#826448"/>';
    if (s.indexOf("rain") !== -1)
      return '<rect x="70" y="30" width="4" height="28" fill="' + POND + '"/><rect x="90" y="24" width="4" height="34" fill="' + POND + '"/><rect x="110" y="28" width="4" height="30" fill="' + POND + '"/><rect x="130" y="22" width="4" height="36" fill="' + POND + '"/>';
    if (s.indexOf("bee") !== -1)
      return '<ellipse cx="100" cy="70" rx="18" ry="12" fill="' + SUN + '"/><rect x="96" y="60" width="6" height="20" fill="#1c1712"/>';
    if (s.indexOf("boat") !== -1 || s.indexOf("toad") !== -1)
      return '<polygon points="60,86 140,86 120,102 80,102" fill="' + SOIL + '"/><ellipse cx="70" cy="96" rx="40" ry="8" fill="' + POND + '"/>';
    if (s.indexOf("moon") !== -1 || s.indexOf("pool") !== -1)
      return '<circle cx="150" cy="32" r="16" fill="#ece6c8"/><ellipse cx="100" cy="92" rx="48" ry="12" fill="' + POND + '"/>';
    if (s.indexOf("cart") !== -1 || s.indexOf("barn") !== -1)
      return '<rect x="70" y="54" width="60" height="32" fill="#8a6239"/><circle cx="82" cy="90" r="8" fill="#1c1712"/><circle cx="118" cy="90" r="8" fill="#1c1712"/>';
    if (s.indexOf("corn") !== -1)
      return '<ellipse cx="100" cy="72" rx="10" ry="24" fill="' + SUN + '"/><polygon points="80,80 96,40 96,80" fill="' + LEAF + '"/>';
    if (s.indexOf("fern") !== -1)
      return '<polygon points="100,100 70,40 90,100" fill="' + LEAF + '"/><polygon points="100,100 130,36 110,100" fill="' + LEAF + '"/>';
    if (s.indexOf("bird") !== -1 || s.indexOf("herd") !== -1)
      return '<ellipse cx="80" cy="80" rx="18" ry="10" fill="#967850"/><ellipse cx="120" cy="84" rx="16" ry="9" fill="#826448"/>';
    if (s.indexOf("picnic") !== -1 || s.indexOf("basket") !== -1)
      return '<ellipse cx="100" cy="92" rx="40" ry="10" fill="' + CLAY + '"/><rect x="78" y="64" width="44" height="22" fill="#a07040"/>';
    if (s.indexOf("rabbit") !== -1 || s.indexOf("carrot") !== -1)
      return '<ellipse cx="96" cy="80" rx="14" ry="10" fill="#e6e0d4"/><ellipse cx="90" cy="58" rx="4" ry="14" fill="#e6e0d4"/><ellipse cx="130" cy="84" rx="5" ry="14" fill="#c46a2a"/>';
    if (s.indexOf("sunflower") !== -1)
      return '<circle cx="100" cy="54" r="22" fill="' + SUN + '"/><circle cx="100" cy="54" r="8" fill="' + SOIL + '"/><rect x="96" y="54" width="8" height="40" fill="' + LEAF + '"/>';
    if (s.indexOf("pumpkin") !== -1)
      return '<ellipse cx="100" cy="78" rx="24" ry="16" fill="#c46a2a"/><rect x="96" y="56" width="8" height="12" fill="' + LEAF + '"/>';
    if (s.indexOf("sam") !== -1 || s.indexOf("mat") !== -1)
      return '<rect x="60" y="86" width="80" height="10" fill="#8a6239"/><ellipse cx="100" cy="74" rx="16" ry="12" fill="#c49678"/>';
    if (s.indexOf("chop") !== -1)
      return '<rect x="60" y="70" width="80" height="16" fill="#c4b07a"/><rect x="70" y="62" width="18" height="10" fill="' + LEAF + '"/>';
    if (s.indexOf("gate") !== -1 || s.indexOf("trellis") !== -1)
      return '<rect x="70" y="40" width="8" height="60" fill="#8a6239"/><rect x="122" y="40" width="8" height="60" fill="#8a6239"/><rect x="70" y="52" width="60" height="6" fill="#8a6239"/>';
    if (s.indexOf("harvest") !== -1 || s.indexOf("rows") !== -1)
      return '<rect x="40" y="80" width="120" height="8" fill="' + SOIL + '"/><circle cx="70" cy="74" r="8" fill="' + LEAF + '"/><circle cx="110" cy="72" r="9" fill="' + CLAY + '"/><circle cx="148" cy="74" r="8" fill="' + SUN + '"/>';
    if (s.indexOf("wren") !== -1 || s.indexOf("gourd") !== -1)
      return '<ellipse cx="108" cy="70" rx="14" ry="20" fill="#c9a06a"/><ellipse cx="70" cy="64" rx="12" ry="8" fill="#5c364e"/>';
    if (s.indexOf("tomato") !== -1)
      return '<circle cx="100" cy="76" r="16" fill="' + CLAY + '"/><rect x="96" y="54" width="8" height="10" fill="' + LEAF + '"/>';
    if (s.indexOf("worm") !== -1 || s.indexOf("compost") !== -1)
      return '<rect x="50" y="70" width="100" height="24" fill="' + SOIL + '"/><path d="M70 78 q20 -16 40 0 q16 10 30 -4" fill="none" stroke="#c48a6a" stroke-width="4"/>';
    return '<circle cx="100" cy="70" r="16" fill="' + LEAF + '"/><rect x="96" y="70" width="8" height="26" fill="' + LEAF + '"/>';
  }

  function bookIdOf(slot) {
    return String(slot || "")
      .replace(/-cover$/, "")
      .replace(/-p\d+$/, "");
  }

  function pageOf(slot) {
    const m = String(slot || "").match(/-p(\d+)$/);
    return m ? Number(m[1]) : 0;
  }

  function frame(sky, ground, inner) {
    return (
      '<svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' +
      '<rect width="200" height="120" fill="' +
      sky +
      '"/>' +
      '<rect y="86" width="200" height="34" fill="' +
      ground +
      '"/>' +
      inner +
      '<rect x="3.5" y="3.5" width="193" height="113" fill="none" stroke="#3a2416" stroke-width="1.7"/>' +
      '<rect x="7" y="7" width="186" height="106" fill="none" stroke="#c4a06a" stroke-width="0.7"/>' +
      "</svg>"
    );
  }

  const COVERS = {
    "sam-sat": '<rect x="40" y="90" width="120" height="12" fill="#8a6239"/><ellipse cx="100" cy="72" rx="18" ry="14" fill="#c49678"/><rect x="86" y="58" width="28" height="16" fill="#2c5a32"/>',
    "the-fig": '<ellipse cx="100" cy="70" rx="22" ry="30" fill="#5c364e"/><rect x="96" y="36" width="8" height="16" fill="#2c5a32"/>',
    "a-hot-pot": '<rect x="70" y="62" width="60" height="32" fill="#b04a32"/><rect x="62" y="54" width="76" height="12" fill="#8a4030"/><path d="M88 48 q12 -16 0 -8 M112 46 q10 -14 0 -6" fill="none" stroke="#f6f1e4" stroke-width="3"/>',
    "the-red-bug": '<ellipse cx="100" cy="78" rx="28" ry="14" fill="#b04a32"/><circle cx="124" cy="70" r="8" fill="#1c1712"/><rect x="70" y="70" width="6" height="14" fill="#1c1712"/>',
    "stan-stands": '<rect x="92" y="48" width="16" height="36" fill="#2c5a32"/><circle cx="100" cy="40" r="10" fill="#c49678"/><rect x="70" y="84" width="60" height="6" fill="#8a6239"/>',
    "the-plum-plot": '<circle cx="100" cy="64" r="22" fill="#78405e"/><rect x="96" y="40" width="8" height="14" fill="#2c5a32"/>',
    "grant-trots": '<ellipse cx="90" cy="74" rx="28" ry="12" fill="#826448"/><circle cx="122" cy="64" r="10" fill="#826448"/><rect x="70" y="86" width="70" height="4" fill="#5c3b22"/>',
    "the-pond": '<ellipse cx="100" cy="80" rx="60" ry="18" fill="#4a7a8a"/><ellipse cx="78" cy="66" rx="14" ry="8" fill="#6b8f4e"/>',
    "the-shed": '<rect x="64" y="52" width="72" height="40" fill="#78502a"/><polygon points="56,52 100,24 144,52" fill="#b04a32"/>',
    chop: '<rect x="40" y="78" width="90" height="14" fill="#6b8f4e"/><rect x="120" y="40" width="8" height="50" fill="#cfc4a8"/>',
    "the-duck": '<ellipse cx="90" cy="78" rx="28" ry="14" fill="#e6b33a"/><circle cx="120" cy="68" r="10" fill="#e6b33a"/><polygon points="128,66 146,72 128,76" fill="#e08a6a"/>',
    "the-moth": '<ellipse cx="78" cy="70" rx="22" ry="14" fill="#cfc4a8"/><ellipse cx="122" cy="70" rx="22" ry="14" fill="#e6e0d4"/><ellipse cx="100" cy="74" rx="6" ry="12" fill="#1c1712"/>',
    "the-cake": '<rect x="60" y="60" width="80" height="28" fill="#f3eee0"/><rect x="60" y="52" width="80" height="10" fill="#e08a6a"/><rect x="96" y="36" width="8" height="16" fill="#e6b33a"/>',
    "the-vine": '<path d="M40 100 Q70 40 110 70 Q140 90 160 40" fill="none" stroke="#2c5a32" stroke-width="6"/><circle cx="150" cy="42" r="8" fill="#6b8f4e"/>',
    "the-rose": '<circle cx="100" cy="64" r="16" fill="#b04a32"/><circle cx="100" cy="64" r="7" fill="#e08a6a"/><rect x="96" y="78" width="8" height="22" fill="#2c5a32"/>',
    "the-mule": '<ellipse cx="88" cy="76" rx="30" ry="14" fill="#826448"/><rect x="112" y="48" width="12" height="30" fill="#6a5038"/><rect x="108" y="46" width="22" height="6" fill="#6a5038"/>',
    "the-rain": '<rect x="40" y="24" width="4" height="40" fill="#4a7a8a"/><rect x="70" y="18" width="4" height="48" fill="#4a7a8a"/><rect x="100" y="22" width="4" height="44" fill="#4a7a8a"/><rect x="130" y="16" width="4" height="50" fill="#4a7a8a"/><rect x="150" y="28" width="4" height="36" fill="#4a7a8a"/>',
    "the-bee": '<ellipse cx="100" cy="70" rx="26" ry="16" fill="#e6b33a"/><rect x="88" y="56" width="8" height="28" fill="#1c1712"/><rect x="104" y="56" width="8" height="28" fill="#1c1712"/><ellipse cx="128" cy="52" rx="14" ry="8" fill="#f6f1e4"/>',
    "the-boat": '<polygon points="50,78 150,78 130,98 70,98" fill="#8a6239"/><ellipse cx="100" cy="100" rx="70" ry="10" fill="#4a7a8a"/>',
    "the-moon-pool": '<circle cx="150" cy="28" r="16" fill="#ece6c8"/><ellipse cx="90" cy="90" rx="50" ry="14" fill="#4a7a8a"/>',
    "the-cart": '<rect x="60" y="58" width="80" height="28" fill="#8a6239"/><circle cx="78" cy="92" r="10" fill="#1c1712"/><circle cx="122" cy="92" r="10" fill="#1c1712"/>',
    "the-corn": '<ellipse cx="100" cy="70" rx="12" ry="28" fill="#e6b33a"/><polygon points="70,90 96,30 100,90" fill="#2c5a32"/><polygon points="130,90 104,34 100,90" fill="#3f7a45"/>',
    "the-fern": '<polygon points="100,100 60,30 88,100" fill="#2c5a32"/><polygon points="100,100 140,24 112,100" fill="#3f7a45"/><polygon points="100,100 100,20 108,100" fill="#6b8f4e"/>',
    "the-herd": '<ellipse cx="60" cy="78" rx="18" ry="10" fill="#967850"/><ellipse cx="100" cy="74" rx="20" ry="12" fill="#826448"/><ellipse cx="140" cy="80" rx="16" ry="9" fill="#c4a574"/>',
    "the-picnic": '<ellipse cx="100" cy="96" rx="50" ry="10" fill="#b04a32"/><rect x="78" y="64" width="44" height="24" fill="#a07040"/><circle cx="60" cy="70" r="8" fill="#e08a6a"/>',
    "the-rabbit": '<ellipse cx="90" cy="78" rx="18" ry="12" fill="#e6e0d4"/><ellipse cx="82" cy="52" rx="5" ry="16" fill="#e6e0d4"/><ellipse cx="98" cy="50" rx="5" ry="16" fill="#f6f1e4"/>',
    "the-sunflower": '<circle cx="100" cy="48" r="22" fill="#e6b33a"/><circle cx="100" cy="48" r="8" fill="#5c3b22"/><rect x="96" y="68" width="8" height="28" fill="#2c5a32"/>',
    "the-pumpkin": '<ellipse cx="100" cy="78" rx="30" ry="18" fill="#c46a2a"/><rect x="96" y="52" width="8" height="14" fill="#2c5a32"/>',
    "sun-on-the-rows": '<circle cx="150" cy="28" r="16" fill="#e6b33a"/><rect x="30" y="78" width="140" height="6" fill="#5c3b22"/><rect x="30" y="92" width="140" height="6" fill="#3f7a45"/>',
    "harvest-day": '<rect x="48" y="60" width="90" height="26" fill="#8a6239"/><circle cx="66" cy="92" r="8" fill="#1c1712"/><circle cx="120" cy="92" r="8" fill="#1c1712"/><circle cx="150" cy="70" r="12" fill="#c46a2a"/>',
    "the-garden-gate": '<rect x="60" y="36" width="8" height="64" fill="#8a6239"/><rect x="132" y="36" width="8" height="64" fill="#8a6239"/><rect x="60" y="48" width="80" height="6" fill="#8a6239"/><rect x="60" y="68" width="80" height="6" fill="#8a6239"/>',
    "under-the-trellis": '<rect x="40" y="30" width="8" height="70" fill="#8a6239"/><rect x="152" y="30" width="8" height="70" fill="#8a6239"/><rect x="40" y="30" width="120" height="8" fill="#6b8f4e"/><circle cx="70" cy="48" r="8" fill="#5c364e"/><circle cx="100" cy="44" r="8" fill="#78405e"/><circle cx="130" cy="50" r="8" fill="#5c364e"/>',
  };

  function volumeInner(id, page) {
    const rows = {
      1: '<circle cx="36" cy="78" r="18" fill="#e6b33a"/><rect x="24" y="70" width="150" height="5" fill="#3f7a45"/><rect x="24" y="82" width="150" height="5" fill="#2c5a32"/>',
      2: '<rect x="30" y="78" width="90" height="8" fill="#c4b07a"/><rect x="130" y="62" width="22" height="24" fill="#8aa4b0"/><circle cx="70" cy="62" r="10" fill="#c49678"/>',
      3: '<rect x="40" y="40" width="6" height="48" fill="#2c5a32"/><rect x="80" y="28" width="6" height="60" fill="#3f7a45"/><rect x="120" y="36" width="6" height="52" fill="#2c5a32"/><ellipse cx="43" cy="36" rx="10" ry="6" fill="#6b8f4e"/>',
      4: '<rect x="48" y="70" width="70" height="22" fill="#5c3b22"/><path d="M130 88 q16 -20 8 -4" fill="none" stroke="#6b8f4e" stroke-width="4"/>',
      5: '<ellipse cx="100" cy="64" rx="22" ry="14" fill="#e6b33a"/><rect x="90" y="52" width="6" height="24" fill="#1c1712"/><ellipse cx="126" cy="50" rx="12" ry="7" fill="#f6f1e4"/>',
      6: '<circle cx="150" cy="22" r="14" fill="#e6b33a"/><ellipse cx="50" cy="96" rx="16" ry="6" fill="#c49678"/><ellipse cx="90" cy="98" rx="16" ry="6" fill="#c49678"/>',
      7: '<rect x="70" y="48" width="40" height="40" fill="#6a5038"/><ellipse cx="90" cy="48" rx="20" ry="6" fill="#8a6239"/><rect x="120" y="70" width="16" height="16" fill="#8aa4b0"/>',
      8: '<path d="M20 96 H180" fill="none" stroke="#4a7a8a" stroke-width="8"/><rect x="40" y="60" width="14" height="20" fill="#8aa4b0"/>',
      9: '<rect x="40" y="50" width="6" height="40" fill="#8a6239"/><rect x="150" y="50" width="6" height="40" fill="#8a6239"/><path d="M30 50 H170" stroke="#8a6239" stroke-width="4"/><ellipse cx="70" cy="44" rx="10" ry="6" fill="#5c364e"/><ellipse cx="120" cy="42" rx="10" ry="6" fill="#826448"/>',
      10: '<circle cx="100" cy="28" r="16" fill="#e6b33a"/><rect x="24" y="72" width="152" height="5" fill="#e6b33a"/><rect x="24" y="84" width="152" height="5" fill="#6b8f4e"/>',
    };
    const harvest = {
      1: '<circle cx="30" cy="30" r="12" fill="#f0e2b0"/><rect x="50" y="64" width="80" height="22" fill="#8a6239"/><circle cx="66" cy="92" r="7" fill="#1c1712"/>',
      2: '<rect x="70" y="58" width="50" height="28" fill="#a07040"/><ellipse cx="84" cy="70" rx="6" ry="10" fill="#3f7a45"/><ellipse cx="100" cy="68" rx="6" ry="10" fill="#2c5a32"/>',
      3: '<ellipse cx="100" cy="74" rx="28" ry="16" fill="#c46a2a"/><path d="M70 90 Q100 40 130 88" fill="none" stroke="#2c5a32" stroke-width="4"/>',
      4: '<ellipse cx="70" cy="60" rx="8" ry="22" fill="#e6b33a"/><ellipse cx="100" cy="56" rx="8" ry="24" fill="#e6b33a"/><ellipse cx="130" cy="62" rx="8" ry="20" fill="#d4a017"/>',
      5: '<rect x="36" y="40" width="8" height="50" fill="#8a6239"/><rect x="36" y="50" width="28" height="6" fill="#8a6239"/><circle cx="120" cy="70" r="10" fill="#c49678"/><rect x="100" y="80" width="40" height="16" fill="#6b8f4e"/>',
      6: '<ellipse cx="70" cy="70" rx="10" ry="10" fill="#5c364e"/><ellipse cx="96" cy="74" rx="10" ry="10" fill="#78405e"/><rect x="112" y="64" width="36" height="16" fill="#e6d2a0"/>',
      7: '<circle cx="160" cy="70" r="14" fill="#e08a6a"/><rect x="40" y="60" width="90" height="24" fill="#8a6239"/>',
      8: '<rect x="40" y="40" width="120" height="8" fill="#8a6239"/><rect x="40" y="60" width="120" height="8" fill="#8a6239"/><rect x="40" y="80" width="120" height="8" fill="#8a6239"/><circle cx="70" cy="56" r="5" fill="#c46a2a"/>',
      9: '<circle cx="100" cy="24" r="12" fill="#e6b33a"/><rect x="30" y="70" width="140" height="8" fill="#5c3b22"/>',
      10: '<rect x="50" y="36" width="100" height="50" fill="#6a5038"/><rect x="60" y="46" width="80" height="8" fill="#e6d2a0"/><rect x="60" y="62" width="80" height="8" fill="#6b8f4e"/>',
    };
    const gate = {
      1: '<rect x="70" y="30" width="10" height="60" fill="#6a5038"/><rect x="120" y="30" width="10" height="60" fill="#6a5038"/><rect x="70" y="46" width="60" height="6" fill="#8a6239"/>',
      2: '<rect x="90" y="50" width="20" height="28" fill="#e6b33a"/><circle cx="100" cy="46" r="6" fill="#5c3b22"/>',
      3: '<path d="M30 90 Q60 40 90 80" fill="none" stroke="#6b8f4e" stroke-width="4"/><circle cx="88" cy="70" r="5" fill="#e08a6a"/>',
      4: '<rect x="40" y="30" width="6" height="60" fill="#8a6239"/><rect x="70" y="30" width="6" height="60" fill="#8a6239"/><rect x="100" y="30" width="6" height="60" fill="#8a6239"/><path d="M36 50 H130" stroke="#2c5a32" stroke-width="3"/>',
      5: '<rect x="20" y="40" width="160" height="30" fill="#3f7a45" opacity="0.85"/>',
      6: '<circle cx="70" cy="78" r="10" fill="#c49678"/><circle cx="120" cy="80" r="10" fill="#e6d2a0"/><path d="M40 50 Q100 20 160 50" fill="none" stroke="#2c5a32" stroke-width="6"/>',
      7: '<ellipse cx="130" cy="48" rx="14" ry="18" fill="#c9a06a"/><ellipse cx="70" cy="60" rx="12" ry="8" fill="#5c364e"/>',
      8: '<rect x="78" y="36" width="8" height="54" fill="#8a6239"/><rect x="114" y="36" width="8" height="54" fill="#8a6239"/><rect x="78" y="50" width="44" height="5" fill="#8a6239" transform="rotate(8 100 52)"/>',
      9: '<circle cx="70" cy="60" r="5" fill="#c4b07a"/><circle cx="90" cy="66" r="5" fill="#c4b07a"/><circle cx="110" cy="58" r="5" fill="#a07040"/><circle cx="130" cy="68" r="5" fill="#c4b07a"/>',
      10: '<rect x="64" y="34" width="8" height="56" fill="#8a6239"/><rect x="128" y="34" width="8" height="56" fill="#8a6239"/><rect x="30" y="96" width="140" height="6" fill="#c4b07a"/>',
    };
    const trellis = {
      1: '<rect x="36" y="28" width="6" height="60" fill="#8a6239"/><rect x="158" y="28" width="6" height="60" fill="#8a6239"/><rect x="36" y="28" width="128" height="6" fill="#5c3b22"/><circle cx="70" cy="46" r="7" fill="#5c364e"/><circle cx="110" cy="40" r="7" fill="#78405e"/>',
      2: '<rect x="30" y="24" width="140" height="16" fill="#2c5a32"/><rect x="40" y="70" width="30" height="16" fill="#c49678"/>',
      3: '<rect x="80" y="60" width="36" height="22" fill="#f6f1e4"/><rect x="88" y="52" width="20" height="10" fill="#b04a32"/>',
      4: '<path d="M100 40 v30" stroke="#4a7a8a" stroke-width="4"/><ellipse cx="100" cy="88" rx="40" ry="8" fill="#5c3b22"/>',
      5: '<circle cx="60" cy="50" r="4" fill="#e6b33a"/><circle cx="90" cy="42" r="4" fill="#f6f1e4"/><circle cx="120" cy="52" r="4" fill="#e6b33a"/><ellipse cx="100" cy="70" rx="16" ry="10" fill="#e6b33a"/>',
      6: '<circle cx="70" cy="60" r="10" fill="#5c364e"/><circle cx="100" cy="52" r="12" fill="#3a2030"/><circle cx="130" cy="62" r="10" fill="#78405e"/>',
      7: '<rect x="60" y="70" width="40" height="16" fill="#a07040"/><circle cx="78" cy="66" r="6" fill="#5c364e"/>',
      8: '<rect x="30" y="20" width="4" height="30" fill="#4a7a8a"/><rect x="50" y="16" width="4" height="36" fill="#4a7a8a"/><rect x="90" y="48" width="36" height="28" fill="#6a5038"/>',
      9: '<rect x="40" y="30" width="6" height="56" fill="#8a6239"/><rect x="80" y="30" width="6" height="56" fill="#8a6239"/><rect x="120" y="30" width="6" height="56" fill="#8a6239"/><rect x="160" y="30" width="6" height="56" fill="#8a6239"/>',
      10: '<path d="M40 90 Q70 30 100 80 Q130 40 160 88" fill="none" stroke="#3f7a45" stroke-width="5"/><circle cx="150" cy="26" r="10" fill="#e6b33a"/>',
    };
    const sets = {
      "sun-on-the-rows": rows,
      "harvest-day": harvest,
      "the-garden-gate": gate,
      "under-the-trellis": trellis,
    };
    const set = sets[id];
    if (!set) return "";
    return set[page] || set[1];
  }

  function scene(slot, cls, alt) {
    const id = bookIdOf(slot);
    const page = pageOf(slot);
    let svg = "";
    if (COVERS[id] && !page) {
      svg = frame(page ? SKY : "#d7e4cf", SOIL, COVERS[id]);
    } else if (volumeInner(id, page || 1) && (page || COVERS[id])) {
      const skies = ["#9eb8c9", "#c4d6ba", "#d9e2c4", "#e7d7a8", "#f3e7c2", "#c9d8b8", "#b7d0d4", "#9fbea0", "#d5e0c8", "#f0e2b0"];
      svg = frame(skies[(page || 1) - 1] || SKY, SOIL, volumeInner(id, page || 1));
    }
    if (!svg) {
      svg =
        '<svg viewBox="0 0 200 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' +
        '<rect width="200" height="120" fill="' +
        SKY +
        '"/>' +
        '<circle cx="168" cy="24" r="14" fill="' +
        SUN +
        '"/>' +
        '<rect y="88" width="200" height="32" fill="' +
        SOIL +
        '"/>' +
        '<rect y="82" width="200" height="8" fill="#6b8f4e"/>' +
        motif(slot) +
        "</svg>";
    }
    return wrap(svg, cls || "book-art", alt || "Garden page");
  }

  function forSlot(slot, cls, alt) {
    const s = String(slot || "");
    if (s === "hero") return hero(cls, alt);
    if (s === "bee") return bee(cls, alt);
    if (s.indexOf("flower-") === 0) return flower(s.slice(7), cls, alt);
    if (s.indexOf("bed-") === 0) return bed(cls, alt, s);
    if (s.indexOf("icon") === 0) return flower("s", cls, alt);
    return scene(s, cls, alt);
  }

  global.GardenArt = { flower: flower, bee: bee, lamp: lamp, hero: hero, bed: bed, scene: scene, forSlot: forSlot };
})(window);
