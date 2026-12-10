/* Kaizen United FC — Club Manager · 🔑 Access & Permissions (admin only)
   Members collection in Firestore: members/{lowercaseEmail} =
   { role: 'admin'|'coach'|'parent', coachId?, childId?, createdAt, createdBy }
   Only members may read/write club data (see DEPLOYMENT.md rules). */
'use strict';

const ROLE_LABEL = { admin: '🛠️ Admin', coach: '🧑‍🏫 Coach', parent: '👨‍👩‍👧 Parent' };
const memberNameHint = (m) => m.role === 'coach' ? (coachById(db, m.coachId)?.name || m.coachId || '—')
  : m.role === 'parent' ? (playerById(db, m.childId)?.name || m.childId || '—')
  : '—';

function genTempPassword() {
  const words = ['Kaizen', 'United', 'Believe', 'Achieve', 'Pride', 'Pitch', 'Glory', 'Spirit'];
  return words[Math.floor(Math.random() * words.length)] + '-' + Math.floor(1000 + Math.random() * 9000);
}

async function renderRequests() {
  const listEl = $('#requestsList');
  const countEl = $('#requestsCount');
  if (session.offline || !window.KUFC_CLOUD) {
    listEl.innerHTML = '<p class="muted">Requests need the cloud connection.</p>';
    countEl.textContent = '—';
    return;
  }
  try {
    const { fs, firestore } = window.KUFC_CLOUD;
    const snap = await fs.getDocs(fs.collection(firestore, 'requests'));
    const rows = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    rows.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
    countEl.textContent = String(rows.length);
    if (!rows.length) {
      listEl.innerHTML = '<p class="muted">No pending requests. Parents &amp; coaches who tap “New here? Request access” on the sign-in page appear here.</p>';
      return;
    }
    const childOpts = db.players.filter(p => p.parent !== 'Self-managed').map(p => `<option value="${p.id}">${esc(p.name)} · ${esc(p.squad)}</option>`).join('');
    const coachOpts = db.coaches.map(c => `<option value="${c.id}">${esc(c.name.split(' ')[0])} — ${esc(c.role.split('—')[0].trim())}</option>`).join('');
    listEl.innerHTML = `<table class="tbl" style="min-width:0"><thead><tr><th>Request</th><th>Wants</th><th>Note</th><th>Link &amp; approve</th></tr></thead><tbody>
      ${rows.map(r => `<tr data-email="${esc(r.id)}">
        <td><strong>${esc(r.name || '—')}</strong><br><small class="muted" style="margin:0">${esc(r.email || r.id)}</small></td>
        <td>${ROLE_LABEL[r.role] || esc(r.role || '—')}</td>
        <td style="max-width:220px"><small>${esc(r.details || '')}</small></td>
        <td style="white-space:nowrap">
          <select class="input req-role" style="width:auto;margin-bottom:6px">
            <option value="parent" ${r.role === 'coach' ? '' : 'selected'}>Parent</option>
            <option value="coach" ${r.role === 'coach' ? 'selected' : ''}>Coach</option>
          </select>
          <select class="input req-link" style="width:auto;margin-bottom:6px">${r.role === 'coach' ? coachOpts : childOpts}</select>
          <button class="btn small primary" data-action="access-approve" data-email="${esc(r.id)}">✅ Approve</button>
          <button class="btn small ghost" data-action="access-reject" data-email="${esc(r.id)}" title="Decline request">🗑</button>
        </td>
      </tr>`).join('')}
    </tbody></table>`;
    // swap link options when the role select changes
    $$('.req-role', listEl).forEach(sel => sel.addEventListener('change', () => {
      const row = sel.closest('tr');
      const link = row.querySelector('.req-link');
      link.innerHTML = sel.value === 'coach' ? coachOpts : childOpts;
    }));
  } catch (e) {
    console.warn('requests load failed', e);
    listEl.innerHTML = '<p class="muted">Could not load requests — check connection, tap ↻ Refresh.</p>';
    countEl.textContent = '!';
  }
}

