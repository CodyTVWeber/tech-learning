/* Shared mid-session (and splash-unified) loading overlay.
   Ref-counted ops; ~500ms delay before show so fast work never flashes.
   Visual language matches mascot-session splash (still mascot, warm status + bar). */
(function (global) {
  "use strict";

  var HS = (global.HS = global.HS || {});
  var DELAY_MS = 500;
  var HIDE_MS = 280;
  var DEFAULT_TIMEOUT_MS = 45000;
  var POSE_FALLBACKS = ["wave", "sit", "encourage", "cheer", "celebrate"];

  var ops = [];
  var seq = 0;
  var root = null;
  var hideTimer = null;
  var visible = false;
  var reducedMotion = false;

  try {
    reducedMotion =
      !!(global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches);
  } catch (e) {}

  function inRunner() {
    var el = document.documentElement;
    return !!(
      el &&
      (el.dataset.runner === "1" || (el.classList && el.classList.contains("hs-runner")))
    );
  }

  function cfgAppId() {
    var el = document.documentElement;
    var extra = global.__HS_MASCOT_SESSION || {};
    return String(extra.appId || (el && el.getAttribute("data-hs-app")) || "").toLowerCase();
  }

  function pickPose(preferred) {
    var list = [preferred].concat(POSE_FALLBACKS);
    var seen = {};
    var i;
    var p;
    for (i = 0; i < list.length; i++) {
      p = String(list[i] || "").replace(/[^a-z0-9_-]/gi, "");
      if (!p || seen[p]) continue;
      seen[p] = 1;
      return p;
    }
    return "sit";
  }

  function mascotBase() {
    var path = (global.location && global.location.pathname) || "";
    /* Only standalone /apps/<id>/ pages ship a lead mascot tree in-scope.
       Hub, learner homes, and play.html runners stay status+bar only so we
       never request PNGs outside the controlling service worker's cache. */
    if (/\/apps\/[a-z0-9-]+\//i.test(path)) return "./assets/mascot/";
    return "";
  }

  function poseUrl(pose) {
    var base = mascotBase();
    if (!base) return "";
    return base + pose + ".png";
  }

  function buddyChoice(appId) {
    try {
      if (global.HSBuddy && typeof global.HSBuddy.load === "function") {
        return global.HSBuddy.load(appId) || { characterId: null, name: "" };
      }
      var raw = localStorage.getItem("hs.buddy." + appId);
      if (!raw) return { characterId: null, name: "" };
      var data = JSON.parse(raw);
      return {
        characterId: data && data.characterId ? String(data.characterId) : null,
        name: data && data.name ? String(data.name).trim() : ""
      };
    } catch (e) {
      return { characterId: null, name: "" };
    }
  }

  function buddyPoseUrl(characterId, pose) {
    var id = String(characterId || "").replace(/[^a-z0-9_-]/gi, "");
    var p = pickPose(pose);
    var base = mascotBase();
    if (!base) return "";
    if (!id) return poseUrl(p);
    if (p === "wave" || p === "encourage") p = "sit";
    return base + "guests/" + id + "/" + p + ".png";
  }

  function prettyBuddyName(characterId, custom) {
    if (custom) return custom;
    if (!characterId) return "";
    return String(characterId)
      .split("-")
      .map(function (part) {
        return part ? part.charAt(0).toUpperCase() + part.slice(1) : "";
      })
      .join(" ");
  }

  function activeSplash() {
    var splash = document.getElementById("hs-mascot-splash");
    if (!splash) return null;
    if (splash.getAttribute("data-hs-done") === "1") return null;
    if (splash.classList.contains("is-done")) return null;
    return splash;
  }

  function latestOp() {
    return ops.length ? ops[ops.length - 1] : null;
  }

  function pctFor(op) {
    if (!op) return 8;
    if (typeof op.pct === "number" && isFinite(op.pct)) {
      return Math.max(0, Math.min(100, Math.round(op.pct)));
    }
    if (
      typeof op.done === "number" &&
      typeof op.total === "number" &&
      op.total > 0 &&
      isFinite(op.done) &&
      isFinite(op.total)
    ) {
      /* Avoid a zero-width bar while work is known but not started. */
      var raw = Math.round((op.done / op.total) * 100);
      if (op.done <= 0) return 8;
      return Math.max(1, Math.min(100, raw));
    }
    return null;
  }

  function labelFor(op) {
    if (!op) return "Loading…";
    var label = String(op.label || "Loading…");
    var done = op.done;
    var total = op.total;
    if (
      typeof done === "number" &&
      typeof total === "number" &&
      total > 0 &&
      isFinite(done) &&
      isFinite(total)
    ) {
      return label + " (" + Math.min(done, total) + "/" + total + ")";
    }
    return label;
  }

  function applyStatus(host, op) {
    if (!host || !op) return;
    var status = host.querySelector(".hs-mascot-splash-status, .hs-loading-status");
    var track = host.querySelector(".hs-mascot-splash-track, .hs-loading-track");
    var bar = host.querySelector(".hs-mascot-splash-bar, .hs-loading-bar");
    var spinner = host.querySelector(".hs-mascot-splash-spinner, .hs-loading-spinner");
    var label = labelFor(op);
    var pct = pctFor(op);
    var isSplash = !!(host.id === "hs-mascot-splash" || (host.classList && host.classList.contains("hs-mascot-splash") && !host.classList.contains("hs-loading-overlay")));
    /* Startup splash must keep a positive aria-valuenow (phase floor). */
    if (isSplash && (pct == null || pct < 12)) pct = 12;
    if (status) status.textContent = label;
    if (track) {
      track.setAttribute("aria-valuetext", label);
      if (pct == null) {
        track.removeAttribute("aria-valuenow");
        track.setAttribute("data-hs-indeterminate", "1");
      } else {
        track.setAttribute("aria-valuenow", String(pct));
        track.removeAttribute("data-hs-indeterminate");
      }
    }
    if (bar) {
      if (pct == null) {
        bar.style.width = "28%";
        bar.classList.add("is-indeterminate");
      } else {
        bar.style.width = pct + "%";
        bar.classList.remove("is-indeterminate");
      }
    }
    if (spinner) {
      spinner.setAttribute("aria-hidden", "true");
      spinner.hidden = false;
    }
  }

  function applyMascot(img) {
    if (!img) return;
    var appId = cfgAppId() || String((HS && HS.subject) || "").toLowerCase();
    var pose = pickPose(
      (document.documentElement && document.documentElement.getAttribute("data-hs-splash-pose")) ||
        "wave"
    );
    var buddy = buddyChoice(appId);
    var buddyName = prettyBuddyName(buddy.characterId, buddy.name);
    var lead = poseUrl(pose);
    img.classList.add("hs-mascot-splash-mascot");
    img.setAttribute("data-hs-pose", pose);
    img.width = 300;
    img.height = 300;
    img.decoding = "async";
    if (!lead) {
      img.removeAttribute("src");
      img.alt = "";
      img.hidden = true;
      return;
    }
    img.hidden = false;
    if (buddy.characterId) {
      img.src = buddyPoseUrl(buddy.characterId, pose) || lead;
      img.alt = buddyName || "";
      img.onerror = function () {
        img.onerror = function () {
          var next = pickPose("sit");
          var fallback = poseUrl(next);
          if (!fallback) {
            img.hidden = true;
            return;
          }
          img.src = fallback;
          img.setAttribute("data-hs-pose", next);
        };
        img.src = lead;
      };
    } else {
      img.src = lead;
      img.alt = "";
      img.onerror = function () {
        var next = pickPose("sit");
        var fallback = poseUrl(next);
        if (!fallback) {
          img.hidden = true;
          return;
        }
        img.src = fallback;
        img.setAttribute("data-hs-pose", next);
      };
    }
  }

  function ensureRoot() {
    if (root && root.parentNode) return root;
    root = document.createElement("div");
    root.id = "hs-loading-overlay";
    root.className = "hs-mascot-splash hs-loading-overlay is-hidden";
    root.setAttribute("role", "status");
    root.setAttribute("aria-live", "polite");
    root.setAttribute("aria-busy", "true");
    root.setAttribute("data-hs-loading", "1");
    root.hidden = true;
    root.innerHTML =
      '<img class="hs-mascot-splash-mascot" alt="" width="300" height="300" decoding="async">' +
      '<p class="hs-mascot-splash-title hs-loading-title">Loading</p>' +
      '<div class="hs-mascot-splash-load">' +
      '<p class="hs-mascot-splash-status hs-loading-status" id="hs-loading-status">Loading…</p>' +
      '<div class="hs-mascot-splash-track hs-loading-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-labelledby="hs-loading-status">' +
      '<div class="hs-mascot-splash-bar hs-loading-bar is-indeterminate" style="width:28%"></div></div>' +
      '<div class="hs-mascot-splash-spinner hs-loading-spinner" aria-hidden="true"></div>' +
      "</div>";
    (document.body || document.documentElement).appendChild(root);
    applyMascot(root.querySelector("img"));
    return root;
  }

  function paint() {
    var op = latestOp();
    var splash = activeSplash();
    if (!op) {
      hideOverlay();
      return;
    }
    if (splash) {
      /* Unify with startup splash while it is still up — keep phase-floor so
         background fill cannot collapse the bar to empty during boot. */
      var pct = pctFor(op);
      if (pct != null) op = Object.assign({}, op, { pct: Math.max(12, pct) });
      applyStatus(splash, op);
      splash.setAttribute("data-hs-loading-active", "1");
      hideOverlay(true);
      return;
    }
    if (!visible) return;
    ensureRoot();
    applyMascot(root.querySelector("img"));
    applyStatus(root, op);
    var title = root.querySelector(".hs-loading-title");
    if (title) {
      var appTitle =
        (document.documentElement && document.documentElement.getAttribute("data-hs-title")) ||
        document.title ||
        "Loading";
      title.textContent = appTitle;
    }
  }

  function showOverlay() {
    if (inRunner()) {
      /* Runner chrome stays; still allow a light overlay for slow lesson open. */
    }
    if (activeSplash()) {
      paint();
      return;
    }
    if (hideTimer) {
      clearTimeout(hideTimer);
      hideTimer = null;
    }
    ensureRoot();
    root.hidden = false;
    root.classList.remove("is-hidden", "is-done");
    root.setAttribute("aria-busy", "true");
    visible = true;
    paint();
    /* Force reflow so opacity transition runs. */
    void root.offsetWidth;
    root.classList.add("is-on");
  }

  function hideOverlay(immediate) {
    if (!root) return;
    visible = false;
    root.classList.remove("is-on");
    root.classList.add("is-hidden");
    root.setAttribute("aria-busy", "false");
    if (immediate || reducedMotion) {
      root.hidden = true;
      root.classList.add("is-done");
      return;
    }
    if (hideTimer) clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      hideTimer = null;
      if (!ops.length && root) {
        root.hidden = true;
        root.classList.add("is-done");
      }
    }, HIDE_MS);
  }

  function clearOpTimers(op) {
    if (!op) return;
    if (op.showTimer) {
      clearTimeout(op.showTimer);
      op.showTimer = null;
    }
    if (op.timeoutTimer) {
      clearTimeout(op.timeoutTimer);
      op.timeoutTimer = null;
    }
  }

  function findOp(token) {
    var i;
    for (i = 0; i < ops.length; i++) {
      if (ops[i].token === token) return ops[i];
    }
    return null;
  }

  function removeOp(token) {
    var i;
    for (i = 0; i < ops.length; i++) {
      if (ops[i].token === token) {
        clearOpTimers(ops[i]);
        ops.splice(i, 1);
        return true;
      }
    }
    return false;
  }

  function begin(opts) {
    opts = opts || {};
    var token = opts.id != null ? String(opts.id) : "hs-load-" + ++seq;
    var existing = findOp(token);
    if (existing) {
      update(token, opts);
      return token;
    }
    var delay = opts.delayMs != null ? Number(opts.delayMs) : DELAY_MS;
    if (!isFinite(delay) || delay < 0) delay = DELAY_MS;
    var timeout = opts.timeoutMs != null ? Number(opts.timeoutMs) : DEFAULT_TIMEOUT_MS;
    if (!isFinite(timeout) || timeout <= 0) timeout = DEFAULT_TIMEOUT_MS;

    var op = {
      token: token,
      label: opts.label || "Loading…",
      done: opts.done,
      total: opts.total,
      pct: opts.pct,
      startedAt: Date.now(),
      showTimer: null,
      timeoutTimer: null,
      revealed: false
    };
    ops.push(op);

    op.showTimer = setTimeout(function () {
      op.showTimer = null;
      if (!findOp(token)) return;
      op.revealed = true;
      showOverlay();
      paint();
    }, delay);

    op.timeoutTimer = setTimeout(function () {
      op.timeoutTimer = null;
      /* Safety net: never leave the overlay hung. */
      end(token);
    }, timeout);

    /* Tests may force immediate reveal. */
    if (global.__HS_LOADING_FORCE || delay === 0) {
      clearTimeout(op.showTimer);
      op.showTimer = null;
      op.revealed = true;
      showOverlay();
      paint();
    }

    return token;
  }

  function update(token, opts) {
    var op = findOp(token);
    if (!op || !opts) return;
    if (opts.label != null) op.label = String(opts.label);
    if (opts.done != null) op.done = Number(opts.done);
    if (opts.total != null) op.total = Number(opts.total);
    if (opts.pct != null) op.pct = Number(opts.pct);
    paint();
  }

  function end(token) {
    if (!removeOp(token)) return;
    var splash = activeSplash();
    if (splash) splash.removeAttribute("data-hs-loading-active");
    if (!ops.length) {
      hideOverlay(false);
      return;
    }
    paint();
  }

  function endAll() {
    while (ops.length) {
      clearOpTimers(ops[0]);
      ops.shift();
    }
    var splash = activeSplash();
    if (splash) splash.removeAttribute("data-hs-loading-active");
    hideOverlay(false);
  }

  function run(work, opts) {
    opts = opts || {};
    var token = begin(opts);
    var p;
    try {
      p = typeof work === "function" ? work(token) : work;
    } catch (err) {
      end(token);
      return Promise.reject(err);
    }
    return Promise.resolve(p).then(
      function (value) {
        end(token);
        return value;
      },
      function (err) {
        end(token);
        throw err;
      }
    );
  }

  /* Track SW fill-assets / ensure-apps progress when a MessageChannel port is used. */
  function trackServiceWorkerFill(opts) {
    opts = opts || {};
    if (!global.navigator || !global.navigator.serviceWorker) {
      return Promise.resolve({ ok: false, skipped: true });
    }
    var label = opts.label || "Caching offline assets…";
    /* One shared id so concurrent ensure-apps callers share one overlay op. */
    var token = begin({
      id: "hs-sw-fill",
      label: label,
      delayMs: opts.delayMs,
      timeoutMs: opts.timeoutMs != null ? opts.timeoutMs : 60000
    });
    return navigator.serviceWorker.ready
      .then(function () {
        var ctl = navigator.serviceWorker.controller;
        if (!ctl) {
          end(token);
          return { ok: false, skipped: true };
        }
        return new Promise(function (resolve) {
          var ch = new MessageChannel();
          var settled = false;
          function finish(result) {
            if (settled) return;
            settled = true;
            end(token);
            resolve(result || { ok: true });
          }
          ch.port1.onmessage = function (ev) {
            var data = (ev && ev.data) || {};
            if (data.type === "fill-progress") {
              update(token, {
                label: label,
                done: data.done,
                total: data.total
              });
              return;
            }
            finish(data);
          };
          try {
            ctl.postMessage({ type: opts.type || "ensure-apps" }, [ch.port2]);
          } catch (e) {
            finish({ ok: false, error: true });
          }
        });
      })
      .catch(function () {
        end(token);
        return { ok: false };
      });
  }

  HS.loading = {
    DELAY_MS: DELAY_MS,
    DEFAULT_TIMEOUT_MS: DEFAULT_TIMEOUT_MS,
    begin: begin,
    update: update,
    end: end,
    endAll: endAll,
    run: run,
    trackServiceWorkerFill: trackServiceWorkerFill,
    isVisible: function () {
      if (visible && root && !root.hidden && root.classList.contains("is-on")) return true;
      var splash = activeSplash();
      return !!(splash && splash.getAttribute("data-hs-loading-active") === "1");
    },
    activeCount: function () {
      return ops.length;
    },
    _ops: function () {
      return ops.slice();
    }
  };

  global.addEventListener("pagehide", endAll);
  global.addEventListener("beforeunload", endAll);
})(window);
