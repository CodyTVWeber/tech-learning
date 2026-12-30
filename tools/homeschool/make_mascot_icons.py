#!/usr/bin/env python3
"""Build square PWA icons from each homeschool app's lead mascot PNG.

Writes icons/icon-192.png, icon-512.png, maskable-192.png, maskable-512.png,
and apple-touch-icon.png (180) under each app. Soft-padded mascot on a solid
theme-color field; maskable keeps artwork inside ~80% safe zone.

Requires Pillow (dev-only; not a site runtime dependency).
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path

try:
    from PIL import Image
except ImportError as exc:  # pragma: no cover
    raise SystemExit("Pillow required: pip install Pillow") from exc

ROOT = Path(__file__).resolve().parents[2]
APPS = ROOT / "homeschool" / "apps"

# theme-color from each app's index.html — solid home-screen fill
APP_META = {
    "art": {"bg": "#c45a3a", "pose": "wave"},
    "bible": {"bg": "#4a3424", "pose": "wave"},
    "drums": {"bg": "#b57438", "pose": "wave"},
    "geography": {"bg": "#2f6f6c", "pose": "wave"},
    "history": {"bg": "#243056", "pose": "wave"},
    "math": {"bg": "#0a3a44", "pose": "wave"},  # slightly lifted from #041c24 so mascot reads
    "movement": {"bg": "#1f4a36", "pose": "wave"},
    "reading": {"bg": "#6b3f24", "pose": "wave"},
    "science": {"bg": "#3a4540", "pose": "wave"},
    "singing": {"bg": "#1a2438", "pose": "wave"},
}

JOBS = [
    ("icon-192.png", 192, "any"),
    ("icon-512.png", 512, "any"),
    ("maskable-192.png", 192, "maskable"),
    ("maskable-512.png", 512, "maskable"),
    ("apple-touch-icon.png", 180, "apple"),
]

# Fraction of canvas the mascot bounding box may occupy (padding around art).
SCALE = {"any": 0.78, "apple": 0.74, "maskable": 0.62}


def parse_hex(color: str) -> tuple[int, int, int]:
    c = color.lstrip("#")
    return int(c[0:2], 16), int(c[2:4], 16), int(c[4:6], 16)


def trim_transparent(im: Image.Image, alpha_cut: int = 8) -> Image.Image:
    """Crop to opaque content so padding is even around the character."""
    if im.mode != "RGBA":
        im = im.convert("RGBA")
    alpha = im.split()[-1]
    bbox = alpha.point(lambda a: 255 if a > alpha_cut else 0).getbbox()
    if not bbox:
        return im
    return im.crop(bbox)


def compose(mascot: Image.Image, size: int, kind: str, bg: tuple[int, int, int]) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), bg + (255,))
    art = trim_transparent(mascot)
    # Keep a little transparent margin inside the trim so soft edges don't clip hard.
    pad = max(2, size // 64)
    max_side = int(size * SCALE[kind]) - pad * 2
    if max_side < 8:
        max_side = size // 2
    art = art.copy()
    art.thumbnail((max_side, max_side), Image.Resampling.LANCZOS)
    x = (size - art.width) // 2
    y = (size - art.height) // 2
    # Bias slightly upward so feet/ground don't hug the bottom of round masks.
    y = max(0, y - size // 48)
    canvas.alpha_composite(art, (x, y))
    return canvas.convert("RGB")


def lead_pose_path(app_dir: Path, pose: str) -> Path:
    preferred = app_dir / "assets" / "mascot" / f"{pose}.png"
    if preferred.is_file():
        return preferred
    for fallback in ("wave.png", "sit.png", "cheer.png"):
        cand = app_dir / "assets" / "mascot" / fallback
        if cand.is_file():
            return cand
    raise FileNotFoundError(f"no lead mascot PNG under {app_dir / 'assets' / 'mascot'}")


def build_app(app_id: str) -> list[Path]:
    meta = APP_META[app_id]
    app_dir = APPS / app_id
    src = lead_pose_path(app_dir, meta["pose"])
    mascot = Image.open(src)
    bg = parse_hex(meta["bg"])
    out_dir = app_dir / "icons"
    out_dir.mkdir(parents=True, exist_ok=True)
    written: list[Path] = []
    for name, size, kind in JOBS:
        dest = out_dir / name
        compose(mascot, size, kind, bg).save(dest, format="PNG", optimize=True)
        written.append(dest)
        print(f"{app_id}/{name} from {src.name} {size}x{size} bg={meta['bg']}")
    return written


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "apps",
        nargs="*",
        help="App ids (default: all ten). Example: drums math",
    )
    args = parser.parse_args(argv)
    ids = args.apps or sorted(APP_META)
    unknown = [a for a in ids if a not in APP_META]
    if unknown:
        raise SystemExit(f"unknown apps: {', '.join(unknown)}")
    for app_id in ids:
        build_app(app_id)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
