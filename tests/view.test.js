import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { listCases, addStatus, caseStatus } = await import('../js/store.js');
const { seedCases } = await import('../js/seed.js');
const { sortQueue, clock, esc, duration } = await import('../js/view.js');

const now = Date.UTC(2026, 11, 11, 12);
seedCases(now);

test('seed gives eight cases with green, amber and red clocks', () => {
  const cases = listCases();
  assert.equal(cases.length, 8);
  assert.deepEqual(new Set(cases.map(c => clock(c, now))), new Set(['ok', 'amber', 'red']));
});

test('queue: Critical first, then priority, then least time left; resolved drops out', () => {
  const q = sortQueue(listCases(), now);
  assert.deepEqual(q.map(c => c.priority), ['Critical', 'High', 'High', 'Medium', 'Medium', 'Medium', 'Low', 'Low']);
  assert.deepEqual(q.slice(1, 3).map(c => clock(c, now)), ['red', 'amber']); // 10h old before 7h old
  addStatus(q.at(-1).id, 'Resolved', { outcome: 'Support given' }, now);
  assert.equal(sortQueue(listCases(), now).length, 7);
  assert.equal(caseStatus(listCases().find(c => c.id === q.at(-1).id)), 'Resolved');
});

test('helpers', () => {
  assert.equal(esc('<b>"hi"</b>'), '&#60;b&#62;&#34;hi&#34;&#60;/b&#62;');
  assert.equal(duration(90 * 60000), '1h 30m');
  assert.equal(duration(-26 * 3600e3), '1d 2h');
});

test('reopen bumps the count and restarts the clock; day 2 comes due', async () => {
  const { reopen } = await import('../js/store.js');
  const { day2Due } = await import('../js/view.js');
  const c = sortQueue(listCases(), now).find(x => x.priority === 'Medium' && clock(x, now) === 'red');
  assert.equal(day2Due(c, now), true); // 50 hours old
  const later = now + 3600e3;
  const r = reopen(c.id, later);
  assert.equal(caseStatus(r), 'Reopened');
  assert.equal(r.reopenCount, 1);
  assert.equal(clock(r, later), 'ok');
  assert.equal(day2Due(r, later), false);
  const fresh = sortQueue(listCases(), now).find(x => now - x.createdAt < 48 * 3600e3 && x.priority !== 'Critical');
  assert.equal(day2Due(fresh, now), false);
  assert.equal(day2Due({ ...fresh, day2Demo: true }, now), true);
});
