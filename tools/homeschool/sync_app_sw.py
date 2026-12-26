#!/usr/bin/env python3
"""Write identical shell+background-fill service workers for each homeschool app.

Install caches the app shell only. Activate (and ensure-apps / fill-assets
messages) fill every remaining assets.json URL in small concurrent batches.
Fetch is cache-first with network write-through.
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APPS = ROOT / "homeschool" / "apps"

# Bump targets for this change (shared >500ms loading overlay).
# drums past main's v50 cover bump so clients pick up fill-progress SW.
CACHE_NAMES = {
    "art": "hs-art-v27",
    "bible": "hs-bible-v27",
    "drums": "hs-drums-v52",
    "geography": "hs-geography-v27",
    "history": "hs-history-v26",
    "math": "hs-math-v30",
    "movement": "hs-movement-v27",
    "reading": "hs-reading-v28",
    "science": "hs-science-v23",
    "singing": "hs-singing-v24",
}

SW_TEMPLATE = r"""/* Standalone cache for __TITLE__. Shell on install; full assets.json fills in background. */
const CACHE = "__CACHE__";
const CACHE_PREFIX = "__PREFIX__";
const BASE = new URL("./", self.location);
const BATCH = 6;

let fillPromise = null;
let fillPorts = [];

function toUrl(rel) {
  return new URL(rel, BASE).href;
}

function postFill(msg) {
  for (let i = 0; i < fillPorts.length; i++) {
    try {
      fillPorts[i].postMessage(msg);
    } catch (e) {}
  }
}

function isShellRel(rel) {
  const path = String(rel || "").split("?")[0];
  if (/\.(html|css|js|json|webmanifest|svg|woff2)$/i.test(path)) return true;
  if (/(^|\/)icons\//i.test(path)) return true;
  if (/pwa-install\.(css|js)$/i.test(path)) return true;
  if (/mascot-session\.(css|js)$/i.test(path)) return true;
  if (/loading\.(css|js)$/i.test(path)) return true;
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

async function cacheUrls(urls, onProgress) {
  const cache = await caches.open(CACHE);
  let done = 0;
  const total = urls.length;
  for (let i = 0; i < urls.length; i += BATCH) {
    const chunk = urls.slice(i, i + BATCH);
    await Promise.all(
      chunk.map(function (u) {
        return putOne(cache, u);
      })
    );
    done = Math.min(total, i + chunk.length);
    if (typeof onProgress === "function") {
      try {
        onProgress({ done: done, total: total });
      } catch (e) {}
    }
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

async function fillRemaining(progressPort) {
  if (progressPort) fillPorts.push(progressPort);
  if (fillPromise) return fillPromise;
  fillPromise = (async function () {
    try {
      const all = await loadAssetList();
      const missing = await missingUrls(all);
      function report(done, total) {
        postFill({
          type: "fill-progress",
          done: done,
          total: total,
        });
      }
      if (missing.length) {
        report(0, missing.length);
        await cacheUrls(missing, function (p) {
          report(p.done, p.total);
        });
      } else {
        report(all.length, all.length);
      }
      const result = { ok: true, total: all.length, filled: missing.length };
      /* Final result must post before ports are cleared in finally. */
      postFill(result);
      return result;
    } catch (e) {
      const result = { ok: false };
      postFill(result);
      return result;
    } finally {
      fillPromise = null;
      fillPorts = [];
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
    const port = event.ports && event.ports[0] ? event.ports[0] : null;
    event.waitUntil(fillRemaining(port));
  }
});
"""

TITLES = {
    "art": "Harbor Studio",
    "bible": "Hillside Bible",
    "drums": "Drum Line Shed",
    "geography": "Expedition Atlas",
    "history": "Time-Travel Train",
    "math": "Chart Voyage",
    "movement": "Circus Parade",
    "reading": "Garden Reading",
    "science": "Field Expedition",
    "singing": "Choir Loft",
}


def prefix_for(cache: str) -> str:
    m = re.match(r"^(hs-[a-z]+-)", cache)
    return m.group(1) if m else "hs-"


def write_sw(app_id: str, cache: str) -> Path:
    path = APPS / app_id / "sw.js"
    text = (
        SW_TEMPLATE.replace("__TITLE__", TITLES.get(app_id, app_id))
        .replace("__CACHE__", cache)
        .replace("__PREFIX__", prefix_for(cache))
    )
    path.write_text(text, encoding="utf-8")
    return path


def check_sw(app_id: str) -> list[str]:
    """Return problems if sw.js is missing the shell+background-fill contract."""
    path = APPS / app_id / "sw.js"
    errors = []
    if not path.is_file():
        return [f"{app_id}: missing sw.js"]
    text = path.read_text(encoding="utf-8")
    for needle in (
        "isShellRel",
        "fillRemaining",
        "BATCH",
        "ensure-apps",
        "fill-assets",
        'cache: "reload"',
        "ignoreSearch",
    ):
        if needle not in text:
            errors.append(f"{app_id}: sw.js missing {needle}")
    if "assets.json" not in text:
        errors.append(f"{app_id}: sw.js must read assets.json")
    return errors


def main(argv: list[str]) -> int:
    check_only = "--check" in argv
    errors: list[str] = []
    for app_id, cache in CACHE_NAMES.items():
        app_dir = APPS / app_id
        if not (app_dir / "assets.json").is_file():
            errors.append(f"{app_id}: missing assets.json")
            continue
        if check_only:
            errors.extend(check_sw(app_id))
            expected = cache
            text = (app_dir / "sw.js").read_text(encoding="utf-8") if (app_dir / "sw.js").is_file() else ""
            if expected not in text:
                errors.append(f"{app_id}: sw.js CACHE should be {expected}")
            continue
        write_sw(app_id, cache)
        print(f"wrote {app_id}/sw.js ({cache})")
    if check_only:
        for app_dir in sorted(APPS.iterdir()):
            if (app_dir / "assets.json").is_file() and app_dir.name not in CACHE_NAMES:
                errors.append(f"{app_dir.name}: not listed in sync_app_sw CACHE_NAMES")
    if errors:
        print("sync_app_sw problems:")
        for e in errors:
            print(" -", e)
        return 1
    if check_only:
        print("sync_app_sw: ok (%d apps)" % len(CACHE_NAMES))
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
