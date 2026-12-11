# Science — Field Expedition

Theme: naturalist's field expedition — herbarium notebook on a slate lab bench (olive canvas tape, verdigris lens, pressed-leaf stamps). Distinct from Drum Line Shed (maple/steel), Treasure Voyage (abyss/brass), and Garden reading (sunlit letterpress desk).

Band via `?band=` or `hs.band`. If neither is set, a trail picker. Allowed: `baby | toddler | preschool | early | primary | upper`. No grade labels, no exact ages, no family names.

Progress: `HS.progressKey('science')` (`hs.progress.<folder>.science`)
Shape: `{ band, stars, stamps[], specimens[], experiments[], trails{}, journal[], babyPlates[], updated, updatedAt }`. Stars and stamps are collectibles, not grades.

## Runner

When `document.documentElement.dataset.runner === "1"`, **do not** register `sw.js`. Resolve files with `HS.url(path)`. Standalone `index.html` may register `./sw.js`.

## Small screens

At `max-width: 760px` (including 390×844), field posts **Habitats, Tin, Lab, Body, Journal**, plus **Read** and **Trail**, live in an accessible hamburger (`#btn-menu` → `#field-menu`). **Map** stays on the chrome. Extra stamp counts and print links sit in `<details class="fold extras">` so the trail cards stay in the fold. Desktop keeps the full tab row and opens those folds.

## Untested

The colophon keeps **Untested, awaiting parent test.** Science hides its own top banner so field content starts high in the fold. The kit still shows `.hs-banner` in the runner.

## Precache

`assets.json` lists every runtime file. `images.json` lists slots (`file`, `width`, `height`, `alt`, `themeNotes`, `slot`). Original SVG plates ship now; `images/ui/placeholder.svg` is reserved for a later photograph wave. Do not list this file (`INTEGRATION.md`) in `assets.json`.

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
