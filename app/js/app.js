/* Kaizen United FC — Club Manager · core (store, utils, charts, nav, session) */
'use strict';

/* ════════ UTIL ════════ */
const $ = (sel, root) => (root || document).querySelector(sel);
const $$ = (sel, root) => [...(root || document).querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtINR = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const initials = (name) => String(name).trim().split(/\s+/).slice(0, 2).map(w => w[0] ? w[0].toUpperCase() : '').join('');
const avatarStyle = (seed) => `background:linear-gradient(140deg,hsl(${seed} 55% 42%),hsl(${(seed + 40) % 360} 55% 30%))`;
const avatarHTML = (p, cls) => `<span class="avatar ${cls || ''}" style="${avatarStyle(p.photoSeed || (p.id ? (p.id.charCodeAt(1) || 3) * 47 : 200))}">${esc(initials(p.name))}</span>`;
const now = () => new Date();
const todayISO = () => { const d = now(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const monthKeyOf = (isoStr) => String(isoStr).slice(0, 7);
const thisMonth = () => todayISO().slice(0, 7);
const monthName = (key) => { const [y, m] = key.split('-').map(Number); return ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m - 1] + ' ' + y; };
const fmtDate = (isoStr) => { if (!isoStr) return '—'; const d = new Date(isoStr + 'T00:00:00'); return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); };
const fmtDay = (isoStr) => { const d = new Date(isoStr + 'T00:00:00'); return { d: d.getDate(), mon: d.toLocaleDateString('en-IN', { month: 'short' }).toUpperCase(), wd: d.toLocaleDateString('en-IN', { weekday: 'short' }) }; };
const uid = (p) => (p || 'id') + '_' + Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
const sum = (arr, fn) => arr.reduce((a, x) => a + (fn ? fn(x) : x), 0);
const playerById = (db, id) => db.players.find(p => p.id === id);
const batchById = (db, id) => db.batches.find(b => b.id === id);
const groundById = (db, id) => db.grounds.find(g => g.id === id);
const coachById = (db, id) => db.coaches.find(c => c.id === id);
const waLink = (phone, text) => `https://wa.me/91${String(phone).replace(/\D/g, '').slice(-10)}?text=${encodeURIComponent(text)}`;
const openWa = (phone, text) => window.open(waLink(phone, text), '_blank', 'noopener');

/* ════════ STORE — local cache + live cloud sync (Firestore) ════════
   Data lives in localStorage for instant paint & offline, and in the
   Firestore document `club/live` for every device in the club.
   Last write wins; echoes of our own writes are ignored via `cloudJson`. */
const DB_KEY = 'kufc.db.v1';
const SESSION_KEY = 'kufc.session.v1';
const CLOUD_DOC = ['club', 'live'];

function localCache() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) { const d = JSON.parse(raw); if (d && d.version === KUFC_SEED_VERSION) return d; }
  } catch (e) { console.warn('local cache unreadable, reseeding', e); }
  return null;
}
function loadDB() {
  const cached = localCache();
  if (cached) return cached;
  const fresh = buildSeed();
  try { localStorage.setItem(DB_KEY, JSON.stringify(fresh)); } catch (e) {}
  return fresh;   // note: never pushed to the cloud from here — an empty device must not overwrite a populated club
}

let db = null;               // hydrated at boot
let session = null;          // { role: 'admin'|'coach'|'parent', coachId?, childId? }
let cloudStarted = false, cloudReady = false, cloudUnsub = null, cloudPushTimer = null;
let cloudJson = '';          // last JSON pushed/applied — lets us ignore our own echo
let renderQueued = null;

const save = () => saveDB(db);

