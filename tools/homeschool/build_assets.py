#!/usr/bin/env python3
"""Generate learner PWAs, placeholder images, and validate assets.json lists."""
from __future__ import annotations

import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
HS = ROOT / "homeschool"
TEMPL = HS / "pwa-templates"
sys.path.insert(0, str(Path(__file__).resolve().parent))
from png import parse_hex, write_png  # noqa: E402

RUNTIME_EXT = {".html", ".css", ".js", ".json", ".png", ".webp", ".webmanifest", ".svg", ".woff2", ".wav"}
SKIP_NAMES = {
    "INTEGRATION.md",
    "package.json",
    "package-lock.json",
}
# Agent-tooling trees from public-ai-sync (not part of the offline PWA).
SKIP_DIRS = {
    ".agents",
    ".ai",
    ".claude",
    ".cursor",
    ".public-ai",
    "AI-setup",
    "node_modules",
    "repo",
    "rules",
    "scripts",
    "shared",
    "skills",
    "understand",
}
# Shared PWA overlay lives in kit/; every standalone app must list and cache it.
SHARED_PWA_FILES = ["../../kit/pwa-install.css", "../../kit/pwa-install.js"]
# Shared mascot splash + mid-session loading overlay (kit/).
SHARED_MASCOT_FILES = [
    "../../kit/mascot-session.css",
    "../../kit/mascot-session.js",
    "../../kit/loading.css",
    "../../kit/loading.js",
]
# Shared buddy picker under apps/kit/; every standalone app must list and cache it.
SHARED_BUDDY_FILES = ["../kit/buddy-picker.css", "../kit/buddy-picker.js"]

APP_TINTS = {
    "math": (14, 74, 87),
    "reading": (44, 90, 50),
}
# A generated flat PNG is a few KB. Real photos are far larger.
TINY_IMAGE = 20 * 1024
IMAGE_REF = re.compile(r"""['"]([^'"]+\.(?:png|jpe?g|webp))['"]""", re.I)


def load_stages():
    return json.loads((HS / "stages.json").read_text())


def apps():
    out = []
    apps_dir = HS / "apps"
    if not apps_dir.exists():
        return out
    for p in sorted(apps_dir.iterdir()):
        if (p / "assets.json").is_file():
            out.append(p)
    return out


