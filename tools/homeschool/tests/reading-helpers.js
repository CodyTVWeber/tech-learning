/** Shared helpers for Garden reading Playwright specs. */

export const READING_BASE = "/tech-learning/homeschool/";

export function seedOnboarded() {
  return `
    try {
      const key = "hs.progress.standalone.reading";
      const cur = JSON.parse(localStorage.getItem(key) || "{}");
      cur.journey = Object.assign({}, cur.journey || {}, {
        onboarded: true,
        introSeen: true,
        dailyGoal: 5,
        skill: "new",
        xp: cur.journey && cur.journey.xp != null ? cur.journey.xp : 0,
        streak: cur.journey && cur.journey.streak != null ? cur.journey.streak : 0,
        history: (cur.journey && cur.journey.history) || [],
        placed: (cur.journey && cur.journey.placed) || {}
      });
      localStorage.setItem(key, JSON.stringify(cur));
    } catch (e) {}
  `;
}

export function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(msg.text());
  });
}

export async function noHorizontalOverflow(page) {
  const { expect } = await import("@playwright/test");
  const box = await page.evaluate(() => {
    const root = document.documentElement;
    const body = document.body;
    return {
      root: root.scrollWidth <= root.clientWidth + 1,
      body: body.scrollWidth <= body.clientWidth + 1,
      inner: root.scrollWidth <= window.innerWidth,
      sw: root.scrollWidth,
      cw: root.clientWidth,
      iw: window.innerWidth,
    };
  });
  expect(box.root, "scrollWidth " + box.sw + " clientWidth " + box.cw).toBe(true);
  expect(box.body).toBe(true);
  expect(box.inner, "scrollWidth " + box.sw + " innerWidth " + box.iw).toBe(true);
}

export async function minTarget(page, selector) {
  const { expect } = await import("@playwright/test");
  const loc = page.locator(selector).first();
  await expect(loc, selector).toBeVisible();
  const box = await loc.boundingBox();
  expect(box, selector).toBeTruthy();
  expect(box.height, selector + " height").toBeGreaterThanOrEqual(56);
  expect(box.width, selector + " width").toBeGreaterThanOrEqual(56);
  return box;
}
