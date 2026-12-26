import { test, expect } from "@playwright/test";
import { assertNoHorizontalOverflow } from "./helpers.js";

const BASE = "/tech-learning/homeschool/";
const APP = "math";
const VIEWPORTS = [
  { width: 375, height: 667 },
  { width: 390, height: 844 },
];

async function prep(page) {
  // Seed once per tab. addInitScript runs on every reload — do not wipe
  // hs.buddy.* when proving persistence.
  await page.addInitScript(() => {
    try {
      if (sessionStorage.getItem("hs.buddy.test.seeded") === "1") return;
      sessionStorage.setItem("hs.buddy.test.seeded", "1");
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
      localStorage.setItem("hs.band", "early");
      // Skip onboard so the journey map + menu are reachable.
      localStorage.setItem(
        "hs.progress.standalone.math",
        JSON.stringify({
          by: {
            standalone: {
              chests: {},
              crew: [],
              tablesMul: {},
              tablesDiv: {},
              journey: { xp: 0, streak: 0, lastDay: "", introSeen: true, placed: {} },
              history: [],
            },
          },
        })
      );
    } catch (e) {}
  });
}

test.describe("buddy picker + name", () => {
  for (const vp of VIEWPORTS) {
    test(`math: pick guest + custom name persists at ${vp.width}x${vp.height}`, async ({
      page,
    }) => {
      await page.setViewportSize(vp);
      await prep(page);
      await page.goto(BASE + `apps/${APP}/index.html?band=early`, {
        waitUntil: "load",
      });

      await expect(page.locator("#math-root")).toBeVisible();
      // Open menu and buddy picker
      const menu = page.locator("#math-menu");
      if (await menu.isVisible()) {
        await menu.click();
        await expect(page.locator("#math-menu-drawer")).toHaveClass(/is-open/);
      }
      const pickBtn = page.locator("#math-buddy-pick");
      await expect(pickBtn).toBeVisible();
      await pickBtn.click();

      const sheet = page.locator("#hs-buddy-root .hs-buddy-sheet");
      await expect(sheet).toBeVisible();
      await assertNoHorizontalOverflow(page);

      const beaver = page.locator('.hs-buddy-card[data-character-id="beaver"]');
      await expect(beaver).toBeVisible();
      await beaver.click();
      await expect(beaver).toHaveClass(/is-selected/);

      const nameInput = page.locator("#hs-buddy-name-input");
      await nameInput.fill("Captain Bubbles!!!");
      // Sanitizer strips ! and caps length — value cleans on input
      await expect(nameInput).toHaveValue("Captain Bubbles");

      await page.locator("#hs-buddy-save").click();
      await expect(page.locator("#hs-buddy-root")).toHaveCount(0);

      // Badge on journey map
      const badge = page.locator("[data-hs-buddy-badge]");
      await expect(badge).toBeVisible();
      await expect(badge.locator(".hs-buddy-badge-name")).toHaveText("Captain Bubbles");
      await expect(badge.locator("img.hs-buddy-badge-img")).toHaveAttribute(
        "src",
        /guests\/beaver\/sit\.png/
      );
      await assertNoHorizontalOverflow(page);

      // Persist across reload
      await page.reload({ waitUntil: "load" });
      await expect(page.locator("[data-hs-buddy-badge] .hs-buddy-badge-name")).toHaveText(
        "Captain Bubbles"
      );
      const stored = await page.evaluate(() => localStorage.getItem("hs.buddy.math"));
      expect(stored).toBeTruthy();
      const parsed = JSON.parse(stored);
      expect(parsed.characterId).toBe("beaver");
      expect(parsed.name).toBe("Captain Bubbles");
      await assertNoHorizontalOverflow(page);
    });
  }

  test("math: empty name falls back to character default on badge", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await prep(page);
    await page.goto(BASE + `apps/${APP}/index.html?band=early`, { waitUntil: "load" });
    const menu = page.locator("#math-menu");
    if (await menu.isVisible()) await menu.click();
    await page.locator("#math-buddy-pick").click();
    await page.locator('.hs-buddy-card[data-character-id="honeybee"]').click();
    await page.locator("#hs-buddy-name-input").fill("   ");
    await page.locator("#hs-buddy-save").click();
    await expect(page.locator("[data-hs-buddy-badge] .hs-buddy-badge-name")).toHaveText(
      "Honeybee"
    );
  });
});
