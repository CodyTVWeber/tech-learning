(function (global) {
  const HS = (global.HS = global.HS || {});
  const APP_ID = /^[a-z0-9-]+$/;

  function rewriteIn(el, base) {
    ["src", "href", "poster"].forEach(function (attr) {
      const v = el.getAttribute(attr);
      if (!v) return;
      if (/^(data:|blob:|https?:|javascript:|mailto:|#)/i.test(v)) return;
      el.setAttribute(attr, new URL(v, base).href);
    });
  }

  function rewriteTree(root, base) {
    root.querySelectorAll("[src],[href],[poster]").forEach(function (n) {
      rewriteIn(n, base);
    });
  }

  HS.url = function url(path) {
    const base = document.documentElement.dataset.appBase || "./";
    return new URL(path, base).href;
  };

  function markRunner() {
    HS.inRunner = true;
    document.documentElement.dataset.runner = "1";
    document.documentElement.classList.add("hs-runner");
  }

  function learnerFolder() {
    const parts = global.location.pathname.split("/").filter(Boolean);
    const i = parts.lastIndexOf("play.html");
    if (i > 0) return decodeURIComponent(parts[i - 1]);
    return decodeURIComponent(parts[parts.length - 1] || "");
  }

  HS.runApp = async function runApp() {
    markRunner();
    const params = new URLSearchParams(global.location.search);
    const id = params.get("app") || "";
    const root = document.getElementById("app-root");
    const load = HS.loading;
    const loadToken = load
      ? load.begin({ id: "hs-run-app", label: "Opening lesson…", timeoutMs: 30000 })
      : null;
    function endLoad() {
      if (load && loadToken) load.end(loadToken);
    }
    if (!APP_ID.test(id)) {
      endLoad();
      if (HS.mountChrome) HS.mountChrome({ title: "Lesson", homeHref: "./" });
      root.innerHTML = "<p>Pick a lesson from Home.</p>";
      return;
    }
    /* So HS.loading can resolve ../apps/<id>/assets/mascot/ while the shell loads. */
    document.documentElement.setAttribute("data-hs-app", id);
    HS.subject = id;
    const stages = HS.fetchJson ? await HS.fetchJson(new URL("../stages.json", global.location.href)) : null;
    const me = stages && (stages.stages || []).find(function (s) {
      return s.folder === learnerFolder();
    });
    if (me && me.subjects && (!me.subjects[id] || me.subjects[id] === "none")) {
      // History and geography stay on the kit page when omitted.
      // Reading and the other none subjects stay on the quiet care page, with no app fetch.
      const omittedKit = id === "history" || id === "geography";
      endLoad();
      if (HS.mountChrome) {
        HS.mountChrome(
          omittedKit
            ? { title: "Lesson", homeHref: "./" }
            : {
                title: me.displayName || "Home",
                sub: (me.label || "") + (me.ageBand ? " · " + me.ageBand : ""),
                homeHref: "./",
              }
        );
      }
      root.innerHTML = omittedKit
        ? "<p>That lesson is not on this device yet. Try again after it has been added.</p>"
        : HS.notOnThisHomeHtml
          ? HS.notOnThisHomeHtml()
          : "<p>Not on this home.</p>";
      return;
    }
    if (load && loadToken) load.update(loadToken, { label: "Loading lessons…" });
    const appBase = new URL("../apps/" + id + "/", global.location.href).href;
    const index =
      (HS.fetchJson && (await HS.fetchJson(new URL("../apps-index.json", global.location.href)))) ||
      { apps: [] };
    const listed = (index.apps || []).indexOf(id) !== -1;
    if (!listed) {
      endLoad();
      if (HS.mountChrome) HS.mountChrome({ title: "Lesson", homeHref: "./" });
      root.innerHTML =
        "<p>That lesson is not on this device yet. Try again after it has been added.</p>";
      return;
    }
    const assets = HS.fetchJson ? await HS.fetchJson(appBase + "assets.json") : null;
    if (!assets) {
      endLoad();
      if (HS.mountChrome) HS.mountChrome({ title: "Lesson", homeHref: "./" });
      root.innerHTML =
        "<p>That lesson is not on this device yet. Try again after it has been added.</p>";
      return;
    }
    let band = params.get("band");
    if (!band || HS.BANDS.indexOf(band) === -1) {
      band = me ? HS.bandFor(me) : HS.getBand();
    }
    if (band) {
      HS.setBand(band);
      if (params.get("band") !== band) {
        const next = new URL(global.location.href);
        next.searchParams.set("band", band);
        global.history.replaceState({}, "", next);
      }
    }
    HS.subject = assets.id || id;
    HS.appBase = appBase;
    HS.band = band;
    document.documentElement.dataset.appBase = appBase;
    document.documentElement.dataset.subject = HS.subject;
    document.documentElement.dataset.band = band || "";

    HS.mountChrome({
      title: assets.title || assets.shortTitle || id,
      sub: "Band: " + band,
      homeHref: "./",
    });

    if (load && loadToken) load.update(loadToken, { label: "Loading assets…" });
    const html = await (await fetch(appBase + "index.html")).text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    const appTitle = doc.querySelector("title");
    if (appTitle) document.title = appTitle.textContent + " · Home";

    doc.querySelectorAll("link[rel='stylesheet']").forEach(function (link) {
      const href = link.getAttribute("href");
      if (!href) return;
      const el = document.createElement("link");
      el.rel = "stylesheet";
      el.href = new URL(href, appBase).href;
      document.head.appendChild(el);
    });

    const dest = document.createElement("div");
    dest.innerHTML = doc.body ? doc.body.innerHTML : "";
    rewriteTree(dest, appBase);
    dest.querySelectorAll("script").forEach(function (s) {
      s.remove();
    });
    /* Drop app splash markup inside the runner — kit chrome owns the shell. */
    dest.querySelectorAll("#hs-mascot-splash, [data-hs-splash]").forEach(function (n) {
      n.remove();
    });
    root.replaceChildren.apply(root, dest.childNodes);

    const scripts = Array.from(doc.querySelectorAll("script"));
    const scriptTotal = scripts.length || 1;
    for (let i = 0; i < scripts.length; i++) {
      const src = scripts[i].getAttribute("src");
      if (load && loadToken) {
        load.update(loadToken, {
          label: "Loading assets…",
          done: i,
          total: scriptTotal,
        });
      }
      await new Promise(function (resolve, reject) {
        const el = document.createElement("script");
        if (scripts[i].type) el.type = scripts[i].type;
        if (src) {
          el.src = new URL(src, appBase).href;
          el.onload = resolve;
          el.onerror = function () {
            reject(new Error("Failed to load " + el.src));
          };
          document.body.appendChild(el);
        } else {
          el.textContent = scripts[i].textContent;
          document.body.appendChild(el);
          resolve();
        }
      });
    }
    endLoad();
  };

  document.addEventListener("DOMContentLoaded", function () {
    if (!document.body.classList.contains("hs-play")) return;
    HS.registerPWA({ swUrl: "./sw.js", scope: "./", ensureApps: false });
    HS.runApp().catch(function (err) {
      console.error(err);
      if (HS.loading) HS.loading.endAll();
      const root = document.getElementById("app-root");
      if (root) root.innerHTML = "<p>Could not open that lesson.</p>";
    });
  });
})(window);
