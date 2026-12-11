# History — Time-Travel Train

Theme: a railway of American eras, presented as a **chronicle archive** on a time-traveler’s desk (parchment, indigo ink, brass, wax seals). Each stop is a Cycle 3 *history topic*. Learners collect tickets and brass stamps. Original quizzes, timelines, and songs. Public-domain Preamble and Bill of Rights text is quoted; recitation sentences are not.

Chrome: compact editorial header on standalone pages. At `390×844` (and any viewport under 640px) Stamps / Sound / Band and ticket stats fold into an accessible hamburger (`#desk-menu-btn` → `#desk-menu`). Desktop keeps those tools in the header row. Extra cars, desk photos, and extra station actions sit in `<details class="fold">` on a phone and stay open on a wide screen. History hides its own untested banner; the kit still shows one banner in the runner. `html[data-runner]` hides the app header, desk hero, photo strip, and board title so the kit keeps one mute control. Hero art is an inline engraved desk SVG (`preserveAspectRatio="xMidYMid meet"`) with paper shadow, brass, wax seal, and the caption set in italic Palatino under the artwork. The desktop railway fades at the right edge (`.track-wrap::after`) and ends in a brass bookend (`.track-end`). Band picker uses compact era-edged rows. Header tools are quiet cream hairlines on indigo; station signs use a 1px ring instead of a lifted shadow. Standalone cache `hs-history-v8`.

## Plug-in

- Folder id: `history`
- Band: `?band=` else `localStorage['hs.band']` else a picker (runner always sets `?band=`)
- Optional: `?week=1`–`24` opens that station
- Progress: `HS.progressKey('history')` (`hs.progress.<folder>.history`) (stamps, tickets, stars, `updatedAt`)
- Mute: `hs.mute` (`1` = muted), same key as the kit. `HS.followMute` zeros the WebAudio master gain, cancels speech, and reports `html[data-app-quiet]`. The standalone Sound button calls `HS.toggleMute()` when the kit is present. `HSAudio.quiet` is true while muted.
- Do **not** register `sw.js` when `document.documentElement.dataset.runner === "1"`
- Resolve files with `HS.url(...)` / `dataset.appBase` so the learner runner stays in scope
- History’s own untested banner is hidden. The kit `.hs-banner` still reads **Untested, awaiting parent test.** inside the runner.

## Bands

| Band | Ride |
| --- | --- |
| baby | Play car: whistle, wheels, ticket, lantern, ship, rocket |
| toddler | Picture tickets on grouped stations |
| preschool | Short facts, songs, easy quizzes |
| early | Two-choice / three-choice tickets, timeline of 3 |
| primary | Harder tickets, timeline, presidents car |
| upper | Documents, presidents 1–47, longer tickets |

## Precache

See `assets.json`. New runtime files must be listed there.

## Anki

Public-safe decks live in `homeschool/decks/history/` with CSV + `build.py` in `homeschool/decks/history-src/`.

```text
python3 homeschool/decks/history-src/build.py
```

The builder writes `.apkg` with a **fixed zip timestamp** (`1700000000`) so bytes stay stable. Kit CI should still treat `.apkg` as non-byte-stable and check **CSV + note counts** (see `catalog.json` next to the packages). Fronts never contain the answer; cards are text-only and stand alone (no “look at the map/picture”).

Integrator: glob `homeschool/decks/history-src/*.csv` from `tools/anki/build_decks.py` if you want the shared builder to emit these stems. Do not mash all bands into one `history.apkg` unless parents ask.
