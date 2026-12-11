#!/usr/bin/env python3
"""Copperplate-style field-guide plates: banner, tin, lens, lab tent, body station, journal.

Original engravings for Field Expedition. Not copied from class coloring sheets.
"""
from __future__ import annotations

import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "images"

INK = "#1c1810"
INK_SOFT = "#3a3228"
PAPER = "#f3ead8"
PAPER_DEEP = "#e4d8c0"
CREAM = "#f7f1e3"
MOSS = "#3a5340"
MOSS_LIT = "#5a7558"
MOSS_DEEP = "#243428"
BRASS = "#b0893a"
BRASS_LIT = "#e4cc84"
BRASS_DEEP = "#6a501c"
WOOD = "#6a4630"
WOOD_DEEP = "#3e2a1c"
GLASS = "#d4e6e0"
SLATE = "#3a4540"
SLATE_DEEP = "#2a3330"
CLAY = "#8a4a32"
BONE = "#e6d8b8"
PIN = "#7a3e2c"


def save(rel: str, content: str) -> None:
    path = ROOT / rel
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(content, encoding="utf-8")
    print(path.relative_to(ROOT.parent))


def defs(pid: str) -> str:
    return f'''<defs>
  <pattern id="{pid}-hatch" width="3.2" height="3.2" patternUnits="userSpaceOnUse" patternTransform="rotate(48)">
    <path d="M0 0 H3.2" stroke="{INK}" stroke-width="0.32" opacity="0.32"/>
  </pattern>
  <pattern id="{pid}-hatch2" width="2.6" height="2.6" patternUnits="userSpaceOnUse" patternTransform="rotate(-36)">
    <path d="M0 0 H2.6" stroke="{INK}" stroke-width="0.28" opacity="0.22"/>
  </pattern>
  <pattern id="{pid}-cross" width="5" height="5" patternUnits="userSpaceOnUse">
    <path d="M0 5 L5 0" stroke="{INK}" stroke-width="0.28" opacity="0.2"/>
    <path d="M0 0 L5 5" stroke="{INK}" stroke-width="0.18" opacity="0.12"/>
  </pattern>
  <pattern id="{pid}-grain" width="56" height="56" patternUnits="userSpaceOnUse">
    <circle cx="4" cy="9" r="0.45" fill="{INK}" opacity="0.1"/>
    <circle cx="18" cy="22" r="0.35" fill="{INK}" opacity="0.08"/>
    <circle cx="33" cy="7" r="0.5" fill="{INK}" opacity="0.07"/>
    <circle cx="44" cy="31" r="0.4" fill="{INK}" opacity="0.09"/>
    <circle cx="12" cy="41" r="0.35" fill="{INK}" opacity="0.07"/>
    <circle cx="50" cy="48" r="0.45" fill="{INK}" opacity="0.08"/>
    <circle cx="27" cy="50" r="0.3" fill="{INK}" opacity="0.06"/>
  </pattern>
  <pattern id="{pid}-fiber" width="88" height="72" patternUnits="userSpaceOnUse">
    <path d="M6 10 q 14 2 22 -4" fill="none" stroke="{INK}" stroke-width="0.35" opacity="0.06"/>
    <path d="M40 40 q 18 -6 28 4" fill="none" stroke="{INK}" stroke-width="0.3" opacity="0.05"/>
    <path d="M8 58 q 10 8 24 2" fill="none" stroke="{INK}" stroke-width="0.28" opacity="0.05"/>
  </pattern>
  <pattern id="{pid}-rule" width="120" height="18" patternUnits="userSpaceOnUse">
    <path d="M0 17.2 H120" stroke="{INK}" stroke-width="0.35" opacity="0.14"/>
  </pattern>
  <linearGradient id="{pid}-brass" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="{BRASS_LIT}"/>
    <stop offset="0.28" stop-color="{BRASS}"/>
    <stop offset="0.62" stop-color="{BRASS_DEEP}"/>
    <stop offset="1" stop-color="{BRASS_LIT}"/>
  </linearGradient>
  <linearGradient id="{pid}-page" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="{CREAM}"/>
    <stop offset="1" stop-color="{PAPER_DEEP}"/>
  </linearGradient>
  <radialGradient id="{pid}-glass" cx="38%" cy="32%" r="68%">
    <stop offset="0" stop-color="#f4fbf8" stop-opacity="0.72"/>
    <stop offset="0.45" stop-color="{GLASS}" stop-opacity="0.38"/>
    <stop offset="1" stop-color="#6a8a84" stop-opacity="0.22"/>
  </radialGradient>
  <linearGradient id="{pid}-slate" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#4a5850"/>
    <stop offset="1" stop-color="{SLATE_DEEP}"/>
  </linearGradient>
  <radialGradient id="{pid}-lamp" cx="50%" cy="0%" r="72%">
    <stop offset="0" stop-color="#d7e4c4" stop-opacity="0.5"/>
    <stop offset="1" stop-color="{SLATE}" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="{pid}-leather" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#5c3a24"/>
    <stop offset="0.5" stop-color="#8a5634"/>
    <stop offset="1" stop-color="#4a2e1c"/>
  </linearGradient>
</defs>'''


