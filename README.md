# Kaizen United FC — Website

**Live file:** `kaizen-united-fc.html` (also `site/index.html`) — the whole site in one file.
Photos, videos, fonts, CSS and JS are embedded, so it opens by double-click and needs no internet.

---

## 1. What changed from the first draft

The first build was a design mock-up guessing your brand. This version is built from **your actual club**:

| | Before | Now |
|---|---|---|
| Palette | lime green (guess) | **maroon `#7b0100` + gold `#ffb901`** — sampled from your crest and match posters |
| Logo | generic shield I drew | **your real KUFC crest**, extracted from a poster and background-removed |
| Photography | AI-generated stock | **your Instagram photos** — 6 team photos, 5 player awards, 6 match posters, plus 2 clips from your reel |
| Honours | 4 titles (from the brief) | **the full 2025/26 record: 4 titles + 4 runners-up + 11 individual awards** |
| Content | invented copy | captions, names, dates and venues taken from your posts |

### What I pulled from `@__kaizenutd__`
- **Bio:** Player Development Academy · 5/6/7-a-side specialists · all age groups · Believe & Achieve · PCMC
- **Venue:** Alphaloop sports complex, Sector 32A, Nigdi, Pimpri-Chinchwad 412101
- **Titles:** Crusaders Premier League (04.10.25) · Elite 5s, 5-a-side (17.10.26) · Future Six U13 (22.11.26) · Ravet Sports Arena (02.08.26)
- **Runners-up:** Chaos Cup 2026 (25.10.26) · GD Premier League, open age 8-a-side (15.08.26) · Sunday League (08.06.25) · Wakad Premier League (14.04.25)
- **Player awards:** Abhinay Galve (Best Striker, Future Six) · Shaunak Pawar (Best GK, Future Six) · Aditya Khade (Best Player, Elite 5s + GD Premier) · Amit Sharma (Best GK, Elite 5s + Sunday League) · Sushad Kundale (Best Defender, Wakad) · Neev Mehta (Best Defender, Crusaders)
- **Community:** the Gurpurab post (23.11.26) supplies the values quote
- **Video:** the "waterbreak / plank challenge" reel is the hero film and the club film

I corrected one thing from the earlier brief: the striker's name is **Abhinay Galve**, not "Abhinav Gowda".

> Four of your twelve posts (Ravet, Chaos Cup, Gurpurab, and the "Composed. Confident." reel) wouldn't return media to an anonymous fetch — Instagram gates some posts behind login. Their results and captions still appear on the site; add their photos by dropping files into `assets/img/` and rebuilding.

---

## 2. Files

| File | What it is |
|---|---|
| **`kaizen-united-fc.html`** | The deliverable. One file, 2.8 MB, everything embedded. |
| `site/index.html` | Same file, named for hosting. |
| `assets/ig/` | Raw media pulled from your Instagram (originals, untouched). |
| `assets/img/` | Web-optimised crops the site uses. |
| `assets/video/kaizen-clip.mp4` | 9-second vertical hero loop (420 px, 418 KB). |
| `assets/video/club-film.mp4` | 12-second club film with audio (380 px, 428 KB). |
| `assets/img/crest.png` | Your crest with a transparent background. |
| `src/` | Editable source: `index.template.html`, `styles.css`, `app.js`. |
| `build.py` | Rebuilds the single file from `src/` + `assets/`. |
| `process_assets.py`, `crop_awards.py`, `scrape_ig.py` | The pipeline that made the crops (re-runnable). |

Rebuild after any edit:

```bash
python3 build.py
```

---

## 3. Three things to set before you publish

**a) WhatsApp number** — `src/app.js`, near the bottom:

```js
var WA_NUMBER = '919999999999';   // country code + number, digits only
var WA_TEXT = "Hi Kaizen United! I'd like to book a trial session.";
```

**b) Make the trial form send.** It validates and shows a success state but doesn't deliver anything yet. Easiest options:
- **WhatsApp** (best for a grassroots club): change the submit handler to open `https://wa.me/<number>?text=` with the player's name, age and programme.
- **Formspree**: `<form action="https://formspree.io/f/YOURID" method="POST">`, then delete the `e.preventDefault()` block.
- **Google Forms / Netlify Forms**: same idea, one line each.

**c) Session label.** The site says **2025/26** — your posts dated Oct 2025 sit alongside posts dated Aug–Nov 2026, which suggests a season running mid-year to mid-year. Change the wording in `src/index.template.html` if your season is labelled differently.

Optional swap: replace the generated hero footage with a native-vertical clip from a match day (keep it under ~600 KB) — film from the touchline at chest height, 6–10 seconds, and put it `assets/video/kaizen-clip.mp4`.

---

## 4. Hosting

Any static host works because the file is self-contained:

