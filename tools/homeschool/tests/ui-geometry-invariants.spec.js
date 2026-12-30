import { test, expect } from "@playwright/test";
import { enterPlayIfNeeded, seedOnboarded } from "./drums-helpers.js";

const BASE = "/tech-learning/homeschool/";
const PHONES = [
  { width: 390, height: 844 },
  { width: 375, height: 667 },
];

/** Overlay drawers that must cover the phone viewport when open. */
const OVERLAY_APPS = [
  {
    id: "drums",
    path: "apps/drums/index.html?band=upper",
    open: async (page) => {
      await seedOnboarded(page);
      await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
      await enterPlayIfNeeded(page);
      await page.locator("#menu").click();
      await expect(page.locator("#menu-drawer")).toBeVisible();
    },
    sheet: "#menu-drawer",
    backdrop: ".menu-backdrop",
    hamburger: "#menu",
    title: ".menu-head p, #menu-drawer .menu-head",
  },
  {
    id: "bible",
    path: "apps/bible/index.html?band=early",
    open: async (page) => {
      await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
      await page.waitForFunction(() => !!document.querySelector(".menu-btn"));
      const btn = page.locator(".menu-btn").first();
      if (!(await btn.isVisible().catch(() => false))) {
        // Band picker first
        const pick = page.locator("[data-band], .band-card, .band-btn").first();
        if (await pick.isVisible().catch(() => false)) await pick.click();
      }
      await expect(page.locator(".menu-btn").first()).toBeVisible();
      await page.locator(".menu-btn").first().click();
      await expect(page.locator("#hill-menu, .menu-drawer").first()).toBeVisible();
    },
    sheet: "#hill-menu, .menu-drawer",
    backdrop: ".menu-backdrop",
    hamburger: ".menu-btn",
    title: ".menu-head p, #hill-menu .menu-head",
  },
  {
    id: "geography",
    path: "apps/geography/index.html?band=early",
    open: async (page) => {
      await page.goto(BASE + "apps/geography/index.html?band=early", { waitUntil: "load" });
      const pick = page.locator("[data-band], .band-card").first();
      if (await pick.isVisible().catch(() => false)) await pick.click();
      await expect(page.locator(".menu-btn").first()).toBeVisible();
      await page.locator(".menu-btn").first().click();
      await expect(page.locator("#geo-menu")).toBeVisible();
    },
    sheet: "#geo-menu",
    backdrop: ".menu-backdrop",
    hamburger: ".menu-btn",
    title: "#geo-menu .menu-kicker, #geo-menu .menu-head",
  },
  {
    id: "math",
    path: "apps/math/index.html?band=early",
    open: async (page) => {
      await page.goto(BASE + "apps/math/index.html?band=early", { waitUntil: "load" });
      const pick = page.locator("[data-band], .band-card, .voyage-band").first();
      if (await pick.isVisible().catch(() => false)) await pick.click();
      await expect(page.locator("#math-menu")).toBeVisible();
      await page.locator("#math-menu").click();
      await expect(page.locator("#math-menu-drawer")).toHaveClass(/is-open/);
    },
    sheet: "#math-menu-drawer",
    backdrop: "#math-menu-backdrop",
    hamburger: "#math-menu",
    title: ".voyage-menu-head p, #math-menu-drawer .voyage-menu-head",
  },
  {
    id: "singing",
    path: "apps/singing/index.html?band=early",
    open: async (page) => {
      await page.goto(BASE + "apps/singing/index.html?band=early", { waitUntil: "load" });
      const pick = page.locator("[data-band], .staff-row").first();
      if (await pick.isVisible().catch(() => false)) await pick.click();
      await expect(page.locator("#menu")).toBeVisible();
      await page.locator("#menu").click();
      await expect(page.locator("#menu-drawer")).toBeVisible();
    },
    sheet: "#menu-drawer",
    backdrop: "#menu-backdrop",
    hamburger: "#menu",
    title: ".menu-head p, #menu-drawer .menu-head",
  },
  {
    id: "science",
    path: "apps/science/index.html?band=early",
    open: async (page) => {
      await page.goto(BASE + "apps/science/index.html?band=early", { waitUntil: "load" });
      const pick = page.locator("[data-band], .band-pick, .band-card").first();
      if (await pick.isVisible().catch(() => false)) await pick.click();
      await expect(page.locator("#btn-menu")).toBeVisible();
      await page.locator("#btn-menu").click();
      await expect(page.locator("#field-menu")).toBeVisible();
      await expect(page.locator(".field-chrome")).toHaveClass(/menu-open/);
    },
    sheet: "#field-menu",
    backdrop: "#menu-scrim",
    hamburger: "#btn-menu",
    title: ".field-menu-head p, #field-menu .field-menu-head",
  },
];

