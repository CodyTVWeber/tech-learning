#!/usr/bin/env python3
"""Draw Drum Line Shed PWA icons: maple snare + crossed sticks, not a flat field.

Writes icons/icon-192.png, icon-512.png, maskable-192.png, maskable-512.png,
and apple-touch-icon.png (180). No Pillow — RGB PNG via zlib.
"""
from __future__ import annotations

import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ICONS = ROOT / "icons"

# Shed palette from css/shed.css
MAPLE = (181, 116, 56)
MAPLE_DEEP = (122, 67, 24)
MAPLE_HI = (212, 162, 74)  # worklight
PAPER = (251, 246, 234)
PAPER_EDGE = (201, 180, 138)
NICKEL = (201, 195, 182)
NICKEL_DARK = (138, 132, 120)
INK = (26, 24, 20)
SHELL_MID = (154, 92, 38)
HEAD_SHADE = (232, 220, 196)


def _chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path: Path, width: int, height: int, pixels: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    raw = b"".join(b"\x00" + pixels[y * width * 3 : (y + 1) * width * 3] for y in range(height))
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + _chunk(b"IHDR", ihdr) + _chunk(b"IDAT", zlib.compress(raw, 9)) + _chunk(b"IEND", b"")
    path.write_bytes(png)


def mix(a: tuple[int, int, int], b: tuple[int, int, int], t: float) -> tuple[int, int, int]:
    t = 0.0 if t < 0 else 1.0 if t > 1 else t
    return (
        int(a[0] + (b[0] - a[0]) * t),
        int(a[1] + (b[1] - a[1]) * t),
        int(a[2] + (b[2] - a[2]) * t),
    )


def blend(buf: bytearray, w: int, h: int, x: int, y: int, rgb: tuple[int, int, int], a: float) -> None:
    if a <= 0.0 or x < 0 or y < 0 or x >= w or y >= h:
        return
    if a >= 1.0:
        i = (y * w + x) * 3
        buf[i] = rgb[0]
        buf[i + 1] = rgb[1]
        buf[i + 2] = rgb[2]
        return
    i = (y * w + x) * 3
    ia = 1.0 - a
    buf[i] = int(buf[i] * ia + rgb[0] * a)
    buf[i + 1] = int(buf[i + 1] * ia + rgb[1] * a)
    buf[i + 2] = int(buf[i + 2] * ia + rgb[2] * a)


def cover_disk(d: float) -> float:
    """1 inside, 0 outside, ~1px AA band."""
    if d <= -0.7:
        return 1.0
    if d >= 0.7:
        return 0.0
    return 0.5 - d / 1.4


def fill_ellipse(
    buf: bytearray,
    w: int,
    h: int,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    rgb: tuple[int, int, int],
    a: float = 1.0,
) -> None:
    if rx <= 0 or ry <= 0:
        return
    x0 = max(0, int(cx - rx - 2))
    x1 = min(w - 1, int(cx + rx + 2))
    y0 = max(0, int(cy - ry - 2))
    y1 = min(h - 1, int(cy + ry + 2))
    inv_rx = 1.0 / rx
    inv_ry = 1.0 / ry
    for y in range(y0, y1 + 1):
        dy = (y - cy) * inv_ry
        for x in range(x0, x1 + 1):
            dx = (x - cx) * inv_rx
            # Approximate pixel-space SDF of the ellipse.
            r2 = dx * dx + dy * dy
            if r2 > 4:
                continue
            r = math.sqrt(r2)
            # Convert radial excess into ~pixel units using min radius.
            pixel_d = (r - 1.0) * min(rx, ry)
            cov = cover_disk(pixel_d)
            if cov:
                blend(buf, w, h, x, y, rgb, a * cov)


def fill_ellipse_ring(
    buf: bytearray,
    w: int,
    h: int,
    cx: float,
    cy: float,
    rx: float,
    ry: float,
    width: float,
    rgb: tuple[int, int, int],
    a: float = 1.0,
) -> None:
    hw = width * 0.5
    x0 = max(0, int(cx - rx - hw - 2))
    x1 = min(w - 1, int(cx + rx + hw + 2))
    y0 = max(0, int(cy - ry - hw - 2))
    y1 = min(h - 1, int(cy + ry + hw + 2))
    inv_rx = 1.0 / max(rx, 0.001)
    inv_ry = 1.0 / max(ry, 0.001)
    min_r = min(rx, ry)
    for y in range(y0, y1 + 1):
        dy = (y - cy) * inv_ry
        for x in range(x0, x1 + 1):
            dx = (x - cx) * inv_rx
            r = math.sqrt(dx * dx + dy * dy)
            pixel_d = abs(r - 1.0) * min_r - hw
            cov = cover_disk(pixel_d)
            if cov:
                blend(buf, w, h, x, y, rgb, a * cov)


