# Drum Line Shed — integrator notes

Subject id: `drums`  
Entry: `homeschool/apps/drums/index.html`  
Theme: a drum-line practice shed. Bone chart paper in a maple frame, black rubber floor, two wide snare pads. Cool steel wall, maple frame. Not the circus, the ship, or the forest.

## Contract

- Band: `?band=` else `localStorage['hs.band']` else a picker. Bands: `baby`, `toddler`, `preschool`, `early`, `primary`, `upper`. No ages on screen.
- Runner (`html[data-runner]`) hides this app’s title, mute, and band bar. The kit chrome is the only kit bar. Play chrome keeps **Start**, a **Full** fullscreen toggle, a compact **Journey** pill, and the hamburger. A **Tap to enable** pill shows only while `AudioContext` is locked. Fullscreen uses the Fullscreen API (`requestFullscreen` / `webkitRequestFullscreen`). If the browser cannot hide chrome (common on iOS Safari), the page expands in place and a short Add to Home Screen tip appears.
- Progress: `HS.progressKey('drums')` / `localStorage['hs.progress.drums']` when standalone — `{ stamps, lastId, latencyMs, metroOn, countIn, speed, loopMode, motionBoost, volume, mastery, lastRun, journey, history, updatedAt }`. Stamps are collectibles. Mastery stores `{ mark, bestHitRate, bestStreak, runs }` per piece id. `journey` stores `{ xp, streak, lastDay, tiers, bestBpm, dynBest }` with Bronze / Silver / Gold per piece. `lastRun` stores landed/need/mark plus composite (0–100) and stars (0–3). `history` stores a bounded `{ recent[≤40], best{id→run} }` of past runs (local day, lesson, BPM, score, tier, Timing/Sticking/Dynamics, weakest area) for Previous results (per lesson) and the Journey History view. No names, ages, or surnames. `journey.lastDay` is a local date stamp only.
- Latency calibration: `localStorage['hs.drums.latencyMs']` (also copied onto the progress object). Milliseconds to subtract from a tap, and to shift the playhead, for headphone or phone lag. Range −250 to 250.
- Mute: `HS.muted()` / `hs.mute`. Default is **unmuted** (`hs.mute` is not `"1"`). The kit `hs-mute` event silences the snare, the clicks, the rock backing, loaded audio, and speech. Visual metronome pulse still moves. There is no private mute key. `HS.followMute` sets `html[data-app-quiet]`. Tapping **Tap to enable** or **Sound: Muted** unlocks Web Audio on the same gesture and clears mute.
- Standalone registers `./sw.js` (ignoreSearch, navigate falls back to cached `index.html`, cache `hs-drums-v42`). The runner does not register it. Standalone is installable: `manifest.webmanifest`, 192/512 `any` icons, 192/512 maskable icons with safe-zone padding, 180 `apple-touch-icon`, maple theme/background `#b57438`, `beforeinstallprompt` **Install app** in the hamburger (iOS Safari gets an Add to Home Screen tip).
- Precache list: `assets.json`. New runtime JS, CSS, manifest, guest PNGs, lesson PNGs, scenery landmarks, painted unit WebP backgrounds (`assets/img/bg-unit-0.webp`…`bg-unit-8.webp`), and icon files must be listed there. Regenerate PWA marks with `python3 tools/homeschool/make_mascot_icons.py drums` (from Woodpecker `wave.png`).

## What plays

The chart shows up to **four measures** at a time on the active page. When a lesson needs more than one page (`totalBars > barsPerPage` and `barsPerPage >= 2`), each non-final page keeps a full-size **look-ahead** row: the first `barsPerPage - 1` measures play, and the bottom measure is an unclipped preview of the next page’s first bar (badged **Next page** / **On deck**). Playback steps by `barsPerPage - 1`, so that preview becomes the top **Now** bar on the turn — the drummer already saw Beat 1. The final page plays remaining bars with no extra turn. **Now** / **On deck** / **Next page** sit in a reserved top-right pill lane above stem height, so dense 16th beams do not collide with the labels. Same-page bar changes keep the staff still (cursor only). Page turns use a 150ms overlap (`cubic-bezier(.22, 1, .36, 1)`, reduced-motion honored) while `.staff-window` stays locked to the page row count so the staff does not shrink. A compact footer under the staff shows **Next page · bar N** or **Last page** (plus Hear example); it no longer clips a second staff SVG. A **Bar 3 / 8** label tracks place. The streak label overlays the staff and does not shift layout. Live scoring chips sit in `.live-strip` above `.staff-view`, so their box never covers notation.

