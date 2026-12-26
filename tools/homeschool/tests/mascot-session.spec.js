import { test, expect } from "@playwright/test";
import {
  BASE,
  APP_IDS,
  forceWelcomeInit,
  dismissMascotWelcome,
  assertNoHorizontalOverflow,
} from "./helpers.js";

const PHONES = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
];

async function assertStillMascot(page, sel) {
  const el = page.locator(sel).first();
  await expect(el).toBeVisible();
  const motion = await el.evaluate((node) => {
    const s = getComputedStyle(node);
    return { animation: s.animationName, transform: s.transform };
  });
  expect(motion.animation === "none" || motion.animation === "").toBeTruthy();
  expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(motion.transform);
  const src = await el.getAttribute("src");
  expect(src || "").toMatch(/assets\/mascot\/.+\.png/i);
  expect(src || "").not.toMatch(/\.svg(\?|$)/i);
}

test.describe("mascot splash hides after render", () => {
  for (const appId of APP_IDS) {
    test(`${appId}: splash is present then gone`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addInitScript(() => {
        try {
          localStorage.clear();
          localStorage.setItem("hs.pwa.install.dismissed", "1");
          localStorage.setItem("hs.band", "early");
        } catch (e) {}
      });

      await page.goto(BASE + `apps/${appId}/index.html?band=early`, { waitUntil: "domcontentloaded" });
      // Splash may already be fading; either visible now or already removed is fine,
      // but markup/kit must exist at first paint path.
      const hadSplash = await page.evaluate(() => {
        return !!(
          document.getElementById("hs-mascot-splash") ||
          document.querySelector("[data-hs-splash]") ||
          document.getElementById("hs-mascot-splash-critical")
        );
      });
      expect(hadSplash, appId + " splash markup/critical css").toBe(true);

      await page.waitForFunction(() => {
        const splash = document.getElementById("hs-mascot-splash");
        return !splash || splash.classList.contains("is-done") || splash.getAttribute("data-hs-done") === "1";
      }, null, { timeout: 5000 });

      await page.waitForTimeout(400);
      const gone = await page.evaluate(() => {
        const splash = document.getElementById("hs-mascot-splash");
        if (!splash) return true;
        const s = getComputedStyle(splash);
        return s.visibility === "hidden" || s.opacity === "0" || splash.classList.contains("is-done");
      });
      expect(gone, appId + " splash lingering").toBe(true);
      await expect(page.locator("#hs-mascot-welcome")).toHaveCount(0);
    });
  }
});

test.describe("fresh-open mascot greeting", () => {
  for (const appId of APP_IDS) {
    test(`${appId}: greeting once per session with tip + dismiss`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.addInitScript(() => {
        try {
          localStorage.clear();
          localStorage.setItem("hs.pwa.install.dismissed", "1");
          localStorage.setItem("hs.band", "early");
        } catch (e) {}
      });
      await page.addInitScript(forceWelcomeInit());

      await page.goto(BASE + `apps/${appId}/index.html?band=early`, { waitUntil: "load" });
      await page.waitForSelector("#hs-mascot-welcome", { timeout: 5000 });
      await expect(page.locator("#hs-mascot-welcome")).toBeVisible();
      await expect(page.locator("#hs-mascot-welcome-topic")).toBeVisible();
      await expect(page.locator(".hs-mascot-welcome-tip")).not.toHaveText("");
      await assertStillMascot(page, "#hs-mascot-welcome img");
      await expect(page.locator("#hs-mascot-welcome-go")).toBeVisible();

      const tipText = (await page.locator(".hs-mascot-welcome-tip").innerText()).trim();
      expect(tipText.length).toBeGreaterThan(20);

      await dismissMascotWelcome(page);
      await expect(page.locator("#hs-mascot-welcome")).toHaveCount(0);

      await page.reload({ waitUntil: "load" });
      await page.waitForTimeout(500);
      await expect(page.locator("#hs-mascot-welcome")).toHaveCount(0);
    });
  }

  for (const phone of PHONES) {
    for (const appId of ["drums", "math", "reading"]) {
      test(`${appId}: greeting fits ${phone.width}x${phone.height}`, async ({ page }) => {
        await page.setViewportSize(phone);
        await page.addInitScript(() => {
          try {
            localStorage.clear();
            localStorage.setItem("hs.pwa.install.dismissed", "1");
            localStorage.setItem("hs.band", "early");
          } catch (e) {}
        });
        await page.addInitScript(forceWelcomeInit());
        await page.goto(BASE + `apps/${appId}/index.html?band=early`, { waitUntil: "load" });
        await page.waitForSelector("#hs-mascot-welcome", { timeout: 5000 });

        const geometry = await page.evaluate(() => {
          const card = document.querySelector(".hs-mascot-welcome-card");
          const root = document.getElementById("hs-mascot-welcome");
          if (!card || !root) return { ok: false };
          const c = card.getBoundingClientRect();
          const r = root.getBoundingClientRect();
          return {
            ok: true,
            cardWidth: c.width,
            rootWidth: r.width,
            overflowX: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
            cardInside:
              c.left >= r.left - 1 &&
              c.right <= r.right + 1 &&
              c.top >= r.top - 1 &&
              c.bottom <= r.bottom + 1,
          };
        });
        expect(geometry.ok).toBe(true);
        expect(geometry.overflowX, appId + " horizontal overflow").toBe(false);
        expect(geometry.cardInside, appId + " card clipped").toBe(true);
        await assertNoHorizontalOverflow(page);
        await dismissMascotWelcome(page);
      });
    }
  }
});