function saveDB(d) {
  try { localStorage.setItem(DB_KEY, JSON.stringify(d)); } catch (e) { console.warn('localStorage full?', e); }
  scheduleCloudPush();
}
function scheduleCloudPush() {
  if (!cloudReady) return;
  clearTimeout(cloudPushTimer);
  cloudPushTimer = setTimeout(pushToCloud, 700);   // debounce bursts (e.g. import / multi-field save)
}
async function pushToCloud() {
  if (!cloudReady || !window.KUFC_CLOUD) return;
  let json = null;
  try { json = JSON.stringify(db); } catch (e) { console.warn('serialize failed', e); return; }
  if (json.length > 900000) {
    console.warn('DB too large for a single document (%d KB) — staying local', Math.round(json.length / 1024));
    toast('⚠️ Data is getting large — export CSV and ask to move to per-collection sync');
    return;
  }
  try {
    const { fs, firestore } = window.KUFC_CLOUD;
    await fs.setDoc(fs.doc(firestore, ...CLOUD_DOC), { json, updatedAt: fs.serverTimestamp() });
    cloudJson = json;
  } catch (e) { console.warn('cloud push failed', e); }
}
function queueRender() {
  if (!session) return;   // nobody logged in yet — db is already updated in memory; enterApp() renders on login
  const ae = document.activeElement;
  if (ae && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)) {
    // someone is typing — don't yank the DOM under their fingers
    if (!renderQueued) renderQueued = setTimeout(() => { renderQueued = null; renderAll(); }, 1600);
    return;
  }
  renderAll();
}
function startCloudSync() {
  if (cloudStarted || !window.KUFC_CLOUD || !session) return;   // only after sign-in — Firestore rules reject anonymous reads
  cloudStarted = true;
  const { fs, firestore } = window.KUFC_CLOUD;
  const ref = fs.doc(firestore, ...CLOUD_DOC);
  cloudReady = true;
  // first person to open an empty cloud becomes the seeder
  fs.getDoc(ref).then(snap => {
    if (!snap.exists() && db) {
      const json = JSON.stringify(db);
      cloudJson = json;
      fs.setDoc(ref, { json, updatedAt: fs.serverTimestamp() })
        .then(() => toast('☁️ Demo data uploaded — live sync is on'))
        .catch(err => console.warn('cloud seed failed', err));
    }
  }).catch(err => console.warn('cloud read failed', err));
  // realtime: any change on any device lands here in < 1 s
  cloudUnsub = fs.onSnapshot(ref, snap => {
    if (!snap.exists()) return;
    const data = snap.data();
    if (!data || typeof data.json !== 'string') return;
    if (data.json === cloudJson) return;                      // our own write echoing back
    let parsed = null;
    try { parsed = JSON.parse(data.json); } catch (e) { console.warn('bad cloud payload', e); return; }
    if (!parsed || parsed.version !== KUFC_SEED_VERSION) { console.warn('cloud payload version mismatch — ignored'); return; }
    cloudJson = data.json;
    db = parsed;
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {}
    queueRender();
    toast('☁️ Synced from the cloud');
  }, err => {
    console.warn('cloud sync error', err);
    cloudReady = false;
    toast('Cloud connection lost — working offline');
  });
}
function stopCloudSync() {
  try { if (cloudUnsub) cloudUnsub(); } catch (e) {}
  cloudUnsub = null; cloudStarted = false; cloudReady = false; clearTimeout(cloudPushTimer);
}
window.addEventListener('kufc:cloud-ready', () => { if (session) startCloudSync(); });
window.addEventListener('kufc:cloud-unavailable', () => toast('⚠️ Offline mode — data stays on this device'));

function resetDemo() {
  db = buildSeed();
  try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) {}
  scheduleCloudPush();
  renderAll();
  toast('Demo restored — syncing to every device ↺');
}

const myBatches = () => {
  if (!session) return [];
  if (session.role === 'coach') return db.batches.filter(b => b.coachIds.includes(session.coachId));
  return db.batches;
};
const myPlayers = () => {
  if (!session) return [];
  if (session.role === 'coach') { const ids = new Set(myBatches().map(b => b.id)); return db.players.filter(p => ids.has(p.batchId)); }
  if (session.role === 'parent') return db.players.filter(p => p.id === session.childId);
  return db.players;
};

