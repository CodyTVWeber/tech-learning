/* Standalone cache for Expedition Atlas. Shell on install; full assets.json fills in background. */
const CACHE = "hs-geography-v21";
const CACHE_PREFIX = "hs-geography-";
const BASE = new URL("./", self.location);
const BATCH = 6;

let fillPromise = null;

function toUrl(rel) {
  return new URL(rel, BASE).href;
}

function isShellRel(rel) {
  const path = String(rel || "").split("?")[0];
  if (/\.(html|css|js|json|webmanifest|svg|woff2)$/i.test(path)) return true;
  if (/(^|\/)icons\//i.test(path)) return true;
  if (/pwa-install\.(css|js)$/i.test(path)) return true;
  if (/mascot-session\.(css|js)$/i.test(path)) return true;
  if (/(^|\/)mascot\/(sit|wave|encourage)\.png$/i.test(path)) return true;
  return false;
}

async function putOne(cache, url) {
  try {
    const res = await fetch(url, { cache: "reload" });
    if (res.ok) await cache.put(url, res.clone());
  } catch (e) {}
}

async function loadAssetList() {
  const assets = await (await fetch(toUrl("./assets.json"), { cache: "reload" })).json();
  const files = (assets.files || []).map(function (f) {
    return toUrl(f);
  });
  files.push(toUrl("./"));
  files.push(toUrl("./index.html"));
  return Array.from(new Set(files));
}

async function shellUrls() {
  const assets = await (await fetch(toUrl("./assets.json"), { cache: "reload" })).json();
  const files = (assets.files || []).filter(isShellRel).map(function (f) {
    return toUrl(f);
  });
  files.push(toUrl("./"));
  files.push(toUrl("./index.html"));
  files.push(toUrl("./assets.json"));
  return Array.from(new Set(files));
}

async function cacheUrls(urls) {
  const cache = await caches.open(CACHE);
  for (let i = 0; i < urls.length; i += BATCH) {
    const chunk = urls.slice(i, i + BATCH);
    await Promise.all(
      chunk.map(function (u) {
        return putOne(cache, u);
      })
    );
  }
}

async function missingUrls(all) {
  const cache = await caches.open(CACHE);
  const missing = [];
  for (let i = 0; i < all.length; i++) {
    const hit = await cache.match(all[i], { ignoreSearch: true });
    if (!hit) missing.push(all[i]);
  }
  return missing;
}

async function fillRemaining() {
  if (fillPromise) return fillPromise;
  fillPromise = (async function () {
    try {
      const all = await loadAssetList();
      const missing = await missingUrls(all);
      if (missing.length) await cacheUrls(missing);
      return { ok: true, total: all.length, filled: missing.length };
    } catch (e) {
      return { ok: false };
    } finally {
      fillPromise = null;
    }
  })();
  return fillPromise;
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    (async function () {
      const urls = await shellUrls();
      await cacheUrls(urls);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    (async function () {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter(function (k) {
            return k.indexOf(CACHE_PREFIX) === 0 && k !== CACHE;
          })
          .map(function (k) {
            return caches.delete(k);
          })
      );
      await self.clients.claim();
      await fillRemaining();
    })()
  );
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(
    (async function () {
      const cache = await caches.open(CACHE);
      let hit = await cache.match(event.request);
      if (hit) return hit;
      hit = await cache.match(event.request, { ignoreSearch: true });
      if (hit) return hit;
      if (event.request.mode === "navigate") {
        hit = await cache.match(toUrl("./index.html"));
        if (hit) return hit;
        hit = await cache.match(toUrl("./"));
        if (hit) return hit;
      }
      try {
        const res = await fetch(event.request);
        if (res && res.ok) {
          try {
            await cache.put(event.request, res.clone());
          } catch (e) {}
        }
        return res;
      } catch (e) {
        if (event.request.mode === "navigate") {
          const fallback = await cache.match(toUrl("./index.html"));
          if (fallback) return fallback;
        }
        throw e;
      }
    })()
  );
});

self.addEventListener("message", function (event) {
  const data = event.data || {};
  if (data.type === "skip-waiting") {
    self.skipWaiting();
    return;
  }
  if (data.type === "ensure-apps" || data.type === "fill-assets") {
    event.waitUntil(
      fillRemaining().then(function (result) {
        if (event.ports && event.ports[0]) event.ports[0].postMessage(result || { ok: true });
      })
    );
  }
});
