import { test } from 'node:test';
import assert from 'node:assert/strict';

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
const { saveDraft, loadDraft, deleteDraft, createCase, listCases, updateCase, caseStatus } = await import('../js/store.js');

test('draft can be saved, resumed and fully deleted', () => {
  saveDraft({ needs: ['Money'] });
  assert.deepEqual(loadDraft(), { needs: ['Money'] });
  deleteDraft();
  assert.equal(loadDraft(), null);
});

test('case keeps only §8 fields and drops PHQ items and free text', () => {
  const c = createCase({ needs: ['Money'], summary: 'x', priority: 'Low', phq: [3, 3, 3, 3], debt: 5000, diary: 'private' }, Date.UTC(2026, 11, 11));
  assert.equal(c.id, 'OD-2026-0001');
  assert.deepEqual(Object.keys(c).sort(), ['createdAt', 'history', 'id', 'needs', 'outcome', 'priority', 'reopenCount', 'summary']);
  assert.equal(caseStatus(c), 'Received');
  assert.equal(createCase({}).id.endsWith('0002'), true);
  assert.equal(listCases().length, 2);
  assert.equal(updateCase('OD-2026-0001', { person: 'Asha Rao' }).person, 'Asha Rao');
});

test('an urgent case keeps the safety answer and contact', () => {
  const c = createCase({ needs: ['Urgent'], priority: 'Critical', team: 'On-duty person', safety: 'Not sure' });
  assert.equal(c.safety, 'Not sure');
  assert.deepEqual(updateCase(c.id, { contact: { method: 'text', number: '+91 98765 43210' } }).contact.method, 'text');
});
