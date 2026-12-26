# Choir Loft — integrator notes

Subject id: `singing`  
Entry: `homeschool/apps/singing/index.html`  
Theme: choir loft / solfege studio. Voices take pews as pitch, rhythm, solfege, and songs grow.

Looks nothing like Shepherd’s Hillside (Bible) or Songbird Forest leftovers: midnight velvet navy, acoustic maple pews, amber stage lamp, ivory music paper, Palatino + Avenir Next — vs linen ochre, moss canopy, or purple glass.

## Plug-in contract

- Standalone HTML/CSS/JS. Relative paths. No CDN. No build.
- Precache `assets.json` → `files`.
- Pictures in `images.json`. Bird stills in `img/` remain for pitch matching. The home hero is an inline SVG (`preserveAspectRatio="xMidYMid meet"`). `images/*.png` stay as kit placeholders.
- Band: `?band=` else `localStorage['hs.band']` else picker.
  Bands: `baby`, `toddler`, `preschool`, `early`, `primary`, `upper`.
- Progress: `HS.progressKey('singing')` (`hs.progress.<folder>.singing`).
- Microphone is optional, local, never uploaded. Pitch matching still works by tapping matching calls if the mic is off.
- Melodies are WebAudio oscillators, not audio files. First gesture primes a silent buffer and sets `navigator.audioSession.type = "playback"` when that API exists. `HS.followMute` zeros master gain, cancels speech, and reports `html[data-app-quiet]`.
- Registers folder-scoped `sw.js` for standalone offline, unless `document.documentElement.dataset.runner === "1"` (the learner runner already controls the page). Cache name is `hs-singing-v17`.
- Results / celebrate uses the shared music pass bar: 1★ pass at ≥75% (`C`/`C+`), 2★ at ≥85% (`B`/`B+`), 3★ at ≥92% (`A`/`A+`). Stars reveal one-by-one with a letter-grade pill; mascot PNGs stay still.
- Journey map nodes and lesson headers use still `assets/lessons/<lesson-id>.png` art (41 stops). Decorative emoji/SVG lesson badges are gone; path connectors plus lock/check SVG primitives stay.
- Standalone chrome hides the app’s own “Untested, awaiting parent test.” banner so it does not clash with the loft hero. The kit still shows that banner in the runner (`html[data-runner]`). App mast is hidden in the runner.
- Band picker is a musical staff (clef + hairline staff lines + note-cue rows), not six identical drop-shadow cards. Hero caption sits in its own bar under the loft drawing, never over the art. Pew blurbs wrap on small screens (no ellipsis). The left-margin clef is a filled, well-proportioned engraved G-clef (public-domain Wikimedia path), not a stretched stroke doodle. The loft banner is a shaded choir-loft drawing (organ pipes, wooden risers, hanging lantern, engraved staff card). Staff pills stretch to a right barline on desktop.
- Standalone phones (`max-width: 719px`, including 390×844): overflowing mast controls and loft tabs fold into an accessible hamburger (`#menu` / `#menu-drawer`, Escape and backdrop close). Primary drill controls stay on the page. Settings and extras (studio notes, mic list, extra song shelves) sit in `<details>` toggles. The runner still hides the mast and keeps the bottom dock; do not paint a second header.
- Home is a scenic Journey map (`#home`): compact `.map-hud` (streak, XP, path meter, History), winding `unit-wind` trail (`trail-bed` / `trail-road` / `trail-dash`), `map-scenery`, and unit `map-zone` banners. First visit after the band pick runs skippable onboarding (`#onboard`: wave, daily goal, Brand new / I've sung before). I've sung before starts a test-out. `#history` lists past runs. Journey progress lives on `journey` / `history` inside `HS.progressKey('singing')`.
- Northern Cardinal lead mascot PNGs (`assets/mascot/*.png`, class `.choir-buddy`) swap by state and stay still (`animation` / `transform` none — never animate organic mascot PNGs). Core poses plus topical singing-branch, tuning-fork, listening-headtilt, sheet-stand, warmup-breath, conducting-wing keep units and screens from reusing one look. Supporting guests: Mockingbird on Pitch rail, Tree frog on Pulse / Hymn shelf, Humpback whale on Solfege (`assets/mascot/guests/…`, class `.singing-guest`). Guests ship `sit` / `cheer` / `celebrate` only; missing poses fall back to Cardinal. Lead and guests stay off live pitch, rhythm, solfege, and song-play screens. Lesson-clear uses cheer; unit-complete uses celebrate.

Offline check (Playwright): load `index.html`, wait for the service worker, set offline, reload, pick a band, match a pitch call and play a hymn melody.

## Coverage

- Pitch matching (mic autocorrelation + tap-to-match)
- Rhythm patterns (ta, ti-ti, rests, dotted for upper)
- Solfege Do–Re–Mi with original “Climb the Branch” (not copyrighted movie lyrics)
- Public-domain hymns: Jesus Loves Me, Amazing Grace, Doxology, Holy Holy Holy, What a Friend, This Is My Father’s World, Come Thou Fount, Fairest Lord Jesus, The B-I-B-L-E, I’ve Got the Joy, Jesus Loves the Little Children, plus PD children’s tunes for baby
- Original studio songs for high/low, beat, echo, dynamics, warm-up

## Do not

- Do not add Classical Conversations Bible-song lyrics or audio.
- Do not add copyrighted hymn translations still in copyright (e.g. How Great Thou Art).
- Do not send mic samples off-device.
- Do not write family last names.

Anki (`homeschool/decks/singing-src/`): fronts never contain the answer; every card is self-contained text (no “how many” that depends on a picture). `.apkg` builds use a fixed timestamp and zip `date_time`. Prefer checking `cards.csv` / `catalog.json` note counts over byte-diffing archives.
