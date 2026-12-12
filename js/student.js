// Student screens (§5 stages 0 to 8, §6). Answers stay a draft until Approve.
import { STEPS, visibleSteps, isComplete, toAnswers } from './checkin.js';
import { buildPlan, buildSummary } from './plan.js';
import { phqLevel } from './rules.js';
import { saveDraft, loadDraft, deleteDraft, createCase, updateCase, listCases, caseStatus, reopen } from './store.js';
import { TIPS } from './data.js';
import { esc, meaning, STATUSES, day2Due } from './view.js';

const main = document.getElementById('view');
let a = {};          // flat answers
let at = 'promise';  // current screen: 'promise', 'plan', 'summary' or a step id
let urgentFrom = null;
let tracked = null;  // { id, status, person } while the tracker is on screen

const save = () => { if (Object.keys(a).length) saveDraft({ answers: a, at }); };
const show = (html, focus = true, cls = '') => {
  main.innerHTML = `<div class="screen ${cls}">${html}</div>`;
  if (focus) { scrollTo(0, 0); main.querySelector('h1').focus(); }
};
const $ = s => main.querySelector(s);
const stepById = id => STEPS.find(s => s.id === id);
const toastEl = document.getElementById('toast');
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}
const initials = name => name.replace(/^(Dr|Nurse)\s+/, '').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
const when = days => days === 0 ? 'Today'
  : new Date(Date.now() + days * 864e5).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });

function go(id) {
  tracked = null;
  at = id;
  save();
  if (id === 'promise') return promise();
  if (id === 'plan') return plan();
  if (id === 'summary') return summary();
  renderStep(stepById(id));
}

// ---------- Start ----------
function promise() {
  // The promise sentences are the §6 Step 0 wording, split into points so they can be scanned.
  show(`<p class="eyebrow">Student support</p>
    <h1 class="hero" tabindex="-1">Tell your story once.<span>Never wait in silence.</span></h1>
    <ul class="promises">
      <li>Nothing you tell us is shared without your OK.</li>
      <li class="exception">There is one exception: if you tell us you may not be safe, a trained person will contact you.</li>
      <li>You can delete your answers before you approve. After that, your case is kept only as long as <span class="placeholder">[retention period set by the university]</span>, and you can ask for it to be closed.</li>
      <li>Your answers are kept separate from your academic record. <span class="placeholder">[University to confirm this before we say it.]</span></li>
    </ul>
    <div class="cta">
      <button type="button" class="btn btn-primary btn-lg" data-act="start">Start the check-in</button>
      <p class="meta">About 90 seconds. You can skip questions.</p>
      <button type="button" class="btn btn-ghost" data-act="talk">I just need to talk to someone</button>
    </div>
    <details class="lookup">
      <summary>Already have a case?</summary>
      <form novalidate>
        <label class="sr" for="ref">Case reference</label>
        <input id="ref" class="input" placeholder="OD-2026-0001" autocomplete="off" spellcheck="false">
        <button type="submit" class="btn btn-ghost">Open</button>
      </form>
      <p class="error" role="alert" hidden>That doesn't look like a case reference. It starts with OD, like OD-2026-0001.</p>
    </details>`);
  $('.lookup form').onsubmit = e => {
    e.preventDefault();
    const ref = $('#ref').value.trim().toUpperCase();
    if (!/^OD-\d{4}-\d{4}$/.test(ref)) return ($('.lookup .error').hidden = false);
    location.hash = ref;
  };
  $('[data-act=start]').onclick = () => { a.quickStart = false; go(visibleSteps(a)[0].id); };
  $('[data-act=talk]').onclick = () => { a.quickStart = true; go(visibleSteps(a)[0].id); };
}

// The safety exception may already have alerted someone; never claim otherwise.
const sentNote = ans => ans.urgentCaseId
  ? 'A trained person has been alerted, as we said at the start. Nothing else has been sent.'
  : 'Nothing has been sent to anyone.';

