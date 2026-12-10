/* Kaizen United FC — Club Manager · views B (finance, matches, season, engage, boot) */
'use strict';

const last6MonthKeys = () => {
  const keys = []; const d = now();
  for (let i = 5; i >= 0; i--) { const dt = new Date(d.getFullYear(), d.getMonth() - i, 1); keys.push(`${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`); }
  return keys;
};
const monthShort = (k) => ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][Number(k.split('-')[1]) - 1];
const sumMonth = (mk, type) => sum(db.transactions.filter(t => monthKeyOf(t.date) === mk && t.type === type), t => t.amount);
const expenseByCategory = (mk) => {
  const map = {};
  db.transactions.filter(t => monthKeyOf(t.date) === mk && t.type === 'expense').forEach(t => { map[t.category] = (map[t.category] || 0) + t.amount; });
  return Object.entries(map).sort((a, b) => b[1] - a[1]);
};

/* ════════════ FINANCE ════════════ */
function renderFinance() {
  const mk = thisMonth();
  const six = last6MonthKeys();
  // stats
  const monthTx = db.transactions.filter(t => monthKeyOf(t.date) === mk);
  const income = sumMonth(mk, 'income'), expense = sumMonth(mk, 'expense');
  const feesCollected = sum(monthTx.filter(t => t.category === 'Fees'), t => t.amount);
  const outstanding = computeOutstanding();
  $('#financeStats').innerHTML = `
    <div class="stat-tile green"><div class="st-label">Income — ${monthName(mk)}</div><div class="st-value">${fmtINR(income)}</div><div class="st-sub">Fees ${fmtINR(feesCollected)} + other</div></div>
    <div class="stat-tile red"><div class="st-label">Expenses — ${monthName(mk)}</div><div class="st-value">${fmtINR(expense)}</div><div class="st-sub">Rent, salaries, kit, travel…</div></div>
    <div class="stat-tile ${income - expense >= 0 ? 'green' : 'red'}"><div class="st-label">Net P&amp;L</div><div class="st-value">${fmtINR(income - expense)}</div><div class="st-sub">${income - expense >= 0 ? 'Profit month ✔' : 'Loss month — chase dues'}</div></div>
    <div class="stat-tile maroon"><div class="st-label">Outstanding</div><div class="st-value">${fmtINR(outstanding.total)}</div><div class="st-sub">${outstanding.list.length} players · since Jul</div></div>`;
  // charts
  $('#incomeExpenseChart').innerHTML = barChartSVG(six.map(k => ({ label: monthShort(k), income: sumMonth(k, 'income'), expense: sumMonth(k, 'expense') })));
  const expCats = expenseByCategory(mk);
  const palette = ['#7b0100', '#b3261e', '#e0a400', '#177a4c', '#3d5a99', '#8a5a2b', '#c2185b', '#5f6368'];
  $('#expenseDonut').innerHTML = expCats.length ? donutSVG(expCats.map(([label, value], i) => ({ label, value, color: palette[i % palette.length] }))) : '<p class="muted">No expenses logged this month yet.</p>';
  // P&L table
  const rows = six.map(k => ({ k, income: sumMonth(k, 'income'), expense: sumMonth(k, 'expense') }));
  const tot = rows.reduce((a, r) => ({ income: a.income + r.income, expense: a.expense + r.expense }), { income: 0, expense: 0 });
  $('#pnlTable').innerHTML = `<table class="tbl"><thead><tr><th>Month</th><th class="num">Income</th><th class="num">Expenses</th><th class="num">Net</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td>${monthName(r.k)}</td><td class="num">${fmtINR(r.income)}</td><td class="num">${fmtINR(r.expense)}</td><td class="num ${r.income - r.expense >= 0 ? 'pos' : 'neg'}">${r.income - r.expense >= 0 ? '+' : ''}${fmtINR(r.income - r.expense)}</td></tr>`).join('')}
    <tr class="pnl-total-row"><td>6-month total</td><td class="num">${fmtINR(tot.income)}</td><td class="num">${fmtINR(tot.expense)}</td><td class="num ${tot.income - tot.expense >= 0 ? 'pos' : 'neg'}">${tot.income - tot.expense >= 0 ? '+' : ''}${fmtINR(tot.income - tot.expense)}</td></tr>
  </tbody></table>`;
  // ledger
  renderLedger();
  // outstanding
  $('#outstandingSummary').textContent = `${outstanding.list.length} players owe ${fmtINR(outstanding.total)} across Jul–Dec 2026. Tap 📲 to send each parent a pre-filled WhatsApp reminder.`;
  $('#outstandingList').innerHTML = `<table class="tbl"><thead><tr><th>Player</th><th>Batch</th><th>Parent WhatsApp</th><th class="num">Due</th><th></th></tr></thead><tbody>
    ${outstanding.list.map(({ player, amount }) => `<tr>
      <td><strong>${esc(player.name)}</strong><br><small class="muted" style="margin:0">${esc(player.parent)}</small></td>
      <td>${esc(player.squad)}</td>
      <td>+91 ${esc(player.phone)}</td>
      <td class="num neg">${fmtINR(amount)}</td>
      <td><button class="btn small wa" data-action="wa-reminder" data-id="${player.id}">📲 Remind</button></td>
    </tr>`).join('') || '<tr><td colspan="5" class="muted">🎉 All fees collected. What a club.</td></tr>'}
  </tbody></table>`;
  // payroll
  const matchFeeFor = (coachId, coach) => {
    const ids = new Set(coach.batches);
    return db.matches.filter(m => m.status === 'completed' && monthKeyOf(m.date) === mk && ids.has(m.batchId)).length * coach.matchFee;
  };
  $('#payrollTable').innerHTML = `<table class="tbl"><thead><tr><th>Coach</th><th>Role</th><th class="num">Salary</th><th class="num">Match fees (Dec)</th><th class="num">Total payable</th><th></th></tr></thead><tbody>
    ${db.coaches.map(c => { const mf = matchFeeFor(c.id, c); const total = c.salary + mf; return `<tr>
      <td><strong>${esc(c.fullName)}</strong></td><td>${esc(c.role.split('—')[0].trim())}</td>
      <td class="num">${fmtINR(c.salary)}</td><td class="num">${fmtINR(mf)}</td><td class="num"><strong>${fmtINR(total)}</strong></td>
      <td><button class="btn small ghost" data-action="pay-coach" data-id="${c.id}" data-total="${total}">Record payment</button></td></tr>`; }).join('')}
    <tr class="pnl-total-row"><td colspan="4">Payroll total — December 2026</td><td class="num">${fmtINR(sum(db.coaches, c => c.salary + matchFeeFor(c.id, c)))}</td><td></td></tr>
  </tbody></table><p class="muted" style="padding:8px 10px 2px;margin:0">Match fees = completed matches this month in the coach's batches × per-match rate. “Record payment” books a Salaries expense entry.</p>`;
  // ground costs
  const rowsG = groundCostRows();
  $('#groundCostTable').innerHTML = `<table class="tbl"><thead><tr><th>Ground</th><th class="num">6-mo rent</th><th>Batches</th><th class="num">Players</th><th class="num">Rent / player / mo</th></tr></thead><tbody>
    ${rowsG.map(r => `<tr><td><strong>${esc(r.ground.name)}</strong><br><small class="muted" style="margin:0">${esc(r.ground.address.split(',')[0])}</small></td><td class="num">${fmtINR(r.rent6)}</td><td>${r.batches}</td><td class="num">${r.players}</td><td class="num">${fmtINR(r.costPerPlayer)}</td></tr>`).join('')}
  </tbody></table>
  <p class="muted" style="padding:8px 10px 2px;margin:0">Most cost-effective: lowest rent per player per month. PCMC Maidan is cheapest — route Sunday League there; review Ravet rates against attendance.</p>`;
}