def fill_capsule(
    buf: bytearray,
    w: int,
    h: int,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    radius: float,
    rgb: tuple[int, int, int],
    a: float = 1.0,
) -> None:
    vx, vy = x1 - x0, y1 - y0
    l2 = vx * vx + vy * vy
    pad = radius + 2
    minx = max(0, int(min(x0, x1) - pad))
    maxx = min(w - 1, int(max(x0, x1) + pad))
    miny = max(0, int(min(y0, y1) - pad))
    maxy = min(h - 1, int(max(y0, y1) + pad))
    for y in range(miny, maxy + 1):
        for x in range(minx, maxx + 1):
            if l2 == 0:
                d = math.hypot(x - x0, y - y0)
            else:
                t = ((x - x0) * vx + (y - y0) * vy) / l2
                t = 0.0 if t < 0 else 1.0 if t > 1 else t
                d = math.hypot(x - (x0 + t * vx), y - (y0 + t * vy))
            cov = cover_disk(d - radius)
            if cov:
                blend(buf, w, h, x, y, rgb, a * cov)


def fill_cylinder_side(
    buf: bytearray,
    w: int,
    h: int,
    cx: float,
    cy_top: float,
    cy_bot: float,
    rx: float,
    ry_top: float,
    ry_bot: float,
    rgb_fn,
) -> None:
    """Vertical shell between the south of the top ellipse and south of the bottom."""
    x0 = max(0, int(cx - rx - 2))
    x1 = min(w - 1, int(cx + rx + 2))
    y0 = max(0, int(cy_top - 2))
    y1 = min(h - 1, int(cy_bot + ry_bot + 2))
    for y in range(y0, y1 + 1):
        for x in range(x0, x1 + 1):
            dx = (x - cx) / rx
            if dx * dx > 1.02:
                continue
            span = math.sqrt(max(0.0, 1.0 - min(1.0, dx * dx)))
            y_top_s = cy_top + ry_top * span
            y_bot_s = cy_bot + ry_bot * span
            if y + 0.5 < y_top_s - 0.7 or y + 0.5 > y_bot_s + 0.7:
                continue
            # AA near the silhouette.
            edge = (1.0 - abs(dx)) * rx
            cov = 1.0
            if edge < 1.2:
                cov = max(0.0, min(1.0, edge / 1.2))
            top_cov = cover_disk(y_top_s - (y + 0.5))
            bot_cov = cover_disk((y + 0.5) - y_bot_s)
            cov *= min(1.0, top_cov if y + 0.5 < y_top_s else 1.0)
            cov *= min(1.0, bot_cov if y + 0.5 > y_bot_s else 1.0)
            if cov <= 0:
                continue
            # Lighting: left-front worklight, right-rear shade.
            shade = 0.5 + 0.5 * (0.35 - dx)
            rgb = rgb_fn(dx, (y - cy_top) / max(1.0, cy_bot - cy_top), shade)
            blend(buf, w, h, x, y, rgb, cov)


def downsample(src: bytearray, src_w: int, factor: int) -> bytes:
    w = src_w // factor
    out = bytearray(w * w * 3)
    n = factor * factor
    for y in range(w):
        for x in range(w):
            r = g = b = 0
            for dy in range(factor):
                for dx in range(factor):
                    i = ((y * factor + dy) * src_w + (x * factor + dx)) * 3
                    r += src[i]
                    g += src[i + 1]
                    b += src[i + 2]
            o = (y * w + x) * 3
            out[o] = r // n
            out[o + 1] = g // n
            out[o + 2] = b // n
    return bytes(out)


def paint_background(buf: bytearray, w: int, h: int) -> None:
    cx, cy = w * 0.46, h * 0.38
    max_d = math.hypot(w, h) * 0.62
    for y in range(h):
        for x in range(w):
            nx = x / (w - 1)
            ny = y / (h - 1)
            d = math.hypot(x - cx, y - cy) / max_d
            # Warm maple field: worklight glow upper-left, deeper maple in corners.
            t = min(1.0, d)
            col = mix(mix(MAPLE_HI, MAPLE, 0.35 + 0.45 * ny), MAPLE_DEEP, t * 0.55 + ny * 0.15)
            # Keep every pixel clearly brown, never near-black.
            col = (
                max(col[0], 96),
                max(col[1], 52),
                max(col[2], 22),
            )
            i = (y * w + x) * 3
            buf[i] = col[0]
            buf[i + 1] = col[1]
            buf[i + 2] = col[2]