function resume(draft) {
  show(`<h1 tabindex="-1">Welcome back</h1>
    <p class="lede">You have a check-in you didn't finish. ${sentNote(draft.answers)}</p>
    <div class="cta">
      <button type="button" class="btn btn-primary btn-lg" data-act="continue">Continue where you left off</button>
      <button type="button" class="btn btn-ghost" data-act="restart">Start again</button>
    </div>`);
  $('[data-act=continue]').onclick = () => { a = draft.answers; go(draft.at); };
  $('[data-act=restart]').onclick = () => { deleteDraft(); a = {}; go('promise'); };
}

// ---------- Check-in ----------
const field = q => `<fieldset><legend>${q.label}</legend>
  <div class="choices${q.multi && q.options.length > 4 ? ' two' : ''}">${q.options.map(([value, label]) => {
    const checked = q.multi ? (a[q.key] || []).includes(value) : a[q.key] === value;
    return `<label class="choice"><input type="${q.multi ? 'checkbox' : 'radio'}" name="${q.key}" value="${value}"${checked ? ' checked' : ''}><span>${label}</span></label>`;
  }).join('')}</div></fieldset>`;

const thread = (i, n) => `<div class="thread" aria-hidden="true">${Array.from({ length: n }, (_, k) =>
  `<i class="${k < i ? 'done' : k === i ? 'now' : ''}"></i>`).join('')}</div>`;

function renderStep(step) {
  const steps = visibleSteps(a);
  const i = steps.indexOf(step);
  // One single-choice question: a tap or click moves on by itself. Keyboard users still press Continue,
  // because arrow keys change a radio without meaning "I'm done".
  const auto = step.questions.length === 1 && !step.questions[0].multi;
  show(`<div class="topline">
      <button type="button" class="btn btn-text" data-act="back">← Back</button>
      <span class="eyebrow">Question ${i + 1} of ${steps.length}</span>
    </div>
    ${thread(i, steps.length)}
    <h1 tabindex="-1">${step.title}</h1>
    ${step.intro ? `<p class="lede">${step.intro}</p>` : ''}
    <form novalidate>
      ${step.questions.map(field).join('')}
      <p class="error" role="alert" hidden>${step.questions.length > 1 ? 'Answer each question to continue' : 'Choose an answer to continue'}${step.skippable ? ', or skip this one' : ''}.</p>
      <div class="bar">
        ${step.skippable ? '<button type="button" class="btn btn-text" data-act="skip">Skip this</button>' : ''}
        <button type="submit" class="btn btn-primary">${i === steps.length - 1 ? 'See my plan' : 'Continue'}</button>
      </div>
    </form>`);
  const form = $('form');
  let lastPointer = 0, leaving = false;
  form.onpointerup = () => (lastPointer = Date.now());

  form.onchange = e => {
    const q = step.questions.find(q => q.key === e.target.name);
    a[q.key] = q.multi ? [...form.querySelectorAll(`[name="${q.key}"]:checked`)].map(i => i.value) : e.target.value;
    if (step.id === 'phq') delete a.phqSkipped;
    delete a.summary; // answers changed, so the summary is rebuilt
    form.querySelector('.error').hidden = true;
    save();
    if (auto && Date.now() - lastPointer < 800) setTimeout(() => form.requestSubmit(), 280);
  };
  form.onsubmit = e => {
    e.preventDefault();
    if (leaving) return;
    if (!isComplete(step, a)) return (form.querySelector('.error').hidden = false);
    leaving = true;
    next(step);
  };
  $('[data-act=back]').onclick = () => {
    const prev = steps[i - 1];
    go(prev ? prev.id : 'promise');
  };
  const skip = $('[data-act=skip]');
  if (skip) skip.onclick = () => {
    step.questions.forEach(q => delete a[q.key]);
    if (step.id === 'phq') a.phqSkipped = true;
    next(step);
  };
}

function next(step) {
  if (step.id === 'safety' && a.safety !== 'Yes') return urgent(true);
  const steps = visibleSteps(a);
  const after = steps[steps.indexOf(step) + 1];
  go(after ? after.id : 'plan');
}

