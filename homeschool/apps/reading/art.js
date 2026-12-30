(function (global) {
  const WALNUT = "#3a2416";
  const LINEN = "#f7f0e4";
  const SUN = "#d4893a";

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

  var LESSON_KINDS = [
    "sounds",
    "blends",
    "books",
    "cvc",
    "helpers",
    "digraphs",
    "silent-e",
    "teams",
    "vocab",
    "r-controlled",
    "multisyllable",
    "timer",
    "comprehend",
  ];

  function lessonKind(slotOrId) {
    var s = String(slotOrId || "")
      .replace(/^bed-/, "")
      .toLowerCase();
    if (s === "rcontrolled" || s === "r_controlled") s = "r-controlled";
    if (s === "multi" || s === "multisyllable") s = "multisyllable";
    if (s === "silent_e" || s === "silente") s = "silent-e";
    return LESSON_KINDS.indexOf(s) >= 0 ? s : "sounds";
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function lessonSrc(slotOrId) {
    return new URL("assets/lessons/" + lessonKind(slotOrId) + ".png", assetBase()).href;
  }

  function imageSrc(file) {
    return new URL("images/" + file, assetBase()).href;
  }

  /* Still PNGs only — pose/slot swaps; no CSS float/wobble. */
  function png(file, cls, alt, w, h) {
    var width = w || 320;
    var height = h || 320;
    return (
      '<img class="' +
      (cls || "") +
      '" src="' +
      imageSrc(file) +
      '" width="' +
      width +
      '" height="' +
      height +
      '" alt="' +
      esc(alt || "") +
      '" decoding="async" draggable="false">'
    );
  }

  function flower(g, cls, alt) {
    var glyph = String(g || "s").toLowerCase();
    var name = cls || "garden-sound";
    if (String(name).indexOf("garden-sound") === -1) name += " garden-sound";
    return png("flower-" + glyph + ".png", name, alt || "A picture of a garden sound", 320, 320);
  }

  function bee(cls, alt) {
    return png("bee.png", cls || "garden-bee", alt || "A honeybee", 256, 256);
  }

  /* Small UI lamp glyph — no matching PNG slot; keep a simple SVG. */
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
    return png(
      "hero-garden.png",
      cls || "garden-hero",
      alt || "A kitchen garden in morning light, seen from a reading desk",
      1024,
      420
    );
  }

  /* Still PNG map beds — pose/kind swaps only; no CSS float/wobble. */
  function bed(cls, alt, slot) {
    var kind = lessonKind(slot);
    var label = alt || "A soil bed";
    return (
      '<img class="lesson-bed ' +
      (cls || "garden-bed-art") +
      '" src="' +
      lessonSrc(kind) +
      '" width="128" height="128" alt="' +
      esc(label) +
      '" decoding="async">'
    );
  }

  function scene(slot, cls, alt) {
    var id = String(slot || "").replace(/\.png$/i, "");
    if (!id) id = "sam-sat-cover";
    return png(id + ".png", cls || "book-art", alt || "Garden page", 640, 384);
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

  global.GardenArt = {
    flower: flower,
    bee: bee,
    lamp: lamp,
    hero: hero,
    bed: bed,
    scene: scene,
    forSlot: forSlot,
    lessonKind: lessonKind,
    lessonSrc: lessonSrc,
    imageSrc: imageSrc,
    LESSON_KINDS: LESSON_KINDS,
  };
})(window);
