/* Kaizen United FC — Club Manager · views A (dashboard, players, people, ops) */
'use strict';

/* ════════════ DASHBOARD ════════════ */
function renderDashboard() {
  const root = $('#view-dashboard');
  if (session.role === 'parent') return renderParentDashboard(root);
  if (session.role === 'coach') return renderCoachDashboard(root);
  renderAdminDashboard(root);
}

function renderAdminDashboard(root) {
  const today = todayISO(), mk = thisMonth();
  const todayTx = db.transactions.filter(t => t.date === today);
  const monthTx = db.transactions.filter(t => monthKeyOf(t.date) === mk);
  const collectedToday = sum(todayTx.filter(t => t.type === 'income'), t => t.amount);
  const monthIncome = sum(monthTx.filter(t => t.type === 'income'), t => t.amount);
  const monthExpense = sum(monthTx.filter(t => t.type === 'expense'), t => t.amount);
  const outstanding = computeOutstanding();
  const pendingLeaves = db.leaves.filter(l => l.status === 'pending').length;
  const upcoming = db.matches.filter(m => m.status === 'scheduled').sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  const todayBatches = db.batches; // admin sees all
  const lowStock = db.inventory.filter(i => i.stock <= i.lowAt);
  const attendanceToday = Object.keys(db.attendance).filter(k => k.endsWith('|' + today)).length;

  root.innerHTML = `
    <div class="dash-hero">
      <img src="icons/icon-512.png" alt="KUFC crest" />
      <div>
        <h3>Good ${now().getHours() < 12 ? 'morning' : now().getHours() < 17 ? 'afternoon' : 'evening'}, Admin 👋</h3>
        <p>${fmtDate(today)} · ${db.settings.season} season · ${db.players.length} players across ${db.batches.length} batches</p>
      </div>
    </div>

    <div class="stat-row">
      <div class="stat-tile"><div class="st-label">Collected today</div><div class="st-value">${fmtINR(collectedToday)}</div><div class="st-sub">${todayTx.filter(t => t.type === 'income').length} entries · ${fmtDay(today).wd}</div></div>
      <div class="stat-tile green"><div class="st-label">Collected — ${monthName(mk)}</div><div class="st-value">${fmtINR(monthIncome)}</div><div class="st-sub">vs ${fmtINR(monthExpense)} spent</div></div>
      <div class="stat-tile red"><div class="st-label">Outstanding dues</div><div class="st-value">${fmtINR(outstanding.total)}</div><div class="st-sub">${outstanding.list.length} players owe · oldest since July</div></div>
      <div class="stat-tile maroon"><div class="st-label">Net this month</div><div class="st-value">${fmtINR(monthIncome - monthExpense)}</div><div class="st-sub">${monthIncome - monthExpense >= 0 ? 'In the green ✔' : 'Spending > income'}</div></div>
    </div>

    <div class="dash-grid">
      <div class="card">
        <div class="card-head"><h4>⏰ Today's sessions</h4><span class="chip">${attendanceToday}/${todayBatches.length} batches marked</span></div>
        ${todayBatches.map(b => {
          const g = groundById(db, b.groundId);
          const coaches = b.coachIds.map(id => coachById(db, id)?.name.split(' ')[0]).filter(Boolean).join(', ');
          const marked = db.attendance[b.id + '|' + today];
          const present = marked ? Object.values(marked).filter(v => v === 'P').length : null;
          const size = db.players.filter(p => p.batchId === b.id).length;
          return `<div class="list-item">
            <div class="li-time">${esc(b.time.split('–')[0].trim())}</div>
            <div class="li-main"><strong>${esc(b.name)}</strong><small>${esc(b.days)} · ${esc(g ? g.name : '')} · Coach ${esc(coaches)}</small></div>
            ${present === null ? `<button class="btn small ghost" data-nav="attendance">Mark →</button>` : `<span class="chip green">${present}/${size} in</span>`}
          </div>`;
        }).join('')}
      </div>

      <div>
        <div class="card">
          <div class="card-head"><h4>📅 Next 7 days</h4><button class="btn small ghost" data-nav="matches">All matches →</button></div>
          ${upcoming.length ? upcoming.map(m => {
            const fd = fmtDay(m.date);
            return `<div class="list-item"><div class="li-time">${fd.d} ${fd.mon}</div><div class="li-main"><strong>${esc(m.competition)} — v ${esc(m.opponent)}</strong><small>${fd.wd} · ${esc(m.time)} · ${esc(m.venue)}</small></div></div>`;
          }).join('') : '<p class="muted">Nothing scheduled — add the next fixture from Matches.</p>'}
        </div>

        <div class="card">
          <div class="card-head"><h4>🚨 Alerts</h4></div>
          <div class="list-item"><div class="li-main"><strong>${pendingLeaves} leave request${pendingLeaves === 1 ? '' : 's'} waiting</strong><small>Approve from the Leaves queue</small></div><button class="btn small ghost" data-nav="leaves">Review →</button></div>
          <div class="list-item"><div class="li-main"><strong>${outstanding.list.length} fee reminder${outstanding.list.length === 1 ? '' : 's'} pending</strong><small>${fmtINR(outstanding.total)} total dues</small></div><button class="btn small ghost" data-nav="finance">Chase →</button></div>
          <div class="list-item"><div class="li-main"><strong>${lowStock.length} low-stock item${lowStock.length === 1 ? '' : 's'}</strong><small>${lowStock.slice(0, 3).map(i => i.name).join(' · ') || 'Kit room is stocked'}</small></div><button class="btn small ghost" data-nav="inventory">Stock →</button></div>
        </div>

        <div class="card">
          <div class="card-head"><h4>⚡ Quick actions</h4></div>
          <div class="quick-actions">
            <button class="quick-action" data-action="qa-attendance"><span>✅</span>Mark attendance</button>
            <button class="quick-action" data-action="qa-fee"><span>💳</span>Record fee</button>
            <button class="quick-action" data-action="qa-player"><span>👦</span>Add player</button>
            <button class="quick-action" data-action="qa-expense"><span>🧾</span>Add expense</button>
            <button class="quick-action" data-action="qa-match"><span>⚽</span>Add result</button>
            <button class="quick-action" data-action="qa-announce"><span>📢</span>Announce</button>
          </div>
        </div>
      </div>
    </div>`;
}

