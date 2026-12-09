#!/usr/bin/env python3
"""Turn the scraped Instagram media into web-ready crops.

Award posters put a bright team photo on a deep-maroon card, so the photo's
bounding box can be detected automatically and lifted out clean.
"""
import pathlib
import subprocess
import sys

import numpy as np
from PIL import Image, ImageOps

ROOT = pathlib.Path("/home/user")
IG = ROOT / "assets" / "ig"
OUT = ROOT / "assets" / "img"
OUT.mkdir(parents=True, exist_ok=True)

RESULTS = []


def save(im: Image.Image, name: str, width: int, quality: int = 62) -> None:
    im = im.convert("RGB")
    if im.width > width:
        im = im.resize((width, round(width * im.height / im.width)), Image.LANCZOS)
    p = OUT / (name + ".jpg")
    im.save(p, "JPEG", quality=quality, optimize=True, progressive=True)
    RESULTS.append((name, im.size, p.stat().st_size // 1024))


def _furniture_row(row: np.ndarray) -> bool:
    """True if a row is mostly poster furniture (deep maroon / gold / cream text)."""
    r, g, b = row[:, 0], row[:, 1], row[:, 2]
    maroon = (r > 55) & (r < 200) & (g < 95) & (b < 95) & (r > g + 28) & (r > b + 22)
    gold = (r > 195) & (g > 120) & (b < 110)
    return float((maroon | gold).mean()) > 0.38


def _bands(furn: np.ndarray, thresh=0.42, minlen=6):
    """Contiguous runs of poster-furniture rows, as (start, end) pairs."""
    out, run = [], None
    for y, v in enumerate(furn > thresh):
        if v and run is None:
            run = y
        elif not v and run is not None:
            if y - run >= minlen:
                out.append((run, y))
            run = None
    if run is not None and len(furn) - run >= minlen:
        out.append((run, len(furn)))
    return out


def inner_photo(path: pathlib.Path, y0=0.02, y1=0.99, x0=0.02, x1=0.98) -> Image.Image:
    """Lift the photo block out of an award poster.

    Finds the maroon/gold caption bands and keeps the widest gap between them.
    """
    im = Image.open(path).convert("RGB")
    a = np.asarray(im).astype(int)
    h, w, _ = a.shape
    lum = a.mean(axis=2)

    cols = np.where((lum > 78).sum(axis=0) > h * 0.18)[0]
    if len(cols) < 10:
        return im
    left, right = int(cols.min()) + 3, int(cols.max()) - 3
    sub = a[:, left:right]

    r, g, b = sub[:, :, 0], sub[:, :, 1], sub[:, :, 2]
    maroon = (r > 55) & (r < 205) & (g < 100) & (b < 100) & (r > g + 28) & (r > b + 22)
    gold = (r > 195) & (g > 120) & (b < 115)
    furn = (maroon | gold).mean(axis=1)
    bright = (sub.mean(axis=2) > 78).mean(axis=1)

    edges = [0] + [y for band in _bands(furn) for y in band] + [h]
    gaps = [(edges[i + 1] - edges[i], edges[i], edges[i + 1]) for i in range(0, len(edges) - 1, 2)]
    gaps = [gp for gp in gaps
            if gp[0] > h * 0.18 and gp[1] >= h * y0 - 1 and gp[2] <= h * y1 + 1
            and bright[gp[1]:gp[2]].mean() > 0.35]
    if not gaps:
        return im.crop((left, int(h * 0.12), right, int(h * 0.85)))
    _, top, bot = max(gaps)
    return im.crop((left, top + 3, right, bot - 3))


def square_crop(im: Image.Image) -> Image.Image:
    w, h = im.size
    s = min(w, h)
    return im.crop(((w - s) // 2, 0, (w - s) // 2 + s, s))


# ---------------------------------------------------------------- team photos
POSTERS = {
    "team-crusaders": "2025-10-04-crusaders-champions__0.jpg",
    "team-elite5s": "2026-10-17-elite5s-champions__0.jpg",
    "team-futuresix": "2026-11-22-future-six-u13-champions__0.jpg",
    "team-gd": "2026-08-15-gd-premier-runnersup__0.jpg",
    "team-sunday": "2025-06-08-sunday-league-runnersup__0.jpg",
}

WINDOWS = {
    "team-sunday": (0.08, 0.70),
}

# team-wakad is cropped by hand below (poster bands confuse the detector)

for name, src in POSTERS.items():
    y0, y1 = WINDOWS.get(name, (0.02, 0.99))
    im = inner_photo(IG / src, y0=y0, y1=y1)
    save(im, name, 640, 50)

# hand crop for the Wakad poster
_w = Image.open(IG / "2025-04-14-wakad-premier-runnersup__0.jpg").convert("RGB")
_W, _H = _w.size
_w = _w.crop((int(_W * 0.10), int(_H * 0.075), int(_W * 0.925), int(_H * 0.60)))
save(_w, "team-wakad", 640, 50)

# player award portraits ------------------------------------------------------
AWARDS = {
    "award-striker": "2026-11-22-future-six-u13-champions__1.jpg",   # Abhinav Gowda
    "award-gk": "2026-11-22-future-six-u13-champions__2.jpg",        # Shaunak Pawar
    "award-pair": "2026-10-17-elite5s-champions__1.jpg",             # Aditya + Amit
    "award-defender": "2025-04-14-wakad-premier-runnersup__1.jpg",   # Sushad Kundale
    "award-sundaygk": "2025-06-08-sunday-league-runnersup__1.jpg",   # Amit Sharma
}
for name, src in AWARDS.items():
    im = inner_photo(IG / src, y0=0.10, y1=0.80)
    save(square_crop(im) if name.startswith("award-") else im, name, 380, 48)

# live action ---------------------------------------------------------------
for name, src in {
    "action-1": "2026-08-09-never-the-best__2.jpg",
    "action-2": "2026-08-09-never-the-best__3.jpg",
    "action-3": "2026-08-09-never-the-best__1.jpg",
    "action-4": "2026-08-09-never-the-best__4.jpg",
}.items():
    save(Image.open(IG / src), name, 900, 52)

# hero stills from the same shoot (wide + tall)
a1 = Image.open(IG / "2026-08-09-never-the-best__2.jpg").convert("RGB")
w, h = a1.size
save(a1.crop((0, int(h * 0.10), w, int(h * 0.92))), "hero-action", 1300, 52)
save(a1.crop((int(w * 0.22), 0, int(w * 0.80), h)), "hero-action-tall", 760, 54)

# real posters for the honours gallery -------------------------------------
GALLERY = {
    "poster-crusaders": "2025-10-04-crusaders-champions__0.jpg",
    "poster-elite5s": "2026-10-17-elite5s-champions__0.jpg",
    "poster-futuresix": "2026-11-22-future-six-u13-champions__0.jpg",
    "poster-ravet": "2026-08-02-ravet-champions",  # no embed available
    "poster-gd": "2026-08-15-gd-premier-runnersup__0.jpg",
    "poster-sunday": "2025-06-08-sunday-league-runnersup__0.jpg",
    "poster-wakad": "2025-04-14-wakad-premier-runnersup__0.jpg",
}
# Every card in the poster strip is laid out at 4:5. The award posters are
# already 4:5 (1080x1350), but two of them are square 1080x1080 — those used to
# be squashed to 4:5, which distorted the players. Trim the dead margins off the
# left and right instead, so the strip stays on one grid without stretching.
POSTER_RATIO = 4 / 5

for name, src in GALLERY.items():
    p = IG / src
    if not p.exists():
        continue
    im = Image.open(p).convert("RGB")
    w, h = im.size
    if abs(w / h - POSTER_RATIO) > 0.02:
        if w / h > POSTER_RATIO:                 # too wide -> centre-crop sideways
            tw = int(round(h * POSTER_RATIO))
            x = (w - tw) // 2
            im = im.crop((x, 0, x + tw, h))
        else:                                     # too tall -> centre-crop top/bottom
            th = int(round(w / POSTER_RATIO))
            y = (h - th) // 2
            im = im.crop((0, y, w, y + th))
    save(im, name, 330, 44)

# community still from the club film --------------------------------------
FF = subprocess.run([sys.executable, "-c", "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"],
                    capture_output=True, text=True).stdout.strip()
vid = IG / "2026-09-10-decathlon__vid0.mp4"
tmp = "/tmp/_comm.png"
subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", "-ss", "6.0", "-i", str(vid),
                "-frames:v", "1", tmp], check=True)
comm = Image.open(tmp).convert("RGB")
cw, ch = comm.size
save(comm.crop((0, int(ch * 0.30), cw, int(ch * 0.62))), "community", 800, 50)

# crest: transparent + square -------------------------------------------------
crest = Image.open(ROOT / "assets" / "crest_trim.png").convert("RGBA")
pad = Image.new("RGBA", (crest.width + 24, crest.height + 24), (0, 0, 0, 0))
pad.paste(crest, (12, 12))
_q = pad.quantize(colors=48, method=Image.FASTOCTREE, dither=Image.NONE)
_q.save(ROOT / "assets" / "img" / "crest.png", optimize=True)
print("crest.png", pad.size, (ROOT / "assets" / "img" / "crest.png").stat().st_size // 1024, "KB")

for name, size, kb in RESULTS:
    print("%-22s %5sx%-5s %4d KB" % (name, size[0], size[1], kb))
print("\ntotal: %d KB" % sum(r[2] for r in RESULTS))
