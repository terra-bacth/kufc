#!/usr/bin/env python3
"""Move render.yaml to the repo root and stop tracking build scratch files.

Run from the root of your clone (terra-bacth/kufc):

    python3 tidy_repo.py && git add -A && git commit -m "Move render.yaml to root, untrack build scratch" && git push

Safe to run more than once.
"""
import pathlib
import shutil
import sys

root = pathlib.Path.cwd()
if not (root / ".git").exists():
    sys.exit("Run this from the root of your git clone (the folder containing .git).")

moved = []
# 1. render.yaml must live at the repo root for a Render Blueprint
for candidate in ("deploy/render.yaml", "dist/render.yaml"):
    src = root / candidate
    if src.exists():
        if (root / "render.yaml").exists():
            src.unlink()
            moved.append("%s removed (root copy already exists)" % candidate)
        else:
            shutil.copy2(src, root / "render.yaml")
            src.unlink()
            moved.append("%s -> render.yaml" % candidate)

# 2. scratch / duplicate files that came from the build workspace
scratch = [
    ".fontcache",              # downloaded font cache (rebuilt automatically)
    "kaizen-united-fc-repo.zip",
    "kaizen-united-fc.bundle",
    "uploads",                 # the original draft html
]
for item in scratch:
    p = root / item
    if p.exists():
        if p.is_dir():
            shutil.rmtree(p)
        else:
            p.unlink()
        moved.append("%s removed" % item)

print("Done." if moved else "Nothing to tidy — already clean.")
for m in moved:
    print("  •", m)

if not (root / "render.yaml").exists():
    print("\n! render.yaml is still missing — copy it from the deploy folder first.")
