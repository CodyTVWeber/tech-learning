# Science — Field Expedition

Theme: lovable Otter field-buddy expedition first, then a naturalist's herbarium notebook on a slate lab bench (olive canvas tape, verdigris lens, pressed-leaf stamps). Distinct from Drum Line Shed (maple/steel), Treasure Voyage (abyss/brass), and Garden reading (sunlit letterpress desk).

Band via `?band=` or `hs.band`. If neither is set, a trail picker. Allowed: `baby | toddler | preschool | early | primary | upper`. No grade labels, no exact ages, no family names.

Progress: `HS.progressKey('science')` (`hs.progress.<folder>.science`)
Shape: `{ band, stars, stamps[], specimens[], experiments[], trails{}, journal[], babyPlates[], journey, history, updated, updatedAt }`. Stars and stamps are collectibles, not grades.

`journey` stores `{ xp, streak, lastDay, done, playedAt, introSeen, placed, onboarded, dailyGoal, skill }`. `history` stores a bounded `{ recent[≤40], best{id→run} }` of field walks. `journey.lastDay` is a local date stamp only.

## Journey (Units 0–9)

Winding scenic trail persisted in `journey`. First visit runs skippable onboarding (daily goal + skill) with a waving Otter; returning visits land on the Journey map. Compact map-HUD shows streak, XP, daily goal, progress, and History. Path nodes open the existing field views. Baby band keeps Nest plates and skips the Journey.

- **Unit 0:** Trail start
- **Unit 1:** Habitats
- **Unit 2:** Tin and lens
- **Unit 3:** Lab tent
- **Unit 4:** Body station
- **Unit 5:** Machines
- **Unit 6:** Weather hill
- **Unit 7:** Sort table
- **Unit 8:** Lookout and topic trails
- **Unit 9:** Journal

Empty units for a band are skipped. Completing every stop in a unit unlocks the next. `journey.placed` records test-out unlocks. Otter poses (`sit`, `wave`, `cheer`, `celebrate`, `encourage`, plus topical field-journal, specimen-jar, binoculars, collecting-shell, measuring-beaker, satchel-rock) are transparent PNGs in `assets/mascot/`, wired by `js/mascot.js` (`ScienceMascot`). Otter is the main field guide; units map to distinct lead poses so the trail rarely reuses one look. Units and topic nodes may set an optional `guest` id; guest art lives under `assets/mascot/guests/<id>/{sit,cheer,celebrate}.png` (`bombardier-beetle`, `firefly`, `cuttlefish`, `pistol-shrimp`, `electric-eel`). Guests appear on matching Journey banners/perches and lesson/unit clear screens. Missing guest PNGs fall back to the Otter pose via `ScienceMascot.fallback`. Guest and Otter images stay still (no CSS bounce, wobble, or float); pose or guest changes with state only. Otter stays off active practice screens. Per-lesson art lives in `assets/lessons/<lesson-id>.png` (still PNGs on journey nodes, cards, and headers).

## Runner

When `document.documentElement.dataset.runner === "1"`, **do not** register `sw.js`. Resolve files with `HS.url(path)`. Standalone `index.html` may register `./sw.js`.

## Small screens

At `max-width: 760px` (including 390×844), field posts **Journey, History, Habitats, Tin, Lab, Body, Journal**, plus **Read** and **Trail**, live in an accessible hamburger (`#btn-menu` → `#field-menu`). **Map** stays on the chrome. Desktop keeps the full tab row.

## Untested

The colophon keeps **Untested, awaiting parent test.** Science hides its own top banner so field content starts high in the fold. The kit still shows `.hs-banner` in the runner.

## Precache

`assets.json` lists every runtime file, including `js/mascot.js`, `js/journey.js`, `js/history.js`, the eleven Otter PNGs, the fifteen guest pose PNGs under `assets/mascot/guests/<id>/`, and the 77 per-lesson stills under `assets/lessons/<lesson-id>.png`. Standalone cache name is `hs-science-v16`. If a guest file is missing, the service worker skips the failed precache fetch and `ScienceMascot.fallback` swaps that slot to Otter. Journey nodes, lesson cards/headers, and clear screens use the lesson PNGs (still — no CSS float/wobble/bounce). Keep SVG only for path connectors; completed-node checks use `assets/ui/ui-check-badge.png`. Specimen and magnify plates in `images/` remain original field-guide SVGs for close looking. `images.json` lists slots (`file`, `width`, `height`, `alt`, `themeNotes`, `slot`). Do not list this file (`INTEGRATION.md`) in `assets.json`.

## Sounds

WebAudio only (page turn, stamp, chirp, drop). Mute honors `hs.mute` and `HS.muted()`. Read-aloud uses `HS.speak` inside the learner runner and `speechSynthesis` when the kit speaker is absent. Nest, Meadow, and Garden Path start with read-aloud on. Never cancel speech just to dodge runner layout.

## Printables (letter, toner-light)

- `printables/experiments.html`
- `printables/journal.html`
- `printables/specimen-cards.html`
- `printables/field-guide.html` (original body sketch — not class coloring pages)

## Decks

Per-band `.apkg` + CSV: `homeschool/decks/science/` and `homeschool/decks/science-src/`.
JSON sources the kit builder can read: `apps/science/data/{baby,toddler,preschool,early,primary,upper}.json` (`prompt` / `answer` / `audioText`).

`.apkg` is written with a fixed zip timestamp (`1700000000`). CI should compare CSV + sqlite note counts (`decks/science/catalog.json`), not byte-diff the zip wrapper.

Card rules: fronts never contain the answer; every card is complete in text (no missing picture).

Parent-run Anki. Do not attach any private Cycle 3 recitation pack.

## Coverage

Cycle 3 science **topic titles** (anatomy/physiology markers 1–12, chemistry 13–19, creation-science 20–24) with original notes and quizzes. States of matter is an extra labeled warm-up and is not a week number; atomic number stays week 13. Broader sweep: habitats, animals, plants, weather, five senses, simple machines, body. Faith-friendly (God's design). Scripture: KJV only.

## Do not

- Do not paste recitation text, songs, or class coloring pages
- Do not add child names, last names, or exact ages
- Do not claim the app is tested with children