def slot_tint(app_name: str, filename: str) -> tuple[int, int, int]:
    base = APP_TINTS.get(app_name, (140, 140, 132))
    h = hashlib.sha256(filename.encode("utf-8")).digest()
    return (
        48 + (base[0] // 2 + h[0]) % 160,
        48 + (base[1] // 2 + h[1]) % 160,
        48 + (base[2] // 2 + h[2]) % 160,
    )


def image_rel(img: dict) -> str:
    name = str(img.get("file") or "").lstrip("./")
    if name.startswith("images/") or name.startswith("img/"):
        return Path(name).as_posix()
    return "images/" + name


def is_real_image(path: Path) -> bool:
    return path.is_file() and path.stat().st_size >= TINY_IMAGE


def gen_placeholders(app_dir: Path) -> None:
    """Write missing flat PNGs. Never replace a non-tiny PNG or JPG."""
    man_path = app_dir / "images.json"
    tint = APP_TINTS.get(app_dir.name, (140, 140, 132))
    if man_path.is_file():
        man = json.loads(man_path.read_text())
        for img in man.get("images", []):
            dest = app_dir / image_rel(img)
            # Original stills (svg, jpg, and any non-png) stay as authored.
            # Flat swatches are only for missing png slots, and a real photo is never replaced.
            if dest.suffix.lower() != ".png":
                continue
            if is_real_image(dest):
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            w, h = int(img.get("width", 256)), int(img.get("height", 256))
            write_png(dest, w, h, slot_tint(app_dir.name, img["file"]))
    assets = json.loads((app_dir / "assets.json").read_text())
    for f in assets.get("files", []):
        if f.endswith(".png"):
            dest = app_dir / f
            if dest.exists():
                continue
            dest.parent.mkdir(parents=True, exist_ok=True)
            size = 192 if "192" in f else 512 if "512" in f else 256
            write_png(dest, size, size, tint)


def runtime_image_rels(app_dir: Path) -> list[str]:
    rels: list[str] = []
    man_path = app_dir / "images.json"
    if man_path.is_file():
        man = json.loads(man_path.read_text())
        for img in man.get("images") or []:
            src = str(img.get("src") or "").lstrip("./")
            rels.append(src or image_rel(img))
    for js in app_dir.rglob("data.js"):
        text = js.read_text(encoding="utf-8", errors="replace")
        for match in IMAGE_REF.findall(text):
            rels.append(match.lstrip("./"))
    return rels


def sibling_real_jpg(app_dir: Path, rel: str) -> Path | None:
    stem = Path(rel).stem.lower()
    target = (app_dir / rel).resolve()
    for path in app_dir.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in {".jpg", ".jpeg"}:
            continue
        if not is_real_image(path):
            continue
        if path.resolve() == target:
            continue
        other = path.stem.lower()
        if other == stem or other.endswith("-" + stem) or stem.endswith("-" + other):
            return path
    return None


def check_runtime_images(app_dir: Path) -> list[str]:
    """Fail when a runtime slot still shows a tiny placeholder beside a real JPG."""
    errors = []
    seen = set()
    for rel in runtime_image_rels(app_dir):
        if rel in seen:
            continue
        seen.add(rel)
        dest = app_dir / rel
        if not dest.is_file() or is_real_image(dest):
            continue
        sibling = sibling_real_jpg(app_dir, rel)
        if sibling is None:
            continue
        errors.append(
            "%s: %s is a tiny placeholder (%d bytes) but %s is a real photo for that slot"
            % (
                app_dir.name,
                rel,
                dest.stat().st_size,
                sibling.relative_to(app_dir).as_posix(),
            )
        )
    return errors


def fill_template(text: str, stage: dict) -> str:
    return (
        text.replace("{{NAME}}", stage["displayName"])
        .replace("{{SHORT}}", stage["displayName"][:12])
        .replace("{{THEME}}", stage.get("themeColor", "#161616"))
        .replace("{{FOLDER}}", stage["folder"])
    )


def write_kid(stage: dict) -> None:
    dest = HS / stage["folder"]
    dest.mkdir(parents=True, exist_ok=True)
    (dest / "icons").mkdir(exist_ok=True)
    for name in ("index.html", "play.html", "sw.js", "manifest.webmanifest"):
        src = (TEMPL / name).read_text()
        (dest / name).write_text(fill_template(src, stage))
    rgb = parse_hex(stage.get("themeColor", "#161616"))
    write_png(dest / "icons" / "icon-192.png", 192, 192, rgb)
    write_png(dest / "icons" / "icon-512.png", 512, 512, rgb)
    # Maskable: same field, extra inset simulated by a slightly lighter fill
    inset = tuple(min(255, c + 40) for c in rgb)
    write_png(dest / "icons" / "maskable-192.png", 192, 192, inset)
    write_png(dest / "icons" / "maskable-512.png", 512, 512, inset)


def write_hub_icons() -> None:
    d = HS / "icons"
    d.mkdir(exist_ok=True)
    write_png(d / "icon-192.png", 192, 192, (22, 22, 22))
    write_png(d / "icon-512.png", 512, 512, (22, 22, 22))
    write_png(d / "maskable-192.png", 192, 192, (60, 60, 60))
    write_png(d / "maskable-512.png", 512, 512, (60, 60, 60))


def validate_app(app_dir: Path) -> list[str]:
    errors = []
    assets_path = app_dir / "assets.json"
    assets = json.loads(assets_path.read_text())
    files = assets.get("files") or []
    listed = set(files)
    if assets.get("id") != app_dir.name:
        errors.append(f"{app_dir.name}: assets.json id must match folder")
    for shared in SHARED_PWA_FILES + SHARED_MASCOT_FILES + SHARED_BUDDY_FILES:
        if shared not in listed:
            errors.append(f"{app_dir.name}: {shared} not in assets.json")
        elif not (app_dir / shared).is_file():
            errors.append(f"{app_dir.name}: listed missing {shared}")
    for f in files:
        if not (app_dir / f).is_file():
            errors.append(f"{app_dir.name}: listed missing {f}")
    for p in app_dir.rglob("*"):
        if not p.is_file():
            continue
        rel = p.relative_to(app_dir).as_posix()
        if p.name in SKIP_NAMES:
            continue
        if any(part in SKIP_DIRS for part in p.relative_to(app_dir).parts):
            continue
        if p.suffix.lower() not in RUNTIME_EXT:
            continue
        if rel not in listed:
            errors.append(f"{app_dir.name}: {rel} not in assets.json")
    img_man = app_dir / "images.json"
    if img_man.is_file():
        man = json.loads(img_man.read_text())
        for img in man.get("images", []):
            rel = image_rel(img)
            if rel not in listed:
                errors.append(f"{app_dir.name}: {rel} from images.json not in assets.json")
    return errors


def write_apps_index(stages: dict) -> None:
    present = [p.name for p in apps()]
    known = sorted(
        {
            key
            for stage in stages.get("stages") or []
            for key in (stage.get("subjects") or {})
        }
    )
    payload = {"apps": present, "ids": known}
    (HS / "apps-index.json").write_text(json.dumps(payload, indent=2) + "\n")


def check_app_service_workers() -> list[str]:
    """Require shell install + batched background fill in each standalone SW."""
    from sync_app_sw import check_sw, CACHE_NAMES  # noqa: WPS433

    errors = []
    for app in apps():
        errors.extend(check_sw(app.name))
        expected = CACHE_NAMES.get(app.name)
        if not expected:
            errors.append("%s: not listed in sync_app_sw CACHE_NAMES" % app.name)
            continue
        text = (app / "sw.js").read_text(encoding="utf-8")
        if expected not in text:
            errors.append("%s: sw.js CACHE should be %s" % (app.name, expected))
    return errors


def main(check: bool) -> int:
    stages = load_stages()
    write_hub_icons()
    write_apps_index(stages)
    for stage in stages.get("stages", []):
        write_kid(stage)
    errors = []
    for app in apps():
        gen_placeholders(app)
        errors.extend(validate_app(app))
        errors.extend(check_runtime_images(app))
    errors.extend(check_app_service_workers())
    index = json.loads((HS / "apps-index.json").read_text())
    found = [p.name for p in apps()]
    if index.get("apps") != found:
        errors.append("apps-index.json apps stale: %s vs %s" % (index.get("apps"), found))
    known = sorted(
        {
            key
            for stage in stages.get("stages") or []
            for key in (stage.get("subjects") or {})
        }
    )
    if index.get("ids") != known:
        errors.append("apps-index.json ids stale: %s vs %s" % (index.get("ids"), known))
    if errors:
        print("assets.json problems:")
        for e in errors:
            print(" -", e)
        return 1
    print("build_assets: ok (%d apps, %d learners)" % (len(list(apps())), len(stages.get("stages", []))))
    return 0


if __name__ == "__main__":
    raise SystemExit(main("--check" in sys.argv))
