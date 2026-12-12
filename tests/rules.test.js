import { test } from 'node:test';
import assert from 'node:assert/strict';
import { phqLevel, route, clockState, pickSlot } from '../js/rules.js';
import { TEAMS } from '../js/data.js';

const base = { needs: ['Money'], followUps: { Money: { stress: 'A little', missedBill: false, leaving: false } }, phq: [0, 0, 0, 0], impact: 'Not much', safety: 'Yes' };
const r = over => route({ ...base, ...over });
const phq = total => [0, 0, 0, 0].map((_, i) => Math.min(3, Math.max(0, total - 3 * i)));

test('PHQ-4 boundaries', () => {
  assert.equal(phqLevel(phq(2)), 'none');
  assert.equal(phqLevel(phq(3)), 'mild');
  assert.equal(phqLevel(phq(5)), 'mild');
  assert.equal(phqLevel(phq(6)), 'moderate');
  assert.equal(phqLevel(phq(8)), 'moderate');
  assert.equal(phqLevel(phq(9)), 'severe');
  assert.equal(phqLevel(null), 'skipped');
  assert.throws(() => phqLevel([4, 0, 0, 0]));
});

test('rule 1: No and Not sure both give Critical, and win over PHQ 12', () => {
  for (const safety of ['No', 'Not sure']) {
    assert.deepEqual(r({ safety, phq: [3, 3, 3, 3] }), { rule: 1, services: ['Urgent'], priority: 'Critical', leavingFlag: false });
  }
  assert.throws(() => r({ safety: undefined }));
});

test('rule 2: severe PHQ gives counselling plus the practical service, High', () => {
  assert.deepEqual(r({ phq: phq(9) }), { rule: 2, services: ['Counselling', 'Finance'], priority: 'High', leavingFlag: false });
});

test('rule 3: moderate PHQ or heavy impact gives adviser plus practical, Medium', () => {
  assert.deepEqual(r({ phq: phq(6) }), { rule: 3, services: ['Wellbeing advisers', 'Finance'], priority: 'Medium', leavingFlag: false });
  assert.equal(r({ impact: 'Every day' }).rule, 3);
});

test('rule 4: low PHQ and a practical problem gives the practical service only, Low', () => {
  assert.deepEqual(r({}), { rule: 4, services: ['Finance'], priority: 'Low', leavingFlag: false });
});

test('rule 5: Not sure alone gives an adviser, Low; Not sure with others is ignored', () => {
  assert.deepEqual(r({ needs: ['Not sure'], followUps: {} }), { rule: 5, services: ['Wellbeing advisers'], priority: 'Low', leavingFlag: false });
  assert.equal(r({ needs: ['Money', 'Not sure'] }).rule, 4);
});

test('leaving flag lifts Low to Medium and adds the adviser', () => {
  const out = r({ followUps: { Money: { stress: 'A little', leaving: true } } });
  assert.deepEqual(out, { rule: 4, services: ['Finance', 'Wellbeing advisers'], priority: 'Medium', leavingFlag: true });
});

test('deadline within a week: Low to Medium, Medium to High, High stays High', () => {
  assert.equal(r({ deadline: 'week' }).priority, 'Medium');
  assert.equal(r({ deadline: 'week', phq: phq(6) }).priority, 'High');
  assert.equal(r({ deadline: 'week', phq: phq(10) }).priority, 'High');
  assert.equal(r({ deadline: 'month' }).priority, 'Low');
});

test('skipped PHQ-4 uses impact and stress, and never gives High alone', () => {
  assert.equal(r({ phq: null, impact: 'Every day' }).priority, 'Medium');
  assert.equal(r({ phq: null, followUps: { Money: { stress: 'Very' } } }).priority, 'Medium');
  assert.equal(r({ phq: null }).priority, 'Low');
});

test('quick start with safety Yes gives an adviser, Medium', () => {
  assert.deepEqual(route({ quickStart: true, safety: 'Yes' }), { rule: 'quick', services: ['Wellbeing advisers'], priority: 'Medium', leavingFlag: false });
});

test('clock: amber at 75%, red after target, Critical always red', () => {
  const h = 3600e3;
  assert.equal(clockState(0, 'Medium', 48 * h * 0.74), 'ok');
  assert.equal(clockState(0, 'Medium', 48 * h * 0.75), 'amber');
  assert.equal(clockState(0, 'Medium', 48 * h * 1.01), 'red');
  assert.equal(clockState(0, 'Critical', 0), 'red');
});

test('fallback ladder on a Full team, in order; held slots go to High only', () => {
  assert.deepEqual(pickSlot('Counselling', 'Medium', TEAMS).map(o => o.kind), ['slot', 'equivalent', 'self-help', 'helpline']);
  assert.deepEqual(pickSlot('Counselling', 'High', TEAMS), [{ kind: 'slot', team: 'Counselling', inDays: 0 }]);
  assert.deepEqual(pickSlot('Finance', 'Low', TEAMS), [{ kind: 'slot', team: 'Finance', inDays: 1 }]);
});