def frame(w: int, h: int, pid: str, paper: str = PAPER) -> str:
    return f'''<rect width="{w}" height="{h}" fill="{paper}"/>
<rect width="{w}" height="{h}" fill="url(#{pid}-fiber)"/>
<rect width="{w}" height="{h}" fill="url(#{pid}-grain)"/>
<rect x="8" y="8" width="{w - 16}" height="{h - 16}" fill="none" stroke="{INK}" stroke-width="2.1"/>
<rect x="13" y="13" width="{w - 26}" height="{h - 26}" fill="none" stroke="{INK}" stroke-width="0.55" opacity="0.55"/>'''


def label(x: float, y: float, text: str, size: int = 14) -> str:
    return (
        f'<text x="{x}" y="{y}" font-family="Palatino, Palatino Linotype, Book Antiqua, Georgia, serif" '
        f'font-size="{size}" letter-spacing="2.1" fill="{INK}">{text}</text>'
    )


def wrap(w: int, h: int, pid: str, inner: str, paper: str = PAPER) -> str:
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img">
{defs(pid)}
{frame(w, h, pid, paper)}
{inner}
</svg>
'''


def knurl(cx: float, cy: float, r: float, n: int = 64, length: float = 5.5, sw: float = 0.7) -> str:
    bits = []
    for i in range(n):
        a = i * math.tau / n
        x1 = cx + r * math.cos(a)
        y1 = cy + r * math.sin(a)
        x2 = cx + (r + length) * math.cos(a)
        y2 = cy + (r + length) * math.sin(a)
        bits.append(
            f'<line x1="{x1:.2f}" y1="{y1:.2f}" x2="{x2:.2f}" y2="{y2:.2f}" '
            f'stroke="{INK}" stroke-width="{sw}" opacity="0.75"/>'
        )
    return "".join(bits)


# Quercus silhouette in a 600×400 plate space, center (300, 200).
OAK_PATH = (
    "M300 56 C 268 70 248 88 262 112 C 232 118 214 142 248 152 "
    "C 216 164 208 196 250 204 C 222 220 218 252 258 258 "
    "C 236 278 248 312 286 322 C 294 348 306 348 314 322 "
    "C 352 312 364 278 342 258 C 382 252 384 220 350 204 "
    "C 392 196 384 164 352 152 C 386 142 368 118 338 112 "
    "C 352 88 332 70 300 56 Z"
)


def oak_g(cx: float, cy: float, s: float, pid: str | None = None, sw: float = 1.2) -> str:
    hatch = (
        f'<path d="{OAK_PATH}" fill="url(#{pid}-hatch)" opacity="0.38"/>' if pid else ""
    )
    laterals = []
    for y, dx, tilt in [
        (118, 34, 10), (154, 48, 6), (192, 52, 8), (230, 46, 12), (268, 28, 16)
    ]:
        laterals.append(
            f'<path d="M300 {y} C {300 - dx * 0.45} {y + 4}, {300 - dx * 0.8} {y + tilt}, {300 - dx} {y + tilt + 4}" '
            f'fill="none" stroke="{INK}" stroke-width="{1.05 * sw / 1.2:.2f}"/>'
        )
        laterals.append(
            f'<path d="M300 {y} C {300 + dx * 0.45} {y + 4}, {300 + dx * 0.8} {y + tilt}, {300 + dx} {y + tilt + 4}" '
            f'fill="none" stroke="{INK}" stroke-width="{1.05 * sw / 1.2:.2f}"/>'
        )
        laterals.append(
            f'<path d="M{300 - dx * 0.55:.1f} {y + tilt * 0.5:.1f} q {-8} {-9} {-14} {-16}" fill="none" stroke="{INK}" stroke-width="0.45" opacity="0.7"/>'
        )
        laterals.append(
            f'<path d="M{300 + dx * 0.55:.1f} {y + tilt * 0.5:.1f} q {8} {-9} {14} {-16}" fill="none" stroke="{INK}" stroke-width="0.45" opacity="0.7"/>'
        )
        laterals.append(
            f'<path d="M{300 - dx * 0.7:.1f} {y + tilt * 0.7:.1f} q {-6} {8} {-8} {14}" fill="none" stroke="{INK}" stroke-width="0.4" opacity="0.55"/>'
        )
        laterals.append(
            f'<path d="M{300 + dx * 0.7:.1f} {y + tilt * 0.7:.1f} q {6} {8} {8} {14}" fill="none" stroke="{INK}" stroke-width="0.4" opacity="0.55"/>'
        )
    shade = "".join(
        f'<path d="M{292 - i * 3} {80 + i * 28} C {270 - i * 4} {120 + i * 24}, {268 - i * 2} {170 + i * 20}, {290} {210 + i * 18}" '
        f'fill="none" stroke="{INK}" stroke-width="0.35" opacity="{0.12 + i * 0.03}"/>'
        for i in range(5)
    )
    return f'''<g transform="translate({cx:.1f} {cy:.1f}) scale({s:.3f}) translate(-300 -200)">
      <path d="{OAK_PATH}" fill="{MOSS}" opacity="0.92"/>
      {hatch}
      <path d="M300 78 C 301 160 302 250 300 328" fill="none" stroke="{INK}" stroke-width="{1.8 * sw / 1.2:.2f}" stroke-linecap="round"/>
      {"".join(laterals)}
      {shade}
      <path d="M300 328 C 296 348 300 362 300 372" fill="none" stroke="{MOSS_DEEP}" stroke-width="3.2" stroke-linecap="round"/>
    </g>'''


def script_lines(x: float, y: float, w: float, rows: int = 6, gap: float = 11) -> str:
    bits = []
    for i in range(rows):
        yy = y + i * gap
        length = w * (0.92 if i % 3 else 0.72) * (0.88 if i == rows - 1 else 1)
        wobble = 1.4 if i % 2 else -1.1
        bits.append(
            f'<path d="M{x:.1f} {yy:.1f} q {length * 0.33:.1f} {wobble:.1f} {length * 0.66:.1f} 0 t {length * 0.28:.1f} 0" '
            f'fill="none" stroke="{INK}" stroke-width="0.7" opacity="0.38"/>'
        )
    return "".join(bits)


def eye_sketch(cx: float, cy: float, s: float = 1.0) -> str:
    lid = (
        f'<path d="M{cx - 28 * s:.1f} {cy:.1f} C {cx - 16 * s:.1f} {cy - 14 * s:.1f}, {cx + 16 * s:.1f} {cy - 14 * s:.1f}, {cx + 28 * s:.1f} {cy:.1f} '
        f'C {cx + 16 * s:.1f} {cy + 12 * s:.1f}, {cx - 16 * s:.1f} {cy + 12 * s:.1f}, {cx - 28 * s:.1f} {cy:.1f} Z" '
        f'fill="{CREAM}" stroke="{INK}" stroke-width="1.1"/>'
    )
    iris = f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{9 * s:.1f}" fill="none" stroke="{INK}" stroke-width="1"/>'
    pupil = f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{3.4 * s:.1f}" fill="{INK}"/>'
    catch = f'<circle cx="{cx - 2.6 * s:.1f}" cy="{cy - 2.4 * s:.1f}" r="{1.4 * s:.1f}" fill="{CREAM}"/>'
    lashes = []
    for i in range(7):
        t = i / 6
        x = cx - 22 * s + t * 44 * s
        lashes.append(
            f'<path d="M{x:.1f} {cy - 11 * s:.1f} l {(-1.2 + t * 0.4) * s:.1f} {-5.5 * s:.1f}" fill="none" stroke="{INK}" stroke-width="0.55"/>'
        )
    hatch = []
    for i in range(10):
        a = i * math.tau / 10
        hatch.append(
            f'<line x1="{cx:.1f}" y1="{cy:.1f}" x2="{cx + 8.2 * s * math.cos(a):.1f}" y2="{cy + 8.2 * s * math.sin(a):.1f}" '
            f'stroke="{INK}" stroke-width="0.35" opacity="0.45"/>'
        )
    brow = f'<path d="M{cx - 24 * s:.1f} {cy - 16 * s:.1f} q {24 * s:.1f} {-8 * s:.1f} {48 * s:.1f} 2" fill="none" stroke="{INK}" stroke-width="0.9"/>'
    return lid + iris + "".join(hatch) + pupil + catch + "".join(lashes) + brow


def ear_sketch(cx: float, cy: float, s: float = 1.0) -> str:
    return (
        f'<path d="M{cx:.1f} {cy - 32 * s:.1f} c {22 * s:.1f} {4 * s:.1f} {24 * s:.1f} {28 * s:.1f} {18 * s:.1f} {44 * s:.1f} '
        f'c {-4 * s:.1f} {18 * s:.1f} {-18 * s:.1f} {28 * s:.1f} {-28 * s:.1f} {22 * s:.1f} '
        f'c {8 * s:.1f} {-12 * s:.1f} {10 * s:.1f} {-22 * s:.1f} {6 * s:.1f} {-34 * s:.1f} '
        f'c {-12 * s:.1f} {-4 * s:.1f} {-12 * s:.1f} {-18 * s:.1f} {4 * s:.1f} {-32 * s:.1f} z" '
        f'fill="{BONE}" stroke="{INK}" stroke-width="1.15"/>'
        f'<path d="M{cx + 2 * s:.1f} {cy - 16 * s:.1f} c {10 * s:.1f} {6 * s:.1f} {10 * s:.1f} {18 * s:.1f} {2 * s:.1f} {26 * s:.1f}" '
        f'fill="none" stroke="{INK}" stroke-width="0.9"/>'
        f'<ellipse cx="{cx:.1f}" cy="{cy + 2 * s:.1f}" rx="{4.5 * s:.1f}" ry="{6.5 * s:.1f}" fill="none" stroke="{INK}" stroke-width="0.8"/>'
    )


def hand_bones(cx: float, cy: float, s: float = 1.0) -> str:
    palm = (
        f'<rect x="{cx - 18 * s:.1f}" y="{cy:.1f}" width="{36 * s:.1f}" height="{34 * s:.1f}" rx="{6 * s:.1f}" '
        f'fill="{BONE}" stroke="{INK}" stroke-width="1"/>'
    )
    fingers = []
    for i, (dx, h) in enumerate([(-14, 38), (-5, 46), (4, 48), (13, 40)]):
        fingers.append(
            f'<rect x="{cx + dx * s:.1f}" y="{cy - h * s:.1f}" width="{7.2 * s:.1f}" height="{h * s:.1f}" rx="{3.2 * s:.1f}" '
            f'fill="{BONE}" stroke="{INK}" stroke-width="0.85"/>'
        )
        fingers.append(
            f'<line x1="{cx + (dx + 3.6) * s:.1f}" y1="{cy - h * 0.38 * s:.1f}" x2="{cx + (dx + 3.6) * s:.1f}" y2="{cy - h * 0.38 * s:.1f}" '
            f'stroke="{INK}" stroke-width="0.6"/>'
        )
    thumb = (
        f'<rect x="{cx - 28 * s:.1f}" y="{cy + 4 * s:.1f}" width="{12 * s:.1f}" height="{24 * s:.1f}" rx="{5 * s:.1f}" '
        f'fill="{BONE}" stroke="{INK}" stroke-width="0.85" transform="rotate(-28 {cx - 22 * s:.1f} {cy + 16 * s:.1f})"/>'
    )
    joints = "".join(
        f'<circle cx="{cx + dx * s:.1f}" cy="{cy - 2 * s:.1f}" r="{1.3 * s:.1f}" fill="{INK}" opacity="0.45"/>'
        for dx in (-10, -1, 8, 16)
    )
    return palm + "".join(fingers) + thumb + joints


def heart_sketch(cx: float, cy: float, s: float = 1.0) -> str:
    return (
        f'<path d="M{cx:.1f} {cy - 8 * s:.1f} C {cx - 22 * s:.1f} {cy - 28 * s:.1f}, {cx - 38 * s:.1f} {cy - 4 * s:.1f}, {cx - 32 * s:.1f} {cy + 14 * s:.1f} '
        f'C {cx - 26 * s:.1f} {cy + 34 * s:.1f}, {cx:.1f} {cy + 48 * s:.1f}, {cx:.1f} {cy + 48 * s:.1f} '
        f'C {cx:.1f} {cy + 48 * s:.1f}, {cx + 26 * s:.1f} {cy + 34 * s:.1f}, {cx + 32 * s:.1f} {cy + 14 * s:.1f} '
        f'C {cx + 38 * s:.1f} {cy - 4 * s:.1f}, {cx + 22 * s:.1f} {cy - 28 * s:.1f}, {cx:.1f} {cy - 8 * s:.1f} Z" '
        f'fill="{CLAY}" fill-opacity="0.35" stroke="{INK}" stroke-width="1.1"/>'
        f'<path d="M{cx:.1f} {cy - 2 * s:.1f} v {32 * s:.1f} M{cx - 12 * s:.1f} {cy + 10 * s:.1f} h {24 * s:.1f}" '
        f'stroke="{INK}" stroke-width="0.7" opacity="0.55"/>'
        f'<path d="M{cx - 10 * s:.1f} {cy - 16 * s:.1f} q {-8 * s:.1f} {-12 * s:.1f} {-16 * s:.1f} {-4 * s:.1f}" fill="none" stroke="{INK}" stroke-width="1.4"/>'
        f'<path d="M{cx + 10 * s:.1f} {cy - 16 * s:.1f} q {8 * s:.1f} {-12 * s:.1f} {16 * s:.1f} {-4 * s:.1f}" fill="none" stroke="{INK}" stroke-width="1.4"/>'
    )


def moth_pinned(cx: float, cy: float, s: float = 1.0) -> str:
    return (
        f'<ellipse cx="{cx - 16 * s:.1f}" cy="{cy:.1f}" rx="{16 * s:.1f}" ry="{22 * s:.1f}" fill="{PAPER_DEEP}" stroke="{INK}" stroke-width="0.9"/>'
        f'<ellipse cx="{cx + 16 * s:.1f}" cy="{cy:.1f}" rx="{16 * s:.1f}" ry="{22 * s:.1f}" fill="{PAPER_DEEP}" stroke="{INK}" stroke-width="0.9"/>'
        f'<ellipse cx="{cx - 12 * s:.1f}" cy="{cy + 18 * s:.1f}" rx="{10 * s:.1f}" ry="{9 * s:.1f}" fill="{BONE}" stroke="{INK}" stroke-width="0.7"/>'
        f'<ellipse cx="{cx + 12 * s:.1f}" cy="{cy + 18 * s:.1f}" rx="{10 * s:.1f}" ry="{9 * s:.1f}" fill="{BONE}" stroke="{INK}" stroke-width="0.7"/>'
        f'<rect x="{cx - 1.4 * s:.1f}" y="{cy - 18 * s:.1f}" width="{2.8 * s:.1f}" height="{42 * s:.1f}" fill="{INK}"/>'
        f'<circle cx="{cx - 10 * s:.1f}" cy="{cy - 6 * s:.1f}" r="{2.2 * s:.1f}" fill="none" stroke="{INK}" stroke-width="0.6"/>'
        f'<path d="M{cx:.1f} {cy - 18 * s:.1f} q {-8 * s:.1f} {-10 * s:.1f} {-14 * s:.1f} {-8 * s:.1f} M{cx:.1f} {cy - 18 * s:.1f} q {8 * s:.1f} {-10 * s:.1f} {14 * s:.1f} {-8 * s:.1f}" fill="none" stroke="{INK}" stroke-width="0.6"/>'
        f'<line x1="{cx:.1f}" y1="{cy - 28 * s:.1f}" x2="{cx:.1f}" y2="{cy + 8 * s:.1f}" stroke="{PIN}" stroke-width="0.7"/>'
        f'<circle cx="{cx:.1f}" cy="{cy - 28 * s:.1f}" r="{2.1 * s:.1f}" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.5"/>'
    )


def feather_pressed(cx: float, cy: float, s: float = 1.0) -> str:
    bits = [f'<path d="M{cx:.1f} {cy + 28 * s:.1f} L{cx + 36 * s:.1f} {cy - 30 * s:.1f}" stroke="{INK}" stroke-width="{1.3 * s:.1f}"/>']
    for i in range(12):
        t = i / 11
        x = cx + t * 36 * s
        y = cy + 28 * s - t * 58 * s
        bits.append(
            f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{x - 9 * s:.1f}" y2="{y - 7 * s:.1f}" stroke="{INK}" stroke-width="0.45" opacity="0.7"/>'
        )
        bits.append(
            f'<line x1="{x:.1f}" y1="{y:.1f}" x2="{x + 8 * s:.1f}" y2="{y - 4 * s:.1f}" stroke="{INK}" stroke-width="0.45" opacity="0.7"/>'
        )
    bits.append(
        f'<line x1="{cx + 18 * s:.1f}" y1="{cy - 8 * s:.1f}" x2="{cx + 18 * s:.1f}" y2="{cy + 18 * s:.1f}" stroke="{PIN}" stroke-width="0.65"/>'
        f'<circle cx="{cx + 18 * s:.1f}" cy="{cy - 8 * s:.1f}" r="2" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.5"/>'
    )
    return "".join(bits)


def moss_sprig(cx: float, cy: float, s: float = 1.0) -> str:
    bits = [f'<ellipse cx="{cx:.1f}" cy="{cy + 10 * s:.1f}" rx="{22 * s:.1f}" ry="{8 * s:.1f}" fill="{MOSS}" opacity="0.18"/>']
    for i in range(9):
        x = cx - 16 * s + i * 4 * s
        h = 16 + (i * 7) % 11
        bits.append(
            f'<path d="M{x:.1f} {cy + 8 * s:.1f} q {2 * s:.1f} {-h * s:.1f} 0 {-h * 1.4 * s:.1f} q {3 * s:.1f} {4 * s:.1f} {1 * s:.1f} {10 * s:.1f}" '
            f'fill="none" stroke="{MOSS}" stroke-width="1.05"/>'
        )
    return "".join(bits)


def banner() -> None:
    pid = "ban"
    # Focal band sits in the vertical middle so a 70px crop still reads journal + leaf + lens.
    inner = f'''
    <rect width="720" height="200" fill="url(#{pid}-slate)"/>
    <rect width="720" height="200" fill="url(#{pid}-lamp)"/>
    {"".join(f'<path d="M{x} 0 V200" stroke="{INK}" stroke-width="0.6" opacity="0.08"/>' for x in range(18, 720, 22))}
    <path d="M36 168 C 160 158, 320 176, 690 162 L 690 200 L 36 200 Z" fill="{WOOD_DEEP}" opacity="0.55"/>
    <g class="field-hero-book">
      <path d="M78 28 H 648 Q 662 28 662 42 V 168 Q 662 182 648 182 H 78 Q 64 182 64 168 V 42 Q 64 28 78 28 Z" fill="url(#{pid}-leather)"/>
      <rect x="88" y="40" width="268" height="132" fill="url(#{pid}-page)"/>
      <rect x="372" y="40" width="268" height="132" fill="url(#{pid}-page)"/>
      <rect x="348" y="36" width="24" height="140" fill="{WOOD_DEEP}"/>
      <path d="M360 36 V176" stroke="{BRASS_LIT}" stroke-width="1.2" opacity="0.5"/>
      <rect x="88" y="40" width="268" height="132" fill="url(#{pid}-rule)"/>
      {script_lines(104, 62, 228, 7, 14)}
      {eye_sketch(300, 78, 0.72)}
      {heart_sketch(132, 128, 0.42)}
      <text x="104" y="54" font-family="Georgia, serif" font-size="8" letter-spacing="1.4" fill="{INK}" opacity="0.55">TAB. IV  ·  12 June</text>
      <g class="field-hero-leaf">
        {oak_g(508, 108, 0.48, pid)}
      </g>
    </g>
    <g class="field-hero-lens">
      {knurl(602, 86, 28, 48, 3.4, 0.65)}
      <circle cx="602" cy="86" r="30" fill="none" stroke="url(#{pid}-brass)" stroke-width="7"/>
      <circle cx="602" cy="86" r="30" fill="none" stroke="{INK}" stroke-width="1.1"/>
      <circle cx="602" cy="86" r="24.5" fill="url(#{pid}-glass)"/>
      <clipPath id="ban-lensclip"><circle cx="602" cy="86" r="24.5"/></clipPath>
      <g clip-path="url(#ban-lensclip)">
        {oak_g(598, 92, 0.32, pid)}
      </g>
      <path d="M586 70 q 14 -10 26 2" fill="none" stroke="{CREAM}" stroke-width="2.4" opacity="0.75" stroke-linecap="round"/>
      <ellipse cx="612" cy="78" rx="5" ry="8" fill="{CREAM}" opacity="0.35"/>
      <path d="M622 108 L 648 148" stroke="url(#{pid}-brass)" stroke-width="7" stroke-linecap="round"/>
      <path d="M622 108 L 648 148" stroke="{INK}" stroke-width="1" opacity="0.45"/>
      <circle cx="624" cy="111" r="3.2" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.5"/>
    </g>
    <g>
      <rect x="42" y="118" width="58" height="38" rx="3" fill="url(#{pid}-brass)" stroke="{INK}" stroke-width="1"/>
      <rect x="48" y="124" width="46" height="26" fill="{CREAM}" stroke="{INK}" stroke-width="0.6"/>
      <path d="M54 132 h10 M68 136 h8 M54 140 h14" stroke="{MOSS}" stroke-width="1.4"/>
      <circle cx="86" cy="136" r="4" fill="{CLAY}" opacity="0.5" stroke="{INK}" stroke-width="0.4"/>
    </g>
    '''
    # Banner is a scene, not a plate with double frame.
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 200" width="720" height="200" role="img">
{defs(pid)}
{inner}
</svg>
'''
    save("ui/banner.svg", svg)