// ---------- Urgent (§10). Must be reviewed by a clinician before any real use. ----------
// fromSafety: the student answered "No" or "Not sure", so a Critical case is raised at once (the Step 0 exception).
// From the header link, nothing is raised until the student asks to be contacted.
function urgent(fromSafety) {
  if (at !== 'urgent') urgentFrom = at;
  if (fromSafety && !a.urgentCaseId) {
    a.urgentCaseId = createCase({ needs: ['Urgent'], priority: 'Critical', team: 'On-duty person', safety: a.safety }).id;
    save();
  }
  show(`${fromSafety ? '' : '<div class="topline"><button type="button" class="btn btn-text" data-act="back">← Back to the check-in</button></div>'}
    <h1 tabindex="-1">Help right now</h1>
    ${a.urgentCaseId && fromSafety ? '<p class="notice glow">We are alerting a trained person.</p>' : ''}
    <div class="stack">
      <a class="call" href="#" data-placeholder>Call the university crisis contact <span class="placeholder">[number once confirmed]</span></a>
      <a class="call" href="#" data-placeholder>Text the crisis line <span class="placeholder">[number once confirmed]</span></a>
      <a class="call solid" href="tel:112">In immediate danger, call 112 <small>Emergency</small></a>
    </div>
    <p><span class="tag">Demo: crisis numbers and the alert are simulated</span></p>
    <form class="card" novalidate>
      <fieldset><legend>If you would like us to reach you, tell us how.</legend>
        <div class="choices row">
          <label class="choice"><input type="radio" name="method" value="call"><span>Phone call</span></label>
          <label class="choice"><input type="radio" name="method" value="text"><span>Text message</span></label>
        </div>
      </fieldset>
      <div class="field" style="margin-top:1rem">
        <label for="number">Phone number</label>
        <input id="number" name="number" type="tel" autocomplete="tel" inputmode="tel" class="input">
      </div>
      <p class="error" role="alert" hidden style="margin-top:.8rem">Choose call or text, and enter a phone number.</p>
      <div class="bar" style="position:static;background:none;padding-bottom:0;margin-top:1rem !important">
        <button type="submit" class="btn btn-primary">Send my number</button>
      </div>
    </form>
    <p class="notice" role="status" hidden></p>`, true, 'urgent-screen');

  main.querySelectorAll('[data-placeholder]').forEach(l => (l.onclick = e => e.preventDefault()));
  const back = $('[data-act=back]');
  if (back) back.onclick = () => go(urgentFrom);

  const form = $('form');
  form.onsubmit = e => {
    e.preventDefault();
    const method = form.querySelector('[name=method]:checked')?.value;
    const number = form.number.value.trim();
    if (!method || !/^\+?[\d\s-]{7,16}$/.test(number)) return (form.querySelector('.error').hidden = false);
    // From the header link, asking to be contacted is what raises the case.
    const id = a.urgentCaseId ?? (a.urgentCaseId = createCase({ needs: ['Urgent'], priority: 'Critical', team: 'On-duty person' }).id);
    updateCase(id, { contact: { method, number } });
    save();
    form.remove();
    const sent = $('[role=status]');
    sent.hidden = false;
    sent.textContent = `Sent. The trained person on duty will ${method === 'text' ? 'text' : 'call'} you on this number. Keep the numbers above in case you need them sooner.`;
  };
}

// ---------- Plan (§5 stage 3). Nothing is sent from here. ----------
function card(c) {
  const [first, ...rest] = c.options;
  if (!c.full) return `<article class="card person"><span class="avatar" aria-hidden="true">${initials(first.person)}</span>
    <div><p class="dept">${first.team}</p><h2>${first.person}</h2><p class="when">${when(first.inDays)}, ${first.time}</p></div></article>`;
  return `<article class="card person is-full"><span class="avatar" aria-hidden="true">${initials(first.person)}</span>
    <div><p class="dept">${c.service}, fully booked</p><h2>${first.person}</h2>
      <p class="when">Earliest appointment: ${when(first.inDays)}, ${first.time}</p></div>
    <div class="meanwhile"><p>In the meantime</p><ul>${rest.map(o => `<li>${o.person ? `${o.person}, ${o.team}, ${when(o.inDays)}` : o.team}</li>`).join('')}</ul></div></article>`;
}

