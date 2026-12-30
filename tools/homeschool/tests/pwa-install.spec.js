import { test, expect } from "@playwright/test";
import { BASE, PWA_DISMISS_KEY, assertNoHorizontalOverflow, waitForSplashGone } from "./helpers.js";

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

const MENU_OPENERS = {
  art: "#menu-btn",
  bible: ".menu-btn-mast",
  drums: "#menu",
  geography: ".menu-btn",
  history: "#desk-menu-btn",
  math: "#math-menu",
  movement: "#menu-btn",
  reading: "#garden-menu",
  science: "#btn-menu",
  singing: "#menu",
};

test.use({ storageState: { cookies: [], origins: [] } });

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
}

function appUrl(app, query) {
  return BASE + "apps/" + app + "/" + (query || "");
}

async function gotoFirstVisit(page, app, extraInit) {
  if (extraInit) await page.addInitScript(extraInit);
  await page.goto(appUrl(app), { waitUntil: "load" });
  await expect(page.locator("#hs-pwa-root")).toBeAttached();
}

async function gotoAppChrome(page, app) {
  await page.goto(appUrl(app, "?band=early"), { waitUntil: "load" });
  await expect(page.locator("#hs-pwa-root")).toBeAttached();
  /* Splash can outlast load after the fast-dismiss path; wait so chrome is tappable. */
  await waitForSplashGone(page, 8000);
  if (app === "drums") {
    await page.waitForFunction(() => window.__drumsReady);
  }
  const opener = MENU_OPENERS[app];
  if (opener) {
    await expect(page.locator(opener).first()).toBeVisible({ timeout: 10000 });
  }
}

async function minTarget(page, locator) {
  const box = await locator.boundingBox();
  expect(box, "target box").toBeTruthy();
  expect(box.height, "height").toBeGreaterThanOrEqual(56);
  expect(box.width, "width").toBeGreaterThanOrEqual(56);
  return box;
}

async function openAppMenu(page, app) {
  const sel = MENU_OPENERS[app];
  await expect(page.locator(sel)).toBeVisible();
  await page.locator(sel).click();
  const slot = page.locator("[data-hs-pwa-slot]").first();
  await expect(slot.locator(".hs-pwa-refresh")).toBeVisible();
  return slot;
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
    await expect(page.locator("#hs-pwa-fallback")).toContainText(/browser menu|Install app|Home screen/i);
    await minTarget(page, page.locator("#hs-pwa-install"));
    await minTarget(page, page.locator("#hs-pwa-dismiss"));
    await expect(page.locator("#hs-pwa-menu-btn")).toHaveCount(0);
    await expect(page.locator(".hs-pwa-fab")).toHaveCount(0);
  }
});

test("dismiss hides the overlay and persists in localStorage", async ({ page }) => {
  await gotoFirstVisit(page, "math");
  await expect(page.locator("#hs-pwa-overlay")).toBeVisible();
  await page.locator("#hs-pwa-dismiss").click();
  await expect(page.locator("#hs-pwa-overlay")).toBeHidden();
  await expect(page.locator("#hs-pwa-menu-btn")).toHaveCount(0);
  const stored = await page.evaluate((key) => localStorage.getItem(key), PWA_DISMISS_KEY);
  expect(stored).toBe("1");
  await page.reload({ waitUntil: "load" });
  await expect(page.locator("#hs-pwa-overlay")).toBeHidden();
  await expect(page.locator("#hs-pwa-menu-btn")).toHaveCount(0);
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
  await page.goto(BASE + "apps/math/?band=early", { waitUntil: "load" });
  await expect(page.locator("#hs-pwa-root")).toBeAttached();
  await expect(page.locator("#hs-pwa-overlay")).toBeHidden();
  await expect(page.locator("#hs-pwa-menu-btn")).toHaveCount(0);
  await openAppMenu(page, "math");
  await expect(page.locator("[data-hs-pwa-slot] .hs-pwa-menu-install")).toBeHidden();
  await expect(page.locator("[data-hs-pwa-slot] .hs-pwa-refresh").first()).toBeVisible();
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

test("each app has one hamburger and Refresh plus Install live in that menu", async ({ page }) => {
  test.setTimeout(180000);
  await page.setViewportSize({ width: 390, height: 844 });
  for (const app of APPS) {
    await page.addInitScript(() => {
      try {
        localStorage.setItem("hs.pwa.install.dismissed", "1");
      } catch (e) {}
    });
    await gotoAppChrome(page, app);
    await expect(page.locator("#hs-pwa-overlay"), app).toBeHidden();
    await expect(page.locator("#hs-pwa-menu-btn"), app).toHaveCount(0);
    await expect(page.locator(".hs-pwa-fab"), app).toHaveCount(0);
    const hamburgers = await page.evaluate(() => {
      const nodes = Array.from(
        document.querySelectorAll(
          "button.menu-btn, button.voyage-menu-btn, button.garden-menu-btn, button.menu-toggle, button#menu, button#menu-btn, button#desk-menu-btn, button#math-menu, button#garden-menu, button#btn-menu, button.menu-btn-mast"
        )
      );
      const seen = new Set();
      return nodes.filter(function (el) {
        if (seen.has(el)) return false;
        seen.add(el);
        const b = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        return b.width > 0 && b.height > 0 && cs.display !== "none" && cs.visibility !== "hidden" && cs.opacity !== "0";
      }).length;
    });
    expect(hamburgers, app + " visible hamburger count").toBe(1);
    const slot = await openAppMenu(page, app);
    const first = slot.locator("button").first();
    await expect(first, app).toHaveClass(/hs-pwa-refresh/);
    await expect(first, app).toHaveText("Refresh");
    await expect(slot.locator(".hs-pwa-menu-install"), app).toHaveText("Install App");
    await minTarget(page, first);
    await minTarget(page, slot.locator(".hs-pwa-menu-install"));
  }
});

test("Refresh is first in the existing menu and reloads after an update check", async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.removeItem("hs.pwa.install.dismissed");
    } catch (e) {}
  });
  await page.goto(BASE + "apps/drums/?band=upper", { waitUntil: "load" });
  await expect(page.locator("#hs-pwa-overlay .hs-pwa-refresh")).toBeVisible();
  await page.locator("#hs-pwa-dismiss").click();
  await expect(page.locator("#hs-pwa-menu-btn")).toHaveCount(0);
  await page.waitForFunction(() => window.__drumsReady);
  const slot = await openAppMenu(page, "drums");
  const first = slot.locator("button").first();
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
  await expect(page.locator("[data-hs-pwa-slot] .hs-pwa-refresh")).toHaveCount(0);
  expect(errors).toEqual([]);
});
