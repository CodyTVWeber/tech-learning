# Drum Line Shed — integrator notes

Subject id: `drums`  
Entry: `homeschool/apps/drums/index.html`  
Theme: a drum-line practice shed. Bone chart paper in a maple frame, black rubber floor, one snare pad. Cool steel wall, maple frame. Not the circus, the ship, or the forest.

## Contract

- Band: `?band=` else `localStorage['hs.band']` else a picker. Bands: `baby`, `toddler`, `preschool`, `early`, `primary`, `upper`. No ages on screen.
- Runner (`html[data-runner]`) hides this app’s title, mute, and band bar. The kit chrome is the only bar. The chart and the pad are the first screen.
- Progress: `HS.progressKey('drums')` / `localStorage['hs.progress.drums']` when standalone — `{ stamps, lastId, latencyMs, metroOn, mastery, lastRun, updatedAt }`. Stamps are collectibles. Mastery stores `{ mark, bestHitRate, bestStreak, runs }` per piece id. `lastRun` stores landed/need/mark only. No names, ages, or surnames.
- Latency calibration: `localStorage['hs.drums.latencyMs']` (also copied onto the progress object). Milliseconds to subtract from a tap before comparing it with the audio clock.
- Mute: `HS.muted()` / `hs.mute`. The kit `hs-mute` event silences the snare, the clicks, the rock backing, loaded audio, and speech. Visual metronome pulse still moves. There is no private mute key.
- Standalone registers `./sw.js` (ignoreSearch, navigate falls back to cached `index.html`). The runner does not register it.
- Precache list: `assets.json`. New runtime JS files must be listed there.

## What plays

The chart is a one-line percussion staff showing **every measure** of the current line stacked, with a playhead on the active bar. Longer pieces scroll the staff so the current bar stays in view. On a phone the snare pad sits in a rubber dock at the **bottom** of the screen. The pad uses `pointerdown` (one hit per finger). Count-in is four clicks. Judging uses `AudioContext.currentTime`, not `setTimeout`.

The metronome row lives in the chart frame: pulse, BPM − / +, and Clicks on/off. Clicks and pulse respect `HS.muted()` / `data-app-quiet` (pulse may continue while sound is off). BPM is 40–200.

| Band | Content |
| --- | --- |
| baby | Four Steady |
| toddler | Four Steady, Quiet Middle |
| preschool | those, plus Walk and Wait, Single Stroke, Flam |
| early | those, plus After One, Little Pairs, more rudiments, Backbeat Door, Ghost Hall |
| primary | those, plus Split Line, Long and Short, Five Stroke, Flam Accent, song lessons, Yard Gate |
| upper | all lines, rudiments, song lessons, and play-along |

Homes: preschool, early, primary, and upper are on. Toddler and baby are `none` in `stages.json` (the standalone page still runs `?band=toddler` for the offline check).

Set list groups: Shed lines, Rudiments, Song lessons, Play-along. Rudiments loop until Stop. Song lessons and Yard Gate add a synthesized kick/hat groove (original, not a published track).

A shed stamp is written after a piece plays through with at least one Perfect or Good. Stopping early does not stamp. The end of a (non-looping) piece shows landed notes, longest streak, a timing lean (early / late / steady), a shed mark (trying / steady / locked), and a short next tip. It does not show a school grade.

## Rudiments and sticking

Core snare rudiments (single stroke, double stroke, paradiddle, flam, drag, five stroke, flam accent, double paradiddle) are original practice lines with R/L sticking under the notes. Flams and drags draw grace notes. They are public-domain sticking patterns, not copies of a method book.

## Song lessons

Graduated original rock-snare lessons (groove on 2 and 4, ghosts, four-bar phrases, verse/chorus dynamics, stop-time, half-time to four). Inspired by the *idea* of a gradual rock method, not quotations of published etudes.

## Play-along

Bundled: **Yard Gate**, an original 7-bar rock cut with synthesized backing. Load-a-song: a local audio file and/or a JSON chart (`title`, `bpm`, `notes[]` with `beats`, `rest`, `dynamic`, `stick`, `grace`, `accent`). Files stay in memory on this phone. No upload, no CDN.

## Sounds

Web Audio only unless the family loads their own audio file. The snare is a short high-passed noise burst plus a falling sine body, scaled by `dynamic`. Clicks are square ticks. Kick/hat backing is synthesized. Young bands hear the piece `audioText` through `HS.speak` when Start is pressed.
