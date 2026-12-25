import { test, expect } from "@playwright/test";

const BASE = "/tech-learning/homeschool/";

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(msg.text());
  });
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

async function openFresh(page) {
  await page.goto(BASE + "apps/science/index.html?band=early", { waitUntil: "load" });
  await page.waitForFunction(() => window.__scienceReady);
}

test.describe("science onboarding, winding journey, and celebrations", () => {
  test("first visit shows skippable onboarding with waving mascot", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openFresh(page);
    await expect(page.locator("#onboard")).toBeVisible();
    await expect(page.locator(".science-buddy.is-wave")).toBeVisible();
    await expect(page.locator(".science-buddy.is-wave")).toHaveAttribute("src", /assets\/mascot\/wave\.png/);
    await expect(page.locator(".science-buddy.is-wave")).toHaveAttribute("alt", "Otter field buddy");
    await expect(page.locator("#onboard-skip")).toBeVisible();
    await expect(page.locator("#journey")).toBeHidden();
    await page.locator("#onboard-next").click();
    await expect(page.locator(".goal-card")).toHaveCount(3);
    await page.locator('.goal-card[data-goal="5"]').click();
    await expect(page.locator("#skill-new")).toBeVisible();
    await expect(page.locator("#skill-walked")).toBeVisible();
    await page.locator("#onboard-skip").click();
    await expect(page.locator("#journey")).toBeVisible();
    const stored = await page.evaluate(() => window.ScienceJourney.read(JSON.parse(localStorage.getItem("hs.progress.standalone.science") || "{}")));
    expect(stored.onboarded).toBe(true);
    expect(errors).toEqual([]);
  });

  test("brand new skill lands on the scenic Journey", async ({ page }) => {
    await openFresh(page);
    await page.locator("#onboard-next").click();
    await page.locator('.goal-card[data-goal="3"]').click();
    await page.locator("#skill-new").click();
    await expect(page.locator("#journey")).toBeVisible();
    await expect(page.locator(".journey-path")).toBeVisible();
    await expect(page.locator(".journey-mascot .science-buddy")).toBeVisible();
  });

  test("walked-before skill starts placement test-out", async ({ page }) => {
    await openFresh(page);
    await page.locator("#onboard-next").click();
    await page.locator('.goal-card[data-goal="10"]').click();
    await page.locator("#skill-walked").click();
    await expect(page.locator("#celebrate-testout")).toBeVisible();
    await expect(page.locator("#celebrate-testout .science-buddy.is-wave")).toBeVisible();
    await page.locator("#celebrate-testout .btn-primary").click();
    await expect(page.locator("#view-habitat.on, #view-habitats.on")).toBeVisible();
  });

  test("returning visit lands on winding Journey with mascot", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.standalone.science", JSON.stringify({
        band: "early",
        journey: { onboarded: true, introSeen: true, dailyGoal: 5, skill: "new", done: {} }
      }));
    });
    await openFresh(page);
    await expect(page.locator("#journey")).toBeVisible();
    await expect(page.locator("#onboard")).toBeHidden();
    await expect(page.locator(".journey-path")).toBeVisible();
    await expect(page.locator(".journey-unit").first()).toBeVisible();
    await expect(page.locator(".journey-node.is-active .start-pill")).toBeVisible();
    await expect(page.locator(".journey-mascot .science-buddy")).toBeVisible();
    await expect(page.locator(".journey-mascot .science-buddy")).toHaveAttribute("src", /assets\/mascot\/sit\.png/);
    const mascotBox = await page.locator(".journey-mascot").boundingBox();
    const pastBox = await page.locator("#journey-history").boundingBox();
    const unitBox = await page.locator(".journey-unit[data-unit='0'] .unit-banner").boundingBox();
    expect(mascotBox && pastBox && unitBox).toBeTruthy();
    expect(mascotBox.y + mascotBox.height).toBeLessThanOrEqual(unitBox.y + 8);
    await expect(page.locator(".journey-node.is-locked").first()).toBeVisible();
    await page.locator(".journey-node.is-locked .node-btn").first().click();
    await expect(page.locator("#gate-hint")).toBeVisible();
    await expect(page.locator(".testout-btn").first()).toBeVisible();
    const anim = await page.locator(".science-buddy").first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return { name: cs.animationName, transform: cs.transform };
    });
    expect(anim.name === "none" || anim.name === "").toBe(true);
  });

  test("active practice stays uncluttered and a first stamp cheers", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.standalone.science", JSON.stringify({
        band: "early",
        journey: { onboarded: true, introSeen: true, done: {} }
      }));
    });
    await openFresh(page);
    await page.locator(".journey-node.is-active .node-btn").click();
    await expect(page.locator("#view-habitats.on")).toBeVisible();
    await expect(page.locator("#view-habitats .science-buddy")).toHaveCount(0);
    await page.locator("#habitat-grid .card").first().click();
    await expect(page.locator("#view-habitat.on")).toBeVisible();
    await expect(page.locator("#view-habitat .science-buddy")).toHaveCount(0);
    await page.locator("#habitat-finds .card").first().click();
    await page.locator("[data-act='collect']").click();
    await page.locator(".tabs-home button", { hasText: "Map" }).click();
    await expect(page.locator("#celebrate-lesson, #celebrate-unit")).toBeVisible();
    await expect(page.locator("#celebrate-lesson .science-buddy.is-cheer, #celebrate-unit .science-buddy.is-celebrate")).toBeVisible();
  });

  test("history shows Otter and a retry pose after a low score", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.standalone.science", JSON.stringify({
        band: "early",
        journey: { onboarded: true, introSeen: true, done: { "trail-start": true } },
        history: {
          recent: [{
            at: "2026-12-01T12:00:00.000Z",
            day: "2026-12-01",
            id: "trail-tissue",
            title: "Four types of tissue",
            kind: "quiz",
            hit: 0,
            need: 4,
            score: 0,
            passed: false
          }],
          best: {}
        }
      }));
    });
    await openFresh(page);
    await page.locator("#journey-history").click();
    await expect(page.locator("#view-history.on")).toBeVisible();
    await expect(page.locator("#history-mascot .science-buddy.is-encourage")).toBeVisible();
    await expect(page.locator("#hist-focus")).toBeVisible();
  });
});
