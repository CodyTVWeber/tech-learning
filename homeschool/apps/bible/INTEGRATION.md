# Shepherd’s Hillside — integrator notes

Subject id: `bible`  
Entry: `homeschool/apps/bible/index.html`  
Theme: a shepherd’s hillside, drawn as an **illuminated scripture desk** (ivory vellum, cedar/olive wood, gold leaf). Learners gather sheep as they memorize, light lanterns for stories, and hang stars for books and character qualities.

## Plug-in contract

- Standalone HTML/CSS/JS. Relative paths only. No CDN, no build step.
- Precache every path in `assets.json` → `files`.
- Pictures are listed in `images.json`. The screen uses the photoreal JPGs in `img/` (`src` on each slot). `images/*.png` stay as kit placeholders.
- Band from `?band=` else `localStorage['hs.band']` else an in-app picker.
  Bands: `baby`, `toddler`, `preschool`, `early`, `primary`, `upper`.
- Progress: `HS.progressKey('bible')` (`hs.progress.<folder>.bible`) (sheep ids, lantern count, stars, done maps, KJV/WEB toggle).
- No grades. Rewards are sheep, lanterns, and stars.
- No runtime network. Web Speech for read-aloud when the browser has it. WebAudio for chimes.
- Registers `sw.js` scoped to this folder so the app can run offline on its own, unless `document.documentElement.dataset.runner === "1"` (the learner runner already controls the page).
- Standalone screens keep “Untested, awaiting parent test.” as a quiet desk colophon (`.colophon`), not a gold strip at the top. The kit banner covers the runner (`html[data-runner]`); the app hides its own mast and colophon there.
- At `390×844`, secondary mast controls (band chip, kicker) and extra dock tabs (Stories, Books, Heart) fold into an accessible hamburger (`aria-label="Menu"`, `#hill-menu`). Fold and Memory stay on the dock. The runner hides the mast, so the hamburger sits on the dock there. Settings and extras (translation, flock) collapse behind `<details>` on small screens and stay open from `720px`.
- Standalone service worker cache is `hs-bible-v5`. Verse text sits in a parchment `.verse-card`; path chips and done-rows stay quiet (no gold/olive status blobs).

Offline check (Playwright): load `index.html`, wait for the service worker, set offline, reload, pick a band, play Memory and a story. Passed.

## Coverage

- Scripture memory (KJV + WEB, public domain only)
- Bible stories in canonical-ish narrative order (original tellings)
- All 66 books
- Character qualities (fruit of the Spirit and related virtues, original notes + KJV/WEB verse)

## Do not

- Do not paste Classical Conversations recitation cards or Bible-song lyrics from class.
- Do not show child names, ages, or grades. Do not write family last names.
- Do not point this app at a shared CSS/JS kit; it is self-contained on purpose.

Anki (`homeschool/decks/bible-src/`): fronts never contain the answer; every card is self-contained text. `.apkg` builds use a fixed timestamp and zip `date_time`. Prefer checking `cards.csv` / `catalog.json` note counts over byte-diffing archives.
