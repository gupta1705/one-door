import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPlan, buildSummary } from '../js/plan.js';
import { toAnswers } from '../js/checkin.js';
import { TEAMS } from '../js/data.js';

const low = { 'Money.stress': 'A little', 'Money.missedBill': 'no', 'Money.leaving': 'no', phq0: '0', phq1: '0', phq2: '0', phq3: '0', impact: 'Not much', safety: 'Yes', barriers: [] };

test('money only, low score: one card with a named person and a time', () => {
  const p = buildPlan(toAnswers({ ...low, needs: ['Money'] }));
  assert.equal(p.cards.length, 1);
  assert.deepEqual(p.cards[0].options[0], { kind: 'slot', team: 'Finance', inDays: 1, person: 'Asha Rao', time: '10:30' });
});

test('money plus a high score: two cards, wellbeing first', () => {
  const p = buildPlan(toAnswers({ ...low, needs: ['Money'], phq0: '3', phq1: '3', phq2: '2', phq3: '2' }));
  assert.deepEqual(p.cards.map(c => c.service), ['Counselling', 'Finance']);
  assert.equal(p.cards[0].full, false); // held High slot
});

test('a Full team shows the honest next date, then the fallbacks', () => {
  const p = buildPlan(toAnswers({ ...low, needs: ['Studies'], 'Studies.stress': 'Quite', 'Studies.leaving': 'no' }));
  assert.equal(p.cards[0].full, true);
  assert.deepEqual(p.cards[0].options.map(o => o.kind), ['slot', 'self-help', 'helpline']);
  assert.equal(p.cards[0].options[0].inDays, 12);
  const open = { ...TEAMS, Tutor: { ...TEAMS.Tutor, state: 'Open' } };
  assert.equal(buildPlan(toAnswers({ ...low, needs: ['Studies'], 'Studies.stress': 'Quite', 'Studies.leaving': 'no' }), open).cards[0].full, false);
});

test('summary: three plain lines, no scores', () => {
  const lines = buildSummary(toAnswers({ ...low, needs: ['Money', 'Studies', 'Not sure'], 'Studies.leaving': 'yes', deadline: 'week', impact: 'Most days', barriers: ['text', 'control'] }));
  assert.deepEqual(lines, [
    'I would like help with money and my studies. I have a deadline within a week. I have seriously thought about leaving my course.',
    'It gets in the way of my day most days.',
    'I would rather text than talk. Please ask me before taking any step.',
  ]);
  assert.equal(buildSummary(toAnswers({ quickStart: true, safety: 'Yes' }))[0], 'I would like to talk to someone.');
});