function renderCoachDashboard(root) {
  const today = todayISO();
  const batches = myBatches();
  const players = myPlayers();
  const upcoming = db.matches.filter(m => m.status === 'scheduled' && batches.some(b => b.id === m.batchId)).sort((a, b) => a.date.localeCompare(b.date)).slice(0, 4);
  root.innerHTML = `
    <div class="dash-hero">
      <img src="icons/icon-512.png" alt="KUFC crest" />
      <div><h3>Coach ${esc(coachById(db, session.coachId)?.name || '')} — your day</h3>
      <p>${fmtDate(today)} · ${batches.length} batches · ${players.length} players in your care</p></div>
    </div>
    <div class="stat-row">
      <div class="stat-tile"><div class="st-label">My batches today</div><div class="st-value">${batches.length}</div><div class="st-sub">${batches.map(b => b.time.split('–')[0].trim()).join(' · ')}</div></div>
      <div class="stat-tile maroon"><div class="st-label">My players</div><div class="st-value">${players.length}</div><div class="st-sub">Across ${batches.map(b => b.squad).join(' & ')}</div></div>
      <div class="stat-tile green"><div class="st-label">Wins (season)</div><div class="st-value">${db.matches.filter(m => m.status === 'completed' && m.result === 'W' && batches.some(b => b.id === m.batchId)).length}</div><div class="st-sub">Keep building the habit</div></div>
    </div>
    <div class="card"><div class="card-head"><h4>⚽ Your upcoming fixtures</h4><button class="btn small ghost" data-nav="matches">Matches →</button></div>
      ${upcoming.map(m => `<div class="list-item"><div class="li-time">${fmtDay(m.date).d} ${fmtDay(m.date).mon}</div><div class="li-main"><strong>${esc(m.competition)} v ${esc(m.opponent)}</strong><small>${fmtDate(m.date)} · ${esc(m.time)} · ${esc(m.venue)}</small></div></div>`).join('') || '<p class="muted">No fixtures scheduled.</p>'}
    </div>
    <div class="card"><div class="card-head"><h4>⚡ Quick actions</h4></div>
      <div class="quick-actions">
        <button class="quick-action" data-nav="attendance"><span>✅</span>Mark attendance</button>
        <button class="quick-action" data-nav="assessments"><span>📈</span>Log assessment</button>
        <button class="quick-action" data-nav="materials"><span>📚</span>Assign drill</button>
        <button class="quick-action" data-action="qa-announce"><span>📢</span>Announce</button>
      </div>
    </div>`;
}

