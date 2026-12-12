// "Your plan" and "Your summary" (§5 stages 3 and 4). Pure; student.js draws them.
import { route, pickSlot } from './rules.js';
import { TEAMS } from './data.js';

// One card per service. The first option is what is offered; the rest are the §9 fallbacks.
export function buildPlan(answers, teams = TEAMS) {
  const r = route(answers);
  const cards = r.services.map(service => {
    const options = pickSlot(service, r.priority, teams).map(o => {
      const t = teams[o.team];
      return t ? { ...o, person: t.staff[0], time: t.time } : o;
    });
    return { service, full: options.length > 1, options };
  });
  return { ...r, cards };
}

const NEED_TEXT = { Money: 'money', Housing: 'housing', Studies: 'my studies', Health: 'my health', Loneliness: 'feeling lonely' };
const IMPACT_TEXT = {
  'Not much': 'It does not get in the way of my day much.',
  'Some days': 'It gets in the way of my day on some days.',
  'Most days': 'It gets in the way of my day most days.',
  'Every day': 'It gets in the way of my day every day.',
};
const BARRIER_TEXT = {
  'who-sees': 'I am worried about who will see this.',
  understand: 'I worry that no one will understand.',
  text: 'I would rather text than talk.',
  control: 'Please ask me before taking any step.',
};
const list = xs => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);

// Three plain lines the student can edit before approving. No scores, no labels.
export function buildSummary(a) {
  const needs = a.needs.filter(n => NEED_TEXT[n]).map(n => NEED_TEXT[n]);
  const leaving = Object.values(a.followUps).some(f => f.leaving);
  const line1 = a.quickStart ? 'I would like to talk to someone.'
    : (needs.length ? `I would like help with ${list(needs)}.` : "I'm not sure what I need yet.")
      + (a.deadline === 'week' ? ' I have a deadline within a week.' : a.deadline === 'month' ? ' I have a deadline within a month.' : '')
      + (leaving ? ' I have seriously thought about leaving my course.' : '');
  return [line1, IMPACT_TEXT[a.impact] ?? '', a.barriers.map(b => BARRIER_TEXT[b]).join(' ')];
}