def draw_stick(
    buf: bytearray,
    w: int,
    h: int,
    x0: float,
    y0: float,
    x1: float,
    y1: float,
    radius: float,
) -> None:
    # Ink outline, maple shaft, darker acorn tip at (x1, y1), pale shoulder near (x0, y0).
    fill_capsule(buf, w, h, x0, y0, x1, y1, radius + max(1.6, radius * 0.38), INK)
    fill_capsule(buf, w, h, x0, y0, x1, y1, radius, mix(MAPLE_HI, PAPER_EDGE, 0.25))
    # Highlight along the shaft.
    vx, vy = x1 - x0, y1 - y0
    length = math.hypot(vx, vy) or 1.0
    px, py = -vy / length, vx / length
    fill_capsule(
        buf,
        w,
        h,
        x0 + px * radius * 0.28,
        y0 + py * radius * 0.28,
        x0 + vx * 0.72 + px * radius * 0.28,
        y0 + vy * 0.72 + py * radius * 0.28,
        radius * 0.28,
        mix(PAPER, MAPLE_HI, 0.35),
        0.55,
    )
    # Tip.
    fill_ellipse(buf, w, h, x1, y1, radius * 1.15, radius * 1.05, INK)
    fill_ellipse(buf, w, h, x1, y1, radius * 0.82, radius * 0.72, MAPLE_DEEP)
    fill_ellipse(buf, w, h, x1 - px * radius * 0.15, y1 - py * radius * 0.15, radius * 0.32, radius * 0.28, MAPLE_HI, 0.7)
    # Butt cap.
    fill_ellipse(buf, w, h, x0, y0, radius * 1.05, radius * 1.05, INK)
    fill_ellipse(buf, w, h, x0, y0, radius * 0.72, radius * 0.72, PAPER_EDGE)


def draw_snare(buf: bytearray, w: int, h: int, art: float) -> None:
    """art is the fraction of the canvas the artwork box occupies (safe-zone)."""
    s = w
    cx = s * 0.5
    cy_top = s * (0.5 - 0.06 * art)
    cy_bot = cy_top + s * 0.26 * art
    rx = s * 0.32 * art
    ry_top = s * 0.125 * art
    ry_bot = s * 0.112 * art
    outline = max(1.4, s * 0.012 * art)

    def shell_rgb(dx: float, yt: float, shade: float) -> tuple[int, int, int]:
        grain = 0.08 * math.sin(yt * 18 + dx * 3)
        t = max(0.0, min(1.0, 0.35 + shade * 0.5 + grain))
        base = mix(MAPLE_DEEP, SHELL_MID, t)
        if shade > 0.72:
            base = mix(base, MAPLE_HI, (shade - 0.72) * 1.4)
        return base

    # Contact shadow (warm, not black).
    fill_ellipse(buf, w, h, cx + s * 0.01 * art, cy_bot + ry_bot + s * 0.01 * art, rx * 0.92, ry_bot * 0.9, MAPLE_DEEP, 0.45)

    # Bottom hoop + shell body.
    fill_ellipse(buf, w, h, cx, cy_bot, rx + outline * 0.2, ry_bot + outline * 0.2, INK)
    fill_cylinder_side(buf, w, h, cx, cy_top, cy_bot, rx, ry_top, ry_bot, shell_rgb)
    fill_ellipse(buf, w, h, cx, cy_bot, rx, ry_bot, mix(MAPLE_DEEP, INK, 0.25))
    fill_ellipse_ring(buf, w, h, cx, cy_bot, rx, ry_bot, max(2.0, s * 0.018 * art), NICKEL_DARK)

    # Snare strainer (wires) across the lower shell — reads as a snare, not a tom.
    wire_y = cy_bot - s * 0.04 * art
    for k in range(-2, 3):
        fill_capsule(
            buf,
            w,
            h,
            cx - rx * 0.72,
            wire_y + k * s * 0.008 * art,
            cx + rx * 0.72,
            wire_y + k * s * 0.008 * art,
            max(0.7, s * 0.0035 * art),
            mix(NICKEL, PAPER, 0.2),
            0.8,
        )

    # Tension rods on the shell.
    for i in range(8):
        ang = -math.pi / 2 + i * (math.pi / 4)
        lx = cx + rx * math.cos(ang) * 0.96
        # Skip rods that sit on the hidden back of the top ellipse.
        if math.sin(ang) < -0.35:
            continue
        fill_capsule(buf, w, h, lx, cy_top + ry_top * 0.15, lx, cy_bot - ry_bot * 0.2, max(1.1, s * 0.007 * art), NICKEL_DARK)
        fill_capsule(buf, w, h, lx, cy_top + ry_top * 0.15, lx, cy_bot - ry_bot * 0.2, max(0.6, s * 0.004 * art), NICKEL)

    # Batter head.
    fill_ellipse(buf, w, h, cx, cy_top, rx + outline * 0.35, ry_top + outline * 0.35, INK)
    fill_ellipse(buf, w, h, cx, cy_top, rx, ry_top, PAPER)
    # Head shade + worklight glint.
    fill_ellipse(buf, w, h, cx + rx * 0.12, cy_top + ry_top * 0.18, rx * 0.72, ry_top * 0.62, HEAD_SHADE, 0.45)
    fill_ellipse(buf, w, h, cx - rx * 0.22, cy_top - ry_top * 0.22, rx * 0.42, ry_top * 0.32, PAPER, 0.85)
    fill_ellipse_ring(buf, w, h, cx, cy_top, rx, ry_top, max(2.2, s * 0.022 * art), NICKEL)
    fill_ellipse_ring(buf, w, h, cx, cy_top, rx * 0.90, ry_top * 0.88, max(1.2, s * 0.01 * art), mix(INK, NICKEL_DARK, 0.4))

    # Lugs around the batter hoop.
    lug_rx = max(2.2, s * 0.022 * art)
    lug_ry = max(1.8, s * 0.016 * art)
    for i in range(8):
        ang = -math.pi / 2 + i * (math.pi / 4)
        lx = cx + rx * math.cos(ang)
        ly = cy_top + ry_top * math.sin(ang)
        fill_ellipse(buf, w, h, lx, ly, lug_rx + 1, lug_ry + 1, INK)
        fill_ellipse(buf, w, h, lx, ly, lug_rx, lug_ry, NICKEL)
        fill_ellipse(buf, w, h, lx - lug_rx * 0.2, ly - lug_ry * 0.25, lug_rx * 0.4, lug_ry * 0.35, PAPER, 0.55)

    # Crossed sticks — drawn last so they stay readable at 192px.
    r = s * 0.028 * art
    draw_stick(
        buf,
        w,
        h,
        cx - s * 0.34 * art,
        cy_top - s * 0.28 * art,
        cx + s * 0.30 * art,
        cy_bot + s * 0.16 * art,
        r,
    )
    draw_stick(
        buf,
        w,
        h,
        cx + s * 0.34 * art,
        cy_top - s * 0.26 * art,
        cx - s * 0.28 * art,
        cy_bot + s * 0.18 * art,
        r,
    )