def tool_tin() -> None:
    pid = "tin"
    inner = f'''
    {label(28, 38, "SPECIMEN TIN")}
    {label(28, 372, "Pinned · pressed · dry finds only", 11)}
    <rect x="86" y="78" width="428" height="268" rx="10" fill="url(#{pid}-brass)" stroke="{INK}" stroke-width="2.2"/>
    <rect x="96" y="90" width="408" height="20" fill="{BRASS_DEEP}" opacity="0.35"/>
    <rect x="250" y="74" width="100" height="14" rx="3" fill="url(#{pid}-brass)" stroke="{INK}" stroke-width="1"/>
    <circle cx="102" cy="100" r="4" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.6"/>
    <circle cx="498" cy="100" r="4" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.6"/>
    <circle cx="102" cy="330" r="4" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.6"/>
    <circle cx="498" cy="330" r="4" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.6"/>
    <rect x="108" y="118" width="384" height="210" fill="{CREAM}" stroke="{INK}" stroke-width="1.1"/>
    <rect x="108" y="118" width="384" height="210" fill="url(#{pid}-fiber)"/>
    <path d="M236 118 V328 M364 118 V328" stroke="{INK}" stroke-width="0.45" opacity="0.28"/>
    <path d="M508 86 C 560 70, 572 120, 540 128" fill="none" stroke="{INK}" stroke-width="1.4"/>
    <path d="M540 128 L 552 118 L 558 132 Z" fill="{BRASS}" stroke="{INK}" stroke-width="0.7"/>
    <g>
      {oak_g(172, 222, 0.42, pid)}
      <line x1="172" y1="168" x2="172" y2="252" stroke="{PIN}" stroke-width="0.7"/>
      <circle cx="172" cy="168" r="2.4" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.5"/>
    </g>
    {moth_pinned(300, 208, 1.05)}
    {feather_pressed(430, 228, 1.05)}
    {moss_sprig(300, 292, 0.85)}
    <text x="124" y="140" font-family="Georgia, serif" font-size="9" letter-spacing="1.6" fill="{INK}" opacity="0.5">No. 17  ·  Quercus</text>
    <text x="250" y="140" font-family="Georgia, serif" font-size="9" letter-spacing="1.6" fill="{INK}" opacity="0.5">No. 18  ·  moth</text>
    <text x="390" y="140" font-family="Georgia, serif" font-size="9" letter-spacing="1.6" fill="{INK}" opacity="0.5">No. 19  ·  remex</text>
    '''
    save("tools/tin.svg", wrap(600, 400, pid, inner))


