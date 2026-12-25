(function (global) {
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function assetBase() {
    var marked = document.documentElement.dataset.appBase;
    if (marked) return marked;
    return new URL("./", global.location.href).href;
  }

  function imageSrc(file) {
    return new URL("images/" + file, assetBase()).href;
  }

  /* Still PNGs only — pose/slot swaps; no CSS float/wobble. */
  function png(file, cls, alt, w, h, opts) {
    opts = opts || {};
    var width = w || 64;
    var height = h || 64;
    var hidden = opts.ariaHidden === false ? "" : ' aria-hidden="true"';
    var altText = opts.ariaHidden === false ? esc(alt || "") : "";
    return (
      '<img class="' +
      esc(cls || "") +
      '" src="' +
      imageSrc(file) +
      '" width="' +
      width +
      '" height="' +
      height +
      '" alt="' +
      altText +
      '" decoding="async" draggable="false"' +
      hidden +
      ">"
    );
  }

  function coin() {
    return png("coin.png", "voyage-coin-svg voyage-coin-img", "", 64, 64);
  }

  function ship(cls) {
    return png("hero-ship.png", cls || "voyage-hero-art", "", 1024, 420);
  }

  function chest(open, cls) {
    return png(
      open ? "chest-open.png" : "chest.png",
      (cls ? cls + " " : "") + "voyage-chest-art voyage-chest-img",
      "",
      280,
      180
    );
  }

  function crew(id, cls) {
    var who = String(id || "pip").toLowerCase();
    return png("crew-" + who + ".png", cls || "voyage-porthole voyage-crew-img", "", 64, 64);
  }

  function compass(cls) {
    return png("compass.png", cls || "voyage-compass voyage-compass-img", "", 72, 72);
  }

  function flag(cls) {
    return png("flag.png", cls || "map-landmark is-flag voyage-flag-img", "", 40, 48);
  }

  function cabin(cls) {
    return png("cabin.png", cls || "voyage-cabin-art", "", 640, 420);
  }

  function paper(cls) {
    return png("paper-desk.png", cls || "voyage-paper-art", "", 640, 420);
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
    if (slot === "hero") return ship(cls);
    if (slot === "cabin") return cabin(cls);
    if (slot === "paper") return paper(cls);
    if (slot === "chest") return chest(false, cls);
    if (slot === "chest-open") return chest(true, cls);
    if (slot === "flag") return flag(cls);
    if (slot === "compass") return compass(cls);
    if (slot === "coin") return coin();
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

  global.VoyageArt = {
    coin: coin,
    ship: ship,
    chest: chest,
    crew: crew,
    island: island,
    compass: compass,
    flag: flag,
    cabin: cabin,
    paper: paper,
    lessonKind: lessonKind,
    lessonSrc: lessonSrc,
    imageSrc: imageSrc,
  };
})(window);
