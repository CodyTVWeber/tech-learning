# Art app — integrator notes

Plug this folder in as subject `art`. Visual language is a **sunlit atelier** on gallery linen (graphite frames, cadmium / ochre / cobalt) — keep it distinct from Circus Parade and Field Expedition.

## Mount
- URL: `/homeschool/apps/art/`
- Entry: `index.html`
- Nav title: **Harbor Studio**
- Blurb: Look, mix, then draw it on paper. Colors, shapes, step lessons, a paint canvas, and public-domain masterpieces.

## Contract
- Band: `?band=` (`baby` | `toddler` | `preschool` | `early` | `primary` | `upper`). Else `localStorage['hs.band']`. Else picker. No exact ages.
- Progress: `HS.progressKey('art')` (`hs.progress.<folder>.art`) — `{ stars, postcards[], stamps[], done{}, updated }`.
- Quiet: `localStorage['hs.art.quiet']`
- Precache: `assets.json` → `files`. Standalone `sw.js` caches that list (`hs-art-v20`). Do **not** register it inside the learner runner (`dataset.runner`).
- Phone chrome (390×844): overflowing Home / Sound / band chip sit in the `#menu-btn` hamburger (`#atelier-menu`). Brand and XP stay on the bar. After band pick, home is a scenic Panther Chameleon journey map (compact HUD + winding trail; Belted Kingfisher may guest on nature/line zones; Bowerbird on Mix Pan / Postcard Rack; Peacock on Color Dock / Open Canvas). Studio notes fold behind `<details class="fold">`. The SVG atelier strip is picker-only.
- Journey progress lives under `progress.journey` (`xp`, `streak`, `doneNodes`, `testedOut`, `onboarded`, …) while `stars` / `postcards` / `stamps` / `done` stay for collectibles.
- Lead mascot: `assets/mascot/{sit,wave,cheer,celebrate,encourage}.png` plus topical watercolor, charcoal-sketch, sculpting-clay, color-wheel, mixing-palette, framing-canvas (Panther Chameleon). Units and screens map to distinct lead poses. Guests: `assets/mascot/guests/kingfisher/` (core poses), `assets/mascot/guests/bowerbird/` and `assets/mascot/guests/peacock/` (`sit`/`cheer`/`celebrate`, else chameleon) — static pose swaps only; never CSS-animate the images. Mascots stay off active draw/practice screens. PWA icons regenerate from lead `wave.png` via `tools/homeschool/make_mascot_icons.py`.
- Art chrome hides its own “Untested, awaiting parent test.” banner. The kit still shows that banner in the runner (`#hs-chrome .hs-banner`). Never claim the app has been tried with learners.
- Images: `images.json`. Generated studio stills in `images/`. Masterpiece slots in `images/masters/` (public-domain museum photographs, credited).

## Coverage
| Band | What opens |
|---|---|
| baby | Color dock, fat-brush canvas |
| toddler | Colors, shapes, canvas, Looking Wall (simple pointing) |
| preschool | Colors, shapes, mix, pier lessons → paper, canvas, looking |
| early | Mix, lessons, canvas, looking, artist cards, studio challenges (mirror / upside-down) |
| primary | Mix, lessons (perspective start), looking, artists, challenges |
| upper | Lessons (2-point, value, master line-copy), looking, artists, challenges |

Math-style handoff for drawing: **technique on screen, finish on paper.** The canvas is play, not the graded work (and nothing is graded).

## Anki
`/homeschool/decks/art/` with CSV + `build.py` in `/homeschool/decks/art-src/`. Artists and artworks plus colors/shapes for younger bands. Fronts never contain the answer; cards stand alone without a missing picture. `.apkg` uses a fixed zip timestamp; `catalog.json` holds note counts.

## Do not
- Do not ship Picasso / O’Keeffe / Rockwell / Wyeth / Lichtenstein / Grandma Moses images (still in copyright). Topic-level talk is fine; this app uses older public-domain pictures only.
- Do not paste CC Fine Arts recitation text. Studio challenges align to drawing ideas (mirror, upside-down, abstract, perspective) in original wording.
- Mark UI untested; never claim the app has been tried with learners.
