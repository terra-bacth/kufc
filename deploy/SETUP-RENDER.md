# Deploying Kaizen United FC on Render

Free static site, global CDN, automatic HTTPS, redeploys on every push. Two minutes.

---

## ⚠️ Fix this first

The version on GitHub has `WA_NUMBER = '918788676665'` in `src/app.js`, but the **built** file that
actually gets deployed, `site/index.html`, still contains the old placeholder `919999999999`.
Deploy it as-is and every WhatsApp link goes nowhere.

The `site/index.html` in this folder was rebuilt from your updated `src/`, so the correct
number is already baked in. Either copy it over your repo's copy, or rebuild yourself:

```bash
python3 build.py     # rewrites site/index.html from src/ — stdlib only, no installs needed
```

---

## Deploy with the Blueprint (recommended)

`render.yaml` here configures everything, so there are no settings to click.

1. Copy `render.yaml` to your repo root (next to `README.md`), and the rebuilt
   `site/index.html` over your existing one. Commit and push.
2. Render Dashboard → **New** → **Blueprint**.
3. Connect `terra-bacth/kufc`, branch `main` → **Apply**.
4. Render creates the service `kufc` and deploys immediately — there is no build step.
5. Live at **https://kufc.onrender.com**

Every push to `main` redeploys automatically.

## Or deploy manually

1. Dashboard → **New** → **Static Site**.
2. Repo `terra-bacth/kufc`, branch `main`.
3. **Build Command:** leave empty.
4. **Publish Directory:** `site`
5. **Create Static Site.**

---

## Exactly what to commit

```bash
git add render.yaml site/index.html site/og-cover.jpg site/favicon.ico site/apple-touch-icon.png
git commit -m "Deploy to Render: blueprint, rebuilt site with club WhatsApp number"
git push
```

Changed files:

| File | Why |
|---|---|
| `site/index.html` | The deployed site, rebuilt with your WhatsApp number |
| `site/og-cover.jpg` | 1200×630 card shown when the link is shared on WhatsApp/Instagram |
| `site/favicon.ico`, `site/apple-touch-icon.png` | Browser tab + phone home-screen icons |
| `render.yaml` | The hosting configuration |

You don't need to commit `dist/`, the `.py` tooling, or `assets/img/` for the site to work —
Render only publishes `site/`. Keeping them is fine; they're how you rebuild.

---

## After it's live

| Task | Where |
|---|---|
| **Make the trial form send.** Right now it validates and shows a success message but posts nowhere. Simplest fix: on submit, open WhatsApp with the player's name, age and programme prefilled. | `src/app.js` submit handler → rebuild → push |
| **Custom domain** (`kaizenunitedfc.com`) | Render → your service → **Settings → Custom Domains** → add it, then create the CNAME Render shows you at your registrar. HTTPS is issued automatically. |
| **Point the old URL at the new domain** | Same page — set `.onrender.com` to redirect once the domain is verified. |
| **If you rename the service** (it's `kufc` by default) | Update `SITE_URL` in `build.py` and `publish.py`, rebuild, push — otherwise the canonical link and link previews point at the old host. |
| **Check the share card** | Paste the live URL into WhatsApp, or use the [Facebook sharing debugger](https://developers.facebook.com/tools/debug/) to force a refresh of the cache. |
| **Swap photos** | Replace files in `assets/img/` (same filenames) → `python3 build.py` → commit `site/index.html`. |

---

## Notes

- Render's **free static sites**: global CDN, automatic TLS, HTTP→HTTPS redirect, no credit card.
- **No build command** means nothing can fail to install — deploys are near-instant.
- 2.7 MB in one request is deliberate: one file, works offline, trivial to edit. If page weight ever matters more than simplicity, run `python3 publish.py` (produces `dist/` with split, cacheable assets) and set `staticPublishPath: ./dist` in `render.yaml`.
- `render.yaml` sets basic security headers and stops HTML being cached, so edits show up on the next refresh.
- PR previews are available in Render settings if you want a URL per pull request.
