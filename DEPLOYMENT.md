# Deploy & Install — Kaizen United (website + Club Manager app)

Everything is free. Total time: ~10 minutes. No server code, no database, no fees.

**What you end up with**

| URL | What it is |
|---|---|
| `https://kufc.onrender.com/` | The club website |
| `https://kufc.onrender.com/app/` | The Club Manager — installable PWA → real APK on your phone |

The app is **offline-first** and stores all its data **on your device** (browser storage). Nothing leaves your phone except the WhatsApp messages you choose to send.

---

## STEP 1 — Merge this branch into `main`

Everything new lives on `arena/a6211f7e-kufc`. Get it into `main` first:

**Option A — GitHub website (2 minutes, no terminal)**
1. Open https://github.com/terra-bacth/kufc/compare/main...arena/a6211f7e-kufc
2. **Create pull request** → **Merge pull request** → **Confirm**.

**Option B — terminal**
```bash
git checkout main && git pull origin main
git merge arena/a6211f7e-kufc
git push origin main
```

New on this branch: `app/` (the Club Manager), `site/app/` (copy), `publish.py` now also ships `dist/app/`, root `render.yaml`, `DEPLOYMENT.md`.

---

## STEP 2 — Host it on Render (free, HTTPS, auto-deploys)

**Path A — Blueprint (recommended; clicks: 3)**
1. https://dashboard.render.com → **New → Blueprint**
2. Connect `terra-bacth/kufc` → it detects `render.yaml` (branch `main`) → **Apply**
3. Render runs `python3 publish.py` → publishes `./dist` → done.

**Path B — Manual Static Site (zero build)**
1. **New → Static Site** → repo `terra-bacth/kufc`, branch `main`
2. Build command: **empty** · Publish directory: **`site`** → **Create**
   (`site/` already contains the finished website + `site/app/`)

**Path C — Fastest (60 seconds, no Git)**
1. Go to https://app.netlify.com/drop
2. Drag the `site/` folder onto the page → get an instant HTTPS URL like `https://random-name.netlify.app/app/`
3. (Rename the site under Site settings → Site details if you want.)

---

## STEP 3 — Verify it's live

Open these on your phone (or desktop):

- `https://kufc.onrender.com/` — website loads
- `https://kufc.onrender.com/app/` — **Club Manager opens** (login screen with 3 roles)

Checklist: tap through **Admin → Players**, **Finance → Ledger**, **Matches**, **Honours Board**. Use **↺ Reset demo** (top bar) to restore the demo data any time.

---

## STEP 4 — Put it on your phone (this is your "APK")

**Android (Chrome)**
1. Open the `/app/` URL → wait 2 seconds → a gold **📲 Install app** button can appear in the top bar, or tap Chrome's **⋮ → Install app / Add to Home screen**.
2. Android downloads a **WebAPK** — a real `.apk` in your app drawer signed by Play services. Open it like any app; it works offline (flies in airplane mode, still opens).

**iPhone (Safari)**
1. Open the URL in **Safari** → Share button → **Add to Home Screen** → Add.

**Desktop (Chrome/Edge)** — install icon in the address bar.

**Want an actual `.apk` file to hand out (optional)?**
- Easiest: https://www.pwabuilder.com → paste `https://kufc.onrender.com/app/` → **Package for stores / Android** → download the APK. Free, ~5 minutes.
- Or Android Studio: `npx cap init` → `npx cap add android` → **Build → Build APK**. Free, heavier.

---

## STEP 5 — First-run setup (5 minutes, do this before the coaches log in)

1. Open `/app/` → **Club Admin**.
2. **↺ Reset demo** → confirm (guarantees the pristine state).
3. Replace demo data with real data via the UI:
   - **Players** — remove demo kids you don't want (open profile → **Remove**), add your real squad (**+ Add Player**).
   - **Batches / Grounds / Coaches** — demo values are realistic but illustrative; adjust fees, times, salaries to your club.
   - **Fees** — from July to date: **Finance → Ledger → + Add entry** (or per-player in **Players → profile → Fees**).
   - **Leaves / Attendance** — just start marking; old demo attendance is empty by design.
4. **Communicate → templates** — fee/match/emergency ready-to-send WhatsApp texts.
5. Share the URL + role guide:

| Role | How to open |
|---|---|
| Admin (you) | `/app/` → **Club Admin** |
| Coaches | `/app/` → **Coach** → pick their name |
| Parents | `/app/` → **Parent** → pick their child |

## Live sync (Firestore) — ONCE per club, ~5 minutes

The app syncs all data live across every device through a single Firestore document
(`club/live`). It's already wired in code (`js/firebase-init.js` + `js/app.js`).
You must do this in the Firebase console for `kufc-manager` (console.firebase.google.com):

1. **Authentication → Sign-in method → Anonymous → Enable → Save.**
   (The app silently signs every device in anonymously — no passwords to manage.)
2. **Firestore Database → Rules** → replace EVERYTHING with:
   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /club/{doc} { allow read, write: if request.auth != null; }
       match /{document=**} { allow read, write: if false; }
     }
   }
   ```
   → **Publish.** (This deletes your open "test mode". Do NOT skip — until you
   publish, the whole internet can read and overwrite your club's data.)
3. **Google Cloud console → APIs & Services → Credentials** → open the browser key
   auto-created by Firebase → **Application restrictions = HTTP referrers** → add
   `https://kufc.onrender.com/app/*` and `http://localhost:*/*` → Save.
   (Optional but recommended: it stops anyone using your API key from another website.)
4. Open `/app/` on two devices side by side. Add a fee on one — the other updates within a second.

How it behaves: localStorage stays as an offline cache (works at the ground with no
signal), and every save is pushed to the cloud 700 ms later; other devices receive it
in under a second. Reset demo / any edit syncs everywhere. Data size ceiling is the
Firestore 1 MB document — plenty for years of club data (we stop pushing at 900 KB and
warn you well before that).

> **Privacy note:** anonymous sign-in means anyone with the link can read and edit
> the data — treat the URL like a shared clubhouse key, not a secret journal. For
> per-parent privacy (each family sees only their child), ask me to add Firebase
> email-magic-link sign-in with per-role rules. It's free too, just more moving parts.

---

## STEP 6 — Keeping it fresh

Any push to `main` redeploys automatically (Render watches the repo).
After you change `app/`:

```bash
rm -rf site/app && cp -r app site/app   # refresh the instant-deploy copy
git add -A && git commit -m "app update" && git push origin main
```

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `/app/` shows 404 | You deployed the old build. Re-run STEP 2 with `publish.py` (Blueprint) — it copies `app/` → `dist/app/`. Or use Path B/C with `site/`. |
| App opens but blank / stale | Hard-refresh once (pull-down refresh). `sw.js` is served no-cache; next open fetches new files. |
| No "Install app" button | Use Chrome (not in-app browsers). Needs HTTPS + 2 visits. iPhone → Safari method above. |
| WhatsApp links don't open | They open `wa.me` — fine on phones with WhatsApp. On desktop it opens WhatsApp Web. |
| Data disappeared | Phone storage was cleared or you opened `/app/` in a different browser than you installed the PWA with. Re-add your players, or keep one phone as the "club office" device. |
| Want the demo back | **↺ Reset demo** (top bar, admin only). |