def render(size: int, kind: str) -> bytes:
    ss = 2
    w = size * ss
    buf = bytearray(w * w * 3)
    paint_background(buf, w, w)
    # Maskable safe zone is the inner 80% circle; keep artwork inside ~62%.
    # Apple rounded-rect still clips corners, so leave a little margin.
    art = {"maskable": 0.62, "apple": 0.80, "any": 0.86}[kind]
    draw_snare(buf, w, w, art)
    return downsample(buf, w, ss)


def unique_colors(pixels: bytes, quant: int = 16) -> int:
    seen = set()
    step = 3 * 8
    for i in range(0, len(pixels) - 2, step):
        seen.add((pixels[i] // quant, pixels[i + 1] // quant, pixels[i + 2] // quant))
    return len(seen)


def mean_luma(pixels: bytes) -> float:
    n = len(pixels) // 3
    acc = 0.0
    for i in range(0, len(pixels), 3):
        acc += 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
    return acc / n


def is_near_black(pixels: bytes) -> bool:
    return mean_luma(pixels) < 40


def main() -> int:
    jobs = [
        ("icon-192.png", 192, "any"),
        ("icon-512.png", 512, "any"),
        ("maskable-192.png", 192, "maskable"),
        ("maskable-512.png", 512, "maskable"),
        ("apple-touch-icon.png", 180, "apple"),
    ]
    ICONS.mkdir(parents=True, exist_ok=True)
    for name, size, kind in jobs:
        pixels = render(size, kind)
        if unique_colors(pixels) < 12:
            raise SystemExit("%s looks too flat (%d quantized colors)" % (name, unique_colors(pixels)))
        if is_near_black(pixels):
            raise SystemExit("%s is too dark (mean luma %.1f)" % (name, mean_luma(pixels)))
        dest = ICONS / name
        write_png(dest, size, size, pixels)
        print("%s %dx%d colors=%d luma=%.1f bytes=%d" % (name, size, size, unique_colors(pixels), mean_luma(pixels), dest.stat().st_size))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
