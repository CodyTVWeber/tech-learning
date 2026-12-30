# Credits — Shepherd’s Hillside (illuminated scripture desk)

## Scripture
- King James Version (1769), public domain.
- World English Bible, public domain.
- Verse text extracted at build time from public-domain JSON (thiagobodruk/bible). Only the selected verses are shipped.

## Original writing
- Story retellings, book blurbs, character notes, UI copy: original for this app.
- No Classical Conversations memory-work wording.

## Pictures
Photorealistic stills generated for this app (Cursor image generation, 2026-11-13). Documentary landscape / wildlife look, no people, no text in frame. The app shows these JPGs. `images/*.png` are kit placeholder slots the asset builder may repaint; they are not the pictures on screen.

| File | What it shows |
|---|---|
| `img/bible-hillside-hero.jpg` | Golden-hour hillside flock |
| `img/bible-sheep.jpg` | Close sheep |
| `img/bible-lantern.jpg` | Oil lantern on limestone |
| `img/bible-stars.jpg` | Star field over a dark ridge |
| `img/bible-waters.jpg` | Still hillside water |
| `img/bible-olives.jpg` | Olive trees on stone |
| `img/bible-wheat.jpg` | Wheat field and path |

## Mascot
Golden Lion transparent PNG poses in `assets/mascot/` (`sit`, `wave`, `cheer`, `celebrate`, `encourage`, plus topical shepherd-staff, oil-lamp, open-scroll, harp-listening, lantern-path, resting-hillside). Original character art for this app. Supporting Lamb, Donkey, and Dove companions live under `assets/mascot/guests/<id>/` (`sit`, `cheer`, `celebrate`). Units and screens map to distinct lead poses; poses switch by state; the images are not CSS-animated.

## Lesson art
Sixty transparent per-lesson PNGs in `assets/lessons/<lesson-id>.png` (memory, story, book, quality, and welcome-fold stops). Original stills for Journey map nodes, lesson headers, list chips, and clear screens. No CSS float, wobble, or bounce.

## Sound
Short tones and a sheep-like bleat synthesized in the browser (Web Audio). Read-aloud uses the device’s `speechSynthesis` when present.
