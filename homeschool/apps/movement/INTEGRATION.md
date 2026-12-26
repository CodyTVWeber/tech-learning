# Movement app — integrator notes

Plug this folder in as subject `movement`. Do not rewrite files here unless the scaffold path layout changes.

## Mount
- URL: `/homeschool/apps/movement/` (GitHub Pages: `/tech-learning/homeschool/apps/movement/`)
- Entry: `index.html`
- Theme name to show in nav: **Circus Parade**
- Visual chrome: scenic **Cheetah Trail** map (maple / linen / forest / amber). Drill copy stays Circus Parade.
- Home: compact map HUD (streak, XP, progress, History) + winding unit trail. Lead Cheetah poses in `assets/mascot/` (core sit/wave/cheer/celebrate/encourage plus topical stretching, balancing-log, sprinting-stride, high-knees, cool-down, jumping-arc); Mountain Goat guest in `assets/mascot/guests/mountain-goat/`.

## Contract
- Band: `?band=` (`baby` | `toddler` | `preschool` | `early` | `primary` | `upper`). Else `localStorage['hs.band']`. Else in-app picker. No exact ages on screen.
- Progress: `HS.progressKey('movement')` (`hs.progress.<folder>.movement`) — `{ stars, ribbons[], stamps[], done{}, journey{}, updated }`. Stars/ribbons/stamps only; never grades. `journey` holds xp, streak, onboarded, history.
- Quiet toggle: kit `HS.muted()` / `hs.mute` is the contract. `HS.followMute` silences WebAudio and speech and sets `html[data-app-quiet]`. Standalone still mirrors `localStorage['hs.movement.quiet']`. A standalone quiet button calls `HS.toggleMute()` when the kit is loaded.
- Precache: read `assets.json` → `files`. Standalone `sw.js` precaches that list. Do **not** register it inside the learner runner (`dataset.runner`).
- Visible “Untested, awaiting parent test.” fieldhouse tag lives **inside** the gym mast (not a stacked strip above the header). Muted forest/chalk locker stamp — not a loud orange pill. Hidden in the runner; the kit banner remains. Not screen-reader-only.
- At `max-width: 719px` (phone floor `390×844`) the mast folds band chip, stars, sound, and the untested tag into an accessible **Menu** hamburger (`#menu-btn` / `#mast-menu`, `aria-expanded`, Escape to close). Map HUD and primary drill controls stay on screen. Coach notes, bag check, extra rhymes, count skips, and stamps sit in `<details class="fold extras">`. Desktop (`1280×800`) keeps the full mast. Standalone cache is `hs-movement-v20`.
- Cheetah lead + Mountain Goat guest: static PNG pose swaps only (no CSS animation on mascot images). Off active drill screens. Guest missing PNG falls back to Cheetah.
- Images: `images.json` slots. Generated stills ship in `images/`. Mascot poses in `assets/mascot/` (+ guests). Per-lesson map/header art in `assets/lessons/` (still PNGs; no float/wobble).

## Coverage
| Band | What opens |
|---|---|
| baby | Wagon Watch, Lap Tent rhymes |
| toddler | Watch, rhymes, parade, freeze, step count |
| preschool | Rhymes, parade, ringmaster, freeze, count, ballet shapes, practice tent |
| early | Parade, ringmaster, freeze, count, ballet, tap, practice, glossary |
| primary | Parade, ringmaster, freeze, count, tap, street-beat, builder, practice, glossary |
| upper | Parade, ringmaster, freeze, count, builder, practice, glossary |

Dance-class alignment (generic shapes, original cues — not studio combos): preschool ballet+creative; early ballet+tap; primary tap+street-beat; no ballet track on primary.

## Anki
Public decks live in `/homeschool/decks/movement/` with CSV + `build.py` in `/homeschool/decks/movement-src/`. Fronts never contain the answer; cards are text-only (no missing picture). `.apkg` is written with a fixed zip timestamp; `catalog.json` holds note counts so CI can skip byte-diffing the zip wrapper.

## Do not
- Do not link CC recitation, studio class tapes, or copyrighted lyrics.
- Do not show last names or exact ages.
- Mark UI untested; never claim the app has been tried with learners.
