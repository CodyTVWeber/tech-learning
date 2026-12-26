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
  await page.goto(BASE + "apps/singing/index.html?band=early", { waitUntil: "load" });
  await page.waitForFunction(() => window.__singingReady);
}

async function seedOnboarded(page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("hs.progress.standalone.singing", JSON.stringify({
        band: "early",
        journey: { onboarded: true, introSeen: true, dailyGoal: 5, skill: "new", done: {} },
      }));
    } catch (e) {}
  });
}

async function buttonShape(page, selector) {
  const loc = page.locator(selector).first();
  await expect(loc, selector).toBeVisible();
  return loc.evaluate((el) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return {
      width: r.width,
      height: r.height,
      radius: parseFloat(s.borderTopLeftRadius) || 0,
      align: s.textAlign,
      justify: s.justifyContent,
    };
  });
}

test.describe("singing onboarding, scenic journey, and mascot", () => {
  test("first visit shows skippable onboarding with waving mascot", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openFresh(page);
    await expect(page.locator("#onboard")).toBeVisible();
    await expect(page.locator(".choir-buddy.is-wave")).toBeVisible();
    await expect(page.locator(".choir-buddy.is-wave")).toHaveAttribute("src", /assets\/mascot\/wave\.png/);
    await expect(page.locator(".choir-buddy.is-wave")).toHaveAttribute("alt", "Northern Cardinal choir buddy");
    await expect(page.locator("#onboard-skip")).toBeVisible();
    await expect(page.locator("#pad")).toHaveCount(0);
    await page.locator("#onboard-next").click();
    await expect(page.locator(".goal-card")).toHaveCount(3);
    await page.locator('.goal-card[data-goal="5"]').click();
    await expect(page.locator("#skill-new")).toBeVisible();
    await expect(page.locator("#skill-sung")).toBeVisible();
    await page.locator("#onboard-skip").click();
    await expect(page.locator("#journey")).toBeVisible();
    const stored = await page.evaluate(() => window.SingingJourney.read(JSON.parse(localStorage.getItem("hs.progress.standalone.singing") || "{}")));
    expect(stored.onboarded).toBe(true);
    expect(errors).toEqual([]);
  });

  test("brand new skill lands on the scenic journey", async ({ page }) => {
    await openFresh(page);
    await page.locator("#onboard-next").click();
    await page.locator('.goal-card[data-goal="3"]').click();
    await page.locator("#skill-new").click();
    await expect(page.locator("#journey")).toBeVisible();
    await expect(page.locator(".map-hud")).toBeVisible();
    await expect(page.locator(".journey-node.is-active .start-pill")).toBeVisible();
  });

  test("sung-before skill starts placement test-out", async ({ page }) => {
    await openFresh(page);
    await page.locator("#onboard-next").click();
    await page.locator('.goal-card[data-goal="10"]').click();
    await page.locator("#skill-sung").click();
    await expect(page.locator("#testout")).toBeVisible();
    await expect(page.locator("#testout .choir-buddy.is-conducting-wing")).toBeVisible();
    await expect(page.locator("#testout .choir-buddy.is-encourage")).toBeVisible();
    await page.locator("[data-act='testout-start']").click();
    await expect(page.locator("[data-act='hearpitch']")).toBeVisible();
    await expect(page.locator(".app.is-pitch .choir-buddy")).toHaveCount(0);
  });

  test("returning visit lands on winding Journey with compact HUD", async ({ page }) => {
    await seedOnboarded(page);
    await openFresh(page);
    await expect(page.locator("#journey")).toBeVisible();
    await expect(page.locator("#onboard")).toHaveCount(0);
    await expect(page.locator(".map-hud")).toBeVisible();
    await expect(page.locator("#hud-streak")).toBeVisible();
    await expect(page.locator("#hud-xp")).toBeVisible();
    await expect(page.locator("#hud-meter")).toBeVisible();
    await expect(page.locator("#journey-history")).toBeVisible();
    await expect(page.locator(".journey-path")).toBeVisible();
    await expect(page.locator(".map-zone").first()).toBeVisible();
    await expect(page.locator(".unit-wind").first()).toBeVisible();
    await expect(page.locator(".unit-wind .trail-bed").first()).toHaveAttribute("d", /C /);
    await expect(page.locator(".unit-wind .trail-road").first()).toHaveAttribute("d", /C /);
    await expect(page.locator(".unit-wind .trail-dash").first()).toHaveAttribute("d", /C /);
    await expect(page.locator(".map-scenery").first()).toBeVisible();
    await expect(page.locator(".unit-post").first()).toBeVisible();
    await expect(page.locator(".journey-node.is-left").first()).toBeVisible();
    await expect(page.locator(".journey-node.is-mid").first()).toBeVisible();
    await expect(page.locator(".journey-node.is-active .start-pill")).toBeVisible();
    await expect(page.locator(".map-buddy.is-perch .choir-buddy")).toBeVisible();
    await expect(page.locator(".map-buddy.is-perch .choir-buddy")).toHaveAttribute(
      "src",
      /assets\/mascot\/(?:sit|singing-branch)\.png/
    );
    await expect(page.locator(".map-buddy.is-checkpoint").first()).toBeVisible();
    await expect(page.locator(".map-link .trail-road").first()).toBeVisible();
    await expect(page.locator(".journey-node.is-locked").first()).toBeVisible();
    await page.locator(".journey-node.is-locked .node-btn").first().click();
    await expect(page.locator("#gate-hint")).toBeVisible();
    await expect(page.locator("#gate-hint")).toContainText(/Finish every stop/);
    await expect(page.locator(".testout-btn").first()).toBeVisible();
    await expect(page.locator(".gate-pop .choir-buddy.is-encourage")).toBeVisible();
  });

  test("mascot stays still and history uses a sheet-stand or encourage pose", async ({ page }) => {
    await seedOnboarded(page);
    await openFresh(page);
    const motion = await page.locator(".choir-buddy").first().evaluate((el) => {
      const s = getComputedStyle(el);
      return { animation: s.animationName, transform: s.transform };
    });
    expect(motion.animation === "none" || motion.animation === "").toBeTruthy();
    expect(motion.transform === "none" || motion.transform === "matrix(1, 0, 0, 1, 0, 0)").toBeTruthy();
    await page.locator("#journey-history").click();
    await expect(page.locator("#history")).toBeVisible();
    await expect(page.locator("#history .choir-buddy")).toBeVisible();
    const pose = await page.locator("#history .choir-buddy").getAttribute("src");
    expect(pose).toMatch(/assets\/mascot\/(?:sheet-stand|encourage)\.png/);
  });

  test("centered loft buttons keep width and radius", async ({ page }) => {
    await openFresh(page);
    const next = await buttonShape(page, "#onboard-next");
    expect(next.width).toBeLessThanOrEqual(280);
    expect(next.height).toBeGreaterThanOrEqual(44);
    expect(next.radius).toBeGreaterThanOrEqual(14);
    expect(next.radius).toBeLessThanOrEqual(16);
    expect(next.align === "center" || next.justify === "center").toBeTruthy();
    await page.locator("#onboard-skip").click();
    await page.goto(BASE + "apps/singing/index.html?band=early#pitch", { waitUntil: "load" });
    const hear = await buttonShape(page, "[data-act='hearpitch']");
    expect(hear.width).toBeLessThanOrEqual(280);
    expect(hear.height).toBeGreaterThanOrEqual(56);
    expect(hear.radius).toBeGreaterThanOrEqual(14);
    expect(hear.radius).toBeLessThanOrEqual(16);
  });

  test("active play stays uncluttered and lesson pass cheers", async ({ page }) => {
    await seedOnboarded(page);
    await openFresh(page);
    await page.goto(BASE + "apps/singing/index.html?band=early#pitch", { waitUntil: "load" });
    await page.waitForFunction(() => window.__singingReady);
    await expect(page.locator("[data-act='hearpitch']")).toBeVisible();
    await expect(page.locator(".app.is-pitch .choir-buddy")).toHaveCount(0);
    await expect(page.locator(".app.is-pitch .map-buddy")).toHaveCount(0);
    await page.locator("[data-act='hearpitch']").click();
    await page.locator(".choice", { hasText: "Same" }).click();
    await expect(page.locator("#celebrate")).toHaveClass(/show/);
    await expect(page.locator("#celebrate-lesson")).toBeVisible();
    await expect(page.locator("#celebrate-lesson .choir-buddy.is-cheer")).toBeVisible();
    /* Pitch rail clears with Mockingbird guest cheer (Batch 4e). */
    await expect(page.locator("#celebrate-lesson .choir-buddy")).toHaveAttribute(
      "src",
      /assets\/mascot\/guests\/mockingbird\/cheer\.png/
    );
    await expect(page.locator("#celebrate-lesson .singing-guest[data-guest='mockingbird']")).toBeVisible();
  });

  test("topical guests perch on matching units and fall back for wave", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await page.addInitScript(() => {
      try {
        localStorage.setItem("hs.progress.standalone.singing", JSON.stringify({
          band: "early",
          journey: {
            onboarded: true,
            introSeen: true,
            dailyGoal: 5,
            skill: "new",
            done: { "loft-start": true },
            placed: 1
          },
        }));
      } catch (e) {}
    });
    await openFresh(page);
    const guests = await page.evaluate(() => Object.keys(window.SingingMascot.GUESTS).sort());
    expect(guests).toEqual(["humpback-whale", "mockingbird", "tree-frog"]);
    expect(await page.evaluate(() => window.SingingJourney.guestForUnit(1))).toBe("mockingbird");
    expect(await page.evaluate(() => window.SingingJourney.guestForUnit(2))).toBe("tree-frog");
    expect(await page.evaluate(() => window.SingingJourney.guestForUnit(3))).toBe("humpback-whale");
    expect(await page.evaluate(() => window.SingingJourney.guestForUnit(4))).toBe("tree-frog");
    await expect(page.locator('.journey-unit[data-unit="1"]')).toHaveAttribute("data-guest", "mockingbird");
    await expect(page.locator('.journey-unit[data-unit="2"]')).toHaveAttribute("data-guest", "tree-frog");
    await expect(page.locator('.journey-unit[data-unit="3"]')).toHaveAttribute("data-guest", "humpback-whale");
    const bird = page.locator('.journey-unit[data-unit="1"] .singing-guest[data-guest="mockingbird"]').first();
    await expect(bird).toBeVisible();
    await expect(bird).toHaveAttribute("src", /assets\/mascot\/guests\/mockingbird\//);
    const still = await bird.evaluate((el) => {
      const s = getComputedStyle(el);
      return { animationName: s.animationName, transform: s.transform };
    });
    expect(still.animationName === "none" || still.animationName === "").toBeTruthy();
    expect(still.transform === "none" || still.transform === "matrix(1, 0, 0, 1, 0, 0)").toBeTruthy();
    const waveMarkup = await page.evaluate(() =>
      window.SingingMascot.wrap("wave", "", { guest: "humpback-whale" })
    );
    expect(waveMarkup).toMatch(/assets\/mascot\/wave\.png/);
    expect(waveMarkup).not.toMatch(/singing-guest/);
    const encourageMarkup = await page.evaluate(() =>
      window.SingingMascot.wrap("encourage", "", { guest: "tree-frog" })
    );
    expect(encourageMarkup).toMatch(/assets\/mascot\/encourage\.png/);
    expect(encourageMarkup).not.toMatch(/singing-guest/);
    expect(errors).toEqual([]);
  });
});