/* ════════ SESSION ════════ */
function loadSession() { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; } }
function saveSession() { localStorage.setItem(SESSION_KEY, JSON.stringify(session)); }
function clearSession() { localStorage.removeItem(SESSION_KEY); session = null; }

/* ════════ TOAST / MODAL ════════ */
let toastTimer = null;
function toast(msg) {
  const el = $('#toast');
  el.textContent = msg; el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { el.hidden = true; }, 3400);
}
function openModal(title, bodyHTML, footHTML) {
  $('#modalTitle').textContent = title;
  $('#modalBody').innerHTML = bodyHTML;
  $('#modalFoot').innerHTML = footHTML || '';
  $('#modal').hidden = false;
  document.body.style.overflow = 'hidden';
}
function closeModal() { $('#modal').hidden = true; document.body.style.overflow = ''; $('#modalBody').innerHTML = ''; }

/* ════════ CHARTS (inline SVG, offline) ════════ */
function barChartSVG(items, { height = 170, gold = '#ffb901', maroon = '#7b0100' } = {}) {
  // items: [{label, income, expense}]
  const W = 640, H = height, P = { t: 12, r: 8, b: 30, l: 40 };
  const max = Math.max(1, ...items.flatMap(i => [i.income, i.expense]));
  const iw = (W - P.l - P.r) / items.length;
  const barW = Math.min(20, iw / 3.2);
  const y = (v) => P.t + (H - P.t - P.b) * (1 - v / max);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Income vs expense bar chart">`;
  [0.25, 0.5, 0.75, 1].forEach(f => {
    const yy = P.t + (H - P.t - P.b) * (1 - f);
    s += `<line x1="${P.l}" y1="${yy}" x2="${W - P.r}" y2="${yy}" stroke="#eadfd0" stroke-dasharray="3 4"/>`;
    s += `<text x="${P.l - 6}" y="${yy + 3}" font-size="9" fill="#6f6259" text-anchor="end">${Math.round(max * f / 1000)}k</text>`;
  });
  items.forEach((it, i) => {
    const cx = P.l + iw * i + iw / 2;
    s += `<rect x="${cx - barW - 1.5}" y="${y(it.income)}" width="${barW}" height="${H - P.b - y(it.income)}" rx="3" fill="${gold}"><title>${esc(it.label)} income ${fmtINR(it.income)}</title></rect>`;
    s += `<rect x="${cx + 1.5}" y="${y(it.expense)}" width="${barW}" height="${H - P.b - y(it.expense)}" rx="3" fill="${maroon}"><title>${esc(it.label)} expense ${fmtINR(it.expense)}</title></rect>`;
    s += `<text x="${cx}" y="${H - 12}" font-size="9.5" fill="#221413" text-anchor="middle">${esc(it.label)}</text>`;
  });
  s += `</svg><div class="legend"><span><i style="background:${gold}"></i>Income</span><span><i style="background:${maroon}"></i>Expense</span></div>`;
  return s;
}

