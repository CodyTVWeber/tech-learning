(function (global) {
  const HS = (global.HS = global.HS || {});

  function showUpdate(reg) {
    const bar = document.getElementById("hs-update");
    if (!bar) return;
    bar.classList.add("is-on");
    const btn = bar.querySelector("button");
    if (btn) {
      btn.onclick = function () {
        if (reg.waiting) reg.waiting.postMessage({ type: "skip-waiting" });
        global.location.reload();
      };
    }
  }

  HS.whenPrecacheReady = function whenPrecacheReady() {
    return HS._precacheReady || Promise.resolve();
  };

  HS.registerPWA = function registerPWA(opts) {
    opts = opts || {};
    const swUrl = opts.swUrl || "./sw.js";
    function markReady() {
      global.__HS_PRECACHE_READY = true;
    }
    if (!("serviceWorker" in navigator)) {
      HS._precacheReady = Promise.resolve();
      markReady();
      return Promise.resolve(null);
    }
    // Learner SWs used to block install on every linked app asset. Even with
    // shell-only install, ready can lag — never leave the UI waiting forever.
    const failOpen = setTimeout(markReady, 12000);
    HS._precacheReady = navigator.serviceWorker
      .register(swUrl, { scope: opts.scope || "./" })
      .then(function (reg) {
        if (reg.waiting) showUpdate(reg);
        reg.addEventListener("updatefound", function () {
          const w = reg.installing;
          if (!w) return;
          w.addEventListener("statechange", function () {
            if (w.state === "installed" && navigator.serviceWorker.controller) showUpdate(reg);
          });
        });
        return navigator.serviceWorker.ready.then(function () {
          const ctl = navigator.serviceWorker.controller;
          // Play pages must not kick off another full cache:reload of every
          // linked app; that work races HS.runApp() and, once several large
          // apps exist, leaves empty shells (singing) unrendered for the
          // offline smoke. Home/hub still pass ensureApps (default true).
          if (!ctl || opts.ensureApps === false) {
            clearTimeout(failOpen);
            markReady();
            return reg;
          }
          return new Promise(function (resolve) {
            const load = HS.loading;
            const token = load
              ? load.begin({
                  id: "hs-pwa-register-fill",
                  label: "Preparing offline lessons…",
                  timeoutMs: 9000,
                })
              : null;
            const ch = new MessageChannel();
            const t = setTimeout(function () {
              if (load && token) load.end(token);
              clearTimeout(failOpen);
              markReady();
              resolve(reg);
            }, 8000);
            ch.port1.onmessage = function (ev) {
              const data = (ev && ev.data) || {};
              if (data.type === "fill-progress" && load && token) {
                load.update(token, {
                  label: "Preparing offline lessons…",
                  done: data.done,
                  total: data.total,
                });
                return;
              }
              if (load && token) load.end(token);
              clearTimeout(t);
              clearTimeout(failOpen);
              markReady();
              resolve(reg);
            };
            ctl.postMessage({ type: "ensure-apps" }, [ch.port2]);
          });
        });
      })
      .catch(function (err) {
        console.warn("SW register failed", err);
        clearTimeout(failOpen);
        markReady();
      });

    return HS._precacheReady;
  };
})(window);