function renderLedger() {
  const q = ($('#txnSearch').value || '').toLowerCase();
  const type = $('#txnTypeFilter').value;
  const monthSel = $('#txnMonthFilter');
  const prev = monthSel.value;
  const months = [...new Set(db.transactions.map(t => monthKeyOf(t.date)))].sort().reverse();
  monthSel.innerHTML = '<option value="">All months</option>' + months.map(m => `<option value="${m}" ${m === prev ? 'selected' : ''}>${monthName(m)}</option>`).join('');
  const mk = monthSel.value;
  let list = [...db.transactions].sort((a, b) => b.date.localeCompare(a.date));
  if (type) list = list.filter(t => t.type === type);
  if (mk) list = list.filter(t => monthKeyOf(t.date) === mk);
  if (q) list = list.filter(t => [t.note, t.category, t.mode, (playerById(db, t.playerId) || {}).name || ''].join(' ').toLowerCase().includes(q));
  const totalIn = sum(list.filter(t => t.type === 'income'), t => t.amount);
  const totalOut = sum(list.filter(t => t.type === 'expense'), t => t.amount);
  $('#txnTable').innerHTML = `<table class="tbl"><thead><tr><th>Date</th><th>Type</th><th>Category</th><th>Note</th><th>Player</th><th>Mode</th><th class="num">Amount</th><th></th></tr></thead><tbody>
    <tr class="pnl-total-row"><td colspan="6">${list.length} entries · In ${fmtINR(totalIn)} · Out ${fmtINR(totalOut)}</td><td class="num ${totalIn - totalOut >= 0 ? 'pos' : 'neg'}">${totalIn - totalOut >= 0 ? '+' : ''}${fmtINR(totalIn - totalOut)}</td><td></td></tr>
    ${list.slice(0, 120).map(t => { const p = playerById(db, t.playerId); return `<tr>
      <td>${fmtDate(t.date)}</td>
      <td>${t.type === 'income' ? '<span class="chip green">Income</span>' : '<span class="chip red">Expense</span>'}</td>
      <td>${esc(t.category)}</td><td>${esc(t.note)}</td><td>${p ? esc(p.name) : '—'}</td><td>${esc(t.mode)}</td>
      <td class="num ${t.type === 'income' ? 'pos' : 'neg'}">${t.type === 'income' ? '+' : '−'}${fmtINR(t.amount)}</td>
      <td>${t.category === 'Fees' && p ? `<button class="btn small ghost" data-action="receipt" data-id="${t.id}" title="Print receipt">🧾</button>` : ''}</td>
    </tr>`; }).join('')}
  </tbody></table>`;
}

