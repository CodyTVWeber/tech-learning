import { test, expect } from "@playwright/test";
import { READING_BASE as BASE, seedOnboarded, onErrors } from "./reading-helpers.js";

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
});

test.describe("reading onboarding, winding journey, and owl poses", () => {
  test("first visit shows skippable onboarding with lantern owl", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.goto(BASE + "apps/reading/index.html?band=toddler", { waitUntil: "load" });
    await expect(page.locator("#onboard")).toBeVisible();
    await expect(page.locator(".owl-buddy.is-lantern")).toBeVisible();
    await expect(page.locator(".owl-buddy.is-lantern")).toHaveAttribute("src", /assets\/mascot\/lantern\.png/);
    await expect(page.locator("#onboard-skip")).toBeVisible();
    await expect(page.locator(".garden-sound")).toHaveCount(0);
    const continueBtn = page.locator("#onboard-next");
    await expect(continueBtn).toBeVisible();
    const box = await continueBtn.boundingBox();
    expect(box.width).toBeLessThanOrEqual(300);
    await continueBtn.click();
    await expect(page.locator(".goal-card")).toHaveCount(3);
    await page.locator('.goal-card[data-goal="5"]').click();
    await expect(page.locator("#skill-new")).toBeVisible();
    await expect(page.locator("#skill-played")).toBeVisible();
    await page.locator("#onboard-skip").click();
    await expect(page.locator("#journey")).toBeVisible();
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("hs.progress.standalone.reading") || "{}")
    );
    expect(stored.journey && stored.journey.onboarded).toBe(true);
    expect(errors).toEqual([]);
  });

  test("returning visit lands on winding Journey with stack-books owl", async ({ page }) => {
    await page.addInitScript(seedOnboarded());
    await page.goto(BASE + "apps/reading/index.html?band=early", { waitUntil: "load" });
    await expect(page.locator("#journey")).toBeVisible();
    await expect(page.locator("#onboard")).toHaveCount(0);
    await expect(page.locator(".journey-path")).toBeVisible();
    await expect(page.locator(".journey-unit").first()).toBeVisible();
    await expect(page.locator(".journey-hud #xp-chip")).toBeVisible();
    await expect(page.locator(".journey-hud #streak-flame")).toBeVisible();
    await expect(page.locator("#journey-history")).toBeVisible();
    await expect(page.locator(".journey-mascot .owl-buddy")).toBeVisible();
    await expect(page.locator(".journey-mascot .owl-buddy")).toHaveAttribute("src", /assets\/mascot\/stack-books\.png/);
    await expect(page.locator(".journey-node.is-active .start-pill, .journey-node.is-open .node-btn").first()).toBeVisible();
  });

  test("active drill stays uncluttered without owl", async ({ page }) => {
    await page.addInitScript(seedOnboarded());
    await page.goto(BASE + "apps/reading/index.html?band=toddler", { waitUntil: "load" });
    await page.locator("#go-sounds").click();
    await expect(page.locator(".garden-sound").first()).toBeVisible();
    await expect(page.locator(".owl-buddy")).toHaveCount(0);
    await expect(page.locator(".mascot-wrap")).toHaveCount(0);
  });

  test("locked plot shows encourage owl gate; Past opens history", async ({ page }) => {
    await page.addInitScript(seedOnboarded());
    await page.goto(BASE + "apps/reading/index.html?band=preschool", { waitUntil: "load" });
    await expect(page.locator("#journey")).toBeVisible();
    const locked = page.locator('.journey-node.is-locked .node-btn').first();
    if ((await locked.count()) > 0) {
      await locked.click();
      await expect(page.locator("#gate-hint")).toBeVisible();
      await expect(page.locator(".owl-buddy.is-encourage")).toBeVisible();
      await expect(page.locator(".owl-buddy.is-encourage")).toHaveAttribute("src", /encourage\.png/);
      await page.locator("#gate-back").click();
    }
    await page.locator("#journey-history").click();
    await expect(page.locator("#history")).toBeVisible();
    await expect(page.locator(".owl-buddy")).toBeVisible();
    await page.locator("#hist-home").click();
    await expect(page.locator("#journey")).toBeVisible();
  });

  test("mascot PNGs are not CSS-animated", async ({ page }) => {
    await page.addInitScript(seedOnboarded());
    await page.goto(BASE + "apps/reading/index.html?band=toddler", { waitUntil: "load" });
    const anim = await page.locator(".owl-buddy").first().evaluate((el) => {
      const cs = getComputedStyle(el);
      return { animation: cs.animationName, transform: cs.transform };
    });
    expect(anim.animation === "none" || anim.animation === "").toBeTruthy();
  });
});