async function renderAccess() {
  if (!session || session.role !== 'admin') return;
  renderRequests();
  const listEl = $('#accessList');
  // keep the add-form selects in sync with the roster
  $('#accessCoach').innerHTML = db.coaches.map(c => `<option value="${c.id}">${esc(c.name.split(' ')[0])} — ${esc(c.role.split('—')[0].trim())}</option>`).join('');
  $('#accessChild').innerHTML = db.players.filter(p => p.parent !== 'Self-managed').map(p => `<option value="${p.id}">${esc(p.name)} · ${esc(p.squad)}</option>`).join('');
  if (session.offline || !window.KUFC_CLOUD) {
    listEl.innerHTML = '<div class="empty">Access management needs the cloud connection.<br>Reload once you\'re online.</div>';
    $('#accessCount').textContent = '—';
    return;
  }
  try {
    const { fs, firestore } = window.KUFC_CLOUD;
    const snap = await fs.getDocs(fs.collection(firestore, 'members'));
    const rows = snap.docs.map(d => ({ email: d.id, ...d.data() }));
    rows.sort((a, b) => a.role.localeCompare(b.role) || a.email.localeCompare(b.email));
    $('#accessCount').textContent = String(rows.length);
    if (!rows.length) {
      listEl.innerHTML = '<div class="empty">No members yet. Your first admin was the bootstrap — add coaches &amp; parents with the form.</div>';
      return;
    }
    listEl.innerHTML = `<table class="tbl" style="min-width:0"><thead><tr><th>Email</th><th>Role</th><th>Linked to</th><th></th></tr></thead><tbody>
      ${rows.map(m => `<tr>
        <td><strong>${esc(m.email)}</strong>${m.email === (session.email || '') ? ' <span class="chip green">you</span>' : ''}</td>
        <td>${ROLE_LABEL[m.role] || esc(m.role)}</td>
        <td>${esc(memberNameHint(m))}</td>
        <td style="white-space:nowrap">
          <button class="btn small ghost" data-action="access-resetpw" data-email="${esc(m.email)}" title="Send password reset email">🔑</button>
          ${m.email === (session.email || '') ? '' : `<button class="btn small danger" data-action="access-revoke" data-email="${esc(m.email)}">Revoke</button>`}
        </td>
      </tr>`).join('')}
    </tbody></table>`;
  } catch (e) {
    console.warn('members list failed', e);
    listEl.innerHTML = '<div class="empty">Could not load members — check your connection and tap ↻ Refresh.</div>';
    $('#accessCount').textContent = '!';
  }
}

function syncAccessFormVisibility() {
  const role = $('#accessRole').value;
  $('#accessCoachWrap').hidden = role !== 'coach';
  $('#accessChildWrap').hidden = role !== 'parent';
}

