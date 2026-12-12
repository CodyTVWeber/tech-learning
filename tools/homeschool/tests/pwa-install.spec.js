import { test, expect } from "@playwright/test";
import { BASE, PWA_DISMISS_KEY, assertNoHorizontalOverflow } from "./helpers.js";

const APPS = [
  "art",
  "bible",
  "drums",
  "geography",
  "history",
  "math",
  "movement",
  "reading",
  "science",
  "singing",
];

test.use({ storageState: { cookies: [], origins: [] } });

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
}

async function gotoFirstVisit(page, app, extraInit) {
  if (extraInit) await page.addInitScript(extraInit);
  await page.goto(BASE + "apps/" + app + "/", { waitUntil: "load" });
  await expect(page.locator("#hs-pwa-root")).toBeAttached();
}

async function minTarget(page, locator) {
  const box = await locator.boundingBox();
  expect(box, "target box").toBeTruthy();
  expect(box.height, "height").toBeGreaterThanOrEqual(56);
  expect(box.width, "width").toBeGreaterThanOrEqual(56);
  return box;
}

test("first visit shows the install overlay on every standalone app", async ({ page }) => {
  test.setTimeout(180000);
  for (const app of APPS) {
    await gotoFirstVisit(page, app);
    const overlay = page.locator("#hs-pwa-overlay");
    await expect(overlay, app).toBeVisible();
    await expect(page.locator("#hs-pwa-title")).toContainText("Install this app");
    await expect(page.locator("#hs-pwa-dismiss")).toBeVisible();
    await expect(overlay.locator(".hs-pwa-refresh")).toBeVisible();
    await expect(page.locator("#hs-pwa-install")).toBeVisible();
    await expect(page.locator("#hs-pwa-fallback")).toBeVisible();
    await expect(page.locator("#hs-pwa-fallback")).toContainText(/browser menu/);
    await minTarget(page, page.locator("#hs-pwa-install"));
    await minTarget(page, page.locator("#hs-pwa-dismiss"));
  }
});

test("dismiss hides the overlay and persists in localStorage", async ({ page }) => {
  await gotoFirstVisit(page, "math");
  await expect(page.locator("#hs-pwa-overlay")).toBeVisible();
  await page.locator("#hs-pwa-dismiss").click();
  await expect(page.locator("#hs-pwa-overlay")).toBeHidden();
  await expect(page.locator("#hs-pwa-menu-btn")).toBeVisible();
  const stored = await page.evaluate((key) => localStorage.getItem(key), PWA_DISMISS_KEY);
  expect(stored).toBe("1");
  await page.reload({ waitUntil: "load" });
  await expect(page.locator("#hs-pwa-overlay")).toBeHidden();
  await expect(page.locator("#hs-pwa-menu-btn")).toBeVisible();
});

test("standalone display mode auto-hides the overlay", async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.removeItem("hs.pwa.install.dismissed");
    } catch (e) {}
    Object.defineProperty(navigator, "standalone", { configurable: true, get: () => true });
    const real = window.matchMedia.bind(window);
    window.matchMedia = function (query) {
      if (query === "(display-mode: standalone)") {
        return {
          matches: true,
          media: query,
          addListener: function () {},
          removeListener: function () {},
          addEventListener: function () {},
          removeEventListener: function () {},
          dispatchEvent: function () {
            return false;
          },
        };
      }
      return real(query);
    };
  });
  await page.goto(BASE + "apps/math/", { waitUntil: "load" });
  await expect(page.locator("#hs-pwa-root")).toBeAttached();
  await expect(page.locator("#hs-pwa-overlay")).toBeHidden();
  await expect(page.locator("#hs-pwa-menu-btn")).toBeVisible();
  await page.locator("#hs-pwa-menu-btn").click();
  await expect(page.locator("#hs-pwa-panel")).toBeVisible();
  await expect(page.locator("#hs-pwa-menu-install")).toBeHidden();
  await expect(page.locator("#hs-pwa-panel .hs-pwa-refresh")).toBeVisible();
});

test("Android beforeinstallprompt wires a one-tap Install button", async ({ page }) => {
  await gotoFirstVisit(page, "reading");
  await expect(page.locator("#hs-pwa-fallback")).toBeVisible();
  const prompted = await page.evaluate(async () => {
    window.__pwaPrompted = false;
    const ev = new Event("beforeinstallprompt", { cancelable: true, bubbles: true });
    ev.prompt = function () {
      window.__pwaPrompted = true;
      return Promise.resolve();
    };
    ev.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(ev);
    return true;
  });
  expect(prompted).toBe(true);
  await expect(page.locator("#hs-pwa-fallback")).toBeHidden();
  await page.locator("#hs-pwa-install").click();
  await expect.poll(() => page.evaluate(() => window.__pwaPrompted)).toBe(true);
});