function addTxnModal(presetType, presetCategory) {
  const type = presetType || 'income';
  openModal('Add entry', `
    <form id="addTxnForm" class="form-grid">
      <label class="fld">Type<select class="input" name="type" id="txnTypeSel"><option value="income" ${type === 'income' ? 'selected' : ''}>Income</option><option value="expense" ${type === 'expense' ? 'selected' : ''}>Expense</option></select></label>
      <label class="fld">Date<input class="input" name="date" type="date" required value="${todayISO()}" /></label>
      <label class="fld">Category<select class="input" name="category" id="txnCatSel">${txnCategories(type, presetCategory)}</select></label>
      <label class="fld">Amount (₹) *<input class="input" name="amount" type="number" min="1" step="1" required placeholder="1500" /></label>
      <label class="fld">Mode<select class="input" name="mode"><option>UPI</option><option>Cash</option><option>Bank Transfer</option></select></label>
      <label class="fld">Player (fees only)<select class="input" name="playerId"><option value="">—</option>${db.players.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
      <label class="fld full">Note<input class="input" name="note" placeholder="e.g. December fees — Nigdi batch" /></label>
    </form>`,
    `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-txn">Save entry</button>`);
  $('#txnTypeSel').addEventListener('change', (e) => { $('#txnCatSel').innerHTML = txnCategories(e.target.value); });
}
const txnCategories = (type, preset) => {
  const cats = type === 'income'
    ? ['Fees', 'Tournament prize', 'Kit sales', 'Trial fees', 'Sponsorship', 'Merchandise', 'Other income']
    : ['Ground rent', 'Salaries', 'Equipment', 'Travel', 'Tournament entry', 'Kit purchase', 'Medical', 'Marketing', 'Miscellaneous'];
  return cats.map(c => `<option ${c === preset ? 'selected' : ''}>${c}</option>`).join('');
};

function feeReceiptHTML(t) {
  const p = playerById(db, t.playerId);
  const batch = p ? batchById(db, p.batchId) : null;
  return `
    <div style="text-align:center;border-bottom:2px solid #7b0100;padding-bottom:10px;margin-bottom:12px">
      <img src="icons/icon-512.png" width="64" style="border-radius:12px" alt="KUFC"/>
      <h1 style="font-size:20px;margin:6px 0 0">KAIZEN UNITED FC</h1>
      <div style="font-size:11px;color:#6f6259">Alphaloop Sports Complex, Sector 32A, Nigdi · 918788676665 · kaizenunited@okhdfcbank</div>
    </div>
    <div style="display:flex;justify-content:space-between;font-size:12px"><span><strong>RECEIPT</strong> #${esc(String(t.id).toUpperCase())}</span><span>Date: ${fmtDate(t.date)}</span></div>
    <table>
      <tr><th>Received from</th><td>${p ? esc(p.name) + ' (' + esc(p.parent) + ')' : '—'}</td></tr>
      <tr><th>Batch</th><td>${batch ? esc(batch.name) : '—'}</td></tr>
      <tr><th>Towards</th><td>${esc(t.note || t.category)}</td></tr>
      <tr><th>Payment mode</th><td>${esc(t.mode)}</td></tr>
      <tr><th>Amount</th><td><strong>${fmtINR(t.amount)}</strong></td></tr>
    </table>
    <p style="font-size:11px;color:#177a4c;font-weight:700;margin:12px 0 0">✔ Payment received — thank you!</p>
    <p style="font-size:10px;color:#6f6259;margin-top:16px">This is a computer-generated receipt. Kaizen United FC · Believe &amp; Achieve.</p>`;
}

function printHTML(html) {
  $('#printArea').innerHTML = html;
  window.print();
}

