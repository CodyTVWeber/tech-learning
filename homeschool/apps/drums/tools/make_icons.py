#!/usr/bin/env python3
"""Build Drum Line Shed PWA icons from the Woodpecker lead mascot PNG.

Delegates to tools/homeschool/make_mascot_icons.py (shared across all apps).
"""
from __future__ import annotations

import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
SCRIPT = ROOT / "tools" / "homeschool" / "make_mascot_icons.py"


def main() -> int:
    return subprocess.call([sys.executable, str(SCRIPT), "drums"])


if __name__ == "__main__":
    raise SystemExit(main())