function renderParentDashboard(root) {
  const child = playerById(db, session.childId);
  if (!child) { root.innerHTML = '<div class="empty">No child linked.</div>'; return; }
  const batch = batchById(db, child.batchId);
  const today = todayISO(), mk = thisMonth();
  const myAtt = attendanceSummaryFor(child.id);
  const paidThisMonth = db.transactions.some(t => t.type === 'income' && t.category === 'Fees' && t.playerId === child.id && monthKeyOf(t.date) === mk);
  const dues = playerDues(child.id);
  const nextMatch = db.matches.filter(m => m.status === 'scheduled' && m.batchId === child.batchId).sort((a, b) => a.date.localeCompare(b.date))[0];
  const lastResult = db.matches.filter(m => m.status === 'completed' && m.batchId === child.batchId).sort((a, b) => b.date.localeCompare(a.date))[0];
  const msgs = db.announcements.slice(-3).reverse();

  root.innerHTML = `
    <div class="dash-hero"><img src="icons/icon-512.png" alt="KUFC crest" />
      <div><h3>${esc(child.name)}</h3><p>${esc(batch.name)} · Coach ${esc(batch.coachIds.map(id => coachById(db, id)?.name.split(' ')[0]).join(' & '))} · ${esc(db.settings.venue.split(',')[0])}</p></div>
    </div>
    <div class="stat-row">
      <div class="stat-tile green"><div class="st-label">Attendance</div><div class="st-value">${myAtt.pct}%</div><div class="st-sub">${myAtt.present} present / ${myAtt.total} marked</div></div>
      <div class="stat-tile ${paidThisMonth ? 'green' : 'red'}"><div class="st-label">${monthName(mk)} fee</div><div class="st-value">${paidThisMonth ? 'Paid ✓' : fmtINR(dues)}</div><div class="st-sub">${paidThisMonth ? 'Thank you!' : 'Due by the ' + db.settings.feeDueDay + 'th'}</div></div>
      <div class="stat-tile maroon"><div class="st-label">Goals · MOTM</div><div class="st-value">${child.goals} · ${child.motm}</div><div class="st-sub">${child.assists} assists this season</div></div>
    </div>
    <div class="card"><div class="card-head"><h4>📅 Next match</h4></div>
      ${nextMatch ? `<div class="list-item"><div class="li-time">${fmtDay(nextMatch.date).d} ${fmtDay(nextMatch.date).mon}</div><div class="li-main"><strong>${esc(nextMatch.competition)} v ${esc(nextMatch.opponent)}</strong><small>${fmtDate(nextMatch.date)} · ${esc(nextMatch.time)} · ${esc(nextMatch.venue)}</small></div></div>` : '<p class="muted">No match scheduled yet — enjoy the break.</p>'}
      ${lastResult ? `<p class="muted" style="margin-top:8px">Last result: <strong>${lastResult.ourGoals}–${lastResult.oppGoals} vs ${esc(lastResult.opponent)}</strong> (${lastResult.result === 'W' ? 'Won 🏆' : lastResult.result === 'L' ? 'Lost' : 'Drew'})</p>` : ''}
    </div>
    <div class="card"><div class="card-head"><h4>💬 Latest from the club</h4><button class="btn small ghost" data-nav="communicate">All messages →</button></div>
      ${msgs.map(m => `<div class="ann-item">${esc(m.message)}<small>${fmtDate(m.date)} · ${esc(m.audience)}</small></div>`).join('')}
    </div>
    <button class="btn gold block" data-nav="assessments" style="margin-top:6px">📈 View ${esc(child.name.split(' ')[0])}'s report card</button>`;
}

function attendanceSummaryFor(playerId) {
  let present = 0, total = 0;
  Object.entries(db.attendance).forEach(([key, marks]) => {
    if (key.split('|')[1].slice(0, 7) !== thisMonth()) return;
    if (marks[playerId]) { total++; if (marks[playerId] === 'P') present++; }
  });
  return { present, total, pct: total ? Math.round((present / total) * 100) : 100 };
}

/* ════════════ PLAYERS ════════════ */
const squadOptions = () => [...new Set(db.batches.map(b => b.squad))];
function renderPlayers() {
  const q = ($('#playerSearch').value || '').toLowerCase();
  const squad = $('#playerSquadFilter').value;
  const ageGroup = $('#playerAgeFilter').value;
  let list = myPlayers();
  if (q) list = list.filter(p => [p.name, p.parent, p.position, p.squad].join(' ').toLowerCase().includes(q));
  if (squad) list = list.filter(p => p.squad === squad);
  if (ageGroup) list = list.filter(p => p.ageGroup === ageGroup);
  $('#playerSquadFilter').innerHTML = '<option value="">All squads</option>' + squadOptions().map(s => `<option ${s === squad ? 'selected' : ''}>${esc(s)}</option>`).join('');
  $('#playerAgeFilter').innerHTML = '<option value="">All age groups</option>' + [...new Set(db.batches.map(b => b.ageGroup))].map(s => `<option ${s === ageGroup ? 'selected' : ''}>${esc(s)}</option>`).join('');
  $('#playersGrid').innerHTML = list.length ? list.map(p => `
    <article class="player-card" data-action="open-player" data-id="${p.id}" tabindex="0" role="button" aria-label="Open profile of ${esc(p.name)}">
      <div class="pc-top">${avatarHTML(p)}<div><strong>${esc(p.name)}</strong><small>${esc(p.position)} · ${esc(p.foot)} foot</small></div></div>
      <div class="pc-meta"><span class="chip">${esc(p.squad)}</span><span class="chip">${esc(p.ageGroup)}</span></div>
      <div class="pc-stats"><div><b>${p.goals}</b><span>Goals</span></div><div><b>${p.assists}</b><span>Assists</span></div><div><b>${p.motm}</b><span>MOTM</span></div></div>
    </article>`).join('') : '<div class="empty">No players match. Clear the filters or add a new player.</div>';
}