function plan() {
  const p = buildPlan(toAnswers(a));
  show(`<div class="topline"><button type="button" class="btn btn-text" data-act="back">← Back</button><span class="eyebrow">Your plan</span></div>
    <h1 tabindex="-1">${p.cards.length > 1 ? `${p.cards.length} people can help, working together` : 'Here is who can help'}</h1>
    <p class="lede">Based on your answers. Nothing is sent until you approve your summary next.</p>
    <div class="stack">${p.cards.map(card).join('')}</div>
    <p><span class="tag">Sample availability for the demo</span></p>
    <div class="bar"><button type="button" class="btn btn-primary" data-act="next">Review my summary</button></div>`);
  $('[data-act=back]').onclick = () => go(visibleSteps(a).at(-1).id);
  $('[data-act=next]').onclick = () => go('summary');
}

// ---------- Summary (§5 stage 4). Only Approve creates a case. ----------
function summary() {
  const ans = toAnswers(a);
  const p = buildPlan(ans);
  a.summary ??= buildSummary(ans);
  a.contact ??= ans.contact;
  save();
  const labels = ["What's going on", 'How it is affecting you', 'Anything else they should know'];
  const contact = [['phone', 'Phone call'], ['text', 'Text message'], ['email', 'Email']];
  const people = p.cards.map(c => c.options[0]);
  show(`<div class="topline"><button type="button" class="btn btn-text" data-act="back">← Back</button><span class="eyebrow">Your summary</span></div>
    <h1 tabindex="-1">Check what we'll send</h1>
    <p class="lede">This is all staff will read. Change anything you like.</p>
    <form novalidate>
      ${labels.map((l, i) => `<div class="field"><label for="s${i}">${l}</label><textarea id="s${i}" class="input" rows="2"></textarea></div>`).join('')}
      <fieldset style="margin-top:1.75rem"><legend>How should they contact you?</legend>
        <div class="choices row">${contact.map(([v, l]) => `<label class="choice"><input type="radio" name="contact" value="${v}"${a.contact === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>
      </fieldset>
      <section class="who" style="margin-top:1.75rem" aria-labelledby="who-h">
        <h2 id="who-h" class="dept">Who will see this</h2>
        <ul>${people.map(o => `<li><span class="avatar" aria-hidden="true">${o.person ? initials(o.person) : '·'}</span><span>${o.person ? `<b>${o.person}</b>, ${o.team}` : o.team}</span></li>`).join('')}</ul>
        <p class="hint">No one else. Staff don't see your answers to the individual questions.</p>
      </section>
      <p class="error" role="alert" hidden style="margin-top:1rem">Choose how they should contact you.</p>
      <div class="bar"><button type="submit" class="btn btn-primary">Approve and send</button></div>
    </form>`);
  const form = $('form');
  labels.forEach((_, i) => (form[`s${i}`].value = a.summary[i]));
  form.oninput = e => {
    if (e.target.name === 'contact') { a.contact = e.target.value; form.querySelector('.error').hidden = true; }
    else a.summary[Number(e.target.id.slice(1))] = e.target.value;
    save();
  };
  $('[data-act=back]').onclick = () => go('plan');
  form.onsubmit = e => {
    e.preventDefault();
    if (!a.contact) return (form.querySelector('.error').hidden = false);
    const first = p.cards[0].options[0];
    const c = createCase({
      needs: ans.needs.length ? ans.needs : ['Talk to someone'],
      summary: a.summary.map(s => s.trim()).filter(Boolean),
      priority: p.priority, rule: p.rule, concern: phqLevel(ans.phq),
      team: first.team, person: first.person,
      referrals: people,
      contact: { method: a.contact }, deadline: ans.deadline,
      barriers: ans.barriers, leavingFlag: p.leavingFlag,
    });
    deleteDraft();
    a = {};
    approved(c);
  };
}

// ---------- Sent (§5 stage 5): something useful during the wait ----------
function approved(c) {
  const tip = TIPS[c.needs.find(n => TIPS[n])] ?? TIPS.default;
  show(`<span class="done-mark" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 22 22"><path d="M4 11.5l4.5 4.5L18 6.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>
    <h1 tabindex="-1">Sent. You're in the queue.</h1>
    <div class="ref"><div><p class="dept">Your case reference</p><code>${c.id}</code></div>
      <button type="button" class="btn btn-text" data-act="copy">Copy</button></div>
    <section class="stack" aria-label="Who has your case">
      ${c.referrals.filter(r => r.person).map(r => `<article class="card person"><span class="avatar" aria-hidden="true">${initials(r.person)}</span>
        <div><p class="dept">${esc(r.team)}</p><h2>${esc(r.person)}</h2><p class="when">${when(r.inDays)}, ${r.time}</p></div></article>`).join('')}
    </section>
    <section class="card"><p class="dept">One useful thing to do tonight</p><p style="margin-top:.3rem">${tip}</p></section>
    <p class="notice">We'll check in on day 2 to ask whether someone has been in touch.</p>
    <p><span class="tag">Sample availability for the demo</span></p>
    <div class="bar"><button type="button" class="btn btn-text" data-act="done">Done</button><a class="btn btn-primary" href="#${c.id}">Track my case</a></div>`);
  $('[data-act=done]').onclick = () => go('promise');
  $('[data-act=copy]').onclick = async () => {
    try { await navigator.clipboard.writeText(c.id); toast('Reference copied'); }
    catch { toast(`Write it down: ${c.id}`); }
  };
}

// ---------- Tracker (§8). Opened by #OD-YYYY-NNNN in the address. ----------
function tracker(id, updated = false) {
  const c = listCases().find(x => x.id === id);
  if (!c) {
    tracked = null;
    show(`<h1 tabindex="-1">We can't find ${esc(id)}</h1>
      <p class="lede">Cases are kept on the device they were made on in this prototype. Check the reference and try again.</p>
      <div class="bar"><button type="button" class="btn btn-primary" data-act="home">Back to start</button></div>`);
  } else {
    const s = caseStatus(c);
    tracked = { id, status: s, person: c.person };
    const steps = s === 'Reopened' ? [...STATUSES.slice(0, -1), 'Reopened'] : STATUSES;
    const now = steps.indexOf(s);
    const visited = new Set(c.history.map(h => h.status));
    // The headline is the answer to "where is my case?", in plain words.
    show(`<div class="topline"><button type="button" class="btn btn-text" data-act="home">← Start</button><span class="eyebrow">Case ${c.id}</span></div>
      <h1 tabindex="-1">${esc(meaning(s, c))}</h1>
      ${updated ? '<p class="notice glow" role="status">You have an update on your request <span class="tag">Simulated notification</span></p>' : ''}
      ${followUp(c, s)}
      <ol class="timeline">${steps.map((x, k) => `<li class="${k === now ? 'now' : visited.has(x) ? 'done' : ''}"${k === now ? ' aria-current="step"' : ''}>
        <strong>${x}</strong>${k === now ? '' : esc(meaning(x, c))}</li>`).join('')}</ol>
      ${['Assigned', 'In touch', 'In progress'].includes(s) ? `<p><button type="button" class="btn btn-ghost" data-act="reopen">This didn't help</button></p>` : ''}
      <p><span class="tag">Sample staff names for the demo</span></p>
      <details><summary>History</summary><ul class="history">${c.history.map(h =>
        `<li>${new Date(h.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}  ${h.status}</li>`).join('')}</ul></details>
      ${!c.day2 && !c.day2Demo && !['Resolved', 'Reopened'].includes(s) ? '<div class="bar"><button type="button" class="btn btn-quiet" data-act="day2demo">Demo: jump to day 2</button></div>' : ''}`, !updated);
    wireFollowUp(c);
  }
  $('[data-act=home]').onclick = () => { history.replaceState(null, '', location.pathname); go('promise'); };
}

// §5 stages 7 and 8: day-2 check-in, "This didn't help", and confirm or reopen once resolved.
function followUp(c, s) {
  if (s === 'Resolved') {
    if (!c.confirmed) return `<section class="card"><p><b>${esc(c.person ?? 'Staff')}</b> marked your case resolved. Did that sort it out?</p>
      <div class="bar" style="position:static;background:none;padding-bottom:0;margin-top:1rem !important">
        <button type="button" class="btn btn-ghost" data-act="reopen">No, reopen it</button>
        <button type="button" class="btn btn-primary" data-act="confirm">Yes, close my case</button></div></section>`;
    return `<p class="notice">You confirmed this is resolved. Thank you.</p>
      ${c.leavingFlag ? '<p class="notice">We will check in with you again in 3 months. <span class="tag">Demo: not actually scheduled</span></p>' : ''}`;
  }
  if (s === 'Reopened') return '<p class="notice glow">Your case is back in the queue. Someone will pick it up again.</p>';
  let html = '';
  if (day2Due(c, Date.now())) html += `<form id="day2" class="card" novalidate><p class="dept">Day 2 check-in</p>
      <fieldset style="margin-top:.6rem"><legend>Has someone been in touch?</legend>
        <div class="choices row">
          <label class="choice"><input type="radio" name="inTouch" value="yes"><span>Yes</span></label>
          <label class="choice"><input type="radio" name="inTouch" value="no"><span>No, not yet</span></label></div></fieldset>
      <fieldset><legend>If they have, did it help?</legend>
        <div class="choices row">
          <label class="choice"><input type="radio" name="helped" value="yes"><span>Yes</span></label>
          <label class="choice"><input type="radio" name="helped" value="not-yet"><span>Too early to say</span></label>
          <label class="choice"><input type="radio" name="helped" value="no"><span>No</span></label></div></fieldset>
      <p class="error" role="alert" hidden style="margin-top:.8rem">Answer the first question to send.</p>
      <div class="bar" style="position:static;background:none;padding-bottom:0;margin-top:1rem !important"><button type="submit" class="btn btn-primary">Send answer</button></div></form>`;
  else if (c.day2) html += c.day2.inTouch === 'no'
    ? '<p class="notice glow">Thanks for telling us. We have let the team lead know no one has been in touch yet. <span class="tag">Simulated</span></p>'
    : '<p class="notice">Thanks for your day 2 answer.</p>';
  return html;
}

function wireFollowUp(c) {
  const on = (act, msg, fn) => { const b = $(`[data-act=${act}]`); if (b) b.onclick = () => { fn(); tracker(c.id); if (msg) toast(msg); }; };
  on('reopen', 'Case reopened', () => reopen(c.id));
  on('confirm', 'Case closed', () => updateCase(c.id, { confirmed: true }));
  on('day2demo', '', () => updateCase(c.id, { day2Demo: true }));
  const form = $('#day2');
  if (!form) return;
  form.onsubmit = e => {
    e.preventDefault();
    const inTouch = form.querySelector('[name=inTouch]:checked')?.value;
    if (!inTouch) return (form.querySelector('.error').hidden = false);
    const helped = form.querySelector('[name=helped]:checked')?.value ?? null;
    updateCase(c.id, { day2: { inTouch, helped, at: Date.now() }, ...(inTouch === 'no' && { escalated: true }) });
    if (helped === 'no') reopen(c.id);
    tracker(c.id);
    toast('Answer sent');
  };
}

const openFromHash = () => location.hash.startsWith('#OD-') && (tracker(decodeURIComponent(location.hash.slice(1))), true);
addEventListener('hashchange', openFromHash);
// Another tab (the staff page) changed a case: refresh the tracker and show a neutral notice (§8).
addEventListener('storage', e => {
  if (e.key !== 'od.cases' || !tracked) return;
  const c = listCases().find(x => x.id === tracked.id);
  if (c && (caseStatus(c) !== tracked.status || c.person !== tracked.person)) tracker(tracked.id, true);
});

document.getElementById('help').onclick = () => urgent(false);
const dialog = document.getElementById('confirm-delete');
document.getElementById('delete').onclick = () => dialog.showModal();
dialog.onclick = e => {
  if (e.target === dialog) return dialog.close(); // backdrop click keeps the answers
  if (e.target.value === 'keep') return dialog.close();
  if (e.target.value !== 'delete') return;
  dialog.close();
  deleteDraft();
  a = {};
  go('promise');
  toast('Your answers were deleted');
};

const draft = loadDraft();
openFromHash() || (draft ? resume(draft) : promise());