function donutSVG(entries, { size = 150 } = {}) {
  // entries: [{label, value, color}]
  const total = sum(entries, e => e.value) || 1;
  const R = 52, C = 2 * Math.PI * R, cx = size / 2, cy = size / 2;
  let offset = 0, s = `<svg viewBox="0 0 ${size} ${size}" width="${size}" role="img" aria-label="Expense breakdown">`;
  s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#f0e6d8" stroke-width="20"/>`;
  entries.forEach(e => {
    const frac = e.value / total, dash = frac * C;
    s += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="${e.color}" stroke-width="20" stroke-dasharray="${dash.toFixed(2)} ${(C - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"><title>${esc(e.label)} ${fmtINR(e.value)}</title></circle>`;
    offset += dash;
  });
  s += `<text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="15" font-weight="800" fill="#221413">${fmtINR(total)}</text><text x="${cx}" y="${cy + 13}" text-anchor="middle" font-size="8.5" fill="#6f6259">TOTAL OUT</text></svg>`;
  s += '<div class="legend">' + entries.map(e => `<span><i style="background:${e.color}"></i>${esc(e.label)} · ${fmtINR(e.value)}</span>`).join('') + '</div>';
  return s;
}

function radarSVG(skills, { size = 230 } = {}) {
  const axes = [['Dribbling', skills.dribbling], ['Passing', skills.passing], ['Shooting', skills.shooting], ['Defending', skills.defending], ['Fitness', skills.fitness]];
  const cx = size / 2, cy = size / 2 + 6, R = size / 2 - 34;
  const pt = (i, r) => { const ang = (Math.PI * 2 * i) / axes.length - Math.PI / 2; return [cx + Math.cos(ang) * r, cy + Math.sin(ang) * r]; };
  let s = `<svg viewBox="0 0 ${size} ${size}" width="${size}" role="img" aria-label="Skill radar">`;
  [0.25, 0.5, 0.75, 1].forEach(f => {
    s += `<polygon points="${axes.map((_, i) => pt(i, R * f).map(n => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="#e5d8c8" stroke-width="1"/>`;
  });
  axes.forEach(([label], i) => {
    const [x, y] = pt(i, R + 14); const [x2, y2] = pt(i, R);
    s += `<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#e5d8c8"/>`;
    s += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="9.5" font-weight="700" fill="#560001" text-anchor="middle" dominant-baseline="middle">${label}</text>`;
  });
  const poly = axes.map(([, v], i) => pt(i, (R * Math.max(0, Math.min(100, v))) / 100).map(n => n.toFixed(1)).join(',')).join(' ');
  s += `<polygon points="${poly}" fill="rgba(255,185,1,.35)" stroke="#e0a400" stroke-width="2.5" stroke-linejoin="round"/>`;
  axes.forEach(([, v], i) => { const [x, y] = pt(i, (R * v) / 100); s += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3" fill="#7b0100"/>`; });
  return s + '</svg>';
}

function lineChartSVG(points, { width = 560, height = 130, unit = '' } = {}) {
  // points: [{label, value}] oldest → newest
  if (!points.length) return '<p class="muted">No readings yet — log a test to see the trend.</p>';
  const P = { t: 12, r: 12, b: 22, l: 34 };
  const max = Math.max(...points.map(p => p.value)) * 1.08;
  const min = Math.min(...points.map(p => p.value)) * 0.92;
  const span = Math.max(max - min, 0.001);
  const x = (i) => P.l + ((width - P.l - P.r) * i) / Math.max(points.length - 1, 1);
  const y = (v) => P.t + (height - P.t - P.b) * (1 - (v - min) / span);
  const dAttr = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ');
  let s = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Trend line">`;
  s += `<path d="${dAttr}" fill="none" stroke="#7b0100" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>`;
  points.forEach((p, i) => {
    s += `<circle cx="${x(i).toFixed(1)}" cy="${y(p.value).toFixed(1)}" r="3.4" fill="#ffb901" stroke="#7b0100" stroke-width="1.6"><title>${esc(p.label)}: ${p.value}${unit}</title></circle>`;
    if (i === 0 || i === points.length - 1) s += `<text x="${x(i).toFixed(1)}" y="${height - 6}" font-size="8.5" fill="#6f6259" text-anchor="${i === 0 ? 'start' : 'end'}">${esc(p.label)}</text>`;
  });
  return s + '</svg>';
}