/* ════════════ MATCHES ════════════ */
function renderMatches() {
  const batchIds = new Set(myBatches().map(b => b.id));
  const visible = db.matches.filter(m => batchIds.has(m.batchId));
  const upcoming = visible.filter(m => m.status === 'scheduled').sort((a, b) => a.date.localeCompare(b.date));
  const results = visible.filter(m => m.status === 'completed').sort((a, b) => b.date.localeCompare(a.date));
  const cardHTML = (m, isResult) => {
    const fd = fmtDay(m.date);
    const batch = batchById(db, m.batchId);
    const resultBadge = !isResult ? '' : `<div class="match-result ${m.result === 'W' ? 'win' : m.result === 'L' ? 'loss' : 'draw'}">${m.ourGoals}–${m.oppGoals}<small style="display:block;font-size:.55rem;letter-spacing:.1em">${m.result === 'W' ? 'WON' : m.result === 'L' ? 'LOST' : 'DREW'}</small></div>`;
    const scorers = (m.scorers || []).map(id => playerById(db, id)?.name.split(' ')[0]).filter(Boolean).join(', ');
    const motm = m.motm ? playerById(db, m.motm)?.name : null;
    return `<article class="match-card">
      <div class="match-date"><b>${fd.d}</b><small>${fd.mon} · ${fd.wd}</small></div>
      <div>
        <div class="match-teams">Kaizen United <span class="vs">v</span> ${esc(m.opponent)}</div>
        <div class="match-meta">${esc(m.competition)} · ${esc(m.time)} · ${esc(m.venue)} · ${batch ? esc(batch.squad) : ''}</div>
        ${scorers ? `<div class="match-meta">⚽ ${esc(scorers)}${motm ? ` · 🏅 ${esc(motm)}` : ''}</div>` : ''}
        ${m.formation ? `<div class="match-meta">🧩 Formation ${esc(m.formation)} · XI set</div>` : ''}
      </div>
      <div class="match-actions">${resultBadge || `<button class="btn small primary" data-action="log-result" data-id="${m.id}">Log result</button>`}
        ${session.role !== 'parent' ? `<button class="btn small ghost" data-action="lineup" data-id="${m.id}">Line-up</button>` : ''}
        ${isResult && session.role !== 'parent' ? `<button class="btn small ghost" data-action="wa-match-result" data-id="${m.id}">📲 Share</button>` : ''}
      </div>
    </article>`;
  };
  $('#matchesUpcoming').innerHTML = upcoming.map(m => cardHTML(m, false)).join('') || '<div class="empty">No upcoming fixtures. Schedule one with “+ Schedule match”.</div>';
  $('#matchesResults').innerHTML = results.map(m => cardHTML(m, true)).join('') || '<div class="empty">No results yet this season.</div>';
}

function addMatchModal() {
  const batches = myBatches();
  openModal('Schedule match', `
    <form id="addMatchForm" class="form-grid">
      <label class="fld">Date *<input class="input" name="date" type="date" required value="${todayISO()}" /></label>
      <label class="fld">Kick-off<input class="input" name="time" type="time" value="07:00" /></label>
      <label class="fld full">Opponent *<input class="input" name="opponent" required placeholder="e.g. FC Scholars" /></label>
      <label class="fld full">Competition *<input class="input" name="competition" required placeholder="e.g. Elite 5s — League" /></label>
      <label class="fld">Batch *<select class="input" name="batchId">${batches.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></label>
      <label class="fld">Venue<select class="input" name="venue">${db.grounds.map(g => `<option>${esc(g.name)}</option>`).join('')}<option>Away fixture</option></select></label>
    </form>`,
    `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-match">Schedule</button>`);
}

function lineupModal(matchId) {
  const m = db.matches.find(x => x.id === matchId); if (!m) return;
  const squad = db.players.filter(p => p.batchId === m.batchId);
  const lineup = new Set(m.lineup || []);
  openModal(`Line-up — v ${m.opponent}`, `
    <p class="muted">${esc(m.competition)} · ${fmtDate(m.date)} · pick the starting XI and formation.</p>
    <label class="fld">Formation
      <select class="input" id="formationSel">${['2-1-2', '2-2-1', '3-1-1', '2-3', '1-2-2', '4-2-3-1', '4-3-3'].map(f => `<option ${m.formation === f ? 'selected' : ''}>${f}</option>`).join('')}</select>
    </label>
    <div id="lineupList" class="attend-list">${squad.map(p => `<label class="attend-row" style="cursor:pointer">${avatarHTML(p)}<span class="att-name"><strong>${esc(p.name)}</strong><small>${esc(p.position)}</small></span><input type="checkbox" class="lineup-check" value="${p.id}" ${lineup.has(p.id) ? 'checked' : ''} style="width:22px;height:22px" /></label>`).join('')}</div>`,
    `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-lineup" data-id="${m.id}">Save line-up</button>`);
}

