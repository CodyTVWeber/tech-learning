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
  test("first visit shows skippable onboarding with satchel-rock mascot", async ({ page }) => {
    const errors = [];
    onErrors(page, errors);
    await openFresh(page);
    await expect(page.locator("#onboard")).toBeVisible();
    await expect(page.locator(".science-buddy.is-satchel-rock")).toBeVisible();
    await expect(page.locator(".science-buddy.is-satchel-rock")).toHaveAttribute("src", /assets\/mascot\/satchel-rock\.png/);
    await expect(page.locator(".science-buddy.is-satchel-rock")).toHaveAttribute("alt", "Otter field buddy");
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
    await expect(page.locator("#celebrate-testout .science-buddy.is-collecting-shell")).toBeVisible();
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
    await expect(page.locator(".unit-bg").first()).toBeVisible();
    await expect(page.locator(".unit-bg").first()).toHaveCSS("background-image", /bg-unit-0\.webp/);
    await expect(page.locator(".unit-bg").first()).toHaveCSS("background-size", "cover");
    await expect(page.locator(".unit-wind, .map-scenery, .map-landmark")).toHaveCount(0);
    await expect(page.locator(".path-perch .science-buddy, .unit-guest .science-buddy").first()).toBeVisible();
    await expect(page.locator(".journey-node.is-active .start-pill")).toBeVisible();
    await expect(page.locator(".journey-mascot .science-buddy")).toBeVisible();
    await expect(page.locator(".journey-mascot .science-buddy")).toHaveAttribute("src", /assets\/mascot\/field-journal\.png/);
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

  test("topic units advertise guest creatures and fall back to Otter when PNGs are missing", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("hs.progress.standalone.science", JSON.stringify({
        band: "early",
        journey: { onboarded: true, introSeen: true, dailyGoal: 5, skill: "new", done: {} }
      }));
    });
    await openFresh(page);
    const guests = await page.evaluate(() => Object.keys(window.ScienceMascot.GUESTS).sort());
    expect(guests).toEqual([
      "bombardier-beetle",
      "cuttlefish",
      "electric-eel",
      "firefly",
      "pistol-shrimp"
    ]);
    expect(await page.evaluate(() => window.ScienceMascot.guestPath("cuttlefish"))).toBe(
      "assets/mascot/guests/cuttlefish/sit.png"
    );
    expect(await page.evaluate(() => window.ScienceMascot.guestPath("firefly", "cheer"))).toBe(
      "assets/mascot/guests/firefly/cheer.png"
    );
    const markup = await page.evaluate(() =>
      window.ScienceMascot.wrap("sit", "mascot-guest", { guest: "bombardier-beetle" })
    );
    expect(markup).toMatch(/assets\/mascot\/guests\/bombardier-beetle\/sit\.png/);
    expect(markup).toMatch(/ScienceMascot\.fallback/);
    /* wave/encourage stay Otter even when a guest id is passed. */
    const waveMarkup = await page.evaluate(() =>
      window.ScienceMascot.wrap("wave", "", { guest: "cuttlefish" })
    );
    expect(waveMarkup).toMatch(/assets\/mascot\/wave\.png/);
    expect(waveMarkup).not.toMatch(/science-guest/);
    expect(await page.evaluate(() => window.ScienceJourney.guestForUnit(1))).toBe("cuttlefish");
    expect(await page.evaluate(() => window.ScienceJourney.guestForUnit(3))).toBe("bombardier-beetle");
    expect(await page.evaluate(() => window.ScienceJourney.guestForUnit(4))).toBe("electric-eel");
    expect(await page.evaluate(() => window.ScienceJourney.guestForUnit(5))).toBe("pistol-shrimp");
    expect(await page.evaluate(() => window.ScienceJourney.guestForUnit(6))).toBe("firefly");
    await expect(page.locator('.journey-unit[data-unit="1"]')).toHaveAttribute("data-guest", "cuttlefish");
    await expect(page.locator('.journey-unit[data-unit="1"] .unit-guest .mascot-wrap')).toHaveAttribute(
      "data-guest",
      "cuttlefish"
    );
    const guestImg = page.locator('.journey-unit[data-unit="1"] .unit-guest .science-buddy').first();
    await expect(guestImg).toHaveAttribute("src", /assets\/mascot\/guests\/cuttlefish\/sit\.png/);
    await expect(guestImg).toHaveAttribute("data-guest", "cuttlefish");
    const still = await guestImg.evaluate((el) => ({
      anim: getComputedStyle(el).animationName,
      transform: getComputedStyle(el).transform
    }));
    expect(still.anim === "none" || still.anim === "").toBe(true);
    expect(still.transform === "none" || still.transform === "matrix(1, 0, 0, 1, 0, 0)").toBe(true);
    const fallen = await page.evaluate(() => new Promise((resolve) => {
      const host = document.createElement("div");
      host.innerHTML = window.ScienceMascot.wrap("cheer", "test-fallback", {
        guest: { id: "not-ready", label: "Missing guest" }
      });
      document.body.appendChild(host);
      const img = host.querySelector("img");
      const tick = () => {
        if (img && img.dataset.fallen === "1") {
          resolve({ src: img.getAttribute("src"), alt: img.getAttribute("alt"), guest: img.getAttribute("data-guest") });
          return;
        }
        setTimeout(tick, 20);
      };
      tick();
    }));
    expect(fallen.src).toMatch(/assets\/mascot\/cheer\.png/);
    expect(fallen.alt).toBe("Otter field buddy");
    expect(fallen.guest).toBeNull();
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
