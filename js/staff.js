// Staff dashboard (§11): the queue on the left, the chosen case (or capacity) on the right.
import { listCases, updateCase, addStatus, caseStatus } from './store.js';
import { TEAMS } from './data.js';
import { targetHours } from './rules.js';
import { seedCases } from './seed.js';
import { esc, sortQueue, msLeft, clock, duration, STATE_LABEL, BARRIER_STAFF } from './view.js';

if (!localStorage.getItem('od.seeded')) {
  seedCases();
  localStorage.setItem('od.seeded', '1');
}

const $ = id => document.getElementById(id);
const OUTCOMES = ['Support given', 'Referred to another service', 'Student did not respond', 'No longer needed'];
const CONCERN = { none: 'None', mild: 'Mild', moderate: 'Moderate', severe: 'Severe', skipped: 'Not answered' };
const ALL_STAFF = Object.entries(TEAMS).flatMap(([team, t]) => t.staff.map(person => ({ team, person })));
const fmt = at => new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
let selected = null;

let toastTimer;
function toast(msg) {
  $('toast').textContent = msg;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2600);
}

const contactText = c => (c.contact ? `${c.contact.method[0].toUpperCase()}${c.contact.method.slice(1)}${c.contact.number ? `, ${c.contact.number}` : ''}` : 'Not given');

function clockCell(c, now) {
  if (c.priority === 'Critical') return '<div class="clock"><b>Now</b><span class="sub">On-duty person notified (simulated)</span></div>';
  const ms = msLeft(c, now);
  const used = Math.min(1, Math.max(0, 1 - ms / (targetHours(c.priority) * 3600e3)));
  return `<div class="clock"><b>${ms >= 0 ? `${duration(ms)} left` : `${duration(ms)} over`}</b>
    <span class="sub">${STATE_LABEL[clock(c, now)]}</span><span class="meter" aria-hidden="true"><i style="width:${Math.round(used * 100)}%"></i></span></div>`;
}

function renderStats(open, now) {
  const n = f => open.filter(f).length;
  $('stats').innerHTML = `
    <span class="stat crit"><b>${n(c => c.priority === 'Critical')}</b> critical</span>
    <span class="stat red"><b>${n(c => c.priority !== 'Critical' && clock(c, now) === 'red')}</b> over target</span>
    <span class="stat"><b>${n(c => clock(c, now) === 'amber')}</b> due soon</span>
    <span class="stat"><b>${open.length}</b> open</span>`;
}

function renderQueue() {
  const now = Date.now();
  const open = sortQueue(listCases(), now);
  renderStats(open, now);
  const rows = open.map(c => {
    const s = caseStatus(c);
    const waiting = s === 'Received' || s === 'Reopened';
    return `<tr class="st-${clock(c, now)}${c.id === selected ? ' sel' : ''}" data-row="${c.id}">
      <td><button type="button" class="id" data-id="${c.id}" aria-label="Open case ${c.id}">${c.id}</button><span class="sub">${duration(now - c.createdAt)} old</span></td>
      <td><span class="pri pri-${c.priority}">${c.priority}</span></td>
      <td>${esc(c.needs.join(', '))}</td>
      <td>${s}${c.reopenCount ? ` <span class="sub">Reopened ${c.reopenCount}x</span>` : ''}${c.escalated ? '<span class="flag">Escalated to team lead</span>' : ''}</td>
      <td>${clockCell(c, now)}</td>
      <td class="hide-sm">${waiting ? `<span class="sub">Suggested</span>${esc(c.person ?? 'On-duty person')}` : esc(c.person ?? 'On-duty person')}</td>
      <td class="hide-sm">${esc(contactText(c))}</td></tr>`;
  });
  $('queue').innerHTML = `<table class="queue"><thead><tr><th>Case</th><th>Priority</th><th>Need</th><th>Status</th><th>Time to target</th><th class="hide-sm">Assigned to</th><th class="hide-sm">Contact</th></tr></thead>
    <tbody>${rows.join('') || '<tr><td colspan="7" class="empty">No open cases. New requests appear here as soon as a student approves them.</td></tr>'}</tbody></table>`;
}

// One click target for the whole row; the case ID button keeps it reachable by keyboard.
$('queue').onclick = e => {
  const row = e.target.closest('[data-row]');
  if (!row) return;
  selected = row.dataset.row;
  render();
  $('side').querySelector('h2').focus();
};