/** Apps with journey node lesson PNGs to size-check. */
const JOURNEY_PNG_APPS = [
  {
    id: "drums",
    goto: async (page) => {
      await seedOnboarded(page);
      await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
      await enterPlayIfNeeded(page);
      await page.locator("#menu").click();
      await page.locator("#journey-menu").click();
      await expect(page.locator("#journey")).toBeVisible();
    },
    node: ".journey-node .node-badge",
    img: ".journey-node .node-badge img, .journey-node .node-ico-png, .journey-node .lesson-chip",
  },
  {
    id: "bible",
    goto: async (page) => {
      await page.goto(BASE + "apps/bible/index.html?band=early", { waitUntil: "load" });
      const pick = page.locator('[data-band="early"], [data-band="toddler"], .band-card').first();
      if (await pick.isVisible().catch(() => false)) await pick.click();
      const skip = page.locator("[data-act='onboard-skip']");
      if (await skip.count()) await skip.first().evaluate((el) => el.click());
      await expect(page.locator("#journey")).toBeVisible({ timeout: 10000 });
      await expect(page.locator(".journey-node .node-art, .journey-node .lesson-art").first()).toBeVisible();
    },
    node: ".journey-node .node-badge",
    img: ".node-art, .lesson-art, img",
  },
  {
    id: "science",
    goto: async (page) => {
      await page.addInitScript(() => {
        try {
          ["hs.progress.standalone.science", "hs.progress.science"].forEach((key) => {
            const raw = localStorage.getItem(key);
            const prog = raw ? JSON.parse(raw) : {};
            prog.journey = Object.assign(
              { xp: 0, streak: 0, done: {}, onboarded: true, introSeen: true, dailyGoal: 5 },
              prog.journey || {},
              { onboarded: true }
            );
            localStorage.setItem(key, JSON.stringify(prog));
          });
        } catch (e) {}
      });
      await page.goto(BASE + "apps/science/index.html?band=early", { waitUntil: "load" });
      await expect(page.locator("#journey")).toBeVisible({ timeout: 10000 });
      await expect(page.locator(".journey-node .node-badge .node-art").first()).toBeVisible();
    },
    node: ".journey-node .node-badge",
    img: ".node-art, .lesson-art, img",
  },
];

const KEY_SCREENS = [
  { id: "drums", url: "apps/drums/index.html?band=upper", prep: "drums" },
  { id: "bible", url: "apps/bible/index.html?band=early" },
  { id: "geography", url: "apps/geography/index.html?band=early" },
  { id: "math", url: "apps/math/index.html?band=early" },
  { id: "science", url: "apps/science/index.html?band=early" },
  { id: "singing", url: "apps/singing/index.html?band=early" },
  { id: "reading", url: "apps/reading/index.html?band=early" },
  { id: "history", url: "apps/history/index.html?band=early" },
  { id: "movement", url: "apps/movement/index.html?band=early" },
  { id: "art", url: "apps/art/index.html?band=early" },
];

function onErrors(page, bucket) {
  page.on("pageerror", (err) => bucket.push(String(err)));
  page.on("console", (msg) => {
    if (msg.type() === "error") bucket.push(msg.text());
  });
}

async function assertNoHOverflow(page, label) {
  const box = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  expect(box.sw, label + " scrollWidth " + box.sw + " <= innerWidth " + box.iw).toBeLessThanOrEqual(
    box.iw + 1
  );
}