- **Netlify Drop** — drag the `site` folder onto app.netlify.com/drop. Live in ~20 seconds with HTTPS.
- **GitHub Pages** or **Vercel** — same folder.
- **Domain** — `kaizenunitedfc.com` or `kaizenacademy.in`, pointed at whichever host you choose.

One caveat: a 2.8 MB single file is great for sharing and fine for most hosts, but for a public site you'll eventually want the images served as separate files (better caching). Say the word and I'll switch the build to an `assets/` folder layout.

---

## 5. WhatsApp copy (from your brief, updated with real details)

**Auto-reply to a trial enquiry**

> Hi [Name] 👋 Thanks for messaging **Kaizen United FC**.
> We're on the pitch right now — we'll reply by 8 PM.
> To book a free trial, send in one message: **player name · age · programme (Junior / Youth Elite / Open age) · your area in PCMC**.
> Venue: Alphaloop sports complex, Sector 32A, Nigdi.
> **Believe & Achieve.**

**Confirmation after registration**

> Hi [Name] 👋 You're registered for the **[Programme]** trial with Kaizen United FC.
> Our coach will confirm the date and time on this number within 24 hours.
> Please bring: boots, shin pads, a water bottle, and a parent/guardian for anyone under 18.
> **Never the best — just better than yesterday.** 📍 Nigdi, PCMC

**Parent asking "is my child good enough?"**

> Honestly — that's our job to find out, not yours 🙂
> The trial is free and there's no obligation. Your child trains with the age group, our coach gives you honest feedback on where they are and what to work on, and then you decide.
> Most of our squad started exactly where your child is now. **Believe & Achieve.**

---

## 6. Technical notes

- Tested: zero console errors, no horizontal overflow at 360 / 390 / 768 / 1024 / 1440 px.
- Hero video is muted, loops, respects `prefers-reduced-motion` (hidden if set) and pauses off-screen to save battery.
- Club film only loads when the visitor presses play.
- Keyboard accessible: skip link, focus rings, `Esc` closes the mobile drawer, `aria-expanded` maintained.
- Honours, poster strip, player awards and the film are all your real media — swap any of them by replacing the file in `assets/img/` (same filename) and running `python3 build.py`.
- Alt text describes each photo; update it if you add your own so screen readers stay accurate.

---

Built for **Kaizen United FC**, Nigdi, Pimpri-Chinchwad. *Never the best — just better than yesterday.*

---

## 7. Publishing to GitHub Pages (ready-made repo)

The `repo/` folder is a **finished git repository** — two commits on `main`, nothing to build.

| File | Purpose |
|---|---|
| `repo/` | The repository itself (fast split-asset site + single-file copy + licence + social files). |
| `kaizen-united-fc-repo.zip` | The same repo as a plain zip, if you'd rather upload files through the browser. |
| `kaizen-united-fc.bundle` | A full git bundle (history included) — `git clone kaizen-united-fc.bundle kaizen-united-fc`. |

### Push it

```bash
cd repo
git remote add origin https://github.com/USERNAME/kaizen-united-fc.git
git push -u origin main
```

Then in GitHub: **Settings → Pages → Source: Deploy from a branch → Branch: main, folder / (root) → Save**.
Live at `https://USERNAME.github.io/kaizen-united-fc/` in about a minute.

### Or upload through the browser (no terminal)
1. github.com/new → name `kaizen-united-fc` → Public → Create.
2. Unzip `kaizen-united-fc-repo.zip`.
3. On the empty repo page click **uploading an existing file**, drag in everything from the unzipped folder (including the `assets` folder), commit.
4. Settings → Pages → main / root → Save.

### After the first deploy
- Replace `USERNAME` in `robots.txt` and `sitemap.xml` with your GitHub username.
- Set the WhatsApp number in `assets/js/app.js` (`WA_NUMBER`) and commit — Pages redeploys itself.
- Optional: Settings → Pages → Custom domain once you buy `kaizenunitedfc.com`.

### What's in the published repo
`index.html` (34 KB, media loaded separately) · `assets/` (images, 2 clips, fonts, CSS, JS) · `kaizen-united-fc.html` (single-file version for sharing) · `favicon.ico` · `apple-touch-icon.png` · `assets/img/og-cover.jpg` (the share card) · `robots.txt` · `sitemap.xml` · `.nojekyll` · `LICENSE` (code MIT, club media reserved) · `README.md` (deploy + editing guide).

Verified before packaging: CSS, JS, both fonts and every image load with **no console errors and no 404s**; only the latin font subsets are fetched on a normal visit.

---

## 8. Deploying on Render

`deploy/` holds everything needed to ship to Render as a free static site:

| File | Purpose |
|---|---|
| `deploy/site/index.html` | The rebuilt site (**with `918788676665` baked in** — your repo's copy still has the placeholder). |
| `deploy/site/og-cover.jpg`, `favicon.ico`, `apple-touch-icon.png` | Share card and icons. |
| `deploy/render.yaml` | Blueprint: static site, publish dir `./site`, cache + security headers. |
| `deploy/SETUP-RENDER.md` | Step-by-step deploy notes, custom domain, post-launch checklist. |

**Commit these into your repo** (`terra-bacth/kufc`):

```bash
cp -r deploy/site/* site/
cp deploy/render.yaml .
git add site render.yaml src/app.js
git commit -m "Deploy to Render: blueprint, rebuilt site with club WhatsApp number"
git push
```

Then: Render Dashboard → **New → Blueprint** → connect `terra-bacth/kufc` → **Apply**.
Live at `https://kufc.onrender.com`. Manual alternative: New → Static Site, empty build command,
publish directory `site`.

Keep `SITE_URL` (in `build.py` and `publish.py`) in sync if you rename the service — it drives the
canonical link and the WhatsApp/Instagram link previews.

---

## 9. NEW — The Kaizen United Club Manager app (`app/`)

**The whole academy in one installable app — free, offline-first, your data stays on your phone.**
Built from the full club-manager spec (admin / coach / parent), with your real club details, your real 2025/26 honours record and realistic demo data.

### What's inside (all working, all offline)
- **Command Dashboard** — today's sessions, collected today/month, outstanding dues, 7-day fixtures, alerts, quick actions
- **Players** — 25-player roster, full profiles (personal · football · medical/docs · fee history · performance log · skill radar), search & filters, add/remove
- **Coaches / Grounds / Batches** — licences, salaries & match fees, rent per session & month, capacity vs strength, rosters
- **Attendance** — one-tap P/L/A per batch, auto-WhatsApp notify buttons for absent/late kids, monthly % per player
- **Leaves** — parent applications, approve/reject queue
- **💰 Finance Hub** — ledger with modes, **monthly P&L (6 months)**, income-vs-expense chart, expense donut, **outstanding dues + WhatsApp reminders**, payroll with match fees, ground cost analysis, **CSV export for your CA**, printable P&L and **printable fee receipts**
- **Matches** — schedule, line-up builder (formation + XI), **match-day result entry that auto-updates goals/MOTM/ratings**, results archive, share result on WhatsApp
- **Tournaments & Honours** — your real honours board (Crusaders · Ravet · Elite 5s · Future Six + runners-up + individual awards), medal table, "Copy for website" button
- **Inventory** — stock with low-stock alerts, issue/return log, restock (books the expense automatically)
- **Materials** — tagged drill library with video/PDF links, assign to batches
- **Assessments** — beep test / 30m sprint trends, skill radar, printable **report cards for parents**
- **Communication Hub** — WhatsApp broadcast (per-recipient pre-filled links), fee/match/emergency templates, announcement log
- **Live sync + sign-in (Firestore + Firebase Auth)** — all data syncs across devices in under a second via one Firestore document (`club/live`); localStorage stays as the offline cache. Email/password auth with **request-to-join signup** (admin approves under 🔑 Access) or direct member creation, roles bound to the account, instant revoke — see DEPLOYMENT.md
- **Parent portal** — child's dashboard, attendance history, fees & receipts, fixtures, leave application, report card
- **Coach portal** — their batches, players, attendance, matches, materials, assessments only

### Try it right now
The app folder is copied into `site/app/`, so after your next deploy it's live at **`https://kufc.onrender.com/app/`**.
Open it on your phone → use it → **share the URL with your coaches.**

### Install it like an app (free — this gives you a real APK on Android)
**Android (Chrome):** open the app URL → tap **⋮ (menu)** → **Install app** / **Add to Home screen**. Android installs it as a true WebAPK — an actual `.apk` in your app drawer, signed via Play services, works offline, zero cost.
**iPhone (Safari):** Share button → **Add to Home Screen**.
**Desktop (Chrome/Edge):** install icon in the address bar.

Demo logins on the opening screen: **Club Admin** (everything) → **Coach** (Jerry / Avishkar / Amol) → **Parent** (pick Abhinay Galve or any kid). Data lives in your browser's storage — hit **↺ Reset demo** in the top bar to restore the original data any time.

### Want a standalone APK file to sideload? (optional, also free)
A raw APK can't be built in this environment (needs the Android SDK), but your machine can do it for free:
1. Install **Android Studio** (free) and open this folder as a Capacitor project — or simplest: use **PWABuilder** (https://www.pwabuilder.com), paste the app URL, download the Android package.
2. Or in Chrome remote debugging, right-click the installed WebAPK → "Extract APK".
No fee, no account, no server — your club owns it outright.

### Files
`app/` — source (index.html, styles.css, js/*.js, manifest.json, sw.js, icons/) · `site/app/` — the deployed copy (served at `/app/`). Rebuild the site with `python3 build.py` does NOT touch `site/app/`; re-copy with `rm -rf site/app && cp -r app site/app` after edits.
