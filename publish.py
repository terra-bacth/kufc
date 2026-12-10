#!/usr/bin/env python3
"""
Publish build: build the site into `dist/` for static hosting.

Produces a fast, cacheable split-asset site from `src/` + `assets/`:

  dist/
    index.html            <- HTML with relative asset paths (cacheable shell)
    assets/
      img/                <- images (copied verbatim)
      video/              <- videos (copied verbatim; preload="none" so not in HTML)
      css/
        styles.css        <- CSS, @font-face points to ../fonts/
      js/
        app.js            <- JS
      fonts/              <- woff2 font files (Archivo, Inter)
    favicon.ico
    apple-touch-icon.png
    assets/img/og-cover.jpg
    robots.txt
    sitemap.xml
    .nojekyll
    asset-manifest.json   <- token -> output path map
    kaizen-united-fc.html <- single-file version (for sharing / email / WhatsApp)

Run:  python3 publish.py
Out:  dist/  (point Render/static host at staticPublishPath: ./dist)
"""

import base64
import json
import pathlib
import re
import shutil
import urllib.request

ROOT = pathlib.Path(__file__).parent.resolve()
SRC = ROOT / "src"
IMG = ROOT / "assets" / "img"
VID = ROOT / "assets" / "video"
DIST = ROOT / "dist"

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/122.0 Safari/537.36")
FONT_CSS = ("https://fonts.googleapis.com/css2?family=Archivo:wght@400..900"
            "&family=Inter:wght@300..700&display=swap")
SITE_URL = "https://kufc.onrender.com/"  # public URL, used for canonical + link previews