function renderCapacity() {
  $('side').innerHTML = `<div class="panel-head"><h2 tabindex="-1">Capacity</h2><span class="tag">Sample numbers</span></div>
    <div class="body">
      <p class="empty">Pick a case from the queue to see what the student approved and act on it.</p>
      <table class="cap"><thead><tr><th>Team</th><th>State</th><th>Next slot</th><th>Held for High</th></tr></thead><tbody>
      ${Object.entries(TEAMS).map(([name, t]) => `<tr><td>${name}</td><td class="state state-${t.state}">${t.state}</td>
        <td>${t.nextSlotInDays === 0 ? 'Today' : `In ${t.nextSlotInDays} day${t.nextSlotInDays > 1 ? 's' : ''}`}</td><td>${t.heldForHigh || '-'}</td></tr>`).join('')}
      </tbody></table>
      <div><h3>When a team is full</h3><p>The student is offered, in order: the next slot with an honest date, an equivalent service, guided self-help or a drop-in, then tele-support or a helpline.</p></div>
    </div>`;
}

function renderCase() {
  const c = listCases().find(x => x.id === selected);
  if (!c) return renderCapacity();
  const s = caseStatus(c);
  const open = s !== 'Resolved';
  const waiting = s === 'Received' || s === 'Reopened';
  $('side').innerHTML = `<div class="panel-head">
      <h2 tabindex="-1">${c.id} <span class="pri pri-${c.priority}">${c.priority}</span></h2>
      <button type="button" class="btn btn-text" data-act="close" aria-label="Close case and show capacity">Close</button>
    </div>
    <div class="body">
      <div><h3>Status</h3><p><b>${s}</b>${c.person ? `, ${esc(c.person)}` : ''}${c.escalated ? '<span class="flag">Escalated to team lead</span>' : ''}</p></div>
      ${open ? `<div class="do">
        ${waiting ? '<button type="button" class="btn btn-primary" data-act="accept">Accept</button>' : ''}
        ${s !== 'In touch' ? `<button type="button" class="btn ${waiting ? 'btn-ghost' : 'btn-primary'}" data-act="In touch">Mark in touch</button>` : ''}
        ${s !== 'In progress' ? '<button type="button" class="btn btn-ghost" data-act="In progress">Mark in progress</button>' : ''}
      </div>` : ''}
      <div><h3>What the student approved</h3>
        ${c.summary?.length ? `<ul class="quote">${c.summary.map(l => `<li>${esc(l)}</li>`).join('')}</ul>` : '<p>Urgent safety answer. No summary.</p>'}</div>
      ${c.barriers?.length ? `<div><h3>Reaching out is hard because</h3><div class="chips">${c.barriers.map(b => `<span class="chip">${BARRIER_STAFF[b]}</span>`).join('')}</div></div>` : ''}
      <dl class="facts">
        <dt>Contact</dt><dd>${esc(contactText(c))}</dd>
        <dt>Deadline</dt><dd>${{ week: 'Within a week', month: 'Within a month' }[c.deadline] ?? 'None given'}</dd>
        ${c.concern ? `<dt>Concern</dt><dd>${CONCERN[c.concern]} <span class="sub" style="font-weight:400">PHQ-4 screener, not a diagnosis</span></dd>` : ''}
        ${c.referrals ? `<dt>Referred to</dt><dd>${c.referrals.map(r => esc(r.person ? `${r.person}, ${r.team}` : r.team)).join('<br>')}</dd>` : ''}
        ${c.day2 ? `<dt>Day 2</dt><dd>${c.day2.inTouch === 'yes' ? `In touch. Helped: ${{ yes: 'yes', 'not-yet': 'too early to say', no: 'no' }[c.day2.helped] ?? 'not answered'}` : 'No one in touch yet. Escalated.'}</dd>` : ''}
        ${c.reopenCount ? `<dt>Reopened</dt><dd>${c.reopenCount} time${c.reopenCount > 1 ? 's' : ''}, clock restarted</dd>` : ''}
      </dl>
      ${c.notes?.length ? `<div><h3>Handover notes</h3><ul class="quote">${c.notes.map(n => `<li><b>${esc(n.from)} to ${esc(n.to)}:</b> ${esc(n.note)}</li>`).join('')}</ul></div>` : ''}
      ${c.outcome ? `<div><h3>Outcome</h3><p>${esc(c.outcome)}. ${c.confirmed ? 'Student confirmed it is resolved.' : s === 'Resolved' ? 'Waiting for the student to confirm or reopen.' : ''}</p>
        ${c.leavingFlag && s === 'Resolved' ? '<p style="margin-top:.4rem">3-month check-in scheduled <span class="tag">Slide only, not built</span></p>' : ''}</div>` : ''}
      ${open ? `<details>
        <summary>Reassign</summary>
        <form id="reassign" novalidate>
          <div class="field"><label for="to">New person</label>
            <select id="to" class="input">${ALL_STAFF.filter(p => p.person !== c.person).map(p => `<option value="${ALL_STAFF.indexOf(p)}">${esc(p.person)}, ${esc(p.team)}</option>`).join('')}</select></div>
          <div class="field"><label for="note">Handover note</label>
            <textarea id="note" class="input" rows="2" placeholder="What the next person needs, so the student never retells their story"></textarea></div>
          <p class="error" role="alert" hidden>Write a handover note to reassign.</p>
          <button type="submit" class="btn btn-primary">Reassign</button>
        </form>
      </details>
      <details>
        <summary>Mark resolved</summary>
        <form id="resolve" novalidate>
          <div class="field"><label for="outcome">Outcome</label>
            <select id="outcome" class="input"><option value="">Choose an outcome</option>${OUTCOMES.map(o => `<option>${o}</option>`).join('')}</select></div>
          <p class="error" role="alert" hidden>Choose an outcome to resolve.</p>
          <button type="submit" class="btn btn-primary">Mark resolved</button>
        </form>
      </details>` : ''}
      <details><summary>Status history</summary><ul class="history">${c.history.map(h => `<li>${fmt(h.at)}  ${h.status}</li>`).join('')}</ul></details>
    </div>`;

  const side = $('side');
  side.querySelector('[data-act=close]').onclick = () => { selected = null; render(); $('side').querySelector('h2').focus(); };
  if (!open) return;
  const act = (fn, msg) => { fn(); render(); toast(msg); };
  const accept = side.querySelector('[data-act=accept]');
  if (accept) accept.onclick = () => act(() => addStatus(c.id, 'Assigned', { person: c.person ?? 'On-duty person' }), `Accepted. ${c.person ?? 'On-duty person'} has ${c.id}`);
  // Making contact answers the day-2 escalation.
  ['In touch', 'In progress'].forEach(st => {
    const b = side.querySelector(`[data-act="${st}"]`);
    if (b) b.onclick = () => act(() => addStatus(c.id, st, st === 'In touch' ? { escalated: false } : {}), `Marked ${st.toLowerCase()}`);
  });
  $('reassign').onsubmit = e => {
    e.preventDefault();
    const note = $('note').value.trim();
    if (!note) return ($('reassign').querySelector('.error').hidden = false);
    const to = ALL_STAFF[$('to').value];
    act(() => {
      updateCase(c.id, { notes: [...(c.notes ?? []), { from: c.person ?? 'On-duty person', to: to.person, note, at: Date.now() }] });
      addStatus(c.id, 'Assigned', { person: to.person, team: to.team });
    }, `Reassigned to ${to.person}`);
  };
  $('resolve').onsubmit = e => {
    e.preventDefault();
    const outcome = $('outcome').value;
    if (!outcome) return ($('resolve').querySelector('.error').hidden = false);
    act(() => addStatus(c.id, 'Resolved', { outcome }), `${c.id} marked resolved`);
  };
}

function render() { renderQueue(); renderCase(); }

// Demo control: wipes every case on this browser (student side too) and reloads the sample cases.
const dialog = $('confirm-reset');
$('reset').onclick = () => dialog.showModal();
dialog.onclick = e => {
  if (e.target === dialog || e.target.value === 'keep') return dialog.close();
  if (e.target.value !== 'reset') return;
  dialog.close();
  localStorage.clear();
  seedCases();
  localStorage.setItem('od.seeded', '1');
  selected = null;
  render();
  toast('Demo reset');
};

render();
setInterval(renderQueue, 30000); // clocks move; the side panel is left alone so typing is not lost
addEventListener('storage', e => {
  if (e.key !== 'od.cases') return;
  const before = new Set([...document.querySelectorAll('[data-row]')].map(r => r.dataset.row));
  render();
  const fresh = sortQueue(listCases(), Date.now()).filter(c => !before.has(c.id));
  if (fresh.length) toast(`New case ${fresh[0].id}`);
});