function resultModal(matchId) {
  const m = db.matches.find(x => x.id === matchId); if (!m) return;
  const batch = myBatches().find(b => b.id === m.batchId) || batchById(db, m.batchId);
  const squad = db.players.filter(p => p.batchId === m.batchId);
  openModal(`Result — v ${m.opponent}`, `
    <form id="resultForm">
      <div class="form-grid">
        <label class="fld">Kaizen goals *<input class="input" type="number" name="ourGoals" min="0" required value="${m.ourGoals ?? 0}" /></label>
        <label class="fld">${esc(m.opponent)} goals *<input class="input" type="number" name="oppGoals" min="0" required value="${m.oppGoals ?? 0}" /></label>
      </div>
      <label class="fld">Goal scorers (tick each player who scored — 1 goal per tick)
        <div class="attend-list" style="margin:6px 0 0">${squad.map(p => `<label class="attend-row" style="cursor:pointer;padding:6px 10px">${avatarHTML(p)}<span class="att-name"><strong>${esc(p.name)}</strong></span><input type="checkbox" class="scorer-check" value="${p.id}" style="width:20px;height:20px" /></label>`).join('')}</div>
      </label>
      <label class="fld">Additional goals (not attributed)<input class="input" type="number" name="extraGoals" min="0" value="0" /></label>
      <label class="fld">Player of the match<select class="input" name="motm"><option value="">—</option>${squad.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
    </form>`,
    `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-result" data-id="${m.id}">Save result</button>`);
}

/* ════════════ TOURNAMENTS / HONOURS ════════════ */
function renderTournaments() {
  const wins = db.tournaments.filter(t => t.result === 'Winners');
  const runnerUps = db.tournaments.filter(t => t.result === 'Runners-up');
  $('#honourStats').innerHTML = `
    <div class="stat-tile maroon"><div class="st-label">Titles</div><div class="st-value">${wins.length}</div><div class="st-sub">Trophies lifted</div></div>
    <div class="stat-tile"><div class="st-label">Runners-up</div><div class="st-value">${runnerUps.length}</div><div class="st-sub">So close, so often</div></div>
    <div class="stat-tile green"><div class="st-label">Individual awards</div><div class="st-value">${db.awards.length}</div><div class="st-sub">Players recognised</div></div>
    <div class="stat-tile"><div class="st-label">Finals reached</div><div class="st-value">${db.tournaments.length}</div><div class="st-sub">Across all age groups</div></div>`;
  const sorted = [...db.tournaments].sort((a, b) => b.date.localeCompare(a.date));
  $('#honoursBoard').innerHTML = sorted.map(t => `
    <div class="honour-row"><div class="honour-medal">${t.result === 'Winners' ? '🏆' : t.result === 'Runners-up' ? '🥈' : '🎖️'}</div>
      <div class="li-main"><strong>${esc(t.name)}</strong><small>${esc(t.ageGroup)} · ${fmtDate(t.date)}${t.note ? ' · ' + esc(t.note) : ''}</small></div>
    </div>`).join('');
  $('#medalTable').innerHTML = `
    <div class="medal-line">🏆 Titles (Winners)<b>${wins.length}</b></div>
    <div class="medal-line">🥈 Runners-up<b>${runnerUps.length}</b></div>
    <div class="medal-line">🎖️ Individual awards<b>${db.awards.length}</b></div>
    <div style="margin-top:10px"><strong style="font-size:.8rem">Where KASH shines</strong><p class="muted" style="margin-top:4px">5-a-side (Elite 5s): 1 title · Open Age 8-a-side: 1 title · U13 Future Six: 1 title · Sunday League: finalists</p></div>`;
  $('#individualAwards').innerHTML = db.awards.map(a => {
    const p = playerById(db, a.playerId);
    return `<div class="award-card">${p ? avatarHTML(p) : `<span class="avatar" style="background:#560001">${esc(initials(a.playerName))}</span>`}<div><strong style="font-size:.85rem">${esc(a.playerName)}</strong><small>${esc(a.award)}</small><small>${esc(a.event)}</small></div></div>`;
  }).join('');
}

function honoursSnippet() {
  const wins = db.tournaments.filter(t => t.result === 'Winners');
  const runnerUps = db.tournaments.filter(t => t.result === 'Runners-up');
  return `🏆 KAIZEN UNITED FC — HONOURS (2025/26 – 2026/27)\n\nWINNERS\n${wins.map(t => `• ${t.name} (${t.ageGroup}) — ${t.date.slice(0, 4)}`).join('\n')}\n\nRUNNERS-UP\n${runnerUps.map(t => `• ${t.name} (${t.ageGroup}) — ${t.date.slice(0, 4)}`).join('\n')}\n\nINDIVIDUAL AWARDS\n${db.awards.map(a => `• ${a.playerName} — ${a.award} (${a.event})`).join('\n')}\n\nBelieve & Achieve.`;
}

