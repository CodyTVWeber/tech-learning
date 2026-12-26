var CACHE = "hs-geography-v17";
var ASSETS = [
  "./",
  "../../kit/pwa-install.css",
  "../../kit/pwa-install.js",
  "./index.html",
  "./css/balloon.css",
  "./js/audio.js",
  "./js/progress.js",
  "./js/geo-data.js",
  "./js/geo-quizzes.js",
  "./js/map.js",
  "./js/mascot.js",
  "./js/journey.js",
  "./js/app.js",
  "./assets.json",
  "./images.json",
  "./images/hero-expedition.svg",
  "./images/hero-balloon.jpg",
  "./images/basket-map.jpg",
  "./images/aerial-usa.jpg",
  "./images/river-aerial.jpg",
  "./images/mountains-aerial.jpg",
  "./images/desert-aerial.jpg",
  "./images/lakes-aerial.jpg",
  "./images/us-chart.svg",
  "./assets/svg/us-chart.svg",
  "./assets/lessons/bays.png",
  "./assets/lessons/canals.png",
  "./assets/lessons/deserts.png",
  "./assets/lessons/far-west.png",
  "./assets/lessons/features-a.png",
  "./assets/lessons/features-b.png",
  "./assets/lessons/great-lakes.png",
  "./assets/lessons/gulf-east.png",
  "./assets/lessons/mid-north.png",
  "./assets/lessons/mid-south.png",
  "./assets/lessons/midwest.png",
  "./assets/lessons/n-appalachians.png",
  "./assets/lessons/native-regions.png",
  "./assets/lessons/new-england.png",
  "./assets/lessons/north-plains.png",
  "./assets/lessons/northwest.png",
  "./assets/lessons/nw-mtns.png",
  "./assets/lessons/ohio-valley.png",
  "./assets/lessons/rivers-east.png",
  "./assets/lessons/rivers-west.png",
  "./assets/lessons/s-appalachians.png",
  "./assets/lessons/south-central.png",
  "./assets/lessons/trails.png",
  "./assets/lessons/west-mtns.png",
  "./assets/mascot/sit.png",
  "./assets/mascot/wave.png",
  "./assets/mascot/cheer.png",
  "./assets/mascot/celebrate.png",
  "./assets/mascot/encourage.png",
  "./assets/mascot/guests/sea-turtle/sit.png",
  "./assets/mascot/guests/sea-turtle/cheer.png",
  "./assets/mascot/guests/sea-turtle/celebrate.png",
  "./assets/mascot/guests/monarch-butterfly/sit.png",
  "./assets/mascot/guests/monarch-butterfly/cheer.png",
  "./assets/mascot/guests/monarch-butterfly/celebrate.png",
  "./assets/mascot/guests/camel/sit.png",
  "./assets/mascot/guests/camel/cheer.png",
  "./assets/mascot/guests/camel/celebrate.png"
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
