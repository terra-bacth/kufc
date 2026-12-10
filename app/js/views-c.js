/* Kaizen United FC — Club Manager · global actions, renderAll, boot */
'use strict';

/* ════════════ RENDER ALL ════════════ */
function renderAll() {
  renderDashboard();
  renderPlayers();
  renderCoaches();
  renderGrounds();
  renderBatches();
  renderAttendanceView();
  renderLeaves();
  if (session.role === 'admin') renderFinance();
  renderMatches();
  renderTournaments();
  renderInventory();
  renderMaterials();
  renderAssessments();
  renderCommunicate();
  if (session.role === 'parent') renderMyFees();
  if (session.role === 'admin' && typeof renderAccess === 'function') { try { renderAccess(); } catch (e) { console.warn('access render skipped', e); } }
}

function enterApp() {
  hideAuth();
  $('#roleChip').textContent = session.role === 'admin' ? (session.offline ? 'Admin · offline demo' : 'Admin') : session.role === 'coach' ? (coachById(db, session.coachId)?.name || 'Coach') : 'Parent';
  $('#resetDemoBtn').style.display = session.role === 'admin' ? '' : 'none';
  $('#topbarDate').textContent = fmtDate(todayISO());
  renderNav();
  renderAll();
  switchView('dashboard');
}

function logout() {
  const cloud = window.KUFC_CLOUD;
  if (cloud && cloud.authFns) { cloud.authFns.signOut(cloud.auth).catch(() => {}); }
  session = null;
  clearSession();
  showAuth();
}