async function probeOpenMenuStack(page, app) {
  return page.evaluate((cfg) => {
    const sheet = document.querySelector(cfg.sheet);
    const back = document.querySelector(cfg.backdrop);
    const burger = document.querySelector(cfg.hamburger);
    const title = document.querySelector(cfg.title);
    if (!sheet) return { ok: false, reason: "no-sheet" };
    const sb = sheet.getBoundingClientRect();
    if (sb.width < 8 || sb.height < 8) return { ok: false, reason: "sheet-empty", sb };

    // Sample the sheet's top-left interior (title / head area).
    const x = Math.min(window.innerWidth - 2, Math.max(2, sb.left + Math.min(24, sb.width * 0.2)));
    const y = Math.min(window.innerHeight - 2, Math.max(2, sb.top + Math.min(18, sb.height * 0.08)));
    const hit = document.elementFromPoint(x, y);
    const hitInSheet = !!(hit && (sheet.contains(hit) || hit === sheet || (back && (back === hit || back.contains(hit)))));
    const hitIsBurger = !!(burger && hit && (hit === burger || burger.contains(hit)));

    let titleCoveredByBurger = false;
    if (title && burger) {
      const tb = title.getBoundingClientRect();
      const bb = burger.getBoundingClientRect();
      const overlap =
        tb.left < bb.right && tb.right > bb.left && tb.top < bb.bottom && tb.bottom > bb.top;
      if (overlap) {
        const cx = (Math.max(tb.left, bb.left) + Math.min(tb.right, bb.right)) / 2;
        const cy = (Math.max(tb.top, bb.top) + Math.min(tb.bottom, bb.bottom)) / 2;
        const mid = document.elementFromPoint(cx, cy);
        titleCoveredByBurger = !!(mid && (mid === burger || burger.contains(mid)));
      }
    }

    // Header text must not peek above the sheet's top edge.
    const headerBleed = Array.from(
      document.querySelectorAll("h1, .chrome-title, .brand strong, .mast-copy h1, .garden-desk-copy h1")
    ).some((el) => {
      if (!el || sheet.contains(el)) return false;
      const b = el.getBoundingClientRect();
      if (b.height < 4 || b.width < 4) return false;
      // Visible strip above the sheet while overlapping the sheet's horizontal span.
      return b.top < sb.top - 1 && b.bottom > 2 && b.left < sb.right && b.right > sb.left;
    });

    const cs = getComputedStyle(sheet);
    const topGap = sb.top;
    const coversTop = topGap <= 1;
    const zSheet = parseInt(cs.zIndex, 10) || 0;
    const zBurger = burger ? parseInt(getComputedStyle(burger).zIndex, 10) || 0 : 0;

    return {
      ok: true,
      x,
      y,
      hitTag: hit ? hit.tagName + (hit.id ? "#" + hit.id : "") + (hit.className ? "." + String(hit.className).split(" ").slice(0, 2).join(".") : "") : null,
      hitInSheet,
      hitIsBurger,
      titleCoveredByBurger,
      headerBleed,
      topGap,
      coversTop,
      zSheet,
      zBurger,
      sheetTop: sb.top,
      sheetH: sb.height,
      viewH: window.innerHeight,
    };
  }, {
    sheet: app.sheet,
    backdrop: app.backdrop,
    hamburger: app.hamburger,
    title: app.title,
  });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.clear();
      localStorage.setItem("hs.pwa.install.dismissed", "1");
      localStorage.setItem("hs.band", "early");
    } catch (e) {}
  });
});

