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
  await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
  await page.waitForFunction(() => window.__drumsReady);
}

test.describe("drums onboarding, winding journey, and celebrations", () => {
  test("first visit shows skippable onboarding with waving mascot", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openFresh(page);
    await expect(page.locator("#onboard")).toBeVisible();
    await expect(page.locator(".drum-buddy.is-woodpecker-bowing")).toBeVisible();
    await expect(page.locator(".drum-buddy.is-woodpecker-bowing")).toHaveAttribute(
      "src",
      /assets\/mascot\/woodpecker-bowing\.png/
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
    const waveMotion = await page.locator(".drum-buddy.is-woodpecker-bowing").evaluate((el) => {
      const s = getComputedStyle(el);
      return { animation: s.animationName, transform: s.transform };
    });
    expect(waveMotion.animation).toBe("none");
    expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(waveMotion.transform);
    await expect(page.locator("#onboard-skip")).toBeVisible();
    await expect(page.locator("#pad")).toHaveCount(0);
    const continueBox = await page.locator("#onboard-next").boundingBox();
    const sheetBox = await page.locator("#onboard").boundingBox();
    expect(continueBox && sheetBox).toBeTruthy();
    expect(continueBox.width).toBeLessThanOrEqual(280);
    expect(continueBox.width).toBeGreaterThanOrEqual(200);
    expect(continueBox.width).toBeLessThan(sheetBox.width - 24);
    expect(continueBox.height).toBeGreaterThanOrEqual(44);
    const continueStyle = await page.locator("#onboard-next").evaluate((el) => {
      const s = getComputedStyle(el);
      return { align: s.textAlign, justify: s.justifyContent, radius: s.borderRadius };
    });
    expect(continueStyle.align).toBe("center");
    expect(continueStyle.justify).toBe("center");
    expect(parseFloat(continueStyle.radius)).toBeGreaterThanOrEqual(14);
    await page.locator("#onboard-next").click();
    await expect(page.locator(".goal-card")).toHaveCount(3);
    await page.locator('.goal-card[data-goal="5"]').click();
    await expect(page.locator("#skill-new")).toBeVisible();
    await expect(page.locator("#skill-played")).toBeVisible();
    await page.locator("#onboard-skip").click();
    await expect(page.locator("#journey")).toBeVisible();
    const stored = await page.evaluate(() => window.DrumJourney.read(JSON.parse(localStorage.getItem("hs.progress.drums") || "{}")));
    expect(stored.onboarded).toBe(true);
    expect(errors).toEqual([]);
  });

  test("brand new skill starts How to play", async ({ page }) => {
    await openFresh(page);
    await page.locator("#onboard-next").click();
    await page.locator('.goal-card[data-goal="3"]').click();
    await page.locator("#skill-new").click();
    await expect(page.locator("#pad")).toBeVisible();
    await expect(page.locator("h1")).toContainText(/Left and Right|How to/i);
    await expect(page.locator(".play-stage .drum-buddy")).toHaveCount(0);
  });

  test("drummed-before skill starts placement test-out", async ({ page }) => {
    await openFresh(page);
    await page.locator("#onboard-next").click();
    await page.locator('.goal-card[data-goal="10"]').click();
    await page.locator("#skill-played").click();
    const started = await page.evaluate(() => ({
      id: window.__drums.exerciseId(),
      screen: window.__drums.screen()
    }));
    expect(started.screen).toBe("play");
    expect(started.id).toBeTruthy();
    await expect(page.locator("#pad")).toBeVisible();
  });

  test("returning visit lands on winding Journey with mascot", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.drums", JSON.stringify({
        band: "upper",
        journey: { onboarded: true, introSeen: true, dailyGoal: 5, skill: "new", tiers: {} }
      }));
    });
    await openFresh(page);
    await expect(page.locator("#journey")).toBeVisible();
    await expect(page.locator("#onboard")).toHaveCount(0);
    await expect(page.locator(".journey-path")).toBeVisible();
    await expect(page.locator(".journey-unit").first()).toBeVisible();
    await expect(page.locator(".journey-node.is-active .start-pill")).toBeVisible();
    await expect(page.locator(".map-hud")).toBeVisible();
    await expect(page.locator("#journey-history")).toBeVisible();
    await expect(page.locator("#path-meter")).toBeVisible();
    await expect(page.locator(".unit-bg").first()).toBeVisible();
    await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
    await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
    await expect(page.locator(".unit-wind, .map-link")).toHaveCount(0);
    const seam = await page.evaluate(() => {
      const units = Array.from(document.querySelectorAll(".journey-unit.map-zone"));
      const margins = units.map((el) => getComputedStyle(el).marginBottom);
      return { count: units.length, margins };
    });
    expect(seam.count).toBeGreaterThan(1);
    for (let i = 0; i < seam.margins.length - 1; i++) {
      expect(seam.margins[i]).toBe("-56px");
    }
    expect(seam.margins[seam.margins.length - 1]).toBe("0px");
    const startClearance = await page.evaluate(() => {
      const banner = document.querySelector(".journey-unit[data-unit='0'] .unit-banner");
      const pill = document.querySelector(".journey-node.is-active .start-pill");
      if (!banner || !pill) return null;
      const b = banner.getBoundingClientRect();
      const p = pill.getBoundingClientRect();
      return p.top - b.bottom;
    });
    expect(startClearance).not.toBeNull();
    expect(startClearance).toBeGreaterThanOrEqual(4);
    await expect(page.locator(".map-scenery .map-landmark").first()).toBeVisible();
    await expect(page.locator(".map-scenery .map-landmark").first()).toHaveAttribute(
      "src",
      /assets\/scenery\/landmark-/
    );
    await expect(page.locator(".map-sign, .map-flag")).toHaveCount(0);
    await expect(page.locator(".map-buddy").first()).toBeVisible();
    await expect(page.locator(".map-buddy.is-checkpoint").first()).toBeVisible();
    await expect(page.locator(".map-hud .path-meter-short")).toHaveText(/\d+\/\d+/);
    await expect(page.locator(".journey-mascot .drum-buddy")).toBeVisible();
    await expect(page.locator(".journey-mascot .drum-buddy")).toHaveAttribute(
      "src",
      /assets\/mascot\/woodpecker-listening\.png/
    );
    await expect(page.locator("#streak-flame .streak-ico")).toHaveAttribute("src", /assets\/ui\/ui-flame\.png/);
    await expect(page.locator("#journey-history .ui-ico")).toHaveAttribute("src", /assets\/ui\/ui-list\.png/);
    await expect(page.locator(".journey-node.is-locked .ui-ico").first()).toHaveAttribute(
      "src",
      /assets\/ui\/ui-lock\.png/
    );
    const mascotBox = await page.locator(".journey-mascot").boundingBox();
    const pastBox = await page.locator("#journey-history").boundingBox();
    const unitBox = await page.locator(".journey-unit[data-unit='0'] .unit-banner").boundingBox();
    const hudBox = await page.locator(".map-hud").boundingBox();
    expect(mascotBox && pastBox && unitBox && hudBox).toBeTruthy();
    expect(pastBox.height).toBeGreaterThanOrEqual(44);
    expect(hudBox.height).toBeLessThan(120);
    expect(mascotBox.y).toBeGreaterThanOrEqual(unitBox.y - 4);
    await expect(page.locator(".journey-node.is-locked").first()).toBeVisible();
    await page.locator(".journey-node.is-locked .node-btn").first().click();
    await expect(page.locator("#gate-hint")).toBeVisible();
    await expect(page.locator("#gate-hint")).toContainText(/pass|1★|75%/i);
    await expect(page.locator(".testout-btn").first()).toBeVisible();
    await expect(page.locator("#gate-pop .drum-buddy")).toBeVisible();
  });

  test("journey cover framing keeps 9:16 column and zero horizontal overflow", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.drums", JSON.stringify({
        band: "upper",
        journey: { onboarded: true, introSeen: true, dailyGoal: 5, skill: "new", tiers: {} }
      }));
    });

    async function assertNoHScroll() {
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    }

    for (const size of [
      { width: 375, height: 667 },
      { width: 390, height: 844 },
      { width: 1280, height: 800 },
    ]) {
      await page.setViewportSize(size);
      await openFresh(page);
      await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
      await assertNoHScroll();
      if (size.width >= 720) {
        const pathBox = await page.locator(".journey-stage .journey-path").boundingBox();
        expect(pathBox).toBeTruthy();
        expect(Math.round(pathBox.width)).toBe(430);
        const art = await page.locator(".journey-unit").first().evaluate((el) => getComputedStyle(el).getPropertyValue("--unit-art"));
        expect(art).toMatch(/bg-unit-0\.webp/);
      }
      const startClearance = await page.evaluate(() => {
        const banner = document.querySelector(".journey-unit[data-unit='0'] .unit-banner");
        const pill = document.querySelector(".journey-node.is-active .start-pill");
        if (!banner || !pill) return null;
        return pill.getBoundingClientRect().top - banner.getBoundingClientRect().bottom;
      });
      expect(startClearance).toBeGreaterThanOrEqual(4);
    }
  });

  test("active play stays uncluttered and lesson pass cheers", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.drums", JSON.stringify({
        band: "upper",
        journey: { onboarded: true, introSeen: true, tiers: {} }
      }));
    });
    await openFresh(page);
    await page.evaluate(() => window.__drums.choose("how-to-hands"));
    await expect(page.locator("#pad")).toBeVisible();
    await expect(page.locator(".play-stage .drum-buddy")).toHaveCount(0);
    await page.evaluate(() => {
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || n.hand || "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
      });
      window.__drums.setBpm(60);
      window.__drums.finishNow();
    });
    await expect(page.locator("#celebrate-lesson")).toBeVisible();
    await expect(page.locator("#celebrate-lesson .drum-buddy.is-cheer")).toBeVisible();
    await expect(page.locator("#celebrate-lesson .drum-buddy")).toHaveAttribute("src", /assets\/mascot\/cheer\.png/);
    await expect(page.locator("#celebrate-lesson .drum-buddy")).toHaveCSS("animation-name", "none");
    await expect(page.locator("#pad")).toBeHidden();
  });

  test("unit complete shows fanfare with Continue and Pause", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.drums", JSON.stringify({
        band: "upper",
        journey: { onboarded: true, introSeen: true, tiers: {} }
      }));
    });
    await openFresh(page);
    const out = await page.evaluate(() => {
      const items = window.DrumJourney.itemsForUnit(0, "upper");
      const prog = JSON.parse(localStorage.getItem("hs.progress.drums") || "{}");
      prog.journey = prog.journey || {};
      items.forEach((ex, i) => {
        if (i < items.length - 1) prog.journey.tiers[ex.id] = "silver";
      });
      prog.journey.onboarded = true;
      localStorage.setItem("hs.progress.drums", JSON.stringify(prog));
      const last = items[items.length - 1];
      window.__drums.choose(last.id);
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Perfect";
        n.hand = n.stick || n.hand || "R";
        n.vel = n.dynamic || "mf";
        n.hitHand = n.hand;
        n.hitVel = n.vel;
      });
      window.__drums.setBpm(last.bpmTarget || last.bpm);
      return window.__drums.finishNow();
    });
    expect(out.report && out.report.unitFinished && out.report.unitFinished.id).toBe(0);
    await expect(page.locator("#celebrate-unit")).toBeVisible();
    await expect(page.locator("#celebrate-unit .drum-buddy.is-celebrate")).toBeVisible();
    await expect(page.locator("#celebrate-unit .drum-buddy")).toHaveAttribute("src", /assets\/mascot\/celebrate\.png/);
    await expect(page.locator("#celebrate-unit .drum-buddy")).toHaveCSS("animation-name", "none");
    await expect(page.locator("#next")).toContainText(/Continue/);
    await expect(page.locator("#pause-journey")).toBeVisible();
  });
});