def tool_magnify() -> None:
    pid = "len"
    inner = f'''
    {label(28, 38, "HAND LENS")}
    {label(28, 372, "Brass rim · crown glass · let the light in", 11)}
    <g opacity="0.28">{oak_g(250, 210, 0.72, pid)}</g>
    {knurl(292, 176, 92, 72, 7.5, 0.85)}
    <circle cx="292" cy="176" r="96" fill="none" stroke="url(#{pid}-brass)" stroke-width="16"/>
    <circle cx="292" cy="176" r="96" fill="none" stroke="{INK}" stroke-width="1.6"/>
    <circle cx="292" cy="176" r="86" fill="none" stroke="{BRASS_DEEP}" stroke-width="2.2"/>
    <circle cx="292" cy="176" r="80" fill="url(#{pid}-glass)"/>
    <clipPath id="len-clip"><circle cx="292" cy="176" r="80"/></clipPath>
    <g clip-path="url(#len-clip)">
      <rect x="210" y="96" width="164" height="160" fill="{PAPER}"/>
      {oak_g(300, 186, 0.85, pid, 1.4)}
    </g>
    <path d="M248 118 q 32 -28 62 4" fill="none" stroke="{CREAM}" stroke-width="5.5" opacity="0.78" stroke-linecap="round"/>
    <ellipse cx="318" cy="148" rx="11" ry="18" fill="{CREAM}" opacity="0.32"/>
    <path d="M248 132 q 8 18 0 36" fill="none" stroke="{INK}" stroke-width="0.5" opacity="0.25"/>
    <rect x="352" y="248" width="22" height="18" rx="3" transform="rotate(38 352 248)" fill="url(#{pid}-brass)" stroke="{INK}" stroke-width="0.8"/>
    <path d="M368 268 L 512 348" stroke="url(#{pid}-brass)" stroke-width="18" stroke-linecap="round"/>
    <path d="M368 268 L 512 348" stroke="{INK}" stroke-width="1.1" opacity="0.4"/>
    {"".join(
        f'<line x1="{368 + i * 12:.1f}" y1="{268 + i * 6.7:.1f}" x2="{376 + i * 12:.1f}" y2="{264 + i * 6.7:.1f}" stroke="{INK}" stroke-width="0.7" opacity="0.35"/>'
        for i in range(10)
    )}
    <circle cx="374" cy="272" r="5" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.6"/>
    <circle cx="506" cy="344" r="6" fill="{WOOD}" stroke="{INK}" stroke-width="0.8"/>
    '''
    save("tools/magnifier.svg", wrap(600, 400, pid, inner))


