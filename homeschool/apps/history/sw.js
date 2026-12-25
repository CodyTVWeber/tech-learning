var CACHE = "hs-history-v15";
var ASSETS = [
  "./",
  "../../kit/pwa-install.css",
  "../../kit/pwa-install.js",
  "./index.html",
  "./css/train.css",
  "./js/audio.js",
  "./js/progress.js",
  "./js/content-stations.js",
  "./js/content-quizzes.js",
  "./js/content-extra.js",
  "./js/journey.js",
  "./js/mascot.js",
  "./js/app.js",
  "./assets.json",
  "./images.json",
  "./images/hero-station.jpg",
  "./images/tickets.jpg",
  "./images/stamp-album.jpg",
  "./images/wheels-steam.jpg",
  "./images/lantern.jpg",
  "./images/sailing-ship.jpg",
  "./images/civic-hall.jpg",
  "./assets/mascot/sit.png",
  "./assets/mascot/wave.png",
  "./assets/mascot/cheer.png",
  "./assets/mascot/celebrate.png",
  "./assets/mascot/encourage.png",
  "./assets/mascot/guests/badger/sit.png",
  "./assets/mascot/guests/badger/wave.png",
  "./assets/mascot/guests/badger/cheer.png",
  "./assets/mascot/guests/badger/celebrate.png",
  "./assets/mascot/guests/badger/encourage.png",
  "./assets/mascot/guests/tortoise/sit.png",
  "./assets/mascot/guests/tortoise/cheer.png",
  "./assets/mascot/guests/tortoise/celebrate.png"
];

self.addEventListener("install", function (event) {
  event.waitUntil(
    (async function () {
      const cache = await caches.open(CACHE);
      for (let i = 0; i < ASSETS.length; i++) {
        try {
          const url = new URL(ASSETS[i], self.location).href;
          const res = await fetch(url, { cache: "reload" });
          if (res.ok) await cache.put(url, res.clone());
        } catch (e) {}
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () {
      return self.clients.claim();
    })
  );
});

self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "skip-waiting") self.skipWaiting();
});
self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(event.request).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
        return res;
      }).catch(function () {
        if (event.request.mode === "navigate") return caches.match("./index.html", { ignoreSearch: true });
        return caches.match(event.request, { ignoreSearch: true });
      });
    })
  );
});