# token -> source file in assets/img  (used in HTML <img src=...>)
IMAGES = {
    "CREST": "crest.png",
    "COACH_JERRY": "coach-jerry.jpg",
    "COACH_AVISHKAR": "coach-avishkar.jpg",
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

# token -> source file in assets/video  (used in HTML <source src=...>)
VIDEOS = {
    "VID_CLIP": "kaizen-clip.mp4",
    # VID_FULL (club-film.mp4) removed: unused in source.
    # VID_HIGHLIGHT_DECATHLON compressed with FFmpeg (12s, 480p, CRF 32) —
    # down from 6.6 MB to ~837 KB. preload="none" so it only downloads on play.
    "VID_HIGHLIGHT_DECATHLON": "decathlon-highlight.mp4",
}

IG_IMAGES = {
    "NTB_5": "2026-08-09-never-the-best__5.jpg",
    "WAKAD_CELEB": "2025-04-14-wakad-premier-runnersup__1.jpg",
    "WAKAD_SQUAD": "2025-04-14-wakad-premier-runnersup__0.jpg",
    "SUNDAY_SQUAD": "2025-06-08-sunday-league-runnersup__0.jpg",
}

FONT_NAMES = {"Archivo": "archivo-latin.woff2", "Inter": "inter-latin.woff2"}


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read()


def download_fonts() -> dict:
    """Download woff2 font files from Google Fonts; fall back to .fontcache/."""
    dest_map = {}
    font_dir = DIST / "assets" / "fonts"
    font_dir.mkdir(parents=True, exist_ok=True)
    cache = ROOT / ".fontcache"

    try:
        css = fetch(FONT_CSS).decode("utf-8")
        for subset, block in re.findall(
            r"/\*\s*([\w-]+)\s*\*/\s*@font-face\s*\{(.*?)\}", css, re.S
        ):
            if subset != "latin":
                continue
            fam = re.search(r"font-family:\s*'([^']+)'", block)
            url = re.search(r"url\((https:[^)]+\.woff2)\)", block)
            if not fam or not url:
                continue
            fam = fam.group(1)
            if fam not in ("Archivo", "Inter"):
                continue
            name = FONT_NAMES[fam]
            dest = font_dir / name
            if not dest.exists():
                try:
                    dest.write_bytes(fetch(url.group(1)))
                except Exception:
                    pass  # fall through to cache
            if dest.exists():
                dest_map[fam] = dest
    except Exception:
        pass  # offline — use cache below

    # Fall back to cached fonts (build.py populates .fontcache/ on first run)
    for fam in ("Archivo", "Inter"):
        if fam in dest_map:
            continue
        name = FONT_NAMES[fam]
        cached = cache / ("%s.woff2" % fam)
        dest = font_dir / name
        if cached.exists() and not dest.exists():
            shutil.copy2(cached, dest)
        if dest.exists():
            dest_map[fam] = dest

    if "Archivo" not in dest_map or "Inter" not in dest_map:
        raise SystemExit("font download failed: %s" % sorted(dest_map.keys()))
    return dest_map


def font_faces_css(dest_map: dict) -> str:
    """Emit @font-face rules pointing at the font files next to assets/css/."""
    faces = []
    for fam in ("Archivo", "Inter"):
        name = FONT_NAMES[fam]
        if fam == "Archivo":
            weight = "400 900"
        else:
            weight = "300 700"
        faces.append(
            "@font-face {\n"
            "  font-family: '%s';\n"
            "  font-style: normal;\n"
            "  font-weight: %s;\n"
            "  font-display: swap;\n"
            "  src: url('../fonts/%s') format('woff2');\n"
            "}\n" % (fam, weight, name)
        )
    return "\n".join(faces)


def copy_media() -> None:
    """Copy images and videos into dist/assets/."""
    (DIST / "assets" / "img").mkdir(parents=True, exist_ok=True)
    (DIST / "assets" / "video").mkdir(parents=True, exist_ok=True)

    for name in IMAGES.values():
        shutil.copy2(IMG / name, DIST / "assets" / "img" / name)
    for name in IG_IMAGES.values():
        src = ROOT / "assets" / "ig" / name
        if src.exists():
            shutil.copy2(src, DIST / "assets" / "img" / name)
        else:
            print("! missing IG image:", src)
    for name in VIDEOS.values():
        # video may live in assets/video/ or assets/ig/
        p = VID / name
        if not p.exists():
            p = ROOT / "assets" / "ig" / name
        if p.exists():
            shutil.copy2(p, DIST / "assets" / "video" / name)
        else:
            print("! missing video:", name)


def convert_images_to_webp() -> dict:
    """Convert copied JPG/PNG images to WebP for smaller, cacheable assets.

    Returns {token: webp_filename} for tokens whose WebP conversion succeeded.
    Original files are kept as-is (harmless if unreferenced).
    """
    import subprocess

    webp_map = {}
    img_dir = DIST / "assets" / "img"
    all_names = dict(IMAGES)
    all_names.update(IG_IMAGES)
    # also include og-cover if present
    oc = img_dir / "og-cover.jpg"
    if oc.exists():
        all_names["OG_COVER"] = "og-cover.jpg"

    for token, name in all_names.items():
        src = img_dir / name
        if not src.exists():
            continue
        if src.suffix.lower() not in (".jpg", ".jpeg", ".png"):
            continue
        webp_name = name.rsplit(".", 1)[0] + ".webp"
        dest = img_dir / webp_name
        if dest.exists():
            webp_map[token] = webp_name
            continue
        try:
            subprocess.run(
                ["convert", str(src), "-quality", "82", str(dest)],
                check=True,
                capture_output=True,
            )
            # Only keep the WebP if it's actually smaller than the source.
            # Some already-compressed JPGs can inflate as WebP.
            if dest.exists() and dest.stat().st_size < src.stat().st_size:
                webp_map[token] = webp_name
            else:
                dest.unlink(missing_ok=True)
        except Exception:
            print("! webp conversion failed:", name)
    return webp_map


def brand_files() -> None:
    """favicon, touch icon, social cover, robots, sitemap, nojekyll."""
    # Copy pre-existing brand assets (favicon.ico, apple-touch-icon.png,
    # og-cover.jpg are already designed and committed in assets/).
    for name in ("favicon.ico", "apple-touch-icon.png"):
        src = ROOT / "assets" / name
        if src.exists():
            shutil.copy2(src, DIST / name)
        else:
            print("! missing brand file:", src)

    cover_src = ROOT / "assets" / "og-cover.jpg"
    if cover_src.exists():
        shutil.copy2(cover_src, DIST / "assets" / "img" / "og-cover.jpg")
    else:
        print("! missing og-cover:", cover_src)

    (DIST / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n" % SITE_URL,
        encoding="utf-8",
    )
    (DIST / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        '  <url><loc>%s</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>\n'
        "</urlset>\n" % SITE_URL,
        encoding="utf-8",
    )
    (DIST / ".nojekyll").write_text("", encoding="utf-8")


def minify_html(html: str) -> str:
    html = re.sub(r"<!--[\s\S]*?-->", "", html)
    html = re.sub(r"[ \t]+", " ", html)
    html = re.sub(r">\s+<", "><", html)
    html = re.sub(r"\n\s*", "", html)
    return html.strip()


def minify_css(css: str) -> str:
    css = re.sub(r"/\*[\s\S]*?\*/", "", css)
    css = re.sub(r"\s+", " ", css)
    css = css.replace("; ", ";").replace(": ", ":").replace("{ ", "{").replace(" }", "}")
    return css.strip()


def minify_js(js: str) -> str:
    # strip line comments, but NOT // inside URLs (e.g. https://)
    out = []
    for line in js.split("\n"):
        out.append(re.sub(r"(?<!:)//[^\n]*", "", line))
    js = "\n".join(out)
    js = re.sub(r"/\*[\s\S]*?\*/", "", js)
    js = re.sub(r"\s+", " ", js)
    return js.strip()


def build_html(style_path: str, script_path: str, minify: bool, webp_map: dict | None = None) -> str:
    html = (SRC / "index.template.html").read_text(encoding="utf-8")
    webp_map = webp_map or {}

    def img_path(token: str, name: str) -> str:
        """Return assets/img/<name.webp> if a WebP conversion exists, else original."""
        if token in webp_map:
            return "assets/img/%s" % webp_map[token]
        return "assets/img/%s" % name

    for token, name in IMAGES.items():
        p = img_path(token, name)
        html = html.replace('src="__IMG_%s__"' % token, 'src="%s"' % p)
        html = html.replace('href="__IMG_%s__"' % token, 'href="%s"' % p)
        html = html.replace("__IMG_%s__" % token, p)
    for token, name in IG_IMAGES.items():
        p = img_path(token, name)
        html = html.replace("__IMG_%s__" % token, p)
    for token, name in VIDEOS.items():
        html = html.replace("__%s__" % token, "assets/video/%s" % name)

    html = html.replace(
        "<style>\n__STYLE__\n</style>",
        '<link rel="stylesheet" href="%s">' % style_path,
    )
    html = html.replace(
        "<script>\n__SCRIPT__\n</script>",
        '<script src="%s" defer></script>' % script_path,
    )
    html = html.replace("__SITE_URL__", SITE_URL)

    # strip_inlined: recover any data URIs that might have leaked from a prior build
    html = re.sub(r'src="data:image/[^"]+"', 'src="__PENDING__"', html)
    html = re.sub(r'href="data:image/[^"]+"', 'href="__PENDING__"', html)

    leftover = set(re.findall(r"__[A-Z_]+__", html))
    if leftover:
        raise SystemExit("unreplaced tokens in HTML: %s" % leftover)

    if minify:
        html = minify_html(html)
    return html


def build_css(dest_map: dict, minify: bool) -> str:
    style = (SRC / "styles.css").read_text(encoding="utf-8")
    # remove the two placeholder @font-face blocks (they held base64 tokens)
    style = re.sub(
        r"@font-face\s*\{[^}]*__FONT_[A-Z]+__[^}]*\}\s*", "", style
    )
    style = font_faces_css(dest_map) + "\n\n" + style
    style = style.replace("url(__IMG_SUNDAY_SQUAD__)", "url('../img/sunday-squad.jpg')")
    leftover = set(re.findall(r"__[A-Z_]+__", style))
    if leftover:
        raise SystemExit("unreplaced tokens in CSS: %s" % leftover)
    if minify:
        style = minify_css(style)
    return style


def build_js(minify: bool) -> str:
    script = (SRC / "app.js").read_text(encoding="utf-8")
    # EPL playlist: no external EPL files in this build, so leave the placeholder empty.
    # The default-src fallback in app.js handles the single decathlon video.
    script = script.replace("/*__EPL_PLAYLIST__*/", "")
    leftover = set(re.findall(r"__[A-Z_]+__", script))
    if leftover:
        raise SystemExit("unreplaced tokens in JS: %s" % leftover)
    if minify:
        script = minify_js(script)
    return script


def write_manifest(dest_map: dict) -> None:
    manifest = {
        "site_url": SITE_URL,
        "fonts": {fam: str(p.relative_to(DIST)) for fam, p in dest_map.items()},
        "images": {tok: "assets/img/%s" % name for tok, name in IMAGES.items()},
        "ig_images": {tok: "assets/img/%s" % name for tok, name in IG_IMAGES.items()},
        "videos": {tok: "assets/video/%s" % name for tok, name in VIDEOS.items()},
        "css": "assets/css/styles.css",
        "js": "assets/js/app.js",
    }
    (DIST / "asset-manifest.json").write_text(
        json.dumps(manifest, indent=2), encoding="utf-8"
    )


def main() -> None:
    if DIST.exists():
        shutil.rmtree(DIST)
    DIST.mkdir(parents=True)

    # fonts
    dest_map = download_fonts()

    # media
    copy_media()
    webp_map = convert_images_to_webp()

    # css
    css = build_css(dest_map, minify=True)
    (DIST / "assets" / "css").mkdir(parents=True, exist_ok=True)
    (DIST / "assets" / "css" / "styles.css").write_text(css, encoding="utf-8")

    # js
    js = build_js(minify=True)
    (DIST / "assets" / "js").mkdir(parents=True, exist_ok=True)
    (DIST / "assets" / "js" / "app.js").write_text(js, encoding="utf-8")

    # html
    html = build_html(
        "assets/css/styles.css", "assets/js/app.js", minify=True, webp_map=webp_map
    )
    (DIST / "index.html").write_text(html, encoding="utf-8")

    # brand files
    brand_files()

    # README copy
    shutil.copy2(ROOT / "README.md", DIST / "README.md")

    # manifest
    write_manifest(dest_map)

    # Android TWA: Digital Asset Links — lets the installed app hide the Chrome address bar
    assetlinks = ROOT / ".well-known" / "assetlinks.json"
    if assetlinks.exists():
        dst = DIST / ".well-known"
        dst.mkdir(parents=True, exist_ok=True)
        shutil.copy2(assetlinks, dst / "assetlinks.json")
        print(".well-known/assetlinks.json copied -> dist/.well-known/")

    # Kaizen United Club Manager app — copied verbatim so it deploys at /app/
    app_src = ROOT / "app"
    if app_src.exists():
        dst = DIST / "app"
        if dst.exists():
            shutil.rmtree(dst)
        shutil.copytree(app_src, dst, ignore=shutil.ignore_patterns('.DS_Store'))
        print("app/ copied -> dist/app/  (Club Manager live at /app/)")

    # NOTE: /app/ (Club Manager) is served with no-cache headers via render.yaml; service worker handles offline.
    # single-file version (for sharing) — delegate to build.py
    single_src = ROOT / "kaizen-united-fc.html"
    if not single_src.exists():
        import subprocess
        subprocess.run(["python3", str(ROOT / "build.py")], check=True)
    single = single_src.read_text(encoding="utf-8")
    (DIST / "kaizen-united-fc.html").write_text(single, encoding="utf-8")

    size = sum(f.stat().st_size for f in DIST.rglob("*") if f.is_file())
    print("dist/ built: %.1f MB" % (size / 1048576))
    for f in sorted(DIST.rglob("*")):
        if f.is_file():
            print("  %-45s %6.1f KB" % (f.relative_to(DIST), f.stat().st_size / 1024))


if __name__ == "__main__":
    main()