Play chrome on a phone (`390×844` floor) is one row: hamburger, title + bar advance + pulse, primary **Start**. Journey, Full, and Tap-to-enable live in the hamburger (they return to the header at `720px` and up). The drawer keeps **Snare Journey**, Patterns, Line up, and Full screen at the top; Settings, Units, and Extras fold behind `<details>`.

Two **wide rectangular pads** sit side by side under the staff. Left pad is **L**, right pad is **R**. Each pad maps **bottom → `pp`** through `p`, `mp`, `mf`, `f` to **top → `ff`**. Three tap zones sit on the pad face as a quiet color wash only (no zone text): **top third Accent** (warm/red, `f`–`ff`), **middle Normal**, **bottom Soft** (cool/blue, `pp`–`p`). The **L** / **R** letter is the only face label; full names live in `aria-label` and a long-press tip. Hits use pad geometry plus `touchstart`/`pointerdown` (capture, non-passive) so a composited staff layer cannot steal the tap; inner cues use `pointer-events: none` under a `.pad-hit` film. Keys: `D`/`F` left, `J`/`K` right; Space/Enter still tap. Pads use `touch-action: none`, and the dock uses `env(safe-area-inset-bottom)` plus `overscroll-behavior: none` so a quiet tap at the bottom does not trip the phone’s home-bar gesture.

Staff heads show dynamics as **size + color + italic `pp`/`p`/`mf`/`f`/`ff` labels** (small/blue vs large/red) plus `>` on loud/accent notes. Snare gain and timbre spread those same three bands so a ghost and an accent are obvious by ear. Live HUD sits in a **dedicated strip above the staff** (never over noteheads or staff lines). While a note is sounding, two chips update at once — **note/timing** (`Note on time` / `Note close` / `Wrong hand` / `Missed note`) and a bold **want → got** volume chip (`ff → pp`) with `Volume good` / `Too soft` / `Too loud`. A right-time `pp` hit on an `ff` note shows timing right and volume wrong, not one mixed state.

Clicks, the playhead, and note-hit grading share one transport origin (`t0` + `beatDur`). Piece clicks are scheduled on that grid; the idle metronome cannot queue leftover ticks onto a run. `stopAll` kills the idle scheduler (including a callback already in the timer queue) before a new origin is armed.

**Sticking:** Rudiments and Unit 1 stroke lessons mark every playable note `R` or `L` under the head. A matching pad is Perfect/Good; the other pad is a **Hand** miss (wrong-hand feedback, streak reset). Shed lines and other unmarked notes accept either pad. Count-in is a toggleable one-bar `1-2-3-4`. Judging uses `AudioContext.currentTime`, not `setTimeout`. Rests use distinct whole / half / quarter / 8th / 16th glyphs and split at beat boundaries. AudioContext is resumed on the same touch gesture as the hit.

Rudiments and every other piece play **once per Start** unless the loop control is on (`bar` / `2 bars` / `piece`) or the chart has an explicit `repeat` flag. The metronome **stops the instant any run or section finishes** — piece end, Stop, Back, lesson switch, mute, or page hide. Preference `metroOn` is unchanged; idle clicks do not restart unless the family taps **Clicks on**. The results card is **symbol-first**: per-category stars (timing / sticking / dynamics), compact ✓/✕ hit-miss counts, and **Next: {title}** or **Sequence complete**. Wordy TTS and tips live behind a scrollable **Details** toggle. It does not silently restart the same lesson. Clicks and pulse respect `HS.muted()` / `data-app-quiet`. BPM is 40–200. Layout is small-phone-first (`320×568`, `360×640`); the staff pane, set list, and hamburger drawer all scroll vertically.

| Band | Content |
| --- | --- |
| baby | Four Steady |
| toddler | Four Steady, Quiet Middle |
| preschool | those, plus Walk and Wait, Unit 0 how-to, Unit 1 strokes, Single Stroke Roll, Flam |
| early | those, plus After One, Little Pairs, more rudiments, Backbeat Door, Ghost Hall |
| primary | those, plus Split Line, Long and Short, Five Stroke, Flam Accent, song lessons, Yard Gate, Porch Light |
| upper | all lines, Units 0–8, song lessons, and play-along |

Homes: preschool, early, primary, and upper are on. Toddler and baby are `none` in `stages.json` (the standalone page still runs `?band=toddler` for the offline check).

Set list groups: Shed lines, Units 0–8, Table of time, Side lessons, Song lessons, Play-along.

