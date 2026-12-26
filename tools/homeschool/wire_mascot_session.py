#!/usr/bin/env python3
"""Wire shared mascot splash + session greeting into all ten homeschool apps.

Idempotent. Adds kit CSS/JS to index.html + assets.json, injects inline splash
markup, and bumps assets.json version / cache fields when present.
Does not rewrite SW files — bump CACHE_NAMES in sync_app_sw.py and run that.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
APPS = ROOT / "homeschool" / "apps"

KIT_CSS = "../../kit/mascot-session.css"
KIT_JS = "../../kit/mascot-session.js"

APP_META = {
    "art": {"title": "Harbor Studio", "splash_bg": "#f4ebe0", "theme": "#c45a3a"},
    "bible": {"title": "Shepherd’s Hillside", "splash_bg": "#f3ebe2", "theme": "#4a3424"},
    "drums": {"title": "Drum Line Shed", "splash_bg": "#f5ebe0", "theme": "#b57438"},
    "geography": {"title": "Hot-Air Balloon Expedition", "splash_bg": "#e8f2f1", "theme": "#2f6f6c"},
    "history": {"title": "Time-Travel Train", "splash_bg": "#eceff6", "theme": "#243056"},
    "math": {"title": "Treasure Voyage", "splash_bg": "#e6f0f2", "theme": "#0a3a44"},
    "movement": {"title": "Circus Parade", "splash_bg": "#e8f1eb", "theme": "#1f4a36"},
    "reading": {"title": "Garden reading", "splash_bg": "#f3ebe3", "theme": "#6b3f24"},
    "science": {"title": "Field Expedition", "splash_bg": "#eef1ef", "theme": "#3a4540"},
    "singing": {"title": "Choir Loft", "splash_bg": "#e9edf5", "theme": "#1a2438"},
}

INLINE_STYLE = """  <style id="hs-mascot-splash-critical">
    #hs-mascot-splash{position:fixed;inset:0;z-index:20000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.65rem;padding:max(16px,env(safe-area-inset-top,0px)) max(16px,env(safe-area-inset-right,0px)) max(16px,env(safe-area-inset-bottom,0px)) max(16px,env(safe-area-inset-left,0px));margin:0;width:100%;max-width:100%;overflow:hidden;background:var(--hs-splash-bg,#f4ebe0);color:#3a2a1c;font-family:Georgia,"Times New Roman",serif;text-align:center}
    #hs-mascot-splash.is-done{opacity:0;visibility:hidden;pointer-events:none}
    #hs-mascot-splash img,#hs-mascot-splash .hs-mascot-splash-mascot{display:block;width:min(72vw,48vh,300px);height:auto;max-width:min(72vw,300px);max-height:min(48vh,300px);object-fit:contain;margin:0 auto;animation:none!important;transform:none!important}
    #hs-mascot-splash .hs-mascot-splash-title{margin:0;font-size:clamp(1.05rem,4.2vw,1.35rem);font-weight:700;line-height:1.25;max-width:16rem}
    #hs-mascot-splash .hs-mascot-splash-load{display:flex;flex-direction:column;align-items:center;gap:.45rem;width:min(72vw,16.5rem);max-width:100%;margin:.15rem auto 0}
    #hs-mascot-splash .hs-mascot-splash-status{margin:0;font-size:clamp(.82rem,3.2vw,.95rem);line-height:1.3;opacity:.82}
    #hs-mascot-splash .hs-mascot-splash-track{display:block;width:100%;height:.42rem;border-radius:999px;background:rgba(58,42,28,.12);overflow:hidden}
    #hs-mascot-splash .hs-mascot-splash-bar{display:block;height:100%;width:12%;border-radius:999px;background:#8b5a2b}
    #hs-mascot-splash .hs-mascot-splash-spinner{width:1.05rem;height:1.05rem;margin:.1rem auto 0;border-radius:50%;border:2px solid rgba(58,42,28,.18);border-top-color:rgba(58,42,28,.72)}
    html[data-runner] #hs-mascot-splash,html.hs-runner #hs-mascot-splash,html[data-runner] #hs-mascot-welcome,html.hs-runner #hs-mascot-welcome{display:none!important;visibility:hidden!important;pointer-events:none!important}
  </style>
"""

SPLASH_MARKUP = """  <div id="hs-mascot-splash" class="hs-mascot-splash" style="--hs-splash-bg: {bg}" role="status" aria-live="polite" data-hs-splash="1" data-hs-phase="init">
    <img class="hs-mascot-splash-mascot" src="./assets/mascot/wave.png" alt="" width="300" height="300" decoding="async">
    <p class="hs-mascot-splash-title">{title}</p>
    <div class="hs-mascot-splash-load">
      <p class="hs-mascot-splash-status" id="hs-mascot-splash-status">Initializing app…</p>
      <div class="hs-mascot-splash-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="12" aria-labelledby="hs-mascot-splash-status">
        <div class="hs-mascot-splash-bar" style="width:12%"></div>
      </div>
      <div class="hs-mascot-splash-spinner" aria-hidden="true"></div>
    </div>
  </div>
