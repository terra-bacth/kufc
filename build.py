#!/usr/bin/env python3
"""
Build a single, self-contained index.html for Kaizen United FC.

Everything ships inside one file: fonts (latin subsets of Archivo + Inter,
base64 woff2), every photo as a data URI, both videos as base64 data URIs,
plus the CSS and JS. Open it by double-clicking — no server, no CDN, no
network access required.

Run:  python3 build.py
Out:  site/index.html  +  kaizen-united-fc.html
"""
import base64
import pathlib
import re
import urllib.request

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
IMG = ROOT / "assets" / "img"
VID = ROOT / "assets" / "video"
OUT = ROOT / "site"
SITE_URL = "https://kufc.onrender.com/"   # ← public URL, used for canonical + link previews

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/122.0 Safari/537.36")
FONT_CSS = ("https://fonts.googleapis.com/css2?family=Archivo:wght@400..900"
            "&family=Inter:wght@300..700&display=swap")

IMAGES = {
    "CREST": "crest.png",
    "HERO": "hero-action.jpg",
    "HERO_TALL": "hero-action-tall.jpg",
    "ACTION_1": "action-1.jpg",
    "ACTION_2": "action-2.jpg",
    "ACTION_3": "action-3.jpg",
    "ACTION_4": "action-4.jpg",
    "TEAM_CRUSADERS": "team-crusaders.jpg",
    "TEAM_ELITE5S": "team-elite5s.jpg",
    "TEAM_FUTURESIX": "team-futuresix.jpg",
    "TEAM_GD": "team-gd.jpg",
    "TEAM_WAKAD": "team-wakad.jpg",
    "AWARD_STRIKER": "award-striker.jpg",
    "AWARD_GK": "award-gk.jpg",
    "AWARD_PAIR": "award-pair.jpg",
    "AWARD_DEFENDER": "award-defender.jpg",
    "AWARD_SUNDAYGK": "award-sundaygk.jpg",
    "POSTER_CRUSADERS": "poster-crusaders.jpg",
    "POSTER_ELITE5S": "poster-elite5s.jpg",
    "POSTER_FUTURESIX": "poster-futuresix.jpg",
    "POSTER_GD": "poster-gd.jpg",
    "POSTER_SUNDAY": "poster-sunday.jpg",
    "POSTER_WAKAD": "poster-wakad.jpg",
    "COMMUNITY": "community.jpg",
}

# Extra images from assets/ig (small, used for variety).
IG_IMAGES = {
    "NTB_0": "2026-08-09-never-the-best__0.jpg",
    "NTB_1": "2026-08-09-never-the-best__1.jpg",
    "NTB_2": "2026-08-09-never-the-best__2.jpg",
    "NTB_4": "2026-08-09-never-the-best__4.jpg",
    "NTB_5": "2026-08-09-never-the-best__5.jpg",
}
VIDEOS = {
    "VID_CLIP": ("kaizen-clip.mp4", "video/mp4"),
    "VID_FULL": ("club-film.mp4", "video/mp4"),
}


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read()


def latin_font_urls() -> dict:
    css = fetch(FONT_CSS).decode("utf-8")
    out = {}
    for subset, block in re.findall(r"/\*\s*([\w-]+)\s*\*/\s*@font-face\s*\{(.*?)\}", css, re.S):
        if subset != "latin":
            continue
        fam = re.search(r"font-family:\s*'([^']+)'", block)
        url = re.search(r"url\((https:[^)]+\.woff2)\)", block)
        if fam and url:
            out.setdefault(fam.group(1), url.group(1))
    if "Archivo" not in out or "Inter" not in out:
        raise SystemExit("font discovery failed: %s" % out)
    return out


def data_uri(path: pathlib.Path, mime: str) -> str:
    return "data:%s;base64,%s" % (mime, base64.b64encode(path.read_bytes()).decode("ascii"))


def main() -> None:
    OUT.mkdir(exist_ok=True)
    cache = ROOT / ".fontcache"
    cache.mkdir(exist_ok=True)

    fonts = {}
    cached = {p.stem: p for p in cache.glob("*.woff2")}
    if "Archivo" in cached and "Inter" in cached:
        # Offline-friendly: use cached font files when present.
        for fam, cf in cached.items():
            if fam in ("Archivo", "Inter"):
                fonts[fam] = data_uri(cf, "font/woff2")
    else:
        for fam, url in latin_font_urls().items():
            cf = cache / ("%s.woff2" % fam)
            if not cf.exists():
                cf.write_bytes(fetch(url))
            fonts[fam] = data_uri(cf, "font/woff2")
    if "Archivo" not in fonts or "Inter" not in fonts:
        raise SystemExit("missing fonts: %s" % sorted(fonts.keys()))

    style = (SRC / "styles.css").read_text(encoding="utf-8")
    html = (SRC / "index.template.html").read_text(encoding="utf-8")
    script = (SRC / "app.js").read_text(encoding="utf-8")

    style = style.replace("__FONT_ARCHIVO__", fonts["Archivo"]).replace("__FONT_INTER__", fonts["Inter"])

    total = 0
    for token, name in IMAGES.items():
        p = IMG / name
        uri = data_uri(p, "image/png" if p.suffix == ".png" else "image/jpeg")
        total += p.stat().st_size
        if token == "HERO":
            style = style.replace("__IMG_HERO__", uri)     # hero fallback lives in CSS
        html = html.replace("__IMG_%s__" % token, uri)

    ig_dir = ROOT / "assets" / "ig"
    for token, name in IG_IMAGES.items():
        p = ig_dir / name
        if not p.exists():
            print("! missing IG image:", p)
            continue
        uri = data_uri(p, "image/jpeg")
        total += p.stat().st_size
        html = html.replace("__IMG_%s__" % token, uri)

    for token, (name, mime) in VIDEOS.items():
        p = VID / name
        total += p.stat().st_size
        html = html.replace("__%s__" % token, data_uri(p, mime))

    html = html.replace("__STYLE__", style).replace("__SCRIPT__", script)
    html = html.replace("__SITE_URL__", SITE_URL)

    # small files that must sit next to index.html (social card, icons)
    for name in ("og-cover.jpg", "favicon.ico", "apple-touch-icon.png"):
        src = ROOT / "assets" / name
        if src.exists():
            import shutil
            shutil.copy2(src, OUT / name)

    leftover = set(re.findall(r"__[A-Z_]+__", html))
    if leftover:
        raise SystemExit("unreplaced tokens: %s" % leftover)

    out = OUT / "index.html"
    out.write_text(html, encoding="utf-8")
    (ROOT / "kaizen-united-fc.html").write_text(html, encoding="utf-8")

    print("assets embedded: %.1f MB  ->  file %.1f MB" % (total / 1048576, out.stat().st_size / 1048576))
    print("✓ %s (single file, zero external requests)" % out.relative_to(ROOT))


if __name__ == "__main__":
    main()
