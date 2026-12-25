const CACHE = "hs-bible-v16";
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async function () {
      const assets = await (await fetch("assets.json", { cache: "reload" })).json();
      const cache = await caches.open(CACHE);
      const files = assets.files || [];
      for (let i = 0; i < files.length; i++) {
        try {
          const url = new URL(files[i], self.location).href;
          const res = await fetch(url, { cache: "reload" });
          if (res.ok) await cache.put(url, res.clone());
        } catch (e) {}
      }
      await self.skipWaiting();
    })()
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k.startsWith("hs-bible-") && k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "skip-waiting") self.skipWaiting();
});
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then((hit) => hit || fetch(event.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(event.request, copy));
      return res;
    }).catch(() => event.request.mode === "navigate"
      ? caches.match("./index.html", { ignoreSearch: true })
      : caches.match(event.request, { ignoreSearch: true })))
  );
});