A shed stamp is written after a piece plays through with at least one Perfect or Good. Stopping early does not stamp. The end of a (non-looping) piece shows a compact results card: overall **0–3 stars** plus **0–100%**, then one star row per category (timing / sticking / dynamics) with compact `hit/need` counts. Composite weights are timing 50, sticking 25, dynamics 25; unused legs fold into timing. Stars: 3 at ≥85, 2 at ≥70, 1 at ≥40, else 0. The spoken line is the short TTS summary (score, stars, notes, next or sequence complete), shown only inside **Details**. The staff pane, report Details, set list, and menu drawer scroll if content overflows at 1.25–1.5× system font on a 320-wide phone. It does not show a school grade.

## Journey (Units 0–8)

Winding snare path persisted in `journey`. First visit runs skippable onboarding (daily goal + skill) with no signup; returning visits land on the Journey. Open it in one tap from the header **Journey** pill or the first hamburger item (**Snare Journey**). The view is an S-curve of circular lesson nodes on full-bleed painted unit trails (`assets/img/bg-unit-0.webp`…`bg-unit-8.webp`, crossfaded seams) under unit banners, with transparent scenic roadside PNG landmarks along Units 0–8 (`assets/scenery/landmark-*.png`) and a transparent Woodpecker mascot beside the path (never on the live pads). The painted trail is the road — no flat SVG path. Flat CSS signposts and flags are not used. Palm Cockatoo and Kangaroo Rat guests may perch on topical stick/rudiment and tempo/subdivision units (`sit` / `cheer` / `celebrate`; `wave` / `encourage` stay Woodpecker). Bronze / Silver / Gold medallions, XP, streak, an overall path meter (endowed head-start stamp before the first Silver+), and the next recommended lesson. `journey.onboarded`, `journey.dailyGoal`, and `journey.skill` store the first-visit choices. Progress fills use `transform: scaleX` inside a clipped `.path-meter-track` / `.celebrate-meter` trough (not layout width). Silver+ unlocks the next unit (Bronze = tried). `journey.placed` records test-out unlocks. Set list stays free practice. **Groove checks** return Silver+ lessons on expanding 1 → 3 → 7 day gaps (`journey.reviewCount`). **Previous results** lives on each lesson screen (and Results) only after that lesson has at least one recorded attempt; it opens that lesson’s past attempts plus a “what to work on” focus and a one-tap Practice jump. The Journey map still has a History chip for the all-runs view. The hamburger menu no longer lists Past results. **Hear example** is a small low-contrast control in the sheet footer corner (right of Last page / Next page meta — not above the staff, not beside Start, not in the hamburger). Hearing an example before a Silver+ pass marks that lesson as needing two Silver+ runs to lock progression (`journey.exampleHeard` / `passNeed` / `passCount`).

- **Unit 0:** How to play — L/R pads, soft-to-loud dynamics, ready check.
- **Unit 1:** Grip and strokes — matched grip, Full / Down / Up / Tap, Bucks finale.
- **Unit 2:** Single Stroke Roll, Single Stroke Four, Single Stroke Seven, weak-hand lead.
- **Unit 3:** Long Roll (open double), Buzz Eights, S-P-OO-L press.
- **Unit 4:** Flam, Flam Accent, Flam Tap, Flamacue, Swiss Army Triplet.
- **Unit 5:** Drag, Single/Double Drag Tap, Lesson 25 / Drag Tap Tap, snare zones demo.
- **Unit 6:** Paradiddle, Double / Triple / Inverted, Single Paradiddle-Diddle.
- **Unit 7:** 5, 7, 9, 10, 11, 13, 15, 17-stroke rolls (plus groove check).
- **Unit 8:** Flam paradiddles, drag paradiddles, ratamacues, sixteenth accent grid.

26 Standard American (NARD) rudiments plus Inverted Paradiddle, Triple Paradiddle, Single Paradiddle-Diddle, and 17-Stroke Roll. Public-domain stickings, not method-book copies.

## Sounds

Web Audio only unless the family loads their own audio file. The snare is a short high-passed noise burst plus a falling sine body, scaled by pad velocity (`pp` through `ff`). Clicks are square ticks on a dedicated bus. Kick/hat backing is synthesized. AudioContext is created and resumed **inside** `pointerdown` / `touchstart` / `click` / `keydown`, with a silent 50ms buffer plus oscillator prime for iOS Safari and `navigator.audioSession.type = "playback"` when present. Default master and click-bus gains are 1 (audible) unless muted. Robotic TTS is off; score text stays in Results → Details (`#score-tts`). Piece `audioText` fields remain for future use.
