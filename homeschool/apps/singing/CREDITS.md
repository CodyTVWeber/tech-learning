# Credits — Choir Loft

## Songs
Public-domain hymn and children’s texts only:

- Jesus Loves Me — Anna Warner (1860), William Bradbury (1862)
- Amazing Grace — John Newton (1779), NEW BRITAIN
- The Doxology — Thomas Ken (1674), OLD HUNDREDTH
- Holy, Holy, Holy — Reginald Heber (1826), John B. Dykes (1861)
- What a Friend We Have in Jesus — Joseph Scriven (1855), Charles Converse (1868)
- This Is My Father’s World — Maltbie Babcock (1901), Franklin Sheppard (1915); public domain in the US
- Come, Thou Fount — Robert Robinson (1758), NETTLETON
- Fairest Lord Jesus — Münster Gesangbuch (1677), CRUSADER’S HYMN
- The B-I-B-L-E — traditional children’s gospel
- I’ve Got the Joy — traditional gospel chorus
- Jesus Loves the Little Children — C. H. Woolston / George F. Root
- Hot Cross Buns, Are You Sleeping (Frère Jacques) — traditional, for baby pitch/rhythm

Original learning songs written for this app: High Bird Low Bird, The Steady Nest, Climb the Branch, Echo in the Pines, Soft as a Feather, Morning Choir Call.

No Classical Conversations songs. No copyrighted movie solfege lyrics.

## Notation
The studio-hour G-clef uses the public-domain Wikimedia Commons `GClef.svg` path (ineligible for copyright; common-property musical symbol). The loft banner’s mini staff uses the same path.

## Mascot
Northern Cardinal choir-buddy poses (`assets/mascot/sit.png`, `wave.png`, `cheer.png`, `celebrate.png`, `encourage.png`, plus topical `singing-branch`, `tuning-fork`, `listening-headtilt`, `sheet-stand`, `warmup-breath`, `conducting-wing`) are generated transparent PNGs made for this app. Supporting Mockingbird, Humpback whale, and Tree frog companions live under `assets/mascot/guests/{mockingbird,humpback-whale,tree-frog}/` (`sit`, `cheer`, `celebrate` only; `wave` / `encourage` / topical extras fall back to Cardinal). They are static stills; the page swaps the file for each state and does not animate the images with CSS.

## Lesson art
Per-stop transparent PNGs in `assets/lessons/<lesson-id>.png` (41 journey nodes: loft start, pitch, rhythm, solfege, songs) are generated stills for the Journey map badges and lesson headers. They stay still (`animation` / `transform` none); lock and check marks remain small SVG overlays.

## Pictures
Photorealistic stills generated for this app (Cursor image generation, 2026-11-13). Wildlife / forest documentary look, no people, no text in frame. The app shows these JPGs. `images/*.png` are kit placeholder slots the asset builder may repaint; they are not the pictures on screen. The choir-loft stage banner is an original inline SVG.

| File | What it shows |
|---|---|
| `img/singing-forest-hero.jpg` | Mossy canopy at dawn |
| `img/singing-wren.jpg` | Wren on a mossy branch |
| `img/singing-choir.jpg` | Several songbirds on a log |
| `img/singing-nest.jpg` | Nest in ferns |
| `img/singing-cardinal.jpg` | Cardinal on pine |
| `img/singing-owl.jpg` | Owl at blue hour |
| `img/singing-path.jpg` | Fern forest path |

## Sound
All pitches, hymn tunes, clicks, and chirps are synthesized in Web Audio. Read-aloud uses `speechSynthesis` when present. Microphone audio, if allowed, is analysed in-page and is not stored or uploaded.

Pitch detector is a standard time-domain autocorrelation method implemented here (not copied from a copyrighted lesson plan).