def tool_journal() -> None:
    pid = "jou"
    inner = f'''
    {label(28, 38, "FIELD JOURNAL")}
    {label(28, 372, "Date · place · what you saw · no names", 11)}
    <rect x="96" y="58" width="408" height="292" rx="6" fill="url(#{pid}-leather)" stroke="{INK}" stroke-width="2"/>
    <rect x="112" y="70" width="176" height="268" fill="url(#{pid}-page)"/>
    <rect x="312" y="70" width="176" height="268" fill="url(#{pid}-page)"/>
    <rect x="286" y="66" width="28" height="276" fill="{WOOD_DEEP}"/>
    <path d="M300 66 V342" stroke="{BRASS_LIT}" stroke-width="1" opacity="0.45"/>
    <rect x="112" y="70" width="176" height="268" fill="url(#{pid}-rule)"/>
    <text x="124" y="92" font-family="Georgia, serif" font-size="9" letter-spacing="1.3" fill="{INK}" opacity="0.55">12 June  ·  creek terrace</text>
    {script_lines(124, 110, 148, 9, 16)}
    {eye_sketch(200, 278, 0.85)}
    {oak_g(400, 168, 0.48, pid)}
    {heart_sketch(400, 278, 0.55)}
    <path d="M118 78 q -18 40 -8 120" fill="none" stroke="{PIN}" stroke-width="2"/>
    <rect x="470" y="200" width="8" height="96" fill="{MOSS_DEEP}"/>
    <polygon points="474,200 478,200 476,188" fill="{INK}"/>
    '''
    save("tools/journal.svg", wrap(600, 400, pid, inner))


