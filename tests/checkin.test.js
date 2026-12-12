import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STEPS, visibleSteps, isComplete, toAnswers } from '../js/checkin.js';
import { route } from '../js/rules.js';

const ids = a => visibleSteps(a).map(s => s.id);
const step = id => STEPS.find(s => s.id === id);

test('only picked needs get a follow-up screen', () => {
  assert.deepEqual(ids({ needs: ['Money', 'Loneliness'] }), ['needs', 'money', 'loneliness', 'deadline', 'phq', 'impact', 'safety', 'barriers']);
  assert.deepEqual(ids({ needs: ['Health'] }), ['needs', 'deadline', 'phq', 'impact', 'safety', 'barriers']);
});

test('quick start goes to safety then contact only', () => {
  assert.deepEqual(ids({ quickStart: true }), ['safety', 'contact']);
});

test('a screen is complete only when every question is answered; barriers are optional', () => {
  assert.equal(isComplete(step('money'), { 'Money.stress': 'Very', 'Money.missedBill': 'no' }), false);
  assert.equal(isComplete(step('needs'), { needs: [] }), false);
  assert.equal(isComplete(step('barriers'), {}), true);
});

test('answers convert and route; stale follow-ups for unpicked needs are dropped', () => {
  const a = toAnswers({
    needs: ['Money'], 'Money.stress': 'Very', 'Money.missedBill': 'yes', 'Money.leaving': 'no',
    'Housing.stress': 'Very', 'Housing.leaving': 'yes', // picked earlier, then unpicked
    deadline: 'week', phq0: '2', phq1: '2', phq2: '1', phq3: '1', impact: 'Some days', safety: 'Yes', barriers: ['text'],
  });
  assert.deepEqual(a.followUps, { Money: { stress: 'Very', leaving: false, missedBill: true } });
  assert.equal(a.contact, 'text');
  assert.deepEqual(route(a), { rule: 3, services: ['Wellbeing advisers', 'Finance'], priority: 'High', leavingFlag: false });
});

test('skipped PHQ-4 and quick start both give phq null', () => {
  assert.equal(toAnswers({ needs: ['Money'], phqSkipped: true }).phq, null);
  assert.equal(route(toAnswers({ quickStart: true, safety: 'Yes', contact: 'phone' })).priority, 'Medium');
});