Object.assign(actions, {
  'access-genpw': () => { $('#accessTempPw').value = genTempPassword(); },
  'access-add': async () => {
    const email = ($('#accessAddForm [name=email]').value || '').trim().toLowerCase();
    const role = $('#accessRole').value;
    const password = $('#accessTempPw').value;
    if (!email || !email.includes('@') || password.length < 6) { toast('Enter a valid email and a 6+ character password.'); return; }
    if (session.offline || !window.KUFC_CLOUD) { toast('Access management needs the cloud.'); return; }
    const member = {
      role,
      coachId: role === 'coach' ? $('#accessCoach').value : null,
      childId: role === 'parent' ? $('#accessChild').value : null,
      createdAt: new Date().toISOString(),
      createdBy: session.email || 'admin',
    };
    const btn = $('#accessAddBtn');
    btn.disabled = true; btn.textContent = 'Creating…';
    try {
      // 1) create the Firebase login on the secondary app (admin stays signed in)
      try {
        await window.KUFC_CLOUD.createMemberUser(email, password);
      } catch (e) {
        if (e && e.code === 'auth/email-already-in-use') {
          toast('Login already exists — updating their club access instead.');
        } else if (e && e.code === 'auth/invalid-email') {
          toast('That email address looks invalid.'); btn.disabled = false; btn.textContent = 'Create member'; return;
        } else { throw e; }
      }
      // 2) grant club access via the members collection
      const { fs, firestore } = window.KUFC_CLOUD;
      await fs.setDoc(fs.doc(firestore, 'members', email), member);
      $('#accessResult').innerHTML = `<div class="ann-item" style="margin-top:10px">✅ <strong>${esc(email)}</strong> can now sign in as <strong>${esc(ROLE_LABEL[role] || role)}</strong>.<br>
        ${member.childId ? `Linked to <strong>${esc(playerById(db, member.childId)?.name || '')}</strong>. ` : ''}${member.coachId ? `Coach login: <strong>${esc(coachById(db, member.coachId)?.fullName || '')}</strong>. ` : ''}<br>
        Share these on WhatsApp:<br><code>${esc(email)}</code> · <code>${esc(password)}</code><br>
        <span class="muted">They should use “Forgot password?” if they want their own password later.</span></div>`;
      toast('Member added ☁️');
      renderAccess();
    } catch (e) {
      console.warn('create member failed', e);
      toast('Could not create member — is the admin signed in? (' + (e.code || e.message) + ')');
    } finally {
      btn.disabled = false; btn.textContent = 'Create member';
    }
  },
  'access-revoke': async (el) => {
    const email = el.dataset.email;
    if (!window.KUFC_CLOUD) return;
    const { fs, firestore } = window.KUFC_CLOUD;
    try {
      await fs.deleteDoc(fs.doc(firestore, 'members', email));
      toast('Access revoked for ' + email + ' — they cannot open the app anymore.');
      renderAccess();
    } catch (e) { console.warn(e); toast('Could not revoke: ' + (e.code || e.message || e)); }
  },
  'access-approve': async (el) => {
    const email = el.dataset.email;
    const row = el.closest('tr');
    const role = row.querySelector('.req-role').value;
    const link = row.querySelector('.req-link').value;
    if (!window.KUFC_CLOUD) return;
    const member = { role, coachId: role === 'coach' ? link : null, childId: role === 'parent' ? link : null, createdAt: new Date().toISOString(), createdBy: (session.email || 'admin') + ' (approved request)' };
    try {
      const { fs, firestore } = window.KUFC_CLOUD;
      await fs.setDoc(fs.doc(firestore, 'members', email), member);
      await fs.deleteDoc(fs.doc(firestore, 'requests', email));
      toast('Access granted to ' + email + ' ✅');
      renderAccess();
    } catch (e) { console.warn(e); toast('Approve failed: ' + (e.code || e.message || e)); }
  },
  'access-reject': async (el) => {
    const email = el.dataset.email;
    if (!window.KUFC_CLOUD) return;
    try {
      const { fs, firestore } = window.KUFC_CLOUD;
      await fs.deleteDoc(fs.doc(firestore, 'requests', email));
      toast('Request declined for ' + email);
      renderAccess();
    } catch (e) { console.warn(e); toast('Could not decline: ' + (e.code || e.message || e)); }
  },
  'access-resetpw': async (el) => {
    if (!window.KUFC_CLOUD) return;
    try {
      await window.KUFC_CLOUD.authFns.sendPasswordResetEmail(window.KUFC_CLOUD.auth, el.dataset.email);
      toast('Password reset email sent to ' + el.dataset.email);
    } catch (e) { console.warn(e); toast('Could not send reset email: ' + (e.code || e.message || e)); }
  },
});

// bind its own controls (loaded after views-c.js, before any user interaction)
$('#accessRefreshBtn').addEventListener('click', () => renderAccess());
$('#requestsRefreshBtn').addEventListener('click', () => renderRequests());
$('#accessAddBtn').addEventListener('click', () => handleAction({ dataset: { action: 'access-add' } }));
$('#accessGenPwBtn').addEventListener('click', () => handleAction({ dataset: { action: 'access-genpw' } }));
$('#accessRole').addEventListener('change', syncAccessFormVisibility);
syncAccessFormVisibility();

// re-render whenever the view becomes visible
window.addEventListener('view:shown', (e) => { if (e.detail === 'access') renderAccess(); });
