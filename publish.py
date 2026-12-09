#!/usr/bin/env python3
"""
Publishbuild: build the site into the `repo/` folder for GitHub + GitHub Pages.

Produces TWO versions from the same sources:

  repo/
    index.html            <- fast version: separate CSS/JS/images, cacheable
    assets/...            <- images, videos, fonts
    kaizen-united-fc.html <- the single-file version (share by email / WhatsApp)

Run:  python3 publish.py
"""
import base64
import pathlib
import re
import shutil
import urllib.request

ROOT = pathlib.Path(__file__).parent
SRC = ROOT / "src"
IMG = ROOT / "assets" / "img"
VID = ROOT / "assets" / "video"
REPO = ROOT / "dist"

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/122.0 Safari/537.36")
FONT_CSS = ("https://fonts.googleapis.com/css2?family=Archivo:wght@400..900"
            "&family=Inter:wght@300..700&display=swap")

# token -> source file in assets/img
IMAGES = {
    "CREST": "crest.png",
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
VIDEOS = {"VID_CLIP": "kaizen-clip.mp4", "VID_FULL": "club-film.mp4"}


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=40) as r:
        return r.read()


def font_faces() -> str:
    """Download the woff2 files and emit @font-face rules with unicode-range."""
    css = fetch(FONT_CSS).decode("utf-8")
    faces = []
    seen = set()
    for subset, block in re.findall(r"/\*\s*([\w-]+)\s*\*/\s*@font-face\s*\{(.*?)\}", css, re.S):
        if subset not in ("latin", "latin-ext"):
            continue
        fam = re.search(r"font-family:\s*'([^']+)'", block).group(1)
        url = re.search(r"url\((https:[^)]+\.woff2)\)", block).group(1)
        rng = re.search(r"unicode-range:\s*([^;]+);", block).group(1).strip()
        key = (fam, subset)
        if key in seen:
            continue
        seen.add(key)
        name = "%s-%s.woff2" % (fam.lower(), subset)
        dest = REPO / "assets" / "fonts" / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        if not dest.exists():
            dest.write_bytes(fetch(url))
        faces.append(
            "@font-face {\n"
            "  font-family: '%s';\n"
            "  font-style: normal;\n"
            "  font-weight: %s;\n"
            "  font-display: swap;\n"
            "  src: url('../fonts/%s') format('woff2');\n"
            "  unicode-range: %s;\n"
            "}" % (fam, "400 900" if fam == "Archivo" else "300 700", name, rng)
        )
    return "\n".join(faces)


def strip_inlined(html: str) -> str:
    """Recover a clean template from the last single-file build."""
    # remove data URIs that replaced image / video tokens
    html = re.sub(r'src="data:image/[^"]+"', 'src="__PENDING__"', html)
    html = re.sub(r'href="data:image/[^"]+"', 'href="__PENDING__"', html)
    return html


SITE_URL = "https://kufc.onrender.com/"   # ← change if you name the Render service differently


