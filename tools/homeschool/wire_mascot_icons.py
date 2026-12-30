#!/usr/bin/env python3
"""Wire mascot PNG icons into each app's HTML, manifest, assets.json, and SW cache.

Idempotent. Run after make_mascot_icons.py. Does not regenerate PNG pixels.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APPS = ROOT / "homeschool" / "apps"

ICON_FILES = [
    "icons/icon-192.png",
    "icons/icon-512.png",
    "icons/maskable-192.png",
    "icons/maskable-512.png",
    "icons/apple-touch-icon.png",
]

# Legacy icon paths to drop from assets.json when migrating to icons/
LEGACY_ICON_RE = re.compile(
    r"^(?:images/(?:icon-\d+\.png|ui/mark\.svg)|icons/)"
)

APP_META = {
    "art": {
        "name": "Harbor Studio",
        "short_name": "Art",
        "theme_color": "#c45a3a",
        "background_color": "#c45a3a",
        "manifest": "manifest.webmanifest",
    },
    "bible": {
        "name": "Shepherd’s Hillside",
        "short_name": "Bible",
        "theme_color": "#4a3424",
        "background_color": "#4a3424",
        "manifest": "manifest.webmanifest",
    },
    "drums": {
        "name": "Drum Line Shed",
        "short_name": "Drums",
        "theme_color": "#b57438",
        "background_color": "#b57438",
        "manifest": "manifest.webmanifest",
    },
    "geography": {
        "name": "Hot-Air Balloon Expedition",
        "short_name": "Geography",
        "theme_color": "#2f6f6c",
        "background_color": "#2f6f6c",
        "manifest": "manifest.webmanifest",
    },
    "history": {
        "name": "Time-Travel Train",
        "short_name": "History",
        "theme_color": "#243056",
        "background_color": "#243056",
        "manifest": "manifest.webmanifest",
    },
    "math": {
        "name": "Treasure Voyage",
        "short_name": "Voyage",
        "theme_color": "#041c24",
        "background_color": "#0a3a44",
        "manifest": "manifest.webmanifest",
    },
    "movement": {
        "name": "Circus Parade",
        "short_name": "Movement",
        "theme_color": "#1f4a36",
        "background_color": "#1f4a36",
        "manifest": "manifest.webmanifest",
    },
    "reading": {
        "name": "Garden reading",
        "short_name": "Garden",
        "theme_color": "#6b3f24",
        "background_color": "#6b3f24",
        "manifest": "manifest.webmanifest",
    },
    "science": {
        "name": "Field Expedition · Science",
        "short_name": "Field Expedition",
        "theme_color": "#3a4540",
        "background_color": "#3a4540",
        "manifest": "manifest.json",
    },
    "singing": {
        "name": "Choir Loft",
        "short_name": "Singing",
        "theme_color": "#1a2438",
        "background_color": "#1a2438",
        "manifest": "manifest.webmanifest",
    },
}

HEAD_SNIPPET = """  <link rel="manifest" href="./{manifest}">
  <link rel="icon" href="./icons/icon-192.png" type="image/png" sizes="192x192">
  <link rel="icon" href="./icons/icon-512.png" type="image/png" sizes="512x512">
  <link rel="apple-touch-icon" href="./icons/apple-touch-icon.png" sizes="180x180">