/* ════════ NAV ════════ */
const NAV = [
  { group: 'Overview' },
  { view: 'dashboard', label: 'Dashboard', icon: '📊', roles: ['admin', 'coach', 'parent'], title: 'Command Dashboard' },
  { group: 'The Club' },
  { view: 'players', label: 'Players', icon: '👦', roles: ['admin', 'coach'], title: 'Player Management' },
  { view: 'coaches', label: 'Coaches', icon: '🧑‍🏫', roles: ['admin'], title: 'Coaches' },
  { view: 'grounds', label: 'Grounds', icon: '🏟️', roles: ['admin'], title: 'Grounds & Branches' },
  { view: 'batches', label: 'Batches', icon: '⏰', roles: ['admin', 'coach'], title: 'Batches & Squads' },
  { group: 'Day to Day' },
  { view: 'attendance', label: 'Attendance', icon: '✅', roles: ['admin', 'coach', 'parent'], title: 'Attendance & Leaves' },
  { view: 'leaves', label: 'Leaves', icon: '📝', roles: ['admin', 'parent'], title: 'Leave Requests' },
  { view: 'finance', label: 'Finance', icon: '💰', roles: ['admin'], title: 'Finance Hub' },
  { view: 'myfees', label: 'Fees & Payments', icon: '💳', roles: ['parent'], title: 'Fees & Payments' },
  { group: 'Football' },
  { view: 'matches', label: 'Matches', icon: '⚽', roles: ['admin', 'coach', 'parent'], title: 'Matches' },
  { view: 'tournaments', label: 'Honours Board', icon: '🏆', roles: ['admin', 'coach'], title: 'Tournaments & Honours' },
  { view: 'inventory', label: 'Inventory', icon: '🎽', roles: ['admin'], title: 'Kit & Equipment' },
  { view: 'materials', label: 'Materials', icon: '📚', roles: ['admin', 'coach'], title: 'Study Materials & Drills' },
  { view: 'assessments', label: 'Assessments', icon: '📈', roles: ['admin', 'coach', 'parent'], title: 'Tests & Assessments' },
  { group: 'Engage' },
  { view: 'communicate', label: 'Communicate', icon: '💬', roles: ['admin', 'coach', 'parent'], title: 'Communication Hub' },
  { view: 'access', label: 'Access', icon: '🔑', roles: ['admin'], title: 'Access & Permissions' },
];

function navForRole(role) { return NAV.filter(n => n.view && n.roles.includes(role)); }
const VIEW_TITLE = Object.fromEntries(NAV.filter(n => n.view).map(n => [n.view, n.title]));

function renderNav() {
  const nav = $('#navList');
  let html = '', currentGroup = null;
  NAV.forEach(n => {
    if (n.group) { currentGroup = n.group; html += `<div class="nav-group">${esc(n.group)}</div>`; return; }
    if (!session || !n.roles.includes(session.role)) return;
    html += `<button class="nav-btn" data-nav="${n.view}"><span class="nav-ic">${n.icon}</span>${esc(n.label)}</button>`;
  });
  nav.innerHTML = html;
  // bottom nav: first 4 + More
  const bn = $('#bottomNav');
  const quick = navForRole(session.role).slice(0, 4);
  bn.innerHTML = quick.map(n => `<button class="bn-item" data-nav="${n.view}"><span>${n.icon}</span>${esc(n.label.split(' ')[0])}</button>`).join('')
    + `<button class="bn-item" data-more="1"><span>☰</span>More</button>`;
}

let currentView = 'dashboard';
function switchView(view) {
  currentView = view;
  $$('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + view));
  $$('#navList .nav-btn').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
  $$('#bottomNav .bn-item').forEach(b => b.classList.toggle('active', b.dataset.nav === view));
  $('#viewTitle').textContent = VIEW_TITLE[view] || 'Kaizen United';
  closeSidebar();
  window.scrollTo(0, 0);
  window.dispatchEvent(new CustomEvent('view:shown', { detail: view }));
}
function closeSidebar() { $('#sidebar').classList.remove('open'); $('#sideScrim').hidden = true; }
function openSidebar() { $('#sidebar').classList.add('open'); $('#sideScrim').hidden = false; }
