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

## Live sync + real sign-in (Firestore + Firebase Auth)

The app uses **email + password** sign-in (not anonymous) with a `members`
collection that maps email → role. Anonymous access does not work.

**Do this ONCE, in order (~10 minutes):**

1. **Authentication → Sign-in method → Email/Password → Enable → Save.**
   (You can disable "Email link" — not used.)
2. **Publish the lockdown rules.** Firestore → Rules → replace EVERYTHING with:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       function member() {
         return request.auth != null &&
                exists(/databases/$(database)/documents/members/$(request.auth.token.email));
       }
       function admin() {
         return member() &&
                get(/databases/$(database)/documents/members/$(request.auth.token.email)).data.role == 'admin';
       }
       function staff() {
         return member() &&
                get(/databases/$(database)/documents/members/$(request.auth.token.email)).data.role in ['admin', 'coach'];
       }
       match /club/{doc} {
         allow read: if member();
         // option 2: ONLY admin/coach may write the shared ledger — parents cannot alter it, even via devtools
         allow write: if staff();
       }
       match /members/{email} {
         allow get: if member() && (admin() || request.auth.token.email == email);
         allow list: if admin();
         allow create, update, delete: if admin();
       }
       match /requests/{email} {
         // anyone freshly signed up may ask to join; only you can see or grant
         allow create: if request.auth != null
           && request.auth.token.email == email
           && !exists(/databases/$(database)/documents/members/$(email));
         allow read, write: if admin();
       }
       match /leaveRequests/{id} {
         // parent's own leave requests (they cannot write the ledger) — staff review & merge
         allow create: if member() && (staff() || request.resource.data.requestedBy == request.auth.token.email);
         allow get, list: if staff() || (member() && resource.data.requestedBy == request.auth.token.email);
         allow update, delete: if staff();
       }
     }
   }
   ```
   → **Publish.** Your current rule (`allow read, write: if request.time < timestamp.date(2027, 1, 9)`) lets THE WHOLE INTERNET edit the database — it must go, today.
   Keep emails lowercase everywhere (doc IDs, user accounts) so lookups match.
3. **Google Cloud → APIs & Services → Credentials** → browser key (auto-created by Firebase) → Application restrictions = HTTP referrers → `https://kufc.onrender.com/app/*` + `http://localhost:*/*` → Save.
4. **Bootstrap your first admin — TWO one-time manual steps:**
   - Authentication → Users → **Add user** → your email (lowercase) + a password → Add user.
   - Firestore → **Start collection** → name `members` → **Document ID = exactly that email** → field `role` (type string) = `admin` → Save.
5. Open `/app/` → sign in with that email/password. You land in the admin portal with a **☁️ live sync** chip.
6. **Two ways to add people — both built in:**
   - **Self-service (best for parents):** anyone opens `/app/` → **"New here? Request access"** → fills name, email,
     their own password, who they are ("Parent of Vihaan — U13 Future Six"). You see them under
     **🔑 Access → 🙋 Requests to join** → pick Parent/Coach, link the child (or coach profile) → **✅ Approve**.
     They sign in and land directly in their portal. **🗑 declines.**
     (Requires the `requests` rules above — without them, requests fail with "permission denied".)
   - **Direct add (best for you/coaches):** **🔑 Access → Add / update member** → email + role + 🎲 generated
     temporary password → **Create member** (creates their login + access in one click) → send credentials on WhatsApp.
   - Revoking = tap **Revoke** — access dies instantly everywhere (rules check the member doc on every read/write).
   - Parent roles have **no write access** to the club ledger at all — their only write is a leave request into the
     `leaveRequests` mailbox (parent's own email only, enforced by rules). You approve it in **Leaves → Review parent
     leave requests**; the approved leave lands in the normal Leaves table. This is the strongest this single-document
     design supports — a technical parent can still *read* raw club data (names, fees, phone numbers) with the SDK;
     per-family *read* isolation would need a full per-collection restructure.

**How sign-in & roles work:** sign-in never asks for a role — the `members/{email}` doc you approve decides it.
Parent → sees only their child's world. Coach → their batches, matches, assessments. Admin → everything incl. 🔑 Access.
The first time each person signs in on a phone, the PWA prompt appears — installed app works offline too.
**How sync behaves:** localStorage is the offline cache (works with no signal at the ground); every save pushes to the cloud 700 ms later; other devices receive changes in under a second. "Offline demo" on the sign-in screen runs a clearly labelled this-device-only demo without touching club data.

> **Data path & limits:** whole club DB = one Firestore document (`club/live`) — last write wins, ~1 MB ceiling (we warn you at 900 KB; move to per-collection sync if you ever get there). Firebase Spark plan free tier: 50k reads / 20k writes per day — hundreds of times your needs.
> **Privacy:** only allow-listed members can read or write. Parents see the portal inside the app, but role-based field hiding is still client-side — a determined member could read raw data via the SDK. For strict per-family isolation, the next step is per-collection data + rules — ask if you want it.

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