def tool_lab() -> None:
    pid = "lab"
    inner = f'''
    {label(28, 38, "LAB TENT")}
    {label(28, 372, "Canvas fly · camp table · grown-up nearby", 11)}
    <path d="M40 300 C 140 286, 300 312, 560 292 L 560 352 L 40 352 Z" fill="{MOSS}" opacity="0.18"/>
    <path d="M120 300 L 300 86 L 480 300 Z" fill="{PAPER_DEEP}" stroke="{INK}" stroke-width="2"/>
    <path d="M120 300 L 300 86 L 480 300 Z" fill="url(#{pid}-hatch)" opacity="0.35"/>
    <path d="M168 300 L 300 118 L 432 300" fill="{CREAM}" stroke="{INK}" stroke-width="1.1"/>
    <path d="M300 86 V300" stroke="{INK}" stroke-width="1.2"/>
    {"".join(
        f'<path d="M{140 + i * 18} 292 L {300} {96 + i}" fill="none" stroke="{INK}" stroke-width="0.45" opacity="0.18"/>'
        for i in range(8)
    )}
    <path d="M168 300 Q 220 250 300 248 Q 380 250 432 300" fill="{SLATE_DEEP}" opacity="0.12"/>
    <path d="M132 128 L 88 168" stroke="{INK}" stroke-width="1.1"/>
    <path d="M468 128 L 512 168" stroke="{INK}" stroke-width="1.1"/>
    <path d="M140 300 L 110 340 M460 300 L 490 340" stroke="{INK}" stroke-width="1.2"/>
    <rect x="188" y="248" width="224" height="14" fill="{WOOD}" stroke="{INK}" stroke-width="1"/>
    <rect x="198" y="262" width="8" height="42" fill="{WOOD_DEEP}" stroke="{INK}" stroke-width="0.6"/>
    <rect x="394" y="262" width="8" height="42" fill="{WOOD_DEEP}" stroke="{INK}" stroke-width="0.6"/>
    <rect x="214" y="232" width="70" height="16" rx="2" fill="{CREAM}" stroke="{INK}" stroke-width="0.8"/>
    {script_lines(220, 238, 58, 2, 6)}
    <rect x="300" y="214" width="28" height="34" rx="4" fill="{GLASS}" stroke="{INK}" stroke-width="1"/>
    <path d="M304 222 h20 M304 230 h20 M304 238 h14" stroke="{INK}" stroke-width="0.5" opacity="0.4"/>
    <ellipse cx="314" cy="214" rx="10" ry="4" fill="{BRASS}" stroke="{INK}" stroke-width="0.6"/>
    <rect x="348" y="226" width="36" height="22" rx="3" fill="{CREAM}" stroke="{INK}" stroke-width="0.8"/>
    <path d="M354 234 h24 M354 240 h16" stroke="{INK}" stroke-width="0.6" opacity="0.5"/>
    <path d="M300 86 q 40 -36 70 -8" fill="none" stroke="{INK}" stroke-width="1.3"/>
    <ellipse cx="378" cy="70" rx="16" ry="10" fill="{BRASS}" stroke="{INK}" stroke-width="1"/>
    <path d="M378 80 v18" stroke="{INK}" stroke-width="1"/>
    <circle cx="378" cy="104" r="8" fill="{BRASS_LIT}" stroke="{INK}" stroke-width="0.8"/>
    <path d="M370 104 q 8 14 16 0" fill="{BRASS_DEEP}" opacity="0.5"/>
    {oak_g(250, 214, 0.14, pid)}
    '''
    save("tools/lab.svg", wrap(600, 400, pid, inner))