test.describe("phone UI geometry invariants", () => {
  for (const phone of PHONES) {
    for (const app of OVERLAY_APPS) {
      test(`${app.id} open menu covers top + stacks above hamburger @ ${phone.width}x${phone.height}`, async ({
        page,
      }) => {
        const errors = [];
        onErrors(page, errors);
        await page.setViewportSize(phone);
        await app.open(page);
        const probe = await probeOpenMenuStack(page, app);
        expect(probe.ok, app.id + " sheet present " + JSON.stringify(probe)).toBe(true);
        expect(probe.coversTop, app.id + " sheet reaches viewport top " + JSON.stringify(probe)).toBe(
          true
        );
        expect(probe.hitIsBurger, app.id + " hamburger not hit over sheet " + JSON.stringify(probe)).toBe(
          false
        );
        expect(probe.hitInSheet, app.id + " top-left hits sheet/backdrop " + JSON.stringify(probe)).toBe(
          true
        );
        expect(
          probe.titleCoveredByBurger,
          app.id + " hamburger not over menu title " + JSON.stringify(probe)
        ).toBe(false);
        expect(probe.headerBleed, app.id + " no header bleed above sheet " + JSON.stringify(probe)).toBe(
          false
        );
        if (app.id === "drums" && phone.width === 390) {
          await page.screenshot({
            path: "/opt/cursor/artifacts/drums-open-menu-390x844.png",
            fullPage: false,
          });
        }
        if (app.id === "drums" && phone.width === 375) {
          await page.screenshot({
            path: "/opt/cursor/artifacts/drums-open-menu-375x667.png",
            fullPage: false,
          });
        }
        expect(errors.filter((e) => !/favicon|speechSynthesis/i.test(e))).toEqual([]);
      });
    }

    for (const app of JOURNEY_PNG_APPS) {
      test(`${app.id} journey lesson PNGs fill node @ ${phone.width}x${phone.height}`, async ({
        page,
      }) => {
        await page.setViewportSize(phone);
        await app.goto(page);
        const sizes = await page.evaluate((cfg) => {
          const nodes = Array.from(document.querySelectorAll(cfg.node)).slice(0, 8);
          return nodes
            .map((node) => {
              const img =
                node.querySelector(cfg.img) ||
                node.querySelector("img.node-art, img.lesson-art, img.node-ico-png, img.lesson-chip, img");
              if (!img) return null;
              const nb = node.getBoundingClientRect();
              const ib = img.getBoundingClientRect();
              const ratio = nb.width > 0 ? ib.width / nb.width : 0;
              return { ratio, nw: nb.width, iw: ib.width, nh: nb.height, ih: ib.height };
            })
            .filter(Boolean);
        }, { node: app.node, img: app.img });
        expect(sizes.length, app.id + " has journey node images").toBeGreaterThan(0);
        for (const s of sizes) {
          // Healthy fill: not tiny ~25–30% icons. Allow parallel node-scale PRs.
          expect(s.ratio, app.id + " png/node ratio " + JSON.stringify(s)).toBeGreaterThanOrEqual(0.55);
        }
      });
    }

    for (const screen of KEY_SCREENS) {
      test(`${screen.id} no horizontal overflow @ ${phone.width}x${phone.height}`, async ({ page }) => {
        await page.setViewportSize(phone);
        if (screen.prep === "drums") await seedOnboarded(page);
        await page.goto(BASE + screen.url, { waitUntil: "load" });
        if (screen.prep === "drums") await enterPlayIfNeeded(page);
        const pick = page.locator("[data-band], .band-card, .band-pick, .staff-row").first();
        if (await pick.isVisible().catch(() => false)) {
          await pick.click().catch(() => {});
          await page.waitForTimeout(100);
        }
        await assertNoHOverflow(page, screen.id + " " + phone.width);
      });
    }
  }

  for (const phone of PHONES) {
    test(`drums active-play measure + playhead @ ${phone.width}x${phone.height}`, async ({ page }) => {
      const errors = [];
      onErrors(page, errors);
      await page.setViewportSize(phone);
      await seedOnboarded(page);
      await page.goto(BASE + "apps/drums/index.html?band=upper", { waitUntil: "load" });
      await enterPlayIfNeeded(page);
      await page.locator("#menu").click();
      await page.locator("#patterns").click();
      const line = page.locator('[data-act="pick-line"]').first();
      await expect(line).toBeVisible();
      await line.click();
      await page.evaluate(() => {
        if (window.__drums && window.__drums.setCountIn) window.__drums.setCountIn(false);
        if (window.__drums && window.__drums.choose) {
          try {
            window.__drums.choose("four-bar-house");
          } catch (e) {}
        }
      });
      await page.waitForTimeout(120);
      // Prefer a multi-bar line when available.
      if (await page.evaluate(() => !!(window.__drums && window.__drums.advanceToBar))) {
        await page.evaluate(() => window.__drums.advanceToBar(1));
        await page.waitForTimeout(80);
      }
      const probe = await page.evaluate(() => {
        const now =
          document.querySelector("#staff .measure.is-now") ||
          document.querySelector(".measure.is-now") ||
          document.querySelector("#staff .measure");
        const ph = document.getElementById("playhead");
        const pad = document.getElementById("pad");
        const sheetFoot = document.getElementById("sheet-foot");
        const host = document.getElementById("staff-host");
        const win = document.querySelector(".staff-window");
        if (!now || !ph) {
          return { ok: false, reason: "missing-now-or-playhead" };
        }
        const nb = now.getBoundingClientRect();
        const pb = ph.getBoundingClientRect();
        const hostBox = host ? host.getBoundingClientRect() : null;
        const winBox = win ? win.getBoundingClientRect() : null;
        const padTop = pad ? pad.getBoundingClientRect().top : window.innerHeight;
        const footTop = sheetFoot ? sheetFoot.getBoundingClientRect().top : window.innerHeight;
        const clipFloor = Math.min(
          padTop,
          footTop,
          hostBox ? hostBox.bottom : Infinity,
          winBox ? winBox.bottom : Infinity
        );
        const clipCeil = Math.max(hostBox ? hostBox.top : 0, winBox ? winBox.top : 0, 0);
        const unclipped = nb.bottom <= clipFloor + 2 && nb.top >= clipCeil - 2;
        const cx = pb.left + pb.width / 2;
        const cy = pb.top + pb.height / 2;
        const inMeasure =
          cx >= nb.left - 6 &&
          cx <= nb.right + 6 &&
          cy >= nb.top - 12 &&
          cy <= nb.bottom + 12;
        return {
          ok: true,
          unclipped,
          inMeasure,
          nb: { t: nb.top, b: nb.bottom, l: nb.left, r: nb.right },
          pb: { t: pb.top, b: pb.bottom, l: pb.left, r: pb.right, cx, cy },
          clipFloor,
          clipCeil,
        };
      });
      expect(probe.ok, "active measure + playhead present " + JSON.stringify(probe)).toBe(true);
      expect(probe.unclipped, "active measure unclipped above controls " + JSON.stringify(probe)).toBe(
        true
      );
      expect(probe.inMeasure, "playhead inside active measure " + JSON.stringify(probe)).toBe(true);
      expect(errors.filter((e) => !/favicon|speechSynthesis/i.test(e))).toEqual([]);
    });
  }
});