test("iOS Safari shows a two-step Add to Home Screen guide", async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.removeItem("hs.pwa.install.dismissed");
    } catch (e) {}
    Object.defineProperty(navigator, "userAgent", {
      configurable: true,
      get: () =>
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    });
    Object.defineProperty(navigator, "platform", { configurable: true, get: () => "iPhone" });
  });
  await page.goto(BASE + "apps/science/", { waitUntil: "load" });
  await expect(page.locator("#hs-pwa-overlay")).toBeVisible();
  await expect(page.locator("#hs-pwa-ios")).toBeVisible();
  await expect(page.locator("#hs-pwa-ios")).toContainText("Share");
  await expect(page.locator("#hs-pwa-ios")).toContainText("Add to Home Screen");
  await expect(page.locator("#hs-pwa-install")).toBeHidden();
  await expect(page.locator(".hs-pwa-step")).toHaveCount(2);
});

test("overlay stays usable on a 320×568 phone with larger text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    document.documentElement.style.fontSize = "24px";
  });
  await gotoFirstVisit(page, "bible");
  await expect(page.locator("#hs-pwa-overlay")).toBeVisible();
  await assertNoHorizontalOverflow(page);
  const overlay = page.locator("#hs-pwa-overlay");
  const canScroll = await overlay.evaluate((el) => getComputedStyle(el).overflowY !== "visible");
  expect(canScroll, "overlay must scroll on a short phone").toBe(true);
  await overlay.evaluate((el) => {
    el.scrollTop = el.scrollHeight;
  });
  await minTarget(page, page.locator("#hs-pwa-install"));
  await minTarget(page, page.locator("#hs-pwa-dismiss"));
  await minTarget(page, page.locator("#hs-pwa-overlay .hs-pwa-refresh"));
});

test("overlay stays usable on a 360×640 phone at 1.25× text", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript(() => {
    document.documentElement.style.fontSize = "20px";
  });
  await gotoFirstVisit(page, "art");
  await expect(page.locator("#hs-pwa-overlay")).toBeVisible();
  await assertNoHorizontalOverflow(page);
  await minTarget(page, page.locator("#hs-pwa-install"));
  await minTarget(page, page.locator("#hs-pwa-dismiss"));
});

test("Refresh is first in the PWA menu and reloads after an update check", async ({ page }) => {
  await gotoFirstVisit(page, "drums");
  await expect(page.locator("#hs-pwa-overlay .hs-pwa-refresh")).toBeVisible();
  await page.locator("#hs-pwa-dismiss").click();
  await expect(page.locator("#hs-pwa-menu-btn")).toBeVisible();
  await minTarget(page, page.locator("#hs-pwa-menu-btn"));
  await page.locator("#hs-pwa-menu-btn").click();
  await expect(page.locator("#hs-pwa-panel")).toBeVisible();
  const first = page.locator("#hs-pwa-panel button").first();
  await expect(first).toHaveClass(/hs-pwa-refresh/);
  await expect(first).toHaveText("Refresh");
  await page.evaluate(() => {
    window.__pwaReloaded = false;
    window.__pwaUpdated = 0;
    window.HsPwa._reload = function () {
      window.__pwaReloaded = true;
    };
    navigator.serviceWorker.getRegistrations = function () {
      return Promise.resolve([
        {
          update: function () {
            window.__pwaUpdated += 1;
            return Promise.resolve();
          },
          waiting: {
            postMessage: function (msg) {
              window.__pwaSkip = msg && msg.type;
            },
          },
        },
      ]);
    };
  });
  await first.click();
  await expect.poll(() => page.evaluate(() => window.__pwaUpdated)).toBe(1);
  await expect.poll(() => page.evaluate(() => window.__pwaSkip)).toBe("skip-waiting");
  await expect.poll(() => page.evaluate(() => window.__pwaReloaded)).toBe(true);
});

test("runner does not show the standalone install overlay", async ({ page }) => {
  const errors = [];
  onErrors(page, errors);
  await page.goto(BASE + "Theo/play.html?app=math&band=primary", { waitUntil: "load" });
  await expect(page.locator("html")).toHaveAttribute("data-runner", "1");
  await expect(page.locator("#hs-pwa-overlay")).toHaveCount(0);
  await expect(page.locator("#hs-pwa-menu-btn")).toHaveCount(0);
  expect(errors).toEqual([]);
});
