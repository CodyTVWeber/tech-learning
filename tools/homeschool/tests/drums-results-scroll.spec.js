import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";

async function openPlay(page, band) {
  await page.goto(BASE + "apps/drums/index.html?band=" + (band || "upper"), { waitUntil: "load" });
  await enterPlayIfNeeded(page);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
    } catch (e) {}
  });
  await seedOnboarded(page);
});

test.describe("drums results full-page scroll", () => {
  test("document scrollingElement scrolls Results with Details open end-to-end", async ({ page }) => {
    await openPlay(page, "upper");
    await page.evaluate(() => {
      window.__drums.choose("single-stroke-four");
      window.__drums.notes().forEach((n) => {
        if (n.rest) return;
        n.judge = "Miss";
      });
      window.__drums.finishNow();
    });
    await expect(page.locator("#report")).toBeVisible();
    await expect(page.locator("#app")).toHaveAttribute("data-phase", "done");
    await page.locator("#details-toggle").click();
    await expect(page.locator("#details-body")).toBeVisible();
    await expect(page.locator("#score-tts")).toBeVisible();

    const probe = await page.evaluate(() => {
      const root = document.scrollingElement || document.documentElement;
      const pad = document.getElementById("pad");
      const detailsKids = Array.from(document.querySelectorAll("#details-body > *"));
      const staff = document.querySelector("#staff-host svg, #staff");
      const beforeY = window.scrollY || root.scrollTop || 0;
      window.scrollTo(0, root.scrollHeight);
      const midY = window.scrollY || root.scrollTop || 0;
      const staffBox = staff ? staff.getBoundingClientRect() : null;
      const lastDetail = detailsKids.length
        ? detailsKids[detailsKids.length - 1].getBoundingClientRect()
        : null;
      const bodyBox = document.getElementById("details-body").getBoundingClientRect();
      window.scrollTo(0, 0);
      const topY = window.scrollY || root.scrollTop || 0;
      return {
        scrollHeight: root.scrollHeight,
        clientHeight: root.clientHeight,
        beforeY,
        midY,
        topY,
        resultsClass: document.documentElement.classList.contains("is-results-scroll"),
        padDisplay: pad ? getComputedStyle(pad).display : "missing",
        detailBoxes: detailsKids.map((el) => {
          const b = el.getBoundingClientRect();
          return { tag: el.id || el.className, w: b.width, h: b.height };
        }),
        staffH: staffBox ? staffBox.height : 0,
        staffW: staffBox ? staffBox.width : 0,
        blankUnderDetails: lastDetail ? Math.max(0, bodyBox.bottom - lastDetail.bottom) : bodyBox.height,
        appOverflow: getComputedStyle(document.getElementById("app")).overflowY,
        appHeight: getComputedStyle(document.getElementById("app")).height
      };
    });

    expect(probe.resultsClass).toBe(true);
    expect(probe.scrollHeight).toBeGreaterThan(probe.clientHeight);
    expect(probe.midY).toBeGreaterThan(probe.beforeY);
    expect(probe.midY).toBeGreaterThanOrEqual(Math.min(40, probe.scrollHeight - probe.clientHeight - 1));
    expect(probe.topY).toBeLessThan(8);
    expect(probe.padDisplay).toBe("none");
    expect(probe.detailBoxes.length).toBeGreaterThan(0);
    probe.detailBoxes.forEach((box) => {
      expect(box.w, box.tag + " width").toBeGreaterThan(0);
      expect(box.h, box.tag + " height").toBeGreaterThan(0);
    });
    expect(probe.staffH).toBeGreaterThan(40);
    expect(probe.staffW).toBeGreaterThan(40);
    expect(probe.blankUnderDetails).toBeLessThan(24);
    expect(["visible", "auto"]).toContain(probe.appOverflow);
    expect(probe.appHeight === "auto" || !probe.appHeight.endsWith("px") || Number.parseFloat(probe.appHeight) > 844).toBeTruthy();
  });

  test("active play keeps the locked non-scrolling viewport", async ({ page }) => {
    await openPlay(page, "upper");
    const locked = await page.evaluate(() => {
      const root = document.scrollingElement || document.documentElement;
      return {
        resultsClass: document.documentElement.classList.contains("is-results-scroll"),
        phase: window.__drums.phase(),
        appOverflow: getComputedStyle(document.getElementById("app")).overflow,
        scrollable: root.scrollHeight > root.clientHeight + 40,
        padOn: !!(document.getElementById("pad") && getComputedStyle(document.getElementById("pad")).display !== "none")
      };
    });
    expect(locked.resultsClass).toBe(false);
    expect(locked.phase).not.toBe("done");
    expect(locked.appOverflow).toMatch(/hidden/);
    expect(locked.padOn).toBe(true);
  });
});