/* ════════════ INVENTORY ════════════ */
function renderInventory() {
  const low = db.inventory.filter(i => i.stock <= i.lowAt);
  $('#lowStockBanner').innerHTML = low.length ? `<div class="low-stock">⚠️ Reorder soon: ${low.map(i => `${esc(i.name)} (${i.stock} ${esc(i.unit)})`).join(' · ')}</div>` : '';
  $('#inventoryGrid').innerHTML = db.inventory.map(i => `
    <div class="card inv-item" style="${i.stock <= i.lowAt ? 'border-color:#f3c1bd' : ''}">
      <div class="card-head" style="margin:0"><h4>${esc(i.name)}</h4><span class="chip ${i.stock <= i.lowAt ? 'red' : 'green'}">${i.stock <= i.lowAt ? 'LOW' : 'OK'}</span></div>
      <div class="pc-meta"><span class="chip">${esc(i.category)}</span><span class="chip">${esc(i.vendor)}</span></div>
      <div class="inv-stock"><b>${i.stock}</b><span class="muted" style="margin:0">${esc(i.unit)} in stock · low at ${i.lowAt}</span></div>
      <div class="muted" style="font-size:.7rem">Last purchase ${fmtDate(i.lastPurchase)} · ${fmtINR(i.cost)} / ${esc(i.unit.replace(/s$/, ''))}</div>
      <div style="display:flex;gap:8px;margin-top:auto">
        <button class="btn small ghost" data-action="issue-stock" data-id="${i.id}">− Issue</button>
        <button class="btn small primary" data-action="restock" data-id="${i.id}">+ Restock</button>
      </div>
    </div>`).join('');
}
function issueModal(itemId) {
  const item = db.inventory.find(i => i.id === itemId); if (!item) return;
  openModal(`Issue — ${item.name}`, `
    <form id="issueForm" class="form-grid">
      <label class="fld">Quantity *<input class="input" type="number" name="qty" min="1" max="${item.stock}" value="1" required /></label>
      <label class="fld">To batch<select class="input" name="batchId">${db.batches.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></label>
      <label class="fld full">Note<input class="input" name="note" placeholder="e.g. balls for Sunday session" /></label>
    </form>`,
    `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-issue" data-id="${item.id}">Issue (stock ${item.stock})</button>`);
}

/* ════════════ MATERIALS ════════════ */
const MATERIAL_ICON = { video: '🎬', pdf: '📄', image: '🖼️', link: '🔗' };
function renderMaterials() {
  const q = ($('#materialSearch').value || '').toLowerCase();
  const skill = $('#materialSkillFilter').value;
  const myBatchIds = new Set(myBatches().map(b => b.id));
  let list = db.materials.filter(m => !m.batchId || myBatchIds.has(m.batchId) || session.role === 'admin');
  if (q) list = list.filter(m => (m.title + ' ' + m.note).toLowerCase().includes(q));
  if (skill) list = list.filter(m => m.skill === skill);
  $('#materialsGrid').innerHTML = list.map(m => `
    <div class="card material-card">
      <div class="card-head" style="margin:0"><h4>${MATERIAL_ICON[m.type] || '🔗'} ${esc(m.title)}</h4></div>
      <div class="pc-meta"><span class="chip">${esc(m.skill)}</span>${m.batchId ? `<span class="chip">${esc(batchById(db, m.batchId)?.name || '')}</span>` : '<span class="chip green">All squads</span>'}</div>
      <p class="muted" style="margin:0">${esc(m.note)}</p>
      <div style="display:flex;gap:8px;margin-top:auto;flex-wrap:wrap">
        ${m.url ? `<a class="btn small primary" href="${esc(m.url)}" target="_blank" rel="noopener">Open →</a>` : `<button class="btn small ghost" data-action="material-print" data-id="${m.id}">🖨 Print sheet</button>`}
        ${session.role !== 'parent' ? `<button class="btn small ghost" data-action="material-assign" data-id="${m.id}">Assign to batch</button>` : ''}
      </div>
    </div>`).join('') || '<div class="empty">Nothing matches — add the first drill for this filter.</div>';
}

/* ════════════ ASSESSMENTS ════════════ */
function renderAssessments() {
  const sel = $('#assessPlayer');
  const prev = sel.value;
  const players = myPlayers();
  sel.innerHTML = players.map(p => `<option value="${p.id}">${esc(p.name)} · ${esc(p.squad)}</option>`).join('');
  if (prev && players.some(p => p.id === prev)) sel.value = prev;
  renderAssessmentDetail(sel.value || players[0]?.id);
}

