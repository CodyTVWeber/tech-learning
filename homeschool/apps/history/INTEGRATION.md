# History — Time-Travel Train

Theme: a railway of American eras, presented as a **chronicle archive** on a time-traveler’s desk (parchment, indigo ink, brass, wax seals). Each stop is a Cycle 3 *history topic*. Learners collect tickets and brass stamps. Original quizzes, timelines, and songs. Public-domain Preamble and Bill of Rights text is quoted; recitation sentences are not.

After a riding band is chosen, early / primary / upper land on a **scenic winding Journey map**: compact top HUD (streak, XP, path meter, Past results), S-curve trail, circular station nodes with per-stop transparent museum-artifact PNGs (`assets/lessons/<stop-id>.png`, including `aboard`), era unit banners, and a still **Elephant** lead mascot (default onboarding, journey lead, clear/encourage, plus topical scroll-trunk, hourglass, lantern-walk, chronicle-book, pointing-map, resting-wisdom so screens rarely reuse one look). The same lesson PNGs appear on station headers and clear screens. A supporting **Badger** guest appears on early digs and mid-trail units (Crossing seas, Growing nation, Civil War era) for map perches and matching clears. A supporting **Tortoise** guest (`sit` / `cheer` / `celebrate`) appears on Revolution, Industry and wars, and Modern & documents units. First visit runs skippable onboarding (wave → daily goal → skill). Toddler and preschool still open on picture tickets; baby still opens the play car. Elephant, Badger, Tortoise, and lesson PNGs stay still (no CSS bounce, wobble, or float); pose or stop art changes with state only. Elephant and guests stay off active quiz, timeline, preamble, and presidents play screens. Pose files swap (`wave`, `cheer`, `celebrate`, `encourage`, `sit`, plus topical extras).

Chrome: compact editorial header on standalone pages. At `390×844` (and any viewport under 640px) Stamps / Sound / Band and ticket stats fold into an accessible hamburger (`#desk-menu-btn` → `#desk-menu`). Desktop keeps those tools in the header row. Extra cars, desk photos, and extra station actions sit in `<details class="fold">` on a phone and stay open on a wide screen. History hides its own untested banner; the kit still shows one banner in the runner. `html[data-runner]` hides the app header, desk hero, photo strip, and board title so the kit keeps one mute control. Hero art is an inline engraved desk SVG (`preserveAspectRatio="xMidYMid meet"`) with paper shadow, brass, wax seal, and the caption set in italic Palatino under the artwork. Band picker uses compact era-edged rows. Header tools are quiet cream hairlines on indigo. Standalone cache `hs-history-v19`.

## Plug-in

- Folder id: `history`
- Band: `?band=` else `localStorage['hs.band']` else a picker (runner always sets `?band=`)
- Optional: `?week=1`–`24` opens that station
- Progress: `HS.progressKey('history')` (`hs.progress.<folder>.history`) (stamps, tickets, stars, `journey` `{ xp, streak, lastDay, tiers, introSeen, onboarded, dailyGoal, skill, results }`, `updatedAt`). Quiz stamps award Journey XP and Bronze/Silver/Gold tiers.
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
| early | Scenic Journey map, two-choice / three-choice tickets, timeline of 3 |
| primary | Scenic Journey map, harder tickets, timeline, presidents car |
| upper | Scenic Journey map, documents, presidents 1–47, longer tickets |

## Precache

See `assets.json`. New runtime files must be listed there.

## Anki

Public-safe decks live in `homeschool/decks/history/` with CSV + `build.py` in `homeschool/decks/history-src/`.

```text
python3 homeschool/decks/history-src/build.py
```

The builder writes `.apkg` with a **fixed zip timestamp** (`1700000000`) so bytes stay stable. Kit CI should still treat `.apkg` as non-byte-stable and check **CSV + note counts** (see `catalog.json` next to the packages). Fronts never contain the answer; cards are text-only and stand alone (no “look at the map/picture”).

Integrator: glob `homeschool/decks/history-src/*.csv` from `tools/anki/build_decks.py` if you want the shared builder to emit these stems. Do not mash all bands into one `history.apkg` unless parents ask.