function openPlayerProfile(id, tab) {
  const p = playerById(db, id); if (!p) return;
  const batch = batchById(db, p.batchId);
  const due = playerDues(p.id);
  const fees = db.transactions.filter(t => t.playerId === p.id && t.category === 'Fees').sort((a, b) => b.date.localeCompare(a.date));
  const tabs = [['overview', 'Overview'], ['development', 'Development'], ['performance', 'Performance'], ['fees', 'Fees']];
  const active = tab || 'overview';
  openModal(p.name, `
    <div class="profile-hero">${avatarHTML(p)}
      <div><strong style="font-size:1.1rem">${esc(p.name)}</strong><div class="muted">${esc(p.position)} · ${esc(p.squad)} · ${esc(p.ageGroup)}</div><div class="muted">DOB ${fmtDate(p.dob)} · Joined ${fmtDate(p.joined)}</div></div>
    </div>
    <div class="profile-tabs">${tabs.map(([k, l]) => `<button class="ptab ${k === active ? 'active' : ''}" data-action="ptab" data-tab="${k}" data-id="${p.id}">${l}</button>`).join('')}</div>
    <div id="ptab-body">${profileTabHTML(p, batch, due, fees, active)}</div>
  `, `<button class="btn ghost" data-action="wa-parent" data-id="${p.id}">📲 Message parent</button>
      ${session.role === 'admin' ? `<button class="btn danger" data-action="remove-player" data-id="${p.id}">Remove</button>` : ''}`);
}