function renderAssessmentDetail(pid) {
  if (!pid) { $('#assessPlayerCard').innerHTML = '<p class="muted">No players.</p>'; $('#skillRadar').innerHTML = ''; $('#assessmentHistory').innerHTML = ''; return; }
  const p = playerById(db, pid);
  const batch = batchById(db, p.batchId);
  $('#assessPlayerCard').innerHTML = `${avatarHTML(p)}<div style="margin-top:8px"><strong>${esc(p.name)}</strong><div class="muted">${esc(p.position)} · ${esc(batch.name)}</div><div class="muted">${p.goals} goals · ${p.assists} assists · ${p.motm} MOTM</div></div>`;
  $('#skillRadar').innerHTML = radarSVG(p.skills, { size: 240 });
  const latest = db.assessments.filter(a => a.playerId === pid).sort((a, b) => b.date.localeCompare(a.date))[0];
  $('#assessUpdated').textContent = latest ? 'Last logged ' + fmtDate(latest.date) : 'No tests logged yet';
  const beep = db.assessments.filter(a => a.playerId === pid && a.test === 'Beep test').sort((a, b) => a.date.localeCompare(b.date)).map(a => ({ label: a.date.slice(5), value: a.value }));
  const sprint = db.assessments.filter(a => a.playerId === pid && a.test === '30m sprint').sort((a, b) => a.date.localeCompare(b.date)).map(a => ({ label: a.date.slice(5), value: a.value }));
  $('#assessmentHistory').innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:6px 2px 0">
      <div><strong style="font-size:.75rem">Beep test (levels)</strong>${lineChartSVG(beep, { unit: ' lvl' })}</div>
      <div><strong style="font-size:.75rem">30m sprint (seconds)</strong>${lineChartSVG(sprint, { unit: 's' })}</div>
    </div>
    <table class="tbl" style="min-width:0;margin-top:8px"><thead><tr><th>Date</th><th>Test</th><th>Result</th><th>Note</th></tr></thead><tbody>
      ${db.assessments.filter(a => a.playerId === pid).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 30).map(a => `<tr><td>${fmtDate(a.date)}</td><td>${esc(a.test)}</td><td><strong>${a.value}${esc(a.unit)}</strong></td><td>${esc(a.note || '—')}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No assessments yet — log the first one.</td></tr>'}
    </tbody></table>`;
}

function addAssessmentModal() {
  const players = myPlayers();
  openModal('Log assessment', `
    <form id="addAssessmentForm" class="form-grid">
      <label class="fld full">Player<select class="input" name="playerId">${players.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
      <label class="fld">Type<select class="input" name="type" id="assessTypeSel"><option>Fitness</option><option>Skill rating</option><option>Match rating</option></select></label>
      <label class="fld" id="skillPickWrap" hidden>Skill<select class="input" name="skill"><option value="dribbling">Dribbling</option><option value="passing">Passing</option><option value="shooting">Shooting</option><option value="defending">Defending</option><option value="fitness">Fitness</option></select></label>
      <label class="fld">Test / match<input class="input" name="test" required placeholder="e.g. Beep test / vs Chaos XI" /></label>
      <label class="fld">Value *<input class="input" type="number" step="0.1" name="value" required placeholder="e.g. 7.5" /></label>
      <label class="fld">Unit<input class="input" name="unit" placeholder="level / s / /10 / /100" /></label>
      <label class="fld full">Note<input class="input" name="note" placeholder="Optional" /></label>
    </form>`,
    `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-assessment">Save</button>`);
  $('#assessTypeSel').addEventListener('change', (e) => { $('#skillPickWrap').hidden = e.target.value !== 'Skill rating'; });
}

function reportCardHTML(p) {
  const batch = batchById(db, p.batchId);
  const rows = db.assessments.filter(a => a.playerId === p.id).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  return `
    <div style="border-bottom:2px solid #7b0100;padding-bottom:10px;margin-bottom:12px">
      <h1 style="font-size:20px;margin:0">KAIZEN UNITED FC — PLAYER REPORT CARD</h1>
      <div style="font-size:11px;color:#6f6259">${esc(batch.name)} · Coach ${esc(batch.coachIds.map(id => coachById(db, id)?.name).join(' & '))} · ${esc(db.settings.season)} season · Believe &amp; Achieve</div>
    </div>
    <table>
      <tr><th>Name</th><td>${esc(p.name)}</td></tr>
      <tr><th>Position / Foot</th><td>${esc(p.position)} · ${esc(p.foot)}</td></tr>
      <tr><th>Age group</th><td>${esc(p.ageGroup)}</td></tr>
      <tr><th>Season stats</th><td>${p.goals} goals · ${p.assists} assists · ${p.motm} Player of the Match · ${p.cleanSheets} clean sheets</td></tr>
      <tr><th>Skills /100</th><td>Dribbling ${p.skills.dribbling} · Passing ${p.skills.passing} · Shooting ${p.skills.shooting} · Defending ${p.skills.defending} · Fitness ${p.skills.fitness}</td></tr>
    </table>
    <h3 style="margin:14px 0 4px;font-size:13px">Recent assessments</h3>
    <table><thead><tr><th>Date</th><th>Test</th><th>Result</th></tr></thead><tbody>${rows.map(a => `<tr><td>${fmtDate(a.date)}</td><td>${esc(a.test)}</td><td>${a.value}${esc(a.unit)}</td></tr>`).join('') || '<tr><td colspan="3">No assessments logged.</td></tr>'}</tbody></table>
    <p style="margin-top:18px;font-size:11px">Coach's note: Keep the standards. Train hard, eat clean, sleep well. — Kaizen United FC</p>
    <p style="margin-top:26px;font-size:10px;color:#6f6259">Parent signature ______________________ · Coach signature ______________________</p>`;
}

/* ════════════ COMMUNICATE ════════════ */
const WA_TEMPLATES = [
  { label: '💳 Fee reminder', text: 'Namaste! This is a gentle reminder that December fees are due by the 5th. UPI: kaizenunited@okhdfcbank · or pay cash at the venue. Thank you 🙏 — Kaizen United FC' },
  { label: '⚽ Match reminder', text: 'Match reminder: Kaizen United vs OPPONENT on DATE at TIME, VENUE. Bring boots, shin pads and water. Report 15 minutes early. — Coach, Kaizen United FC' },
  { label: '🌧️ Session moved', text: 'Session shifted today: new time TIMING, same ground. If it rains we move to the covered turf. Parents, please confirm receipt. — Kaizen United FC' },
  { label: '🚨 Emergency', text: 'URGENT: Today\'s session is CANCELLED / ground changed to VENUE due to REASON. Refunds / rescheduling will be handled at the next session. — Kaizen United FC' },
  { label: '🏆 Winner!', text: '🏆 CHAMPIONS! Kaizen United lifts the TROPHY. Training as usual on DAY. Come celebrate at the ground on DATE. Believe & Achieve!' },
];
function renderCommunicate() {
  const aud = $('#announceAudience');
  const prev = aud.value;
  const batches = myBatches();
  aud.innerHTML = `<option value="all">All parents & players (${myPlayers().length})</option>` + batches.map(b => `<option value="${b.id}">${esc(b.name)} (${db.players.filter(p => p.batchId === b.id).length})</option>`).join('');
  if (prev) aud.value = prev;
  $('#waTemplates').innerHTML = WA_TEMPLATES.map((t, i) => `<button class="btn small ghost" data-action="wa-template" data-idx="${i}">${t.label}</button>`).join('');
  renderAnnouncementLog();
  if (session.role === 'parent') {
    $('.compose-card').style.display = session.role === 'parent' ? 'none' : '';
  }
}
function renderAnnouncementLog() {
  $('#announcementLog').innerHTML = [...db.announcements].reverse().slice(0, 12).map(a => `<div class="ann-item">${esc(a.message)}<small>${fmtDate(a.date)} · ${esc(a.audience)} · via ${esc(a.via)}</small></div>`).join('') || '<p class="muted">No announcements yet.</p>';
}
function announcementRecipients() {
  const aud = $('#announceAudience').value;
  const players = aud === 'all' ? myPlayers() : db.players.filter(p => p.batchId === aud);
  return players;
}

/* ════════════ PARENT: MY FEES ════════════ */
function renderMyFees() {
  const child = playerById(db, session.childId); if (!child) return;
  const fees = db.transactions.filter(t => t.playerId === child.id && t.category === 'Fees').sort((a, b) => b.date.localeCompare(a.date));
  const paidTotal = sum(fees, f => f.amount);
  const due = playerDues(child.id);
  const paidThisMonth = fees.some(f => monthKeyOf(f.date) === thisMonth());
  $('#myFeeStats').innerHTML = `
    <div class="stat-tile ${paidThisMonth ? 'green' : 'red'}"><div class="st-label">${monthName(thisMonth())} fee</div><div class="st-value">${paidThisMonth ? 'Paid ✓' : fmtINR(batchById(db, child.batchId).fee)}</div><div class="st-sub">${paidThisMonth ? 'Receipt below' : 'Due by the ' + db.settings.feeDueDay + 'th'}</div></div>
    <div class="stat-tile ${due > 0 ? 'red' : 'green'}"><div class="st-label">Total outstanding</div><div class="st-value">${fmtINR(due)}</div><div class="st-sub">${due > 0 ? 'Jul–Dec 2026' : 'All clear 🎉'}</div></div>
    <div class="stat-tile"><div class="st-label">Paid (all time)</div><div class="st-value">${fmtINR(paidTotal)}</div><div class="st-sub">${fees.length} payments</div></div>`;
  $('#myFeeTable').innerHTML = `<table class="tbl"><thead><tr><th>Date</th><th>Note</th><th>Mode</th><th class="num">Amount</th><th></th></tr></thead><tbody>
    ${fees.map(f => `<tr><td>${fmtDate(f.date)}</td><td>${esc(f.note)}</td><td>${esc(f.mode)}</td><td class="num">${fmtINR(f.amount)}</td><td><button class="btn small ghost" data-action="receipt" data-id="${f.id}">🧾 Receipt</button></td></tr>`).join('') || '<tr><td colspan="5" class="muted">No payments yet.</td></tr>'}
  </tbody></table>`;
  $('#parentUpi').textContent = db.settings.upiId;
}