"""


def patch_html(app_id: str, meta: dict) -> None:
    path = APPS / app_id / "index.html"
    text = path.read_text(encoding="utf-8")

    # data-hs-* on <html>
    if re.search(r"<html\b[^>]*>", text, re.I):
        def html_repl(m: re.Match[str]) -> str:
            tag = m.group(0)
            for attr, val in (
                ("data-hs-app", app_id),
                ("data-hs-title", meta["title"]),
                ("data-hs-splash-bg", meta["splash_bg"]),
                ("data-hs-splash-pose", "wave"),
                ("data-hs-greet-pose", "encourage"),
            ):
                if re.search(rf'\b{attr}=', tag, re.I):
                    tag = re.sub(rf'\b{attr}="[^"]*"', f'{attr}="{val}"', tag, count=1, flags=re.I)
                else:
                    tag = tag[:-1] + f' {attr}="{val}">'
            return tag

        text = re.sub(r"<html\b[^>]*>", html_repl, text, count=1, flags=re.I)

    # Strip prior kit session links / critical style / splash markup for idempotency
    text = re.sub(
        r'\s*<link\s+rel="stylesheet"\s+href="\.\./\.\./kit/mascot-session\.css"\s*/?>\s*',
        "\n",
        text,
        flags=re.I,
    )
    text = re.sub(
        r'\s*<script\s+src="\.\./\.\./kit/mascot-session\.js"\s*>\s*</script>\s*',
        "\n",
        text,
        flags=re.I,
    )
    text = re.sub(
        r"\s*<style\s+id=\"hs-mascot-splash-critical\"[\s\S]*?</style>\s*",
        "\n",
        text,
        flags=re.I,
    )
    text = re.sub(
        r'\s*<div\s+id="hs-mascot-splash"[\s\S]*?</div>\s*',
        "\n",
        text,
        flags=re.I,
    )

    # Insert CSS after pwa-install.css when present
    css_block = (
        f'  <link rel="stylesheet" href="{KIT_CSS}">\n'
        + INLINE_STYLE
    )
    if re.search(r'kit/pwa-install\.css"', text):
        text = re.sub(
            r'(<link\s+rel="stylesheet"\s+href="\.\./\.\./kit/pwa-install\.css"\s*/?>)',
            r"\1\n" + css_block.rstrip("\n"),
            text,
            count=1,
            flags=re.I,
        )
    elif re.search(r"</title>", text, re.I):
        text = re.sub(r"(</title>)", r"\1\n" + css_block.rstrip("\n"), text, count=1, flags=re.I)
    else:
        text = re.sub(r"(<head[^>]*>)", r"\1\n" + css_block.rstrip("\n"), text, count=1, flags=re.I)

    # Insert kit JS after pwa-install.js
    js_tag = f'  <script src="{KIT_JS}"></script>\n'
    if re.search(r'kit/pwa-install\.js"', text):
        text = re.sub(
            r'(<script\s+src="\.\./\.\./kit/pwa-install\.js"\s*>\s*</script>)',
            r"\1\n" + js_tag.rstrip("\n"),
            text,
            count=1,
            flags=re.I,
        )
    else:
        text = re.sub(r"(</head>)", js_tag + r"\1", text, count=1, flags=re.I)

    # Splash as first body child
    splash = SPLASH_MARKUP.format(bg=meta["splash_bg"], title=meta["title"])
    text = re.sub(
        r"(<body\b[^>]*>)",
        r"\1\n" + splash.rstrip("\n"),
        text,
        count=1,
        flags=re.I,
    )

    text = re.sub(r"\n{3,}", "\n\n", text)
    path.write_text(text, encoding="utf-8")


def patch_assets(app_id: str) -> None:
    path = APPS / app_id / "assets.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    files = list(data.get("files") or [])

    def ensure(rel: str, after: str | None = None) -> None:
        if rel in files:
            return
        if after and after in files:
            files.insert(files.index(after) + 1, rel)
        else:
            files.insert(0, rel)

    ensure(KIT_CSS, "../../kit/pwa-install.css")
    ensure(KIT_JS, "../../kit/pwa-install.js")
    for pose in ("assets/mascot/wave.png", "assets/mascot/encourage.png", "assets/mascot/sit.png"):
        if pose not in files and (APPS / app_id / pose).is_file():
            # append near other mascot entries
            insert_at = len(files)
            for i, f in enumerate(files):
                if f.startswith("assets/mascot/"):
                    insert_at = i
                    break
            files.insert(insert_at, pose)

    already = KIT_CSS in (data.get("files") or []) and KIT_JS in (data.get("files") or [])
    data["files"] = files
    # Bump version/cache only on first wire, not idempotent re-runs.
    if not already:
        if "version" in data:
            try:
                data["version"] = str(int(str(data["version"])) + 1)
            except ValueError:
                data["version"] = str(data["version"]) + "+welcome"
        if "cache" in data and isinstance(data["cache"], str):
            m = re.match(r"^(hs-[a-z]+-v)(\d+)$", data["cache"])
            if m:
                data["cache"] = f"{m.group(1)}{int(m.group(2)) + 1}"
    path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def main() -> int:
    for app_id, meta in APP_META.items():
        patch_html(app_id, meta)
        patch_assets(app_id)
        print(f"{app_id}: splash + welcome wired")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
