#!/usr/bin/env python3
"""
Build a single, self-contained index.html for Kaizen United FC.

Everything ships inside one file: fonts (latin subsets of Archivo + Inter,
base64 woff2), every photo as a data URI, the hero video (kaizen-clip.mp4)
as a base64 data URI, plus the CSS and JS. The club-film / decathlon
highlight video is referenced externally (assets/ig/...) so it only
downloads when the visitor presses play — the single-file stays ~1 MB
instead of ~15 MB. Open it by double-clicking from the repo root — no
server, no CDN, no network access required (the external video still needs
the assets/ folder alongside).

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
    "COACH_JERRY": "coach-jerry.jpg",
    "COACH_AVISHKAR": "coach-avishkar.jpg",
    "KIT_JERSEY": "kit-jersey.jpg",
    "PLAYER_SPOTLIGHT": "player-spotlight.jpg",
    "HERO": "hero-action.jpg",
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

# Extra images from assets/ig (used for variety).
IG_IMAGES = {
    "NTB_5": "2026-08-09-never-the-best__5.jpg",
    "WAKAD_CELEB": "2025-04-14-wakad-premier-runnersup__1.jpg",
    "WAKAD_SQUAD": "2025-04-14-wakad-premier-runnersup__0.jpg",
    "SUNDAY_SQUAD": "2025-06-08-sunday-league-runnersup__0.jpg",
}
VIDEOS = {
    # VID_FULL (club-film.mp4) removed: unused in source.
    "VID_CLIP": ("kaizen-clip.mp4", "video/mp4"),
    # VID_HIGHLIGHT_DECATHLON is referenced externally (not base64) so the
    # single-file stays light (~1 MB instead of ~15 MB). Compressed with
    # FFmpeg (12s, 480p, CRF 32) — down from 6.6 MB to ~837 KB. It only
    # downloads when the visitor presses play (preload="none").
    "VID_HIGHLIGHT_DECATHLON": ("decathlon-highlight.mp4", "video/mp4"),
    # VID_REEL: placeholder for Instagram reel-style vertical video.
    # Drop a 15s vertical mp4 at assets/video/reel-highlight.mp4 and rebuild.
    "VID_REEL": ("reel-highlight.mp4", "video/mp4"),
}

def discover_epl_videos():
    """Auto-discover EPL highlight clips dropped into assets/video/ or assets/ig/.
    Naming convention: epl-1.mp4, epl-2.mp4, epl-highlight.mp4, etc. (case-insensitive).
    """
    found = []
    for folder in [ROOT / "assets" / "video", ROOT / "assets" / "ig"]:
        if not folder.exists():
            continue
        for p in sorted(folder.glob("*")):
            if p.suffix.lower() not in (".mp4", ".webm", ".mov"):
                continue
            name = p.name.lower()
            if "epl" in name:
                found.append(p)
    # de-dupe by resolved path
    seen = set()
    uniq = []
    for p in found:
        rp = str(p.resolve())
        if rp in seen:
            continue
        seen.add(rp)
        uniq.append(p)
    return uniq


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
        style = style.replace("__IMG_%s__" % token, uri)
        html = html.replace("__IMG_%s__" % token, uri)

    ig_dir = ROOT / "assets" / "ig"
    for token, name in IG_IMAGES.items():
        p = ig_dir / name
        if not p.exists():
            print("! missing IG image:", p)
            continue
        uri = data_uri(p, "image/jpeg")
        total += p.stat().st_size
        style = style.replace("__IMG_%s__" % token, uri)
        html = html.replace("__IMG_%s__" % token, uri)

    for token, (name, mime) in VIDEOS.items():
        p = VID / name
        if not p.exists():
            p = ROOT / "assets" / "ig" / name
        if not p.exists():
            print("! missing video:", name, "- token left as placeholder, add assets/video/%s" % name)
            continue
        if token == "VID_HIGHLIGHT_DECATHLON":
            # External reference: keeps the single-file light. The video only
            # downloads when the visitor presses play (preload="none").
            ext = p.relative_to(ROOT).as_posix()
            html = html.replace("__%s__" % token, ext)
            script = script.replace("__%s__" % token, ext)
            print("video (external): %s  %.1f KB" % (ext, p.stat().st_size / 1024))
        else:
            total += p.stat().st_size
            uri = data_uri(p, mime)
            html = html.replace("__%s__" % token, uri)
            script = script.replace("__%s__" % token, uri)

    # Replace any remaining video tokens with placeholder so build doesn't fail
    for token in VIDEOS:
        html = html.replace("__%s__" % token, "#")
        script = script.replace("__%s__" % token, "#")

    # EPL highlight videos (dropped into assets/video/ or assets/ig/).
    epl_videos = discover_epl_videos()
    epl_manifest = []
    for i, p in enumerate(epl_videos, start=1):
        mime = "video/mp4"
        if p.suffix.lower() == ".webm":
            mime = "video/webm"
        elif p.suffix.lower() == ".mov":
            mime = "video/quicktime"
        total += p.stat().st_size
        token = "VID_EPL_%d" % i
        uri = data_uri(p, mime)
        html = html.replace("__%s__" % token, uri)
        script = script.replace("__%s__" % token, uri)
        epl_manifest.append({"token": token, "name": p.name, "uri": uri})
    if epl_videos:
        entries = []
        for i, item in enumerate(epl_manifest, start=1):
            label = "EPL highlight %d" % i if len(epl_manifest) > 1 else "EPL highlight"
            # Use the actual data URI directly so this works even though the
            # token-replacement pass above already ran.
            entries.append("{ src: %r, title: %r }," % (item["uri"], label))
        js_entries = "\n    ".join(entries)
        script = script.replace("/*__EPL_PLAYLIST__*/", js_entries)
        print("EPL highlight videos embedded:", [p.name for p in epl_videos])
    else:
        # No EPL files found: keep the default single-video fallback in JS.
        script = script.replace("/*__EPL_PLAYLIST__*/", "")
        print("EPL highlight videos: none found (drop epl-*.mp4 into assets/video/ to embed)")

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