function profileTabHTML(p, batch, due, fees, tab) {
  if (tab === 'development') {
    return `
      <div class="radar-wrap">${radarSVG(p.skills, { size: 220 })}</div>
      ${['dribbling', 'passing', 'shooting', 'defending', 'fitness'].map(k => `
        <div class="skill-bar"><span>${k[0].toUpperCase() + k.slice(1)}</span><div class="bar"><i style="width:${p.skills[k]}%"></i></div><b>${p.skills[k]}</b></div>`).join('')}
      ${session.role !== 'parent' ? `<p class="muted" style="margin-top:8px">Coach updates ratings monthly — log them from <strong>Assessments → Skill rating</strong>.</p>` : ''}`;
  }
  if (tab === 'performance') {
    return `
      <div class="stat-row" style="margin-bottom:10px">
        <div class="stat-tile"><div class="st-label">Goals</div><div class="st-value">${p.goals}</div></div>
        <div class="stat-tile"><div class="st-label">Assists</div><div class="st-value">${p.assists}</div></div>
        <div class="stat-tile maroon"><div class="st-label">MOTM</div><div class="st-value">${p.motm}</div></div>
        <div class="stat-tile green"><div class="st-label">Clean sheets</div><div class="st-value">${p.cleanSheets}</div></div>
      </div>
      <h4 style="margin:12px 0 6px;font-size:.85rem">Match ratings</h4>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Match</th><th>Rating</th><th>Note</th></tr></thead><tbody>
        ${db.assessments.filter(a => a.playerId === p.id && a.type === 'Match rating').sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8).map(a => `<tr><td>${fmtDate(a.date)}</td><td>${esc(a.test)}</td><td><strong>${a.value}</strong>${esc(a.unit)}</td><td>${esc(a.note)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No rated matches yet.</td></tr>'}
      </tbody></table></div>`;
  }
  if (tab === 'fees') {
    return `
      <div class="stat-row" style="margin-bottom:10px">
        <div class="stat-tile ${due > 0 ? 'red' : 'green'}"><div class="st-label">Outstanding</div><div class="st-value">${fmtINR(due)}</div></div>
        <div class="stat-tile"><div class="st-label">Monthly fee</div><div class="st-value">${fmtINR(batch.fee)}</div></div>
        <div class="stat-tile green"><div class="st-label">Paid (all time)</div><div class="st-value">${fmtINR(sum(fees, f => f.amount))}</div></div>
      </div>
      <div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Note</th><th>Mode</th><th class="num">Amount</th></tr></thead><tbody>
        ${fees.map(f => `<tr><td>${fmtDate(f.date)}</td><td>${esc(f.note)}</td><td>${esc(f.mode)}</td><td class="num">${fmtINR(f.amount)}</td></tr>`).join('') || '<tr><td colspan="4" class="muted">No payments recorded yet.</td></tr>'}
      </tbody></table></div>`;
  }
  // overview
  return `
    <dl class="info-grid">
      <div><dt>Full name</dt><dd>${esc(p.name)}</dd></div>
      <div><dt>Age group</dt><dd>${esc(p.ageGroup)}</dd></div>
      <div><dt>Position</dt><dd>${esc(p.position)}</dd></div>
      <div><dt>Preferred foot</dt><dd>${esc(p.foot)}</dd></div>
      <div><dt>Parent / Guardian</dt><dd>${esc(p.parent)}</dd></div>
      <div><dt>WhatsApp</dt><dd>+91 ${esc(p.phone)}</dd></div>
      <div><dt>Address</dt><dd>${esc(p.address)}</dd></div>
      <div><dt>Batch</dt><dd>${esc(batch.name)} (${esc(batch.days)}, ${esc(batch.time)})</dd></div>
    </dl>
    <h4 style="margin:14px 0 6px;font-size:.85rem">Medical &amp; documents</h4>
    <dl class="info-grid">
      <div><dt>Injuries</dt><dd>${esc(p.medical.injuries || 'None recorded')}</dd></div>
      <div><dt>Allergies</dt><dd>${esc(p.medical.allergies)}</dd></div>
      <div><dt>Emergency contact</dt><dd>${esc(p.medical.emergency)}</dd></div>
      <div><dt>Aadhaar</dt><dd>${esc(p.docs.aadhaar)}</dd></div>
      <div><dt>Birth certificate</dt><dd>${esc(p.docs.birthCert)}</dd></div>
      <div><dt>Medical fitness</dt><dd>${esc(p.docs.fitness)}</dd></div>
    </dl>`;
}

function playerDues(playerId) {
  const p = playerById(db, playerId); if (!p) return 0;
  const fee = batchById(db, p.batchId).fee;
  let due = 0;
  ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'].forEach(mk => {
    const paid = db.transactions.some(t => t.type === 'income' && t.category === 'Fees' && t.playerId === playerId && monthKeyOf(t.date) === mk);
    if (!paid) due += fee;
  });
  return due;
}

function computeOutstanding() {
  const list = db.players.map(p => ({ player: p, amount: playerDues(p.id) })).filter(x => x.amount > 0).sort((a, b) => b.amount - a.amount);
  return { list, total: sum(list, x => x.amount) };
}

function addPlayerModal() {
  openModal('Add player', `
    <form id="addPlayerForm" class="form-grid">
      <label class="fld">Full name *<input class="input" name="name" required placeholder="e.g. Aarav Patil" /></label>
      <label class="fld">Date of birth *<input class="input" name="dob" type="date" required /></label>
      <label class="fld">Position<input class="input" name="position" placeholder="Striker / GK / Midfield…" /></label>
      <label class="fld">Preferred foot<select class="input" name="foot"><option>Right</option><option>Left</option><option>Both</option></select></label>
      <label class="fld">Batch *<select class="input" name="batchId" required>${db.batches.map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></label>
      <label class="fld">Parent / Guardian *<input class="input" name="parent" required placeholder="Father's / mother's name" /></label>
      <label class="fld">WhatsApp (10 digits) *<input class="input" name="phone" required pattern="[0-9]{10}" placeholder="98XXXXXXXX" /></label>
      <label class="fld">Area<input class="input" name="address" placeholder="Nigdi / Ravet / Akurdi…" /></label>
    </form>`,
    `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-player">Add player</button>`);
}

/* ════════════ COACHES ════════════ */
function renderCoaches() {
  $('#coachesGrid').innerHTML = db.coaches.map(c => `
    <div class="card">
      <div class="pc-top"><span class="avatar" style="background:linear-gradient(140deg,#560001,#7b0100)">${esc(initials(c.name))}</span>
        <div><strong>${esc(c.fullName)}</strong><small>${esc(c.role)}</small></div></div>
      <div class="pc-meta"><span class="chip">${esc(c.license.split('·')[0].trim())}</span><span class="chip green">★ ${c.rating}</span></div>
      <p class="muted" style="margin:6px 0 10px">${esc(c.spec)}</p>
      <div class="pc-stats" style="grid-template-columns:repeat(3,1fr)">
        <div><b>${fmtINR(c.salary)}</b><span>Salary</span></div>
        <div><b>${fmtINR(c.matchFee)}</b><span>Match fee</span></div>
        <div><b>${c.batches.length}</b><span>Batches</span></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:10px">
        <a class="btn small wa" href="${waLink(c.phone, 'Hi coach! — Kaizen United FC')}" target="_blank" rel="noopener">📲 WhatsApp</a>
        ${session.role === 'admin' ? `<button class="btn small ghost" data-action="coach-review" data-id="${c.id}">Review</button>` : ''}
      </div>
      <p class="muted" style="margin-top:8px;font-size:.72rem">“${esc(c.review)}”</p>
    </div>`).join('');
}

/* ════════════ GROUNDS ════════════ */
function renderGrounds() {
  const costs = groundCostRows();
  $('#groundsGrid').innerHTML = db.grounds.map(g => {
    const row = costs.find(r => r.ground.id === g.id);
    return `<div class="card">
      <div class="card-head"><h4>🏟️ ${esc(g.name)}</h4><span class="chip">${esc(g.surface)}</span></div>
      <p class="muted">${esc(g.address)}</p>
      <p class="muted">📞 ${esc(g.contact)}</p>
      <p class="muted">🕐 ${esc(g.booking)}</p>
      <div class="pc-stats" style="margin-top:8px"><div><b>${fmtINR(g.rentPerSession)}</b><span>/ session</span></div><div><b>${fmtINR(g.rentPerMonth)}</b><span>/ month</span></div><div><b>${row ? fmtINR(row.costPerPlayer) : '—'}</b><span>/ player / mo</span></div></div>
      <p class="muted" style="margin-top:8px;font-size:.72rem">${esc(g.notes)}</p>
    </div>`;
  }).join('');
}

/* ════════════ BATCHES ════════════ */
function renderBatches() {
  const list = myBatches();
  $('#batchesGrid').innerHTML = list.map(b => {
    const g = groundById(db, b.groundId);
    const roster = db.players.filter(p => p.batchId === b.id);
    const coaches = b.coachIds.map(id => coachById(db, id)?.name).filter(Boolean).join(' & ');
    const pct = Math.round((roster.length / b.capacity) * 100);
    return `<div class="card">
      <div class="card-head"><h4>${esc(b.name)}</h4><span class="chip ${pct >= 100 ? 'red' : 'green'}">${roster.length}/${b.capacity}</span></div>
      <div class="pc-meta"><span class="chip">${esc(b.ageGroup)}</span><span class="chip">${esc(b.days)}</span><span class="chip">${esc(b.time)}</span></div>
      <p class="muted">📍 ${esc(g ? g.name : '—')} · 🧑‍🏫 ${esc(coaches)}</p>
      <div class="ma-bar" style="margin:8px 0"><i style="width:${Math.min(pct, 100)}%;background:${pct >= 100 ? 'var(--red)' : 'var(--green)'}"></i></div>
      <div class="pc-stats"><div><b>${fmtINR(b.fee)}</b><span>Monthly fee</span></div><div><b>${fmtINR(b.fee * roster.length)}</b><span>Monthly book</span></div><div><b>${roster.length * 12}</b><span>Annual value</span></div></div>
      <button class="btn small ghost block" style="margin-top:10px" data-action="view-roster" data-id="${b.id}">View roster (${roster.length})</button>
    </div>`;
  }).join('');
}

/* ════════════ ATTENDANCE ════════════ */
function renderAttendanceView() {
  const batchSel = $('#attendBatch');
  const prev = batchSel.value;
  batchSel.innerHTML = myBatches().map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('');
  if (prev && myBatches().some(b => b.id === prev)) batchSel.value = prev;
  else if (session.role === 'parent') batchSel.value = playerById(db, session.childId)?.batchId || batchSel.value;
  const dateInput = $('#attendDate');
  if (!dateInput.value) dateInput.value = todayISO();
  renderAttendanceList();
  renderMonthlyAttendance();
}

function renderAttendanceList() {
  const batchId = $('#attendBatch').value, date = $('#attendDate').value || todayISO();
  const existing = db.attendance[batchId + '|' + date] || {};
  let players = db.players.filter(p => p.batchId === batchId);
  if (session.role === 'parent') players = players.filter(p => p.id === session.childId);
  if (session.role === 'parent') {
    // read-only history list
    $('#attendanceList').innerHTML = `<div class="card"><div class="card-head"><h4>${esc(playerById(db, session.childId)?.name)} — attendance history</h4></div>
      ${renderParentAttendanceHistory(session.childId)}</div>`;
    $('.attend-toolbar').style.display = 'none';
    return;
  }
  $('.attend-toolbar').style.display = '';
  $('#attendanceList').innerHTML = players.map(p => `
    <div class="attend-row" data-player="${p.id}">
      ${avatarHTML(p)}
      <div class="att-name"><strong>${esc(p.name)}</strong><small>${esc(p.position)} · ${esc(p.squad)}</small></div>
      <div class="att-toggle" role="group" aria-label="Mark ${esc(p.name)}">
        ${['P', 'L', 'A'].map(s => `<button type="button" class="${existing[p.id] === s ? 'on-' + s : ''}" data-mark="${s}" data-player="${p.id}" aria-pressed="${existing[p.id] === s}">${s === 'P' ? '✔' : s === 'L' ? 'L' : '✘'}</button>`).join('')}
      </div>
    </div>`).join('') || '<div class="empty">No players in this batch yet.</div>';
}

function renderParentAttendanceHistory(playerId) {
  const rows = Object.entries(db.attendance).filter(([k]) => k.split('|')[1].slice(0, 7) === thisMonth())
    .flatMap(([k, marks]) => marks[playerId] ? [{ date: k.split('|')[1], status: marks[playerId] }] : [])
    .sort((a, b) => b.date.localeCompare(a.date));
  return rows.length ? `<div class="table-wrap"><table class="tbl"><thead><tr><th>Date</th><th>Status</th></tr></thead><tbody>${rows.map(r => `<tr><td>${fmtDate(r.date)}</td><td>${r.status === 'P' ? '<span class="chip green">Present</span>' : r.status === 'L' ? '<span class="chip amber">Late</span>' : '<span class="chip red">Absent</span>'}</td></tr>`).join('')}</tbody></table></div>`
    : '<p class="muted">No sessions marked yet this month. The coach marks attendance after each session — check back tonight.</p>';
}

function renderMonthlyAttendance() {
  const mk = $('#attendDate').value ? $('#attendDate').value.slice(0, 7) : thisMonth();
  $('#attendMonthLabel').textContent = monthName(mk);
  const players = myPlayers();
  $('#monthlyAttendance').innerHTML = players.map(p => {
    let present = 0, total = 0;
    Object.entries(db.attendance).forEach(([k, marks]) => { if (k.split('|')[1].slice(0, 7) !== mk) return; if (marks[p.id]) { total++; if (marks[p.id] === 'P') present++; } });
    const pct = total ? Math.round((present / total) * 100) : 0;
    const cls = !total ? '' : pct >= 80 ? '' : pct >= 60 ? 'mid' : 'low';
    return `<div class="ma-row"><span>${esc(p.name)}</span><div class="ma-bar ${cls}"><i style="width:${total ? pct : 0}%"></i></div><b>${total ? pct + '%' : '—'}</b></div>`;
  }).join('');
}

function saveAttendance() {
  const batchId = $('#attendBatch').value, date = $('#attendDate').value || todayISO();
  const marks = {};
  $$('#attendanceList .att-toggle').forEach(group => {
    const pid = group.closest('.attend-row').dataset.player;
    const on = group.querySelector('button[class^="on-"]');
    if (on) marks[pid] = on.dataset.mark;
  });
  if (!Object.keys(marks).length) { toast('Tap P / L / A for at least one player first.'); return; }
  db.attendance[batchId + '|' + date] = marks;
  save();
  const absent = Object.entries(marks).filter(([, v]) => v === 'A').map(([k]) => k);
  const late = Object.entries(marks).filter(([, v]) => v === 'L').map(([k]) => k);
  renderMonthlyAttendance();
  renderDashboard();
  const affected = [...absent.map(id => [id, 'absent']), ...late.map(id => [id, 'late'])];
  if (affected.length) {
    openModal('Attendance saved ✔ — notify parents?', `
      <p class="muted">Tap to open WhatsApp for each parent (the message is pre-filled):</p>
      ${affected.map(([pid, kind]) => { const p = playerById(db, pid); return `<div class="list-item"><div class="li-main"><strong>${esc(p.name)}</strong><small>${kind === 'absent' ? 'Absent' : 'Late'} today</small></div><button class="btn small wa" data-action="wa-absence" data-id="${p.id}" data-kind="${kind}">📲 Notify</button></div>`; }).join('')}
    `, '<button class="btn primary" data-close-modal>Done</button>');
  } else {
    toast('Attendance saved — full house today! 🏟️');
  }
}

/* ════════════ LEAVES ════════════ */
function renderLeaves() {
  const mine = session.role === 'parent';
  const list = [...db.leaves].sort((a, b) => (b.appliedOn || '').localeCompare(a.appliedOn || '')).filter(l => !mine || l.playerId === session.childId);
  const pending = list.filter(l => l.status === 'pending').length;
  $('#leaveSummary').innerHTML = `
    <div class="stat-tile"><div class="st-label">Pending</div><div class="st-value">${pending}</div></div>
    <div class="stat-tile green"><div class="st-label">Approved</div><div class="st-value">${list.filter(l => l.status === 'approved').length}</div></div>
    <div class="stat-tile red"><div class="st-label">Rejected</div><div class="st-value">${list.filter(l => l.status === 'rejected').length}</div></div>`;
  $('#leavesList').innerHTML = `<table class="tbl"><thead><tr><th>Player</th><th>Dates</th><th>Reason</th><th>Status</th>${mine ? '' : '<th></th>'}</tr></thead><tbody>
    ${list.map(l => { const p = playerById(db, l.playerId); const badge = l.status === 'pending' ? '<span class="chip amber">Pending</span>' : l.status === 'approved' ? '<span class="chip green">Approved</span>' : '<span class="chip red">Rejected</span>';
      return `<tr><td>${esc(p ? p.name : '—')}</td><td>${fmtDate(l.from)}${l.to !== l.from ? ' → ' + fmtDate(l.to) : ''}</td><td>${esc(l.reason)}</td><td>${badge}</td>
      ${mine ? '' : (l.status === 'pending' ? `<td style="white-space:nowrap"><button class="btn small primary" data-action="leave-approve" data-id="${l.id}">Approve</button> <button class="btn small ghost" data-action="leave-reject" data-id="${l.id}">Reject</button></td>` : '<td></td>')}</tr>`; }).join('') || '<tr><td colspan="5" class="muted">No leave requests.</td></tr>'}
  </tbody></table>`;
  loadLeaveRequests();
}

function addLeaveModal() {
  const players = session.role === 'parent' ? [playerById(db, session.childId)] : db.players;
  openModal('Apply for leave', `
    <form id="addLeaveForm" class="form-grid">
      <label class="fld full">Player<select class="input" name="playerId">${players.map(p => `<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></label>
      <label class="fld">From<input class="input" name="from" type="date" required value="${todayISO()}" /></label>
      <label class="fld">To<input class="input" name="to" type="date" required value="${todayISO()}" /></label>
      <label class="fld full">Reason *<textarea class="input" name="reason" rows="2" required placeholder="e.g. Exam, family function, injury…"></textarea></label>
    </form>`,
  `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-leave">Submit request</button>`);
}

/* ════════════ LEAVE REQUESTS (parent → staff mailbox) ════════════ */
/* Parents have NO write access to the club ledger (Firestore rules).
   Their leave request goes to its own collection; staff approve it into db.leaves. */
async function submitLeave() {
  const f = $('#addLeaveForm'); if (!f.reportValidity()) return;
  const v = Object.fromEntries(new FormData(f).entries());
  if (!session || session.role !== 'parent') {
    db.leaves.push({ id: uid('l'), playerId: v.playerId, from: v.from, to: v.to, reason: v.reason.trim(), status: 'pending', appliedOn: todayISO() });
    save(); closeModal(); renderLeaves(); renderDashboard(); toast('Leave request submitted — coach/admin will review.');
    return;
  }
  const cloud = window.KUFC_CLOUD;
  if (!cloud) { toast('⚠️ No cloud connection — leave request not sent. Try again when online.'); return; }
  try {
    const id = 'lr_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const child = playerById(db, v.playerId);
    const payload = { playerId: v.playerId, playerName: (child && child.name) || null, from: v.from, to: v.to, reason: v.reason.trim(), status: 'pending', requestedBy: session.email, requestedOn: todayISO(), createdAt: new Date().toISOString() };
    await cloud.fs.setDoc(cloud.fs.doc(cloud.firestore, 'leaveRequests', id), payload);
    closeModal(); toast('Leave request sent to the club — you\'ll see it here until it\'s reviewed.');
    renderLeaves();
  } catch (e) {
    console.warn('leave request failed', e);
    toast('Could not send the leave request (' + ((e && e.code) || e) + ').');
  }
}

async function loadLeaveRequests() {
  const card = $('#leaveRequestsCard'); if (!card) return;
  const isStaff = session && (session.role === 'admin' || session.role === 'coach');
  const cloud = window.KUFC_CLOUD;
  if (!cloud || !session) { card.hidden = true; return; }
  const { fs, firestore } = cloud;
  let snap;
  try {
    if (isStaff) snap = await fs.getDocs(fs.collection(firestore, 'leaveRequests'));
    else {
      if (!fs.query || !fs.where) { card.hidden = true; return; }   // stale cached SDK — needs a refresh after deploy
      snap = await fs.getDocs(fs.query(fs.collection(firestore, 'leaveRequests'), fs.where('requestedBy', '==', session.email)));
    }
  } catch (e) { console.warn('leave requests read failed', e); card.hidden = true; return; }
  const rows = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  card.hidden = false;
  $('#leaveRequestsCount').textContent = String(rows.length);
  $('#leaveRequestsTitle').textContent = isStaff ? 'Review parent leave requests' : 'Your leave requests awaiting review';
  const wrap = $('#leaveRequestsList');
  if (!rows.length) {
    wrap.innerHTML = '<p class="muted" style="padding:8px 2px">' + (isStaff ? 'No parent requests waiting 🎉' : 'Nothing waiting for review — approved requests appear in the table below.') + '</p>';
    return;
  }
  if (isStaff) {
    wrap.innerHTML = '<table class="tbl"><thead><tr><th>Player</th><th>Dates</th><th>Reason</th><th>From</th><th></th></tr></thead><tbody>' + rows.map(r => {
      const p = playerById(db, r.playerId);
      return `<tr data-id="${esc(r.id)}"><td><strong>${esc((p && p.name) || r.playerName || '—')}</strong></td><td>${fmtDate(r.from)}${r.to && r.to !== r.from ? ' → ' + fmtDate(r.to) : ''}</td><td style="max-width:200px">${esc(r.reason || '')}</td><td><small class="muted" style="margin:0">${esc(r.requestedBy || '')}</small></td><td style="white-space:nowrap"><button class="btn small primary" data-action="lr-approve" data-id="${esc(r.id)}" data-player="${esc(r.playerId)}" data-from="${esc(r.from)}" data-to="${esc(r.to || r.from)}" data-reason="${esc(r.reason || '')}" data-by="${esc(r.requestedBy || '')}">✔ Approve</button> <button class="btn small ghost" data-action="lr-decline" data-id="${esc(r.id)}">Decline</button></td></tr>`;
    }).join('') + '</tbody></table>';
  } else {
    wrap.innerHTML = '<table class="tbl"><thead><tr><th>Dates</th><th>Reason</th><th>Status</th></tr></thead><tbody>' + rows.map(r => `<tr><td>${fmtDate(r.from)}${r.to && r.to !== r.from ? ' → ' + fmtDate(r.to) : ''}</td><td>${esc(r.reason || '')}</td><td><span class="chip amber">Awaiting review</span></td></tr>`).join('') + '</tbody></table><p class="muted" style="margin-top:6px">Once the coach/admin approves it, it moves into the table below. Declined requests disappear.</p>';
  }
}

/* ════════════ GROUND COST helper (shared with finance) ════════════ */
function groundCostRows() {
  const months = 6;
  return db.grounds.map(g => {
    const batches = db.batches.filter(b => b.groundId === g.id);
    const players = db.players.filter(p => batches.some(b => b.id === p.batchId)).length;
    const rent6 = g.rentPerMonth * months;
    return { ground: g, batches: batches.length, players, rent6, costPerPlayer: players ? Math.round(g.rentPerMonth / players) : 0 };
  });
}
