/* Shared standalone PWA install overlay + refresh control. */
(function (global) {
  var STORAGE_KEY = "hs.pwa.install.dismissed";
  var root;
  var deferredPrompt = null;
  var menuOpen = false;
  var forceShow = false;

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

  function showEl(el, on) {
    if (!el) return;
    if (on) el.removeAttribute("hidden");
    else el.setAttribute("hidden", "");
  }

  function lockScroll(on) {
    document.documentElement.classList.toggle("hs-pwa-lock", !!on);
  }

  function shareSvg() {
    return (
      '<svg class="hs-pwa-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
      '<rect x="10" y="16" width="20" height="18" rx="3" fill="none" stroke="#161616" stroke-width="2.5"/>' +
      '<path d="M20 26 V6" fill="none" stroke="#161616" stroke-width="2.5" stroke-linecap="round"/>' +
      '<path d="M13 13 L20 6 L27 13" fill="none" stroke="#161616" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      "</svg>"
    );
  }

  function plusSvg() {
    return (
      '<svg class="hs-pwa-icon" viewBox="0 0 40 40" aria-hidden="true" focusable="false">' +
      '<rect x="8" y="8" width="24" height="24" rx="4" fill="none" stroke="#161616" stroke-width="2.5"/>' +
      '<path d="M20 14 v12 M14 20 h12" fill="none" stroke="#161616" stroke-width="2.5" stroke-linecap="round"/>' +
      "</svg>"
    );
  }

  function markup() {
    return (
      '<div class="hs-pwa-root" id="hs-pwa-root">' +
        '<button type="button" class="hs-pwa-fab" id="hs-pwa-menu-btn" aria-haspopup="true" aria-expanded="false" aria-controls="hs-pwa-panel" aria-label="App menu">' +
          '<span class="hs-pwa-fab-bars" aria-hidden="true"><span></span><span></span><span></span></span>' +
        "</button>" +
        '<div class="hs-pwa-panel" id="hs-pwa-panel" hidden role="menu" aria-label="App menu">' +
          '<button type="button" class="hs-pwa-refresh" role="menuitem">Refresh</button>' +
          '<button type="button" class="hs-pwa-menu-install" id="hs-pwa-menu-install" role="menuitem">Install</button>' +
        "</div>" +
        '<div class="hs-pwa-overlay" id="hs-pwa-overlay" hidden role="dialog" aria-modal="true" aria-labelledby="hs-pwa-title">' +
          '<div class="hs-pwa-sheet">' +
            '<div class="hs-pwa-toolbar">' +
              '<button type="button" class="hs-pwa-refresh">Refresh</button>' +
              '<button type="button" class="hs-pwa-dismiss" id="hs-pwa-dismiss" aria-label="Dismiss">✕</button>' +
            "</div>" +
            '<p class="hs-pwa-kicker">Home screen</p>' +
            '<p class="hs-pwa-title" id="hs-pwa-title" role="heading" aria-level="2">Install this app</p>' +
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
          "</div>" +
        "</div>" +
      "</div>"
    );
  }

  function overlayOn() {
    var overlay = $("#hs-pwa-overlay", root);
    return !!(overlay && !overlay.hasAttribute("hidden"));
  }

  function setMenu(open) {
    menuOpen = !!open;
    var btn = $("#hs-pwa-menu-btn", root);
    var panel = $("#hs-pwa-panel", root);
    if (btn) btn.setAttribute("aria-expanded", menuOpen ? "true" : "false");
    showEl(panel, menuOpen);
  }

  function paint() {
    if (!root) return;
    var standalone = isStandalone();
    var ios = isIos();
    var showOverlay = !standalone && (!dismissed() || forceShow);
    var fab = $("#hs-pwa-menu-btn", root);
    var overlay = $("#hs-pwa-overlay", root);
    var installBtn = $("#hs-pwa-install", root);
    var menuInstall = $("#hs-pwa-menu-install", root);
    var fallback = $("#hs-pwa-fallback", root);
    var iosGuide = $("#hs-pwa-ios", root);
    var lede = $("#hs-pwa-lede", root);

    showEl(overlay, showOverlay);
    lockScroll(showOverlay);
    showEl(fab, !showOverlay);
    if (showOverlay) setMenu(false);

    showEl(menuInstall, !standalone);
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
          "If Install does not start, open the browser menu (⋮) and tap Install app or Add to Home screen.";
      }
      showEl(fallback, true);
    }
  }

  function dismiss() {
    forceShow = false;
    setDismissed();
    setMenu(false);
    paint();
    var fab = $("#hs-pwa-menu-btn", root);
    if (fab) fab.focus();
  }

  function reloadPage() {
    if (global.HsPwa && typeof global.HsPwa._reload === "function") {
      global.HsPwa._reload();
      return;
    }
    global.location.reload();
  }

  function setBusy(on) {
    if (!root) return;
    var buttons = root.querySelectorAll(".hs-pwa-refresh, #hs-pwa-install");
    for (var i = 0; i < buttons.length; i++) {
      if (on) buttons[i].setAttribute("aria-busy", "true");
      else buttons[i].removeAttribute("aria-busy");
    }
  }

  function refreshPwa() {
    setBusy(true);
    var done = function () {
      reloadPage();
    };
    if (!("serviceWorker" in navigator)) {
      done();
      return Promise.resolve();
    }
    return navigator.serviceWorker
      .getRegistrations()
      .then(function (regs) {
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
        done();
      });
  }

  function promptInstall() {
    if (isIos()) {
      forceShow = true;
      setMenu(false);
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
    setMenu(false);
    paint();
    var fallback = $("#hs-pwa-fallback", root);
    if (fallback) fallback.focus();
  }

  function onRootClick(e) {
    var t = e.target.closest("button");
    if (!t || !root.contains(t)) return;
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
    if (t.id === "hs-pwa-install" || t.id === "hs-pwa-menu-install") {
      e.preventDefault();
      promptInstall();
      return;
    }
    if (t.id === "hs-pwa-menu-btn") {
      e.preventDefault();
      setMenu(!menuOpen);
    }
  }

  function onDocClick(e) {
    if (!menuOpen || !root) return;
    if (root.contains(e.target) && (e.target.closest("#hs-pwa-panel") || e.target.closest("#hs-pwa-menu-btn"))) return;
    setMenu(false);
  }

  function onKey(e) {
    if (e.key === "Escape") {
      if (overlayOn()) {
        dismiss();
        e.preventDefault();
      } else if (menuOpen) {
        setMenu(false);
        var fab = $("#hs-pwa-menu-btn", root);
        if (fab) fab.focus();
        e.preventDefault();
      }
    }
  }

  function onBeforeInstall(e) {
    e.preventDefault();
    deferredPrompt = e;
    paint();
  }

  function mount() {
    if (inRunner()) return;
    if (document.getElementById("hs-pwa-root")) {
      root = document.getElementById("hs-pwa-root");
      paint();
      return;
    }
    var wrap = document.createElement("div");
    wrap.innerHTML = markup();
    root = wrap.firstChild;
    document.body.appendChild(root);
    root.addEventListener("click", onRootClick);
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    paint();
  }

  global.addEventListener("beforeinstallprompt", onBeforeInstall);

  global.HsPwa = {
    STORAGE_KEY: STORAGE_KEY,
    isStandalone: isStandalone,
    isIos: isIos,
    refresh: refreshPwa,
    dismiss: dismiss,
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
