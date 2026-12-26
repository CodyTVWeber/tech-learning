/* Shared standalone PWA install overlay + menu slot (Refresh, Install App).
   Never paints a second hamburger. Apps host one [data-hs-pwa-slot] in their
   existing drawer; this module fills it. */
(function (global) {
  var STORAGE_KEY = "hs.pwa.install.dismissed";
  var SLOT_SEL = "[data-hs-pwa-slot]";
  var root;
  var deferredPrompt = null;
  var forceShow = false;
  var observing = false;

  function inRunner() {
    var docEl = document.documentElement;
    return !!(docEl && (docEl.dataset.runner === "1" || (docEl.classList && docEl.classList.contains("hs-runner"))));
  }

  function isStandalone() {
    try {
      if (global.matchMedia && global.matchMedia("(display-mode: standalone)").matches) return true;
    } catch (e) {}
    return global.navigator && global.navigator.standalone === true;
  }

  function isIos() {
    var nav = global.navigator || {};
    var ua = nav.userAgent || "";
    if (/iPad|iPhone|iPod/i.test(ua)) return true;
    return nav.platform === "MacIntel" && nav.maxTouchPoints > 1;
  }

  function dismissed() {
    try {
      return global.localStorage.getItem(STORAGE_KEY) === "1";
    } catch (e) {
      return false;
    }
  }

  function setDismissed() {
    try {
      global.localStorage.setItem(STORAGE_KEY, "1");
    } catch (e) {}
  }

  function $(sel, base) {
    return (base || document).querySelector(sel);
  }

  function $$(sel, base) {
    return Array.prototype.slice.call((base || document).querySelectorAll(sel));
  }

  function showEl(el, on) {
    if (!el) return;
    if (on) el.removeAttribute("hidden");
    else el.setAttribute("hidden", "");
  }

  function lockScroll(on) {
    document.documentElement.classList.toggle("hs-pwa-lock", !!on);
  }

  function hostRoot() {
    return (
      document.getElementById("app") ||
      document.querySelector(".app, .atelier, .gym, .voyage, .garden, .app-shell, .field-chrome") ||
      document.body
    );
  }

  function token(cs, name) {
    var v = cs.getPropertyValue(name);
    return v ? v.trim() : "";
  }

  function parseColor(c) {
    if (!c) return null;
    c = String(c).trim();
    var m = c.match(/^#([0-9a-f]{6})$/i);
    if (m) {
      return [
        parseInt(m[1].slice(0, 2), 16),
        parseInt(m[1].slice(2, 4), 16),
        parseInt(m[1].slice(4, 6), 16)
      ];
    }
    m = c.match(/^#([0-9a-f]{3})$/i);
    if (m) {
      return [
        parseInt(m[1].charAt(0) + m[1].charAt(0), 16),
        parseInt(m[1].charAt(1) + m[1].charAt(1), 16),
        parseInt(m[1].charAt(2) + m[1].charAt(2), 16)
      ];
    }
    m = c.match(/^rgba?\(\s*([\d.]+)[%]?\s*[, ]\s*([\d.]+)[%]?\s*[, ]\s*([\d.]+)/i);
    if (m) return [Number(m[1]), Number(m[2]), Number(m[3])];
    return null;
  }

  function lum(rgb) {
    function chan(v) {
      v = Math.max(0, Math.min(255, v)) / 255;
      return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
    }
    return 0.2126 * chan(rgb[0]) + 0.7152 * chan(rgb[1]) + 0.0722 * chan(rgb[2]);
  }

  function contrastRatio(a, b) {
    if (!a || !b) return 0;
    var hi = Math.max(lum(a), lum(b));
    var lo = Math.min(lum(a), lum(b));
    return (hi + 0.05) / (lo + 0.05);
  }

  function pickReadable(paperList, inkList) {
    var i;
    var j;
    var best = { paper: paperList[0] || "#f7f3ea", ink: inkList[0] || "#161616", score: 0 };
    for (i = 0; i < paperList.length; i++) {
      for (j = 0; j < inkList.length; j++) {
        var score = contrastRatio(parseColor(paperList[i]), parseColor(inkList[j]));
        if (score > best.score) {
          best = { paper: paperList[i], ink: inkList[j], score: score };
          if (score >= 7) return best;
        }
      }
    }
    if (best.score < 4.5) {
      return { paper: "#f7f3ea", ink: "#161616", score: 12 };
    }
    return best;
  }

  function applyHostTheme() {
    if (!root) return;
    var host = hostRoot();
    var cs = getComputedStyle(host);
    var body = getComputedStyle(document.body);
    var html = getComputedStyle(document.documentElement);
    function from(name) {
      return token(cs, name) || token(html, name) || token(body, name) || "";
    }
    var paperList = [
      from("--paper"),
      from("--chart"),
      from("--vellum"),
      from("--ivory"),
      from("--foam"),
      from("--bg"),
      cs.backgroundColor,
      body.backgroundColor,
      "#f7f3ea"
    ].filter(function (c, i, arr) {
      return c && c !== "rgba(0, 0, 0, 0)" && c !== "transparent" && arr.indexOf(c) === i;
    });
    var inkList = [
      from("--ink"),
      from("--cedar"),
      from("--cedar-deep"),
      cs.color,
      body.color,
      "#161616"
    ].filter(function (c, i, arr) {
      return c && c !== "rgba(0, 0, 0, 0)" && arr.indexOf(c) === i;
    });
    var pair = pickReadable(paperList, inkList);
    var paper = pair.paper;
    var ink = pair.ink;
    var face =
      from("--ui") ||
      from("--ui-face") ||
      from("--face") ||
      cs.fontFamily ||
      body.fontFamily ||
      "ui-sans-serif, system-ui, sans-serif";
    var displayFace = from("--display") || from("--chart-face") || face;
    var accent =
      from("--maple") ||
      from("--worklight") ||
      from("--gold") ||
      from("--brass") ||
      from("--steel") ||
      from("--accent") ||
      ink;
    var inkSoft = from("--ink-soft");
    var edge = from("--paper-edge") || from("--nickel") || from("--rule") || from("--chart-line");
    var radius = from("--radius") || from("--r-out") || from("--r") || "10px";
    var space = from("--space-4") || "16px";
    root.style.setProperty("--hs-pwa-paper", paper);
    root.style.setProperty("--hs-pwa-ink", ink);
    root.style.setProperty("--hs-pwa-face", face);
    root.style.setProperty("--hs-pwa-display", displayFace);
    root.style.setProperty("--hs-pwa-accent", accent);
    root.style.setProperty("--hs-pwa-radius", radius);
    root.style.setProperty("--hs-pwa-space", space);
    if (inkSoft) root.style.setProperty("--hs-pwa-ink-soft", inkSoft);
    if (edge) root.style.setProperty("--hs-pwa-edge", edge);
    document.documentElement.style.setProperty("--hs-pwa-paper", paper);
    document.documentElement.style.setProperty("--hs-pwa-ink", ink);
    document.documentElement.style.setProperty("--hs-pwa-face", face);
    document.documentElement.style.setProperty("--hs-pwa-accent", accent);
  }

  function shareSvg() {
    return (
      '<svg class="hs-pwa-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
      '<rect x="10" y="16" width="20" height="18" rx="3" fill="none" stroke="currentColor" stroke-width="2.5"/>' +
      '<path d="M20 26 V6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M13 13 L20 6 L27 13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      "</svg>"
    );
  }

  function plusSvg() {
    return (
      '<svg class="hs-pwa-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
      '<rect x="8" y="8" width="24" height="24" rx="4" fill="none" stroke="currentColor" stroke-width="2.5"/>' +
      '<path d="M20 14 v12 M14 20 h12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/>' +
      "</svg>"
    );
  }

  function overlayMarkup() {
    return (
      '<div class="hs-pwa-root" id="hs-pwa-root">' +
        '<div class="hs-pwa-overlay" id="hs-pwa-overlay" hidden role="dialog" aria-modal="true" aria-labelledby="hs-pwa-title">' +
          '<div class="hs-pwa-sheet">' +
            '<header class="hs-pwa-head">' +
              '<p class="hs-pwa-kicker" id="hs-pwa-kicker">Home screen</p>' +
              '<button type="button" class="hs-pwa-dismiss" id="hs-pwa-dismiss">Not now</button>' +
            "</header>" +
            '<p class="hs-pwa-title" id="hs-pwa-title">Install this app</p>' +
            '<p class="hs-pwa-lede" id="hs-pwa-lede">Add it to your home screen so lessons open full screen and keep working offline.</p>' +
            '<button type="button" class="hs-pwa-install" id="hs-pwa-install">Install</button>' +
            '<p class="hs-pwa-fallback" id="hs-pwa-fallback" hidden></p>' +
            '<div class="hs-pwa-ios" id="hs-pwa-ios" hidden>' +
              '<ol class="hs-pwa-steps">' +
                '<li class="hs-pwa-step">' +
                  '<span class="hs-pwa-step-num">1</span>' +
                  shareSvg() +
                  '<div class="hs-pwa-step-body"><strong>Share</strong><p>Tap the Share button at the bottom of Safari.</p></div>' +
                "</li>" +
                '<li class="hs-pwa-step">' +
                  '<span class="hs-pwa-step-num">2</span>' +
                  plusSvg() +
                  '<div class="hs-pwa-step-body"><strong>Add to Home Screen</strong><p>Scroll the share sheet and tap Add to Home Screen, then Add.</p></div>' +
                "</li>" +
              "</ol>" +
            "</div>" +
            '<p class="hs-pwa-foot">' +
              '<button type="button" class="hs-pwa-refresh hs-pwa-refresh-quiet">Refresh</button>' +
            "</p>" +
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function slotHtml() {
    return '<div data-hs-pwa-slot class="hs-pwa-slot"></div>';
  }

  function fillOneSlot(slot, index) {
    if (!slot) return;
    var installId = slot.getAttribute("data-install-id");
    if (!installId) {
      installId = index === 0 ? "hs-pwa-menu-install" : "hs-pwa-menu-install-" + (index + 1);
      slot.setAttribute("data-install-id", installId);
    }
    var install =
      isStandalone()
        ? ""
        : '<button type="button" class="hs-pwa-menu-install" id="' + installId + '">Install App</button>';
    slot.innerHTML =
      '<button type="button" class="hs-pwa-refresh">Refresh</button>' + install;
  }

  function fillSlots() {
    if (inRunner()) return;
    var slots = $$(SLOT_SEL);
    var i;
    for (i = 0; i < slots.length; i++) fillOneSlot(slots[i], i);
    paintSlots();
  }

  function paintSlots() {
    var standalone = isStandalone();
    $$(".hs-pwa-menu-install").forEach(function (btn) {
      showEl(btn, !standalone);
    });
  }

  function overlayOn() {
    var overlay = $("#hs-pwa-overlay", root);
    return !!(overlay && !overlay.hasAttribute("hidden"));
  }

  function paint() {
    if (!root) return;
    applyHostTheme();
    var standalone = isStandalone();
    var ios = isIos();
    var showOverlay = !standalone && (!dismissed() || forceShow);
    var overlay = $("#hs-pwa-overlay", root);
    var installBtn = $("#hs-pwa-install", root);
    var fallback = $("#hs-pwa-fallback", root);
    var iosGuide = $("#hs-pwa-ios", root);
    var lede = $("#hs-pwa-lede", root);

    showEl(overlay, showOverlay);
    lockScroll(showOverlay);

    showEl(installBtn, !ios);
    showEl(iosGuide, ios);
    if (lede) {
      lede.textContent = ios
        ? "On iPhone or iPad, add this page to your Home Screen so it opens like an app and works offline."
        : "Add it to your home screen so lessons open full screen and keep working offline.";
    }

    if (ios) {
      showEl(fallback, false);
    } else if (deferredPrompt) {
      showEl(fallback, false);
      if (installBtn) installBtn.removeAttribute("disabled");
    } else {
      if (fallback) {
        fallback.textContent =
          "If Install does not start, open the browser menu and tap Install app or Add to Home screen.";
      }
      showEl(fallback, true);
    }
    paintSlots();
  }

  function dismiss() {
    forceShow = false;
    setDismissed();
    paint();
  }

  function reloadPage() {
    if (global.HsPwa && typeof global.HsPwa._reload === "function") {
      global.HsPwa._reload();
      return;
    }
    global.location.reload();
  }

  function setBusy(on) {
    $$(".hs-pwa-refresh, #hs-pwa-install, .hs-pwa-menu-install").forEach(function (btn) {
      if (on) btn.setAttribute("aria-busy", "true");
      else btn.removeAttribute("aria-busy");
    });
  }

  function loadingApi() {
    return (global.HS && global.HS.loading) || null;
  }

  function refreshPwa() {
    setBusy(true);
    var load = loadingApi();
    var token = load
      ? load.begin({ id: "hs-pwa-refresh", label: "Refreshing app…", timeoutMs: 30000 })
      : null;
    var done = function () {
      if (load && token) load.end(token);
      reloadPage();
    };
    if (!("serviceWorker" in navigator)) {
      done();
      return Promise.resolve();
    }
    return navigator.serviceWorker
      .getRegistrations()
      .then(function (regs) {
        if (load && token) load.update(token, { label: "Checking for updates…" });
        return Promise.all(
          (regs || []).map(function (reg) {
            var update = reg.update ? reg.update() : Promise.resolve();
            return Promise.resolve(update).then(function () {
              if (reg.waiting) {
                try {
                  reg.waiting.postMessage({ type: "skip-waiting" });
                } catch (e) {}
              }
              return reg;
            });
          })
        );
      })
      .catch(function () {})
      .then(function () {
        if (load && token) load.update(token, { label: "Reloading…" });
        done();
      });
  }

  function promptInstall() {
    if (isIos()) {
      forceShow = true;
      paint();
      return;
    }
    if (deferredPrompt && typeof deferredPrompt.prompt === "function") {
      var ev = deferredPrompt;
      deferredPrompt = null;
      Promise.resolve(ev.prompt())
        .then(function () {
          return ev.userChoice;
        })
        .catch(function () {})
        .then(function () {
          paint();
        });
      return;
    }
    forceShow = true;
    paint();
    var fallback = $("#hs-pwa-fallback", root);
    if (fallback) fallback.focus();
  }

  function onClick(e) {
    var t = e.target && e.target.closest ? e.target.closest("button") : null;
    if (!t) return;
    if (t.classList.contains("hs-pwa-refresh")) {
      e.preventDefault();
      refreshPwa();
      return;
    }
    if (t.id === "hs-pwa-dismiss") {
      e.preventDefault();
      dismiss();
      return;
    }
    if (t.id === "hs-pwa-install" || t.classList.contains("hs-pwa-menu-install")) {
      e.preventDefault();
      promptInstall();
    }
  }

  function onKey(e) {
    if (e.key === "Escape" && overlayOn()) {
      dismiss();
      e.preventDefault();
    }
  }

  function onBeforeInstall(e) {
    e.preventDefault();
    deferredPrompt = e;
    paint();
  }

  function watchSlots() {
    if (observing || !document.body) return;
    observing = true;
    var mo = new MutationObserver(function () {
      var slots = $$(SLOT_SEL);
      var i;
      var dirty = false;
      for (i = 0; i < slots.length; i++) {
        if (!slots[i].querySelector(".hs-pwa-refresh")) {
          dirty = true;
          break;
        }
      }
      if (dirty) fillSlots();
    });
    mo.observe(document.body, { childList: true, subtree: true });
  }

  function resumeAssetFill() {
    if (inRunner()) return;
    if (!global.navigator || !global.navigator.serviceWorker) return;
    var load = loadingApi();
    if (load && typeof load.trackServiceWorkerFill === "function") {
      load.trackServiceWorkerFill({
        label: "Caching offline assets…",
        type: "ensure-apps"
      });
      return;
    }
    global.navigator.serviceWorker.ready
      .then(function () {
        var ctl = global.navigator.serviceWorker.controller;
        if (!ctl) return;
        var ch = new MessageChannel();
        ctl.postMessage({ type: "ensure-apps" }, [ch.port2]);
      })
      .catch(function () {});
  }

  /* Drop lazy-load delay on journey/node PNGs and decode after first paint. */
  function warmJourneyImages() {
    if (inRunner()) return;
    requestAnimationFrame(function () {
      var imgs = document.querySelectorAll(
        "img.node-art, img.node-ico-png, img.lesson-art, img.lesson-chip, img.node-ico, .journey-map img, .journey-path img, .journey-unit img, .flight-art-wrap img"
      );
      var i;
      for (i = 0; i < imgs.length; i++) {
        var el = imgs[i];
        if (el.getAttribute("loading") === "lazy") el.setAttribute("loading", "eager");
        if (typeof el.decode === "function") {
          el.decode().catch(function () {});
        }
      }
    });
  }

  function mount() {
    if (inRunner()) return;
    if (!document.getElementById("hs-pwa-root")) {
      var wrap = document.createElement("div");
      wrap.innerHTML = overlayMarkup();
      root = wrap.firstChild;
      document.body.appendChild(root);
    } else {
      root = document.getElementById("hs-pwa-root");
    }
    applyHostTheme();
    fillSlots();
    watchSlots();
    paint();
    resumeAssetFill();
    warmJourneyImages();
    global.setTimeout(warmJourneyImages, 400);
    global.setTimeout(warmJourneyImages, 1600);
  }

  document.addEventListener("click", onClick);
  document.addEventListener("keydown", onKey);
  global.addEventListener("beforeinstallprompt", onBeforeInstall);

  global.HsPwa = {
    STORAGE_KEY: STORAGE_KEY,
    SLOT_SEL: SLOT_SEL,
    slotHtml: slotHtml,
    fillSlots: fillSlots,
    isStandalone: isStandalone,
    isIos: isIos,
    refresh: refreshPwa,
    dismiss: dismiss,
    promptInstall: promptInstall,
    resumeAssetFill: resumeAssetFill,
    warmJourneyImages: warmJourneyImages,
    paint: function () {
      paint();
    },
    _reload: function () {
      global.location.reload();
    },
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mount);
  } else {
    mount();
  }
})(window);
