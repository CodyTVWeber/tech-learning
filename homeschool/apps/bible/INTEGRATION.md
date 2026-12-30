# Shepherd’s Hillside — integrator notes

Subject id: `bible`  
Entry: `homeschool/apps/bible/index.html`  
Theme: a shepherd’s hillside journey — illuminated scripture desk colors (ivory vellum, cedar/olive wood, gold leaf) with a Duolingo-style scenic map and Golden Lion mascot. Learners gather sheep as they memorize, light lanterns for stories, and hang stars for books and character qualities.

## Plug-in contract

- Standalone HTML/CSS/JS. Relative paths only. No CDN, no build step.
- Precache every path in `assets.json` → `files`.
- Pictures are listed in `images.json`. The screen uses the photoreal JPGs in `img/` (`src` on each slot). `images/*.png` stay as kit placeholders.
- Golden Lion poses live in `assets/mascot/{sit,wave,cheer,celebrate,encourage}.png` plus topical shepherd-staff, oil-lamp, open-scroll, harp-listening, lantern-path, resting-hillside (transparent 512×512). Units and screens map to distinct lead poses so the hillside rarely reuses one look. Supporting guests (`lamb`, `donkey`, `dove`) ship `sit`/`cheer`/`celebrate` under `assets/mascot/guests/<id>/` and appear on matching Journey perches and lesson/unit clears; missing guest poses fall back to the Golden Lion. Per-lesson transparent PNGs live in `assets/lessons/<lesson-id>.png` (60 stops matching the Journey inventory) and appear on map nodes, lesson headers/cards, and clear screens. Lion, guests, and lesson PNGs stay crisp and still; pose or lesson art changes by swapping the image, never by CSS bounce/wobble/float.
- Band from `?band=` else `localStorage['hs.band']` else an in-app picker.
  Bands: `baby`, `toddler`, `preschool`, `early`, `primary`, `upper`.
- Progress: `HS.progressKey('bible')` (`hs.progress.<folder>.bible`) — sheep ids, lantern count, stars, done maps, KJV/WEB toggle, plus `journey` (xp, streak, onboarded, cleared, Silver+/Gold tiers, playedAt, 1·3·7 fold-check reviews) and `history.recent`.
- No grades. Rewards are sheep, lanterns, stars, XP, streak, and Silver+ mastery. Lesson/unit clears wait on Continue (unit wins also offer Back to Journey).
- No runtime network. Web Speech for read-aloud when the browser has it. WebAudio for chimes.
- Registers `sw.js` scoped to this folder so the app can run offline on its own, unless `document.documentElement.dataset.runner === "1"` (the learner runner already controls the page).
- Standalone screens keep “Untested, awaiting parent test.” as a quiet desk colophon (`.colophon`). The kit banner covers the runner (`html[data-runner]`); the app hides its own mast and colophon there.
- Home is the scenic Journey map with a compact map HUD (streak, XP, path progress, History). First visit runs a short skippable onboarding (Golden Lion `wave`). Active study/quiz screens keep the mascot off so play stays uncluttered. Hamburger reaches free-practice paths, history, and band change.
- Standalone service worker cache is `hs-bible-v22`.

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
- Do not animate mascot PNGs with CSS motion; switch static poses only.

Anki (`homeschool/decks/bible-src/`): fronts never contain the answer; every card is self-contained text. `.apkg` builds use a fixed timestamp and zip `date_time`. Prefer checking `cards.csv` / `catalog.json` note counts over byte-diffing archives.
