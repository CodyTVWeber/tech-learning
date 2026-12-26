# Geography — Hot-Air Balloon Expedition

Theme: a balloon over a U.S. expedition chart, framed as an **atlas cartographer's table** (sea-glass teal, vellum, compass-rose brass, terracotta land) with a **Duolingo-style scenic Journey** and Peregrine Falcon mascot (static PNG pose swaps). Supporting guests: Sea turtle on Atlantic coast, Monarch butterfly on Heartland west / Waters and trails, Camel on Landmark summit — each ships `sit`/`cheer`/`celebrate` and falls back to the falcon. Flights match Cycle 3 *geography topics* (states/capitals, mountains, lakes, bays, rivers, trails, canals, Native regions, deserts, features). Drag-and-drop pins on an **original** schematic SVG chart. Looks unlike the history railway (walnut table, vellum sheet, Palatino display + Segoe body — not sky stripes).

## Plug-in

- Folder id: `geography` (replaces any old `maps` id)
- Band: `?band=` else `localStorage['hs.band']` else a picker
- Optional: `?week=1`–`24` opens that flight
- Progress: `HS.progressKey('geography')` (`hs.progress.<folder>.geography`) (stamps, pins, stars, journey XP/streak, history, `updatedAt`)
- Mute: `hs.mute`. `HS.followMute` stops WebAudio + speech and reports `html[data-app-quiet]`. Standalone Sound toggles `HS.toggleMute()` when the kit is present.
- Do **not** register `sw.js` when `dataset.runner === "1"`
- Chart fetch: `HS.url('images/us-chart.svg')` (inline SVG for hit-testing)
- Visible banner: kit chrome in the runner. Geography’s own yellow banner is hidden in `css/balloon.css` so standalone landing is not a 2010s alert strip. The phrase remains in `index.html` for the parent-test mark.
- Phone chrome (`max-width: 879px`): Log / Sound / Band live in an accessible hamburger (`aria-label="Menu"`, `aria-expanded`, `aria-controls="geo-menu"`). Notes, photos, and song tabs sit in `<details class="extras-fold">`. The hub is a scenic Journey map with a compact HUD; primary flights stay `.flight-btn` nodes with per-flight PNGs from `assets/lessons/<id>.png`.
- Standalone SW cache `hs-geography-v19`.
- Mascot PNGs under `assets/mascot/` (core sit/wave/cheer/celebrate/encourage plus topical compass, spyglass, rolled-map, globe-perch, mountain-watch, gliding-map; guests under `assets/mascot/guests/<id>/`) — static pose swaps only; units/screens map to distinct lead poses; keep mascot off active quiz / drop-pin / chart practice screens. Lesson PNGs stay still too (no CSS float/wobble/bounce).

## Bands

| Band | Flight |
| --- | --- |
| baby | Sky play: balloon, cloud, land, water, mountain, river |
| toddler | Big choices; New England and easy names |
| preschool | Regions, lakes, easy capitals |
| early | State-group capitals + drag pins (64px) |
| primary | Mountains, rivers, trails, canals, deserts |
| upper | All 50 capitals and named features on the chart |

## Precache

See `assets.json`. The SVG chart must stay listed.

## Anki

```text
python3 homeschool/decks/geography-src/build.py
```

Fixed zip timestamp; check CSV + note counts, do not byte-diff `.apkg`. Card fronts never include the answer. No card depends on a map or photo that is not printed on the card (these decks are text-only).