"""


def write_manifest(app_dir: Path, meta: dict) -> None:
    data = {
        "name": meta["name"],
        "short_name": meta["short_name"],
        "start_url": "./",
        "scope": "./",
        "display": "standalone",
        "theme_color": meta["theme_color"],
        "background_color": meta["background_color"],
        "icons": [
            {"src": "./icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
            {"src": "./icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
            {"src": "./icons/maskable-192.png", "sizes": "192x192", "type": "image/png", "purpose": "maskable"},
            {"src": "./icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"},
        ],
    }
    path = app_dir / meta["manifest"]
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    # Remove the other manifest filename if both existed historically
    other = "manifest.webmanifest" if meta["manifest"] == "manifest.json" else "manifest.json"
    other_path = app_dir / other
    if other_path.is_file() and other_path != path:
        # Keep science on manifest.json only; drop accidental duals for others
        if meta["manifest"] == "manifest.webmanifest" and other == "manifest.json":
            other_path.unlink()


def patch_html(app_dir: Path, meta: dict) -> None:
    html_path = app_dir / "index.html"
    text = html_path.read_text(encoding="utf-8")
    snippet = HEAD_SNIPPET.format(manifest=meta["manifest"])
    # Strip existing manifest / icon / apple-touch links
    text = re.sub(
        r'\s*<link\s+rel="(?:manifest|icon|apple-touch-icon)"[^>]*>\s*',
        "\n",
        text,
        flags=re.I,
    )
    # Insert after theme-color if present, else after <title>…</title>, else after <head>
    insert = "\n" + snippet.rstrip() + "\n"
    if re.search(r'rel="theme-color"|name="theme-color"', text, re.I):
        text = re.sub(
            r'(<meta\s+name="theme-color"[^>]*>)',
            r"\1" + insert,
            text,
            count=1,
            flags=re.I,
        )
    elif re.search(r"</title>", text, re.I):
        text = re.sub(r"(</title>)", r"\1" + insert, text, count=1, flags=re.I)
    else:
        text = re.sub(r"(<head[^>]*>)", r"\1" + insert, text, count=1, flags=re.I)
    # Collapse accidental blank runs from stripped links
    text = re.sub(r"\n{3,}", "\n\n", text)
    html_path.write_text(text, encoding="utf-8")


def patch_assets(app_dir: Path, meta: dict) -> None:
    path = app_dir / "assets.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    files = list(data.get("files") or [])
    # Drop legacy icon paths and prior icons/ entries; re-add canonical set
    cleaned = []
    for f in files:
        if f in ICON_FILES:
            continue
        if f in ("images/icon-192.png", "images/icon-512.png", "images/ui/mark.svg"):
            continue
        if f.startswith("icons/"):
            continue
        cleaned.append(f)
    # Ensure manifest is listed
    man = meta["manifest"]
    if man not in cleaned:
        # Insert after index.html / kit files when possible
        insert_at = 0
        for i, f in enumerate(cleaned):
            if f.endswith("pwa-install.js") or f == "index.html":
                insert_at = i + 1
        cleaned.insert(insert_at, man)
    # Remove duplicate manifests
    other = "manifest.json" if man == "manifest.webmanifest" else "manifest.webmanifest"
    cleaned = [f for f in cleaned if f != other or f == man]
    # Append icon files once, after mascot assets if present
    for icon in ICON_FILES:
        if icon not in cleaned:
            cleaned.append(icon)
    data["files"] = cleaned
    # Bump version / cache fields when present
    if "version" in data:
        try:
            data["version"] = str(int(str(data["version"])) + 1)
        except ValueError:
            data["version"] = str(data["version"]) + "+icon"
    if "cache" in data and isinstance(data["cache"], str):
        m = re.match(r"^(hs-[a-z]+-v)(\d+)$", data["cache"])
        if m:
            data["cache"] = f"{m.group(1)}{int(m.group(2)) + 1}"
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def bump_sw(app_dir: Path, app_id: str) -> str:
    sw = app_dir / "sw.js"
    text = sw.read_text(encoding="utf-8")
    pattern = re.compile(rf'(["\'])hs-{re.escape(app_id)}-v(\d+)\1')

    def repl(m: re.Match[str]) -> str:
        return f'{m.group(1)}hs-{app_id}-v{int(m.group(2)) + 1}{m.group(1)}'

    new_text, n = pattern.subn(repl, text, count=1)
    if n == 0:
        # Fallback: any hs-*-vN CACHE assignment
        new_text, n = re.subn(
            r'(CACHE\s*=\s*["\'])hs-[a-z]+-v(\d+)(["\'])',
            lambda m: f"{m.group(1)}hs-{app_id}-v{int(m.group(2)) + 1}{m.group(3)}",
            text,
            count=1,
        )
    if n == 0:
        raise SystemExit(f"could not bump CACHE in {sw}")
    sw.write_text(new_text, encoding="utf-8")
    m = re.search(rf'hs-{re.escape(app_id)}-v(\d+)', new_text)
    return m.group(0) if m else "bumped"


def main() -> int:
    for app_id, meta in APP_META.items():
        app_dir = APPS / app_id
        for icon in ICON_FILES:
            if not (app_dir / icon).is_file():
                raise SystemExit(f"missing {app_dir / icon}; run make_mascot_icons.py first")
        write_manifest(app_dir, meta)
        patch_html(app_dir, meta)
        patch_assets(app_dir, meta)
        cache = bump_sw(app_dir, app_id)
        print(f"{app_id}: wired icons + {cache}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
