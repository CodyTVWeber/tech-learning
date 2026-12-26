export async function seedOnboarded(page) {
  await page.addInitScript(() => {
    try {
      const keys = ["hs.progress.drums", "hs.progress.Joey.drums", "hs.progress.standalone.drums"];
      keys.forEach((key) => {
        const raw = localStorage.getItem(key);
        const prog = raw ? JSON.parse(raw) : {};
        prog.journey = Object.assign({ xp: 0, streak: 0, tiers: {}, onboarded: true }, prog.journey || {}, {
          onboarded: true
        });
        localStorage.setItem(key, JSON.stringify(prog));
      });
    } catch (e) {}
  });
}

import { waitForSplashGone } from "./helpers.js";

export async function enterPlayIfNeeded(page) {
  await page.waitForFunction(() => window.__drumsReady);
  /* Loading overlay can still cover pads after __drumsReady — wait so hit tests reach #pad-l/#pad-r. */
  await waitForSplashGone(page, 8000);
  await page.evaluate(() => {
    if (window.__drums && window.__drums.screen && window.__drums.screen() !== "play") {
      window.__drums.enterPlay();
    }
  });
  await waitForSplashGone(page, 8000);
}
