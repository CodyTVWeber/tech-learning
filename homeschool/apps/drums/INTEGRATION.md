# Drum Line Shed — integrator notes

Subject id: `drums`  
Entry: `homeschool/apps/drums/index.html`  
Theme: a drum-line practice shed. Bone chart paper in a maple frame, black rubber floor, one snare pad. Cool steel wall, maple frame. Not the circus, the ship, or the forest.

## Contract

- Band: `?band=` else `localStorage['hs.band']` else a picker. Bands: `baby`, `toddler`, `preschool`, `early`, `primary`, `upper`. No ages on screen.
- Runner (`html[data-runner]`) hides this app’s title, mute, and band bar. The kit chrome is the only bar. The chart and the pad are the first screen. An **Audio: On / Tap to enable / Sound: Muted** control stays on the chart so a locked or muted engine is visible even when the app bar is hidden.
- Progress: `HS.progressKey('drums')` / `localStorage['hs.progress.drums']` when standalone — `{ stamps, lastId, latencyMs, metroOn, countIn, speed, loopMode, motionBoost, mastery, lastRun, updatedAt }`. Stamps are collectibles. Mastery stores `{ mark, bestHitRate, bestStreak, runs }` per piece id. `lastRun` stores landed/need/mark only. No names, ages, or surnames.
- Latency calibration: `localStorage['hs.drums.latencyMs']` (also copied onto the progress object). Milliseconds to subtract from a tap, and to shift the playhead, for headphone or phone lag. Range −250 to 250.
- Mute: `HS.muted()` / `hs.mute`. Default is **unmuted** (`hs.mute` is not `"1"`). The kit `hs-mute` event silences the snare, the clicks, the rock backing, loaded audio, and speech. Visual metronome pulse still moves. There is no private mute key. `HS.followMute` sets `html[data-app-quiet]`. Tapping **Tap to enable** or **Sound: Muted** unlocks Web Audio on the same gesture and clears mute.
- Standalone registers `./sw.js` (ignoreSearch, navigate falls back to cached `index.html`). The runner does not register it.
- Precache list: `assets.json`. New runtime JS files must be listed there.

## What plays

The chart is a **rolling two-row staff**: the **current bar on top** and the **next (“on deck”) bar below**. The playhead stays on the top row. When playback crosses a bar line, the on-deck bar shifts up and the following bar loads below. A **Bar 3 / 8** label tracks place. Transitions honor `prefers-reduced-motion`. Short rudiment loops show the next loop bar on deck. On a phone the snare pad sits in a rubber dock at the **bottom** of the screen.

The pad uses `pointerdown` (one hit per finger, multi-touch). Left half is **L**, right half is **R**. Concentric rings: center accent (`f`), mid (`mf`), edge ghost (`p`). Keys: `D`/`F` left, `J`/`K` right; Space/Enter still tap. Count-in is a toggleable one-bar `1-2-3-4`. Judging uses `AudioContext.currentTime`, not `setTimeout`.

The metronome row lives in the chart frame: pulse, BPM − / +, and Clicks on/off. Practice (count-in, 50%–125% speed, bar/2-bar loop, ±ms offset) opens from a Practice button and does not replace the pad. Clicks and pulse respect `HS.muted()` / `data-app-quiet` (pulse may continue while sound is off). BPM is 40–200.

| Band | Content |
| --- | --- |
| baby | Four Steady |
| toddler | Four Steady, Quiet Middle |
| preschool | those, plus Walk and Wait, Single Stroke, Flam |
| early | those, plus After One, Little Pairs, more rudiments, Backbeat Door, Ghost Hall |
| primary | those, plus Split Line, Long and Short, Five Stroke, Flam Accent, song lessons, Yard Gate, Porch Light |
| upper | all lines, rudiments, song lessons, and play-along |

Homes: preschool, early, primary, and upper are on. Toddler and baby are `none` in `stages.json` (the standalone page still runs `?band=toddler` for the offline check).

Set list groups: Shed lines, Rudiments, Song lessons, Play-along. Rudiments loop until Stop. Song lessons and play-along add a synthesized kick/hat groove (original, not a published track).

A shed stamp is written after a piece plays through with at least one Perfect or Good. Stopping early does not stamp. The end of a (non-looping) piece shows landed notes, sticking and dynamics when they apply, longest streak, a timing lean (early / late / steady), a shed mark (trying / steady / locked), and a short next tip. It does not show a school grade.

## Rudiments and sticking

Core snare rudiments (single stroke, double stroke, paradiddle, flam, drag, five stroke, flam accent, double paradiddle) are original practice lines with R/L sticking under the notes. Flams and drags draw grace notes. They are public-domain sticking patterns, not copies of a method book. Hits on the left/right pad (or `D`/`F` vs `J`/`K`) are scored against the written hand.

## Song lessons

Graduated original rock-snare lessons (groove on 2 and 4, ghosts, eight-bar phrases, verse/chorus dynamics, stop-time, half-time to four, fills and turnarounds). Inspired by the *idea* of a gradual rock method, not quotations of published etudes.

## Play-along

Bundled: **Yard Gate** (16 original bars) and **Porch Light** (8 bars), synthesized backing. Load-a-song: a local audio file and/or a JSON chart (`title`, `bpm`, `notes[]` with `beats`, `rest`, `dynamic`, `stick`, `grace`, `accent`). Files stay in memory on this phone. No upload, no CDN.

## Sounds

Web Audio only unless the family loads their own audio file. The snare is a short high-passed noise burst plus a falling sine body, scaled by pad velocity (`p` / `mf` / `f`). Clicks are square ticks on a dedicated bus. Kick/hat backing is synthesized. AudioContext is created and resumed **inside** `pointerdown` / `touchstart` / `click` / `keydown`, with a silent buffer prime for iOS Safari and `navigator.audioSession = playback` when present. Default master and click-bus gains are 1 (audible) unless muted. Young bands hear the piece `audioText` through `HS.speak` when Start is pressed.