def body_station() -> None:
    pid = "bod"
    inner = f'''
    {label(28, 38, "BODY STATION  ·  TAB. XII")}
    {label(28, 372, "Oculus · auris · manus · cor  — original notes", 11)}
    <rect x="40" y="52" width="520" height="300" fill="{CREAM}" stroke="{INK}" stroke-width="1.1"/>
    <rect x="40" y="52" width="520" height="300" fill="url(#{pid}-rule)" opacity="0.55"/>
    {eye_sketch(160, 140, 1.55)}
    {ear_sketch(160, 268, 1.25)}
    {hand_bones(430, 168, 1.35)}
    {heart_sketch(430, 292, 0.85)}
    <text x="96" y="88" font-family="Georgia, serif" font-size="10" letter-spacing="2" fill="{INK}" opacity="0.55">OCULUS</text>
    <text x="92" y="338" font-family="Georgia, serif" font-size="10" letter-spacing="2" fill="{INK}" opacity="0.55">AURIS</text>
    <text x="392" y="88" font-family="Georgia, serif" font-size="10" letter-spacing="2" fill="{INK}" opacity="0.55">MANUS</text>
    <text x="400" y="348" font-family="Georgia, serif" font-size="10" letter-spacing="2" fill="{INK}" opacity="0.55">COR</text>
    <path d="M268 70 V334" stroke="{INK}" stroke-width="0.4" opacity="0.25"/>
    <path d="M54 200 H 546" stroke="{INK}" stroke-width="0.4" opacity="0.2"/>
    {"".join(
        f'<path d="M{54 + i * 6} 58 v6" stroke="{INK}" stroke-width="0.4" opacity="0.25"/>'
        for i in range(82)
    )}
    '''
    save("body/station.svg", wrap(600, 400, pid, inner))


def main() -> None:
    banner()
    tool_tin()
    tool_magnify()
    tool_journal()
    tool_lab()
    body_station()
    print("engravings written")


if __name__ == "__main__":
    main()
