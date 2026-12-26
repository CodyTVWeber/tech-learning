import { test, expect } from "@playwright/test";

const BASE = "/tech-learning/homeschool/";

const APPS = [
  { id: "art", buddy: ".studio-buddy, .chameleon", manifest: "manifest.webmanifest", cache: /hs-art-v25/ },
  { id: "bible", buddy: ".lion-buddy", manifest: "manifest.webmanifest", cache: /hs-bible-v25/ },
  { id: "drums", buddy: ".drum-buddy", manifest: "manifest.webmanifest", cache: /hs-drums-v50/ },
  { id: "geography", buddy: ".geo-falcon", manifest: "manifest.webmanifest", cache: /hs-geography-v25/ },
  { id: "history", buddy: ".history-buddy", manifest: "manifest.webmanifest", cache: /hs-history-v24/ },
  { id: "math", buddy: ".math-buddy", manifest: "manifest.webmanifest", cache: /hs-math-v28/ },
  { id: "movement", buddy: ".cheetah-buddy", manifest: "manifest.webmanifest", cache: /hs-movement-v25/ },
  { id: "reading", buddy: ".owl-buddy", manifest: "manifest.webmanifest", cache: /hs-reading-v26/ },
  { id: "science", buddy: ".science-buddy", manifest: "manifest.json", cache: /hs-science-v21/ },
  { id: "singing", buddy: ".choir-buddy", manifest: "manifest.webmanifest", cache: /hs-singing-v22/ }
];

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
      localStorage.setItem("hs.band", "early");
    } catch (e) {}
  });
  await page.emulateMedia({ reducedMotion: "no-preference" });
});

for (const app of APPS) {
  test(`${app.id}: PWA icons are mascot PNGs and lead mascot stays still`, async ({ page }) => {
    await page.goto(BASE + `apps/${app.id}/index.html?band=early`, { waitUntil: "load" });

    const head = await page.evaluate(() => {
      const icons = Array.from(document.querySelectorAll('link[rel="icon"]')).map((el) => el.getAttribute("href") || "");
      const apple = document.querySelector('link[rel="apple-touch-icon"]');
      const manifest = document.querySelector('link[rel="manifest"]');
      return {
        icons,
        apple: apple && apple.getAttribute("href"),
        manifest: manifest && manifest.getAttribute("href")
      };
    });
    expect(head.manifest).toMatch(new RegExp(app.manifest.replace(".", "\\.")));
    expect(head.icons.some((h) => /icons\/icon-192\.png/.test(h))).toBe(true);
    expect(head.icons.some((h) => /icons\/icon-512\.png/.test(h))).toBe(true);
    expect(head.apple).toMatch(/icons\/apple-touch-icon\.png/);
    expect(head.icons.some((h) => /\.svg(\?|$)/i.test(h))).toBe(false);
    expect(head.apple && /\.svg(\?|$)/i.test(head.apple)).toBe(false);

    const iconInfo = await page.evaluate(async () => {
      const url = new URL("./icons/icon-192.png", location.href).href;
      const res = await fetch(url);
      const buf = await res.arrayBuffer();
      const bytes = new Uint8Array(buf);
      const pngSig = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
      const blob = new Blob([buf], { type: "image/png" });
      const bmp = await createImageBitmap(blob);
      return { ok: res.ok, pngSig, width: bmp.width, height: bmp.height, bytes: buf.byteLength };
    });
    expect(iconInfo.ok).toBe(true);
    expect(iconInfo.pngSig).toBe(true);
    expect(iconInfo.width).toBe(192);
    expect(iconInfo.height).toBe(192);
    expect(iconInfo.bytes).toBeGreaterThan(2000);

    const man = await page.evaluate(async () => {
      const link = document.querySelector('link[rel="manifest"]');
      const json = await (await fetch(link.href)).json();
      return {
        iconSrcs: (json.icons || []).map((i) => i.src),
        purposes: (json.icons || []).map((i) => i.purpose)
      };
    });
    expect(man.iconSrcs.every((s) => /icons\/(icon|maskable)-\d+\.png/.test(s))).toBe(true);
    expect(man.purposes).toContain("any");
    expect(man.purposes).toContain("maskable");
    expect(man.iconSrcs.some((s) => /\.svg(\?|$)/i.test(s))).toBe(false);
    expect(man.iconSrcs.length).toBeGreaterThanOrEqual(4);

    const extraIcons = await page.evaluate(async () => {
      const files = [
        "./icons/icon-512.png",
        "./icons/maskable-192.png",
        "./icons/maskable-512.png",
        "./icons/apple-touch-icon.png",
      ];
      const out = [];
      for (const rel of files) {
        const res = await fetch(new URL(rel, location.href).href);
        const buf = await res.arrayBuffer();
        const bytes = new Uint8Array(buf);
        const pngSig = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
        out.push({ rel, ok: res.ok, pngSig, bytes: buf.byteLength });
      }
      return out;
    });
    for (const row of extraIcons) {
      expect(row.ok, app.id + " " + row.rel).toBe(true);
      expect(row.pngSig, app.id + " " + row.rel + " png").toBe(true);
      expect(row.bytes, app.id + " " + row.rel + " size").toBeGreaterThan(1500);
    }

    const swText = await page.evaluate(async () => {
      const res = await fetch(new URL("./sw.js", location.href).href, { cache: "reload" });
      return res.text();
    });
    expect(swText).toMatch(app.cache);

    const buddy = page.locator(app.buddy).first();
    const buddyCount = await page.locator(app.buddy).count();
    if (buddyCount > 0) {
      await expect(buddy).toBeVisible();
      const motion = await buddy.evaluate((el) => {
        const s = getComputedStyle(el);
        return { animation: s.animationName, transform: s.transform };
      });
      expect(motion.animation === "none" || motion.animation === "").toBeTruthy();
      expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(motion.transform);
    }
  });
}