/* ════════════ ACTION HANDLERS ════════════ */
const actions = {
  /* quick actions */
  'qa-attendance': () => switchView('attendance'),
  'qa-fee': () => addTxnModal('income', 'Fees'),
  'qa-player': () => addPlayerModal(),
  'qa-expense': () => addTxnModal('expense', 'Miscellaneous'),
  'qa-announce': () => switchView('communicate'),

  /* players */
  'open-player': (el) => openPlayerProfile(el.dataset.id),
  'ptab': (el) => { const body = $('#ptab-body'); const p = playerById(db, el.dataset.id); body.innerHTML = profileTabHTML(p, batchById(db, p.batchId), playerDues(p.id), db.transactions.filter(t => t.playerId === p.id && t.category === 'Fees').sort((a, b) => b.date.localeCompare(a.date)), el.dataset.tab); $$('.ptab').forEach(b => b.classList.toggle('active', b === el)); },
  'save-player': () => {
    const f = $('#addPlayerForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    const batch = batchById(db, v.batchId);
    db.players.push({
      id: uid('p'), name: v.name.trim(), dob: v.dob, ageGroup: batch.ageGroup, batchId: v.batchId, squad: batch.squad,
      position: v.position || 'TBD', foot: v.foot, parent: v.parent.trim(), phone: v.phone.trim(),
      address: (v.address || 'Nigdi') + ', PCMC', joined: todayISO(),
      goals: 0, assists: 0, motm: 0, cleanSheets: 0,
      medical: { injuries: '', allergies: 'None known', emergency: v.parent.trim() + ' · ' + v.phone.trim() },
      docs: { aadhaar: 'Pending', birthCert: 'Pending', fitness: 'Pending' },
      skills: { dribbling: 50, passing: 50, shooting: 50, defending: 50, fitness: 50 },
      photoSeed: Math.floor(Math.random() * 360),
    });
    save(); closeModal(); renderPlayers(); renderDashboard(); renderBatches(); toast('Player added — welcome to Kaizen United! ⚽');
  },
  'remove-player': (el) => {
    const p = playerById(db, el.dataset.id);
    openModal('Remove player?', `<p>Remove <strong>${esc(p.name)}</strong> from the academy roster? Fees and match history are kept in the ledger.</p>`,
      `<button class="btn ghost" data-close-modal>Keep</button><button class="btn danger" data-action="confirm-remove-player" data-id="${p.id}">Remove</button>`);
  },
  'confirm-remove-player': (el) => { db.players = db.players.filter(p => p.id !== el.dataset.id); save(); closeModal(); renderPlayers(); renderDashboard(); toast('Player removed.'); },
  'wa-parent': (el) => { const p = playerById(db, el.dataset.id); openWa(p.phone, `Namaste ${p.parent}! — Kaizen United FC regarding ${p.name}.`); },
  'wa-absence': (el) => { const p = playerById(db, el.dataset.id); const kind = el.dataset.kind === 'late' ? 'was marked LATE' : 'was marked ABSENT'; openWa(p.phone, `Namaste ${p.parent}! ${p.name} ${kind} at today's session. If everything is alright, no action needed — reply to this message. — Kaizen United FC`); },
  'view-roster': (el) => {
    const b = batchById(db, el.dataset.id); const roster = db.players.filter(p => p.batchId === b.id);
    openModal(b.name, roster.length ? `<div class="attend-list">${roster.map(p => `<div class="attend-row">${avatarHTML(p)}<span class="att-name"><strong>${esc(p.name)}</strong><small>${esc(p.position)} · ${esc(p.foot)} foot · ⚽${p.goals}</small></span></div>`).join('')}</div>` : '<p class="muted">Empty batch — add players from Players → Add Player.</p>', '<button class="btn primary" data-close-modal>Close</button>');
  },

  /* coaches */
  'coach-review': (el) => { const c = coachById(db, el.dataset.id); openModal('Review — ' + c.fullName, `<p><strong>Rating:</strong> ★ ${c.rating}/5</p><p>“${esc(c.review)}”</p><p class="muted">Batches: ${c.batches.map(id => batchById(db, id)?.name).join(', ')}</p><p class="muted">Salary ${fmtINR(c.salary)}/month · Match fee ${fmtINR(c.matchFee)}</p>`, '<button class="btn primary" data-close-modal>Close</button>'); },
  'pay-coach': (el) => {
    const c = coachById(db, el.dataset.id); const total = Number(el.dataset.total);
    db.transactions.push({ id: uid('tx'), date: todayISO(), type: 'expense', category: 'Salaries', amount: total, mode: 'Bank Transfer', note: `Salary + match fees — ${c.fullName} (${monthName(thisMonth())})`, playerId: null });
    save(); renderFinance(); renderDashboard(); toast(`Payment of ${fmtINR(total)} recorded for ${c.name}.`);
  },

  /* attendance */
  'save-attendance': () => saveAttendance(),

  /* leaves */
  'save-leave': () => submitLeave(),
  'lr-approve': async (el) => {
    const id = el.dataset.id; if (!id) return;
    db.leaves.push({ id: uid('l'), playerId: el.dataset.player, from: el.dataset.from, to: el.dataset.to, reason: el.dataset.reason || '', status: 'approved', appliedOn: el.dataset.from || todayISO(), requestedBy: el.dataset.by || null, reviewedOn: todayISO() });
    save();
    const cloud = window.KUFC_CLOUD;
    if (cloud) { try { await cloud.fs.deleteDoc(cloud.fs.doc(cloud.firestore, 'leaveRequests', id)); } catch (e) { console.warn('leaveRequest cleanup failed', e); } }
    renderLeaves(); renderDashboard(); toast('Leave approved ✔ — the family will see it as approved.');
  },
  'lr-decline': async (el) => {
    const id = el.dataset.id; if (!id) return;
    const cloud = window.KUFC_CLOUD;
    if (!cloud) { toast('⚠️ No cloud connection — could not decline. Try again online.'); return; }
    try { await cloud.fs.deleteDoc(cloud.fs.doc(cloud.firestore, 'leaveRequests', id)); } catch (e) { console.warn('leaveRequest decline failed', e); toast('Could not decline — try again online.'); return; }
    renderLeaves(); toast('Request declined — the family will no longer see it.');
  },
  'leave-approve': (el) => { const l = db.leaves.find(x => x.id === el.dataset.id); l.status = 'approved'; save(); renderLeaves(); toast('Leave approved ✔'); },
  'leave-reject': (el) => { const l = db.leaves.find(x => x.id === el.dataset.id); l.status = 'rejected'; save(); renderLeaves(); toast('Leave rejected.'); },

  /* finance */
  'save-txn': () => {
    const f = $('#addTxnForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    db.transactions.push({ id: uid('tx'), date: v.date, type: v.type, category: v.category, amount: Number(v.amount), mode: v.mode, note: v.note.trim(), playerId: v.playerId || null });
    save(); closeModal(); renderFinance(); renderDashboard(); toast('Entry saved to the ledger.');
  },
  'receipt': (el) => {
    const t = db.transactions.find(x => x.id === el.dataset.id); if (!t) return;
    const p = playerById(db, t.playerId);
    openModal('Receipt', `
      <div id="receiptPreview">${feeReceiptHTML(t)}</div>`,
      `<button class="btn ghost" data-action="receipt-print" data-id="${t.id}">🖨 Print / PDF</button>
       ${p ? `<button class="btn wa" data-action="receipt-wa" data-id="${t.id}">📲 Send on WhatsApp</button>` : ''}`);
  },
  'receipt-print': (el) => { const t = db.transactions.find(x => x.id === el.dataset.id); printHTML(feeReceiptHTML(t)); },
  'receipt-wa': (el) => { const t = db.transactions.find(x => x.id === el.dataset.id); const p = playerById(db, t.playerId); openWa(p.phone, `Kaizen United FC — Receipt\n${fmtDate(t.date)}\n${p.name}: ${t.note || t.category}\nAmount: ${fmtINR(t.amount)} (${t.mode})\nThank you! Believe & Achieve.`); },
  'wa-reminder': (el) => {
    const p = playerById(db, el.dataset.id); const due = playerDues(p.id); const batch = batchById(db, p.batchId);
    openWa(p.phone, `Namaste ${p.parent}! This is Kaizen United FC. ${p.name}'s fees are pending — ${fmtINR(due)} outstanding (${batch.name}). Pay by UPI to ${db.settings.upiId} or at the venue. Receipt on payment. Please clear by the ${db.settings.feeDueDay}th. Thank you 🙏`);
  },
  'remind-all': () => {
    const outstanding = computeOutstanding();
    if (!outstanding.list.length) { toast('No dues pending. 🎉'); return; }
    openModal('Remind all — WhatsApp', `
      <p class="muted">Tap each to open WhatsApp with a pre-filled reminder (${outstanding.list.length} parents, ${fmtINR(outstanding.total)} total):</p>
      ${outstanding.list.map(({ player, amount }) => `<div class="list-item"><div class="li-main"><strong>${esc(player.name)}</strong><small>${esc(player.parent)} · owes ${fmtINR(amount)}</small></div><button class="btn small wa" data-action="wa-reminder" data-id="${player.id}">📲</button></div>`).join('')}
      <button class="btn ghost block" style="margin-top:10px" data-action="copy-reminders">📋 Copy all messages</button>`,
      '<button class="btn primary" data-close-modal>Done</button>');
  },
  'copy-reminders': () => {
    const text = computeOutstanding().list.map(({ player, amount }) => `Namaste ${player.parent}! Kaizen United FC: ${player.name}'s fees pending — ${fmtINR(amount)}. UPI: ${db.settings.upiId}. Please clear by the ${db.settings.feeDueDay}th.`).join('\n\n');
    navigator.clipboard.writeText(text).then(() => toast('All reminder messages copied ✔'));
  },
  'exportCsvBtn': exportCSV,
  'printPnlBtn': printProfitAndLoss,

  /* matches */
  'save-match': () => {
    const f = $('#addMatchForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    db.matches.push({ id: uid('m'), date: v.date, time: v.time, opponent: v.opponent.trim(), venue: v.venue, batchId: v.batchId, competition: v.competition.trim(), status: 'scheduled' });
    save(); closeModal(); renderMatches(); toast('Match scheduled — players & parents will see it.');
  },
  'lineup': (el) => lineupModal(el.dataset.id),
  'save-lineup': (el) => {
    const m = db.matches.find(x => x.id === el.dataset.id);
    m.lineup = $$('.lineup-check:checked').map(c => c.value);
    m.formation = $('#formationSel').value;
    save(); closeModal(); renderMatches(); toast(`Line-up saved — formation ${m.formation}.`);
  },
  'log-result': (el) => resultModal(el.dataset.id),
  'save-result': (el) => {
    const m = db.matches.find(x => x.id === el.dataset.id);
    const f = $('#resultForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    const scorers = $$('.scorer-check:checked').map(c => c.value);
    const extra = Number(v.extraGoals || 0);
    m.ourGoals = Number(v.ourGoals); m.oppGoals = Number(v.oppGoals);
    m.scorers = scorers; m.motm = v.motm || null; m.status = 'completed';
    m.result = m.ourGoals > m.oppGoals ? 'W' : m.ourGoals < m.oppGoals ? 'L' : 'D';
    // auto-update performance logs
    scorers.forEach(pid => { const p = playerById(db, pid); if (p) p.goals += 1; });
    if (m.motm) { const p = playerById(db, m.motm); if (p) p.motm += 1; }
    // log match ratings
    const squad = db.players.filter(p => p.batchId === m.batchId);
    squad.forEach(p => {
      const g = scorers.filter(s => s === p.id).length;
      const rating = Math.round(Math.min(10, 5.5 + g * 1.4 + (m.motm === p.id ? 1.6 : 0) + Math.random() * 1.2) * 10) / 10;
      db.assessments.push({ id: uid('as'), playerId: p.id, date: m.date, type: 'Match rating', test: `vs ${m.opponent}`, value: rating, unit: '/10', note: g ? `${g} goal(s)${m.motm === p.id ? ' · MOTM' : ''}` : (m.motm === p.id ? 'MOTM' : '') });
    });
    save(); closeModal(); renderMatches(); renderPlayers(); renderDashboard();
    toast(m.result === 'W' ? 'Victory recorded! 🏆 MOTM and goals updated.' : 'Result saved — ratings logged.');
  },
  'wa-match-result': (el) => {
    const m = db.matches.find(x => x.id === el.dataset.id);
    openWa(db.settings.whatsapp, `FULL TIME! Kaizen United ${m.ourGoals}–${m.oppGoals} ${m.opponent} (${m.competition}). ${m.result === 'W' ? 'CHAMPIONS BANNER TIME! 🏆' : 'Onto the next one 💪'} — Kaizen United FC`);
  },

  /* tournaments */
  'addTournamentBtn': () => openModal('Add tournament result', `
    <form id="addTournamentForm" class="form-grid">
      <label class="fld full">Tournament *<input class="input" name="name" required placeholder="e.g. Sunday League — Winter Cup" /></label>
      <label class="fld">Date *<input class="input" name="date" type="date" required value="${todayISO()}" /></label>
      <label class="fld">Age group<input class="input" name="ageGroup" placeholder="U13 / Open Age…" /></label>
      <label class="fld">Result<select class="input" name="result"><option>Winners</option><option>Runners-up</option><option>Semi-final</option><option>Quarter-final</option><option>Group stage</option></select></label>
      <label class="fld full">Note<input class="input" name="note" placeholder="Final score, scorers, MOTM…" /></label>
    </form>`,
    '<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-tournament">Add to honours</button>'),
  'save-tournament': () => {
    const f = $('#addTournamentForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    db.tournaments.push({ id: uid('t'), name: v.name.trim(), date: v.date, ageGroup: v.ageGroup || 'Open Age', result: v.result, note: v.note.trim() });
    save(); closeModal(); renderTournaments(); toast('Honours board updated 🏆');
  },
  'copyHonoursBtn': () => { navigator.clipboard.writeText(honoursSnippet()).then(() => toast('Honours copied — paste into the website’s honours section.')); },

  /* inventory */
  'addInventoryBtn': () => openModal('Add item', `
    <form id="addInventoryForm" class="form-grid">
      <label class="fld full">Item *<input class="input" name="name" required placeholder="e.g. Match ball — Size 4" /></label>
      <label class="fld">Category<input class="input" name="category" placeholder="Balls / Kit / Training…" /></label>
      <label class="fld">Unit<input class="input" name="unit" placeholder="pcs / sets / kits" value="pcs" /></label>
      <label class="fld">Stock *<input class="input" type="number" name="stock" min="0" required /></label>
      <label class="fld">Low-stock alert at<input class="input" type="number" name="lowAt" min="0" value="2" /></label>
      <label class="fld">Cost per unit (₹)<input class="input" type="number" name="cost" min="0" /></label>
      <label class="fld full">Vendor<input class="input" name="vendor" placeholder="e.g. Decathlon Nigdi" /></label>
    </form>`,
    '<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-inventory">Add item</button>'),
  'save-inventory': () => {
    const f = $('#addInventoryForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    db.inventory.push({ id: uid('i'), name: v.name.trim(), category: v.category || 'General', stock: Number(v.stock), unit: v.unit || 'pcs', lowAt: Number(v.lowAt || 2), vendor: v.vendor || '—', cost: Number(v.cost || 0), lastPurchase: todayISO() });
    save(); closeModal(); renderInventory(); toast('Item added to the store room.');
  },
  'issue-stock': (el) => issueModal(el.dataset.id),
  'save-issue': (el) => {
    const f = $('#issueForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    const item = db.inventory.find(i => i.id === el.dataset.id);
    const qty = Math.min(Number(v.qty), item.stock);
    item.stock -= qty;
    db.inventoryIssues.push({ id: uid('is'), date: todayISO(), itemId: item.id, batchId: v.batchId, qty, note: v.note.trim() });
    save(); closeModal(); renderInventory(); toast(`${qty} × ${item.name} issued.`);
  },
  'restock': (el) => {
    const item = db.inventory.find(i => i.id === el.dataset.id);
    openModal('Restock — ' + item.name, `
      <form id="restockForm" class="form-grid">
        <label class="fld">Quantity added *<input class="input" type="number" name="qty" min="1" value="5" required /></label>
        <label class="fld">Cost per unit (₹)<input class="input" type="number" name="cost" min="0" value="${item.cost}" /></label>
      </form>`,
      `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-restock" data-id="${item.id}">Add stock</button>`);
  },
  'save-restock': (el) => {
    const f = $('#restockForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    const item = db.inventory.find(i => i.id === el.dataset.id);
    item.stock += Number(v.qty); item.cost = Number(v.cost); item.lastPurchase = todayISO();
    db.transactions.push({ id: uid('tx'), date: todayISO(), type: 'expense', category: 'Equipment', amount: Number(v.qty) * Number(v.cost), mode: 'UPI', note: `Restock — ${item.name} ×${v.qty}`, playerId: null });
    save(); closeModal(); renderInventory(); renderDashboard(); toast('Stock updated and expense booked.');
  },

  /* materials */
  'addMaterialBtn': () => openModal('Add drill / material', `
    <form id="addMaterialForm" class="form-grid">
      <label class="fld full">Title *<input class="input" name="title" required placeholder="e.g. Overlap runs — timing drill" /></label>
      <label class="fld">Skill<select class="input" name="skill"><option>Dribbling</option><option>Passing</option><option>Shooting</option><option>Defending</option><option>Fitness</option><option>Goalkeeping</option><option>Tactics</option></select></label>
      <label class="fld">Type<select class="input" name="type"><option value="video">Video link</option><option value="pdf">PDF sheet</option><option value="link">Article</option><option value="image">Image</option></select></label>
      <label class="fld full">Link (YouTube/URL)<input class="input" name="url" placeholder="https://…" /></label>
      <label class="fld">Batch<select class="input" name="batchId"><option value="">All squads</option>${myBatches().map(b => `<option value="${b.id}">${esc(b.name)}</option>`).join('')}</select></label>
      <label class="fld full">Coach's note<textarea class="input" name="note" rows="2" placeholder="How to run it, what to watch…"></textarea></label>
    </form>`,
    '<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-material">Add to library</button>'),
  'save-material': () => {
    const f = $('#addMaterialForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    db.materials.push({ id: uid('mat'), title: v.title.trim(), skill: v.skill, type: v.type, url: v.url.trim(), batchId: v.batchId, assignedOn: todayISO(), note: v.note.trim() });
    save(); closeModal(); renderMaterials(); toast('Added to the drill library.');
  },
  'material-assign': (el) => {
    const m = db.materials.find(x => x.id === el.dataset.id);
    openModal('Assign to batch', `
      <label class="fld">Batch<select class="input" id="assignBatchSel"><option value="">All squads</option>${myBatches().map(b => `<option value="${b.id}" ${m.batchId === b.id ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}</select></label>`,
      `<button class="btn ghost" data-close-modal>Cancel</button><button class="btn primary" data-action="save-assign" data-id="${m.id}">Assign</button>`);
  },
  'save-assign': (el) => { const m = db.materials.find(x => x.id === el.dataset.id); m.batchId = $('#assignBatchSel').value; m.assignedOn = todayISO(); save(); closeModal(); renderMaterials(); toast('Assigned — players & parents will see it.'); },
  'material-print': (el) => { const m = db.materials.find(x => x.id === el.dataset.id); printHTML(`<h1>KAIZEN UNITED FC — DRILL SHEET</h1><h2>${esc(m.title)}</h2><p><strong>Skill:</strong> ${esc(m.skill)} · <strong>For:</strong> ${m.batchId ? esc(batchById(db, m.batchId)?.name) : 'All squads'}</p><p>${esc(m.note || '')}</p><p style="margin-top:20px">Coach: run it twice slow, then live. Believe &amp; Achieve.</p>`); },

  /* assessments */
  'addAssessmentBtn': () => addAssessmentModal(),
  'save-assessment': () => {
    const f = $('#addAssessmentForm'); if (!f.reportValidity()) return;
    const v = Object.fromEntries(new FormData(f).entries());
    if (v.type === 'Skill rating') {
      const p = playerById(db, v.playerId);
      p.skills[v.skill] = Math.max(0, Math.min(100, Math.round(Number(v.value))));
      db.assessments.push({ id: uid('as'), playerId: p.id, date: todayISO(), type: 'Skill rating', test: v.skill[0].toUpperCase() + v.skill.slice(1), value: Number(v.value), unit: '/100', note: v.note.trim() });
    } else {
      db.assessments.push({ id: uid('as'), playerId: v.playerId, date: todayISO(), type: v.type, test: v.test.trim(), value: Number(v.value), unit: v.unit.trim(), note: v.note.trim() });
    }
    save(); closeModal(); renderAssessments(); toast('Assessment saved.');
  },
  'printReportCardBtn': () => { const pid = $('#assessPlayer').value; const p = playerById(db, pid); if (p) printHTML(reportCardHTML(p)); },

  /* communicate */
  'wa-template': (el) => { $('#announceText').value = WA_TEMPLATES[Number(el.dataset.idx)].text; },
  'announceCopyBtn': () => { const t = $('#announceText').value.trim(); if (!t) { toast('Write the message first.'); return; } navigator.clipboard.writeText(t).then(() => toast('Announcement copied ✔')); },
  'announceSendBtn': () => {
    const text = $('#announceText').value.trim(); if (!text) { toast('Write the message first.'); return; }
    const recipients = announcementRecipients();
    const audienceLabel = $('#announceAudience').selectedOptions[0].textContent;
    window.__lastAnnouncement = text;
    db.announcements.push({ id: uid('n'), date: todayISO(), audience: audienceLabel.replace(/\s*\(\d+\)$/, ''), message: text, via: 'WhatsApp' });
    save(); renderAnnouncementLog();
    openModal('Send on WhatsApp', `
      <p class="muted">Tap each parent to open WhatsApp with the message pre-filled (${recipients.length} recipients):</p>
      ${recipients.map(p => `<div class="list-item"><div class="li-main"><strong>${esc(p.parent)}</strong><small>Parent of ${esc(p.name)}</small></div><a class="btn small wa" href="${waLink(p.phone, text)}" target="_blank" rel="noopener">📲 Send</a></div>`).join('')}
      <button class="btn ghost block" style="margin-top:10px" data-action="announce-copy-send">📋 Copy message text</button>`,
      '<button class="btn primary" data-close-modal>Done</button>');
    $('#announceText').value = '';
  },
  'announce-copy-send': () => { navigator.clipboard.writeText(window.__lastAnnouncement || 'Kaizen United FC announcement').then(() => toast('Copied.')); },

  /* misc */
  'resetDemoBtn': () => openModal('Reset demo data?', '<p>Everything you changed will be wiped and the original demo restored — <strong>on this device and in the shared cloud</strong>, so every device sees the demo again.</p>', '<button class="btn ghost" data-close-modal>Keep my changes</button><button class="btn danger" data-action="confirm-reset">Reset everything</button>'),
  'confirm-reset': () => { resetDemo(); closeModal(); },
  'logoutBtn': () => logout(),
};

function handleAction(el) {
  const action = el.dataset.action;
  const fn = actions[action];
  if (fn) { fn(el); return; }
  // non-action buttons with ids routed by data-nav handled elsewhere
}

function exportCSV() {
  const rows = [['Date', 'Type', 'Category', 'Note', 'Mode', 'Player', 'Amount (INR)']];
  [...db.transactions].sort((a, b) => a.date.localeCompare(b.date)).forEach(t => {
    const p = playerById(db, t.playerId);
    rows.push([t.date, t.type, t.category, t.note, t.mode, p ? p.name : '', String(t.amount)]);
  });
  const csv = rows.map(r => r.map(cell => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `kaizen-finance-${thisMonth()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
  toast('CSV exported — ready for your CA.');
}

function printProfitAndLoss() {
  const six = last6MonthKeys();
  const rows = six.map(k => ({ k, income: sumMonth(k, 'income'), expense: sumMonth(k, 'expense') }));
  const tot = rows.reduce((a, r) => ({ income: a.income + r.income, expense: a.expense + r.expense }), { income: 0, expense: 0 });
  printHTML(`
    <h1>KAIZEN UNITED FC — P&amp;L STATEMENT</h1>
    <div style="font-size:11px;color:#6f6259">${db.settings.venue} · Season ${esc(db.settings.season)} · Generated ${fmtDate(todayISO())}</div>
    <table><thead><tr><th>Month</th><th>Income (₹)</th><th>Expenses (₹)</th><th>Net (₹)</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${monthName(r.k)}</td><td>${r.income.toLocaleString('en-IN')}</td><td>${r.expense.toLocaleString('en-IN')}</td><td>${(r.income - r.expense).toLocaleString('en-IN')}</td></tr>`).join('')}
      <tr><th>TOTAL</th><th>${tot.income.toLocaleString('en-IN')}</th><th>${tot.expense.toLocaleString('en-IN')}</th><th>${(tot.income - tot.expense).toLocaleString('en-IN')}</th></tr>
    </tbody></table>
    <p style="font-size:10px;color:#6f6259;margin-top:16px">Compiled from the Kaizen United Club Manager ledger. Countersigned: ______________________ (Treasurer)</p>`);
}

/* ════════════ BOOT ════════════ */
function boot() {
  db = loadDB();
  session = loadSession();
  startCloudSync();   // no-op until a member is signed in; sync starts after access is verified

  // one global click delegate for everything with data-action / data-nav / data-close-modal
  document.addEventListener('click', (e) => {
    const closeEl = e.target.closest('[data-close-modal]');
    if (closeEl) { closeModal(); return; }
    const navEl = e.target.closest('[data-nav]');
    if (navEl) { switchView(navEl.dataset.nav); return; }
    const moreEl = e.target.closest('[data-more]');
    if (moreEl) { openSidebar(); return; }
    const actionEl = e.target.closest('[data-action]');
    if (actionEl) { e.preventDefault(); handleAction(actionEl); return; }
  });

  // attendance mark toggle
  $('#attendanceList').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-mark]'); if (!btn) return;
    const group = btn.closest('.att-toggle');
    const was = btn.classList.contains('on-' + btn.dataset.mark);
    group.querySelectorAll('button').forEach(b => b.classList.remove('on-P', 'on-L', 'on-A'));
    if (!was) btn.classList.add('on-' + btn.dataset.mark);
  });

  // static controls (bound once)
  $('#saveAttendanceBtn').addEventListener('click', saveAttendance);
  $('#markAllPresentBtn').addEventListener('click', () => { $$('#attendanceList .att-toggle').forEach(g => { g.querySelectorAll('button').forEach(b => b.classList.remove('on-P', 'on-L', 'on-A')); g.querySelector('button[data-mark="P"]').classList.add('on-P'); }); });
  $('#attendBatch').addEventListener('change', renderAttendanceList);
  $('#attendDate').addEventListener('change', () => { renderAttendanceList(); renderMonthlyAttendance(); });
  $('#playerSearch').addEventListener('input', renderPlayers);
  $('#playerSquadFilter').addEventListener('change', renderPlayers);
  $('#playerAgeFilter').addEventListener('change', renderPlayers);
  $('#txnSearch').addEventListener('input', renderLedger);
  $('#txnTypeFilter').addEventListener('change', renderLedger);
  $('#txnMonthFilter').addEventListener('change', renderLedger);
  $('#materialSearch').addEventListener('input', renderMaterials);
  $('#materialSkillFilter').addEventListener('change', renderMaterials);
  $('#assessPlayer').addEventListener('change', (e) => renderAssessmentDetail(e.target.value));

  $$('#financeTabs .tab').forEach(tab => tab.addEventListener('click', () => {
    $$('#financeTabs .tab').forEach(t => t.classList.toggle('active', t === tab));
    $$('.ftab').forEach(p => { p.hidden = p.id !== 'ftab-' + tab.dataset.ftab; });
  }));
  $$('#matchTabs .tab').forEach(tab => tab.addEventListener('click', () => {
    $$('#matchTabs .tab').forEach(t => t.classList.toggle('active', t === tab));
    $('#matchesUpcoming').hidden = tab.dataset.mtab !== 'upcoming';
    $('#matchesResults').hidden = tab.dataset.mtab !== 'results';
  }));

  // top-bar buttons with ids (wired through actions map for consistency)
  $('#addTxnBtn').addEventListener('click', () => addTxnModal('income', 'Fees'));
  $('#addMatchBtn').addEventListener('click', addMatchModal);
  $('#addTournamentBtn').addEventListener('click', () => handleAction({ dataset: { action: 'addTournamentBtn' } }));
  $('#addInventoryBtn').addEventListener('click', () => handleAction({ dataset: { action: 'addInventoryBtn' } }));
  $('#addMaterialBtn').addEventListener('click', () => handleAction({ dataset: { action: 'addMaterialBtn' } }));
  $('#addCoachBtn').addEventListener('click', () => openModal('Add coach (demo)', '<p class="muted">In the full version this creates a login for the coach. For now, use Reset demo to restore the three coaches.</p>', '<button class="btn primary" data-close-modal>Got it</button>'));
  $('#addGroundBtn').addEventListener('click', () => openModal('Add ground (demo)', '<p class="muted">Add grounds in the full version — or duplicate a ground from the seed. Reset demo restores Alphaloop, Ravet &amp; PCMC Maidan.</p>', '<button class="btn primary" data-close-modal>Got it</button>'));
  $('#addBatchBtn').addEventListener('click', () => openModal('Add batch (demo)', '<p class="muted">Create batches here in the full version. Reset demo restores the 5 seeded batches.</p>', '<button class="btn primary" data-close-modal>Got it</button>'));
  $('#addAssessmentBtn').addEventListener('click', () => addAssessmentModal());
  $('#addLeaveBtn').addEventListener('click', addLeaveModal);
  const lrRefresh = $('#leaveRequestsRefreshBtn'); if (lrRefresh) lrRefresh.addEventListener('click', renderLeaves);
  $('#remindAllBtn').addEventListener('click', () => handleAction({ dataset: { action: 'remind-all' } }));
  $$('[data-add-player]').forEach(b => b.addEventListener('click', addPlayerModal));
  $('#hamburger').addEventListener('click', openSidebar);
  $('#sideClose').addEventListener('click', closeSidebar);
  $('#sideScrim').addEventListener('click', closeSidebar);
  $('#sideWaiCta').addEventListener('click', () => openWa(db.settings.whatsapp, 'Namaste Kaizen United FC! '));
  $('#exportCsvBtn').addEventListener('click', exportCSV);
  $('#printPnlBtn').addEventListener('click', printProfitAndLoss);
  $('#copyHonoursBtn').addEventListener('click', () => handleAction({ dataset: { action: 'copyHonoursBtn' } }));
  $('#printReportCardBtn').addEventListener('click', () => { const p = playerById(db, $('#assessPlayer').value); if (p) printHTML(reportCardHTML(p)); });
  $('#announceCopyBtn').addEventListener('click', () => handleAction({ dataset: { action: 'announceCopyBtn' } }));
  $('#announceSendBtn').addEventListener('click', () => handleAction({ dataset: { action: 'announceSendBtn' } }));
  $('#resetDemoBtn').addEventListener('click', () => handleAction({ dataset: { action: 'resetDemoBtn' } }));
  $('#logoutBtn').addEventListener('click', () => handleAction({ dataset: { action: 'logoutBtn' } }));

  // real authentication — email + password + members collection
  $('#authForm').addEventListener('submit', onAuthSubmit);
  $('#requestForm').addEventListener('submit', onRequestSubmit);
  $('#showRequestBtn').addEventListener('click', () => { $('#signinPanel').hidden = true; $('#requestPanel').hidden = false; $('#authError').hidden = true; });
  $('#showSigninBtn').addEventListener('click', () => { $('#requestPanel').hidden = true; $('#signinPanel').hidden = false; $('#authError').hidden = true; });
  $('#forgotPasswordBtn').addEventListener('click', onForgotPassword);
  $('#offlineDemoBtn').addEventListener('click', () => {
    session = { role: 'admin', email: 'offline-demo', offline: true };
    enterApp();
    setSyncChip('off');
    toast('Offline demo — this device only, nothing syncs ⚠️');
  });
  window.addEventListener('kufc:cloud-ready', initAuth);
  window.addEventListener('kufc:cloud-unavailable', () => setSyncChip('bad'));
  if (window.KUFC_CLOUD) initAuth();

  // esc closes modal
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

  // PWA install prompt
  let deferredPrompt = null;
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); deferredPrompt = e;
    if (!$('#installBtn')) {
      const btn = document.createElement('button');
      btn.id = 'installBtn'; btn.className = 'btn gold small'; btn.textContent = '📲 Install app';
      btn.addEventListener('click', async () => { btn.remove(); if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt = null; } });
      $('.topbar-actions').prepend(btn);
    }
  });

  // service worker — full offline support
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline file:// still works via cache */ });
  }

  // cloud decides who gets in — see initAuth()
  if (!window.KUFC_CLOUD) showAuth();
}

/* ════════ AUTH ════════ */
let authInited = false;
let pendingAuthNotice = null;
function setSyncChip(state) {
  const el = $('#syncChip'); if (!el) return;
  el.hidden = false;
  el.classList.remove('sync-live', 'sync-off', 'sync-bad');
  if (state === 'live') { el.textContent = '☁️ live sync'; el.classList.add('sync-live'); }
  else if (state === 'bad') { el.textContent = '⚠️ sync lost'; el.classList.add('sync-bad'); }
  else { el.textContent = '⚠️ offline'; el.classList.add('sync-off'); }
}
function showAuth(msg) {
  $('#appShell').hidden = true;
  $('#authScreen').hidden = false;
  const err = $('#authError');
  if (msg) { err.hidden = false; err.textContent = msg; } else { err.hidden = true; err.textContent = ''; }
}
function hideAuth() { $('#authScreen').hidden = true; $('#appShell').hidden = false; }

async function onAuthSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const email = (form.querySelector('[name=email]').value || '').trim().toLowerCase();
  const password = form.querySelector('[name=password]').value || '';
  const btn = $('#authSubmitBtn');
  const cloud = window.KUFC_CLOUD;
  if (!cloud) { showAuth('Could not reach the club cloud — check your internet and reload.'); return; }
  btn.disabled = true; btn.textContent = 'Signing in…';
  try {
    await cloud.authFns.signInWithEmailAndPassword(cloud.auth, email, password);
    // onAuthStateChanged in initAuth() takes it from here
  } catch (err) {
    const code = err && err.code || '';
    const msg = code.includes('wrong-password') || code.includes('invalid-credential') ? 'Wrong email or password.'
      : code.includes('user-not-found') ? 'No account for that email — ask your club admin.'
      : code.includes('too-many-requests') ? 'Too many tries — wait a minute and try again.'
      : 'Sign-in failed (' + (code || 'unknown') + '). Check your connection.';
    showAuth(msg);
  } finally {
    btn.disabled = false; btn.textContent = 'Sign in →';
  }
}
async function onRequestSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const name = (form.querySelector('[name=name]').value || '').trim();
  const email = (form.querySelector('[name=email]').value || '').trim().toLowerCase();
  const password = form.querySelector('[name=password]').value || '';
  const role = form.querySelector('[name=role]').value;
  const details = (form.querySelector('[name=details]').value || '').trim();
  const btn = $('#requestSubmitBtn');
  const cloud = window.KUFC_CLOUD;
  if (!cloud) { showAuth('Could not reach the club cloud — check your internet and reload.'); return; }
  if (!name || !email.includes('@') || password.length < 6 || !details) { showAuth('Please fill in every field (password 6+ characters).'); return; }
  btn.disabled = true; btn.textContent = 'Sending…';
  try {
    // 1) create their login (they are now signed in as the new user)
    await cloud.authFns.createUserWithEmailAndPassword(cloud.auth, email, password);
    // 2) file the join request for the admin — rules allow create only for own email
    await cloud.fs.setDoc(cloud.fs.doc(cloud.firestore, 'requests', email), {
      name, email, role, details, createdAt: new Date().toISOString(),
    });
    // 3) sign back out so the member-check doesn't bounce them into an error screen
    pendingAuthNotice = 'Request sent to the club admin — once approved, sign in here and your portal opens. 🙏';
    await cloud.authFns.signOut(cloud.auth);
    form.reset();
    $('#requestPanel').hidden = true; $('#signinPanel').hidden = false;
  } catch (err) {
    const code = err && err.code || '';
    if (code.includes('email-already-in-use')) {
      showAuth('That email already has an account — sign in instead, or ask the admin to approve you.');
    } else {
      console.warn('request failed', err);
      showAuth('Could not send the request (' + (code || 'unknown') + '). Check your connection and try again.');
    }
  } finally {
    btn.disabled = false; btn.textContent = 'Send request to the club →';
  }
}

async function onForgotPassword() {
  const email = ($('#authForm [name=email]').value || '').trim().toLowerCase();
  if (!email) { showAuth('Type your email first, then tap “Forgot password”.'); return; }
  const cloud = window.KUFC_CLOUD;
  if (!cloud) { showAuth('Could not reach the club cloud — check your internet and reload.'); return; }
  try {
    await cloud.authFns.sendPasswordResetEmail(cloud.auth, email);
    showAuth('Reset link sent to ' + email + ' — check your inbox (and spam).');
  } catch (e) { showAuth('Could not send the reset email (' + (e.code || e.message || e) + ').'); }
}

function initAuth() {
  if (authInited || !window.KUFC_CLOUD) return;
  authInited = true;
  const { auth, authFns, fs, firestore } = window.KUFC_CLOUD;
  setSyncChip('off');
  authFns.onAuthStateChanged(auth, async (user) => {
    if (!user) { session = null; clearSession(); if (typeof stopCloudSync === 'function') stopCloudSync(); setSyncChip('off'); showAuth(pendingAuthNotice || undefined); pendingAuthNotice = null; return; }
    const email = (user.email || '').toLowerCase();
    try {
      const snap = await fs.getDoc(fs.doc(firestore, 'members', email));
      if (!snap.exists()) {
        // keep any specific notice already queued (e.g. "Request sent …" from the join form)
        pendingAuthNotice = pendingAuthNotice || 'Your account is not authorised for the club app yet. Ask your admin to add you in Access.';
        await authFns.signOut(auth);   // triggers the !user branch, which shows pendingAuthNotice
        return;
      }
      const m = snap.data();
      session = { email, role: m.role || 'parent', coachId: m.coachId || null, childId: m.childId || null };
      saveSession();
      startCloudSync();
      setSyncChip('live');
      enterApp();
    } catch (e) {
      console.warn('member lookup failed', e);
      const cached = loadSession();
      if (cached && cached.email === email) {
        session = cached;
        startCloudSync();
        setSyncChip('off');
        enterApp();
        toast('Offline — showing your cached access');
      } else {
        showAuth('Could not verify your access — check connection and reload.');
      }
    }
  });
}

boot();