def brand_files() -> None:
    """favicon, touch icon and social share cover."""
    from PIL import Image

    crest = Image.open(IMG / "crest.png").convert("RGBA")
    # favicon: real multi-size .ico
    crest.resize((64, 64), Image.LANCZOS).save(REPO / "favicon.ico",
                                              sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
    # apple touch icon: crest on maroon, 180x180
    tile = Image.new("RGB", (180, 180), (123, 1, 0))
    c = crest.copy()
    c.thumbnail((150, 150), Image.LANCZOS)
    tile.paste(c, ((180 - c.width) // 2, (180 - c.height) // 2), c)
    tile.save(REPO / "apple-touch-icon.png", optimize=True)

    # social cover 1200x630 — designed asset, copied verbatim
    cover_src = ROOT / "assets" / "og-cover.jpg"
    if cover_src.exists():
        shutil.copy2(cover_src, REPO / "assets" / "img" / "og-cover.jpg")
    else:
        base = Image.open(IMG / "team-futuresix.jpg").convert("RGB")
        base.resize((1200, 630), Image.LANCZOS).save(
            REPO / "assets" / "img" / "og-cover.jpg", "JPEG", quality=82, optimize=True)

    # robots + sitemap
    (REPO / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nSitemap: %ssitemap.xml\n" % SITE_URL, encoding="utf-8")
    (REPO / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        '  <url><loc>%s</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>\n'
        '</urlset>\n' % SITE_URL, encoding="utf-8")

    # licence split: code MIT, club content reserved
    (REPO / "LICENSE").write_text(
        "MIT License — applies to the code (HTML, CSS, JavaScript, build scripts).\n\n"
        "Copyright (c) 2026 Kaizen United Football Club\n\n"
        "Permission is hereby granted, free of charge, to any person obtaining a copy of this\n"
        "software and associated documentation files (the \"Software\"), to deal in the Software\n"
        "without restriction, including without limitation the rights to use, copy, modify,\n"
        "merge, publish, distribute, sublicense, and/or sell copies of the Software, and to\n"
        "permit persons to whom the Software is furnished to do so, subject to the following\n"
        "conditions:\n\n"
        "The above copyright notice and this permission notice shall be included in all copies\n"
        "or substantial portions of the Software.\n\n"
        "THE SOFTWARE IS PROVIDED \"AS IS\", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED,\n"
        "INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A\n"
        "PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT\n"
        "HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF\n"
        "CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE\n"
        "OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.\n\n"
        "---\n\n"
        "EXCEPTION: the photographs, videos, club crest and Kaizen United FC name and marks\n"
        "in assets/ are the property of Kaizen United Football Club and are NOT covered by the\n"
        "MIT licence above. They may not be reused for other projects without permission.\n"
        "Bundled fonts (Archivo, Inter) are licensed under the SIL Open Font License 1.1 —\n"
        "see assets/fonts/OFL-*.txt.\n", encoding="utf-8")


def main() -> None:
    REPO.mkdir(exist_ok=True)
    (REPO / "assets" / "img").mkdir(parents=True, exist_ok=True)
    (REPO / "assets" / "video").mkdir(parents=True, exist_ok=True)
    (REPO / "assets" / "css").mkdir(parents=True, exist_ok=True)
    (REPO / "assets" / "js").mkdir(parents=True, exist_ok=True)

    # ---- media ----
    for name in IMAGES.values():
        shutil.copy2(IMG / name, REPO / "assets" / "img" / name)
    for name in VIDEOS.values():
        shutil.copy2(VID / name, REPO / "assets" / "video" / name)
    # keep a webp-ish poster for the hero (same jpg, no work needed)

    # ---- css with font faces ----
    style = (SRC / "styles.css").read_text(encoding="utf-8")
    # remove the two placeholder @font-face blocks (they hold base64 tokens)
    style = re.sub(r"@font-face\s*\{[^}]*__FONT_[A-Z]+__[^}]*\}\s*", "", style)
    faces = font_faces()
    style = faces + "\n\n" + style

    # css references the hero image too (relative to assets/css/)
    style = style.replace("url(__IMG_HERO__)", "url('../img/hero-action.jpg')")
    if re.search(r"__[A-Z_]+__", style):
        raise SystemExit("unreplaced token in styles.css: %s"
                         % set(re.findall(r"__[A-Z_]+__", style)))

    # ---- html: swap tokens for real paths, then un-inline media ----
    html = (SRC / "index.template.html").read_text(encoding="utf-8")
    for token, name in IMAGES.items():
        html = html.replace('src="__IMG_%s__"' % token, 'src="assets/img/%s"' % name)
        html = html.replace('href="__IMG_%s__"' % token, 'href="assets/img/%s"' % name)
        html = html.replace("__IMG_%s__" % token, "assets/img/%s" % name)
    for token, name in VIDEOS.items():
        html = html.replace("__%s__" % token, "assets/video/%s" % name)
    html = strip_inlined(html)
    html = html.replace("__SITE_URL__", SITE_URL)
    html = re.sub(r"<style>\s*__STYLE__\s*</style>",
                  '<link rel="stylesheet" href="assets/css/styles.css">', html)
    html = html.replace("<script>\n__SCRIPT__\n</script>", '<script src="assets/js/app.js" defer></script>')

    (REPO / "assets" / "css" / "styles.css").write_text(style, encoding="utf-8")
    (REPO / "assets" / "js" / "app.js").write_text(
        (SRC / "app.js").read_text(encoding="utf-8"), encoding="utf-8")
    (REPO / "index.html").write_text(html, encoding="utf-8")

    # ---- single-file version (unchanged pipeline) ----
    if not (ROOT / "kaizen-united-fc.html").exists():
        import subprocess
        subprocess.run(["python3", str(ROOT / "build.py")], check=True)
    single = (ROOT / "kaizen-united-fc.html").read_text(encoding="utf-8")
    (REPO / "kaizen-united-fc.html").write_text(single, encoding="utf-8")

    # ---- fonts licence ----
    lic = REPO / "assets" / "fonts"
    for fam, url in (
        ("OFL-Archivo.txt", "https://raw.githubusercontent.com/google/fonts/main/ofl/archivo/OFL.txt"),
        ("OFL-Inter.txt", "https://raw.githubusercontent.com/google/fonts/main/ofl/inter/OFL.txt"),
    ):
        dest = lic / fam
        if not dest.exists():
            try:
                dest.write_bytes(fetch(url))
            except Exception:
                dest.write_text("Archivo / Inter are licensed under the SIL Open Font License 1.1 "
                                "(https://openfontlicense.org).", encoding="utf-8")

    # ---- brand files (favicon, icons, cover, robots, sitemap, licence) ----
    brand_files()

    # ---- extras ----
    (REPO / ".nojekyll").write_text("", encoding="utf-8")   # disable Jekyll on Pages
    shutil.copy2(ROOT / "README.md", REPO / "README.md")

    size = sum(f.stat().st_size for f in REPO.rglob("*") if f.is_file())
    print("repo/ built: %.1f MB" % (size / 1048576))
    for f in sorted(REPO.rglob("*")):
        if f.is_file():
            print("  %-40s %6.1f KB" % (f.relative_to(REPO), f.stat().st_size / 1024))


if __name__ == "__main__":
    main()
