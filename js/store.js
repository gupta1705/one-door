// Drafts and cases in localStorage. A case exists only after the student approves (§8).
const ls = () => globalThis.localStorage;
const DRAFT = 'od.draft', CASES = 'od.cases', COUNTER = 'od.counter';

export const saveDraft = answers => ls().setItem(DRAFT, JSON.stringify(answers));
export const loadDraft = () => JSON.parse(ls().getItem(DRAFT) ?? 'null');
export const deleteDraft = () => ls().removeItem(DRAFT);

export const listCases = () => JSON.parse(ls().getItem(CASES) ?? '[]');
const saveCases = cases => ls().setItem(CASES, JSON.stringify(cases));

export function nextCaseId(now = new Date()) {
  const n = Number(ls().getItem(COUNTER) ?? 0) + 1;
  ls().setItem(COUNTER, String(n));
  return `OD-${now.getFullYear()}-${String(n).padStart(4, '0')}`;
}

// Only §8 fields are kept. PHQ-4 item answers, debts and free text never get in (§12).
// 'safety' is kept for urgent cases only (Phase 3, §10).
const ALLOWED = ['needs', 'summary', 'priority', 'concern', 'team', 'person', 'contact', 'deadline', 'safety',
  'rule', 'referrals', 'barriers', 'leavingFlag'];

export function createCase(input, now = Date.now()) {
  const c = {
    id: nextCaseId(new Date(now)),
    createdAt: now,
    ...Object.fromEntries(ALLOWED.filter(k => k in input).map(k => [k, input[k]])),
    history: [{ status: 'Received', at: now }],
    outcome: null,
    reopenCount: 0,
  };
  saveCases([...listCases(), c]);
  return c;
}

export function updateCase(id, patch) {
  const cases = listCases();
  const c = cases.find(x => x.id === id);
  if (!c) throw new Error(`No case ${id}`);
  Object.assign(c, patch);
  saveCases(cases);
  return c;
}

export const caseStatus = c => c.history.at(-1).status;

// Adds a status to the history; patch can set person, team, outcome and so on.
export function addStatus(id, status, patch = {}, now = Date.now()) {
  const c = listCases().find(x => x.id === id);
  if (!c) throw new Error(`No case ${id}`);
  return updateCase(id, { ...patch, history: [...c.history, { status, at: now }] });
}

// "This didn't help" or Reopen after resolved (§5 stages 7 and 8): back to the queue with a fresh target clock.
export function reopen(id, now = Date.now()) {
  const c = listCases().find(x => x.id === id);
  if (!c) throw new Error(`No case ${id}`);
  return addStatus(id, 'Reopened', { reopenCount: c.reopenCount + 1, clockFrom: now }, now);
}
