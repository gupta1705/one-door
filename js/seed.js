// SAMPLE CASES for the staff demo. Back-dated so green, amber and red rows all show on first load.
import { createCase, addStatus } from './store.js';
import { TEAMS } from './data.js';

const ref = team => ({ kind: 'slot', team, person: TEAMS[team].staff[0], inDays: TEAMS[team].nextSlotInDays, time: TEAMS[team].time });

export function seedCases(now = Date.now()) {
  const h = 3600e3;
  const mk = (hoursAgo, input, steps = []) => {
    const at = now - hoursAgo * h;
    const lead = input.referrals?.[0];
    const c = createCase({ contact: { method: 'email' }, barriers: [], leavingFlag: false, team: lead?.team, person: lead?.person, ...input }, at);
    for (const [status, afterHours, patch] of steps) addStatus(c.id, status, patch, at + afterHours * h);
  };

  mk(0.1, { needs: ['Urgent'], priority: 'Critical', team: 'On-duty person', safety: 'No', contact: { method: 'text', number: '+91 90000 00001' } });
  mk(10, { needs: ['Housing'], priority: 'High', rule: 2, concern: 'severe', referrals: [ref('Counselling'), ref('Housing')],
    summary: ['I would like help with housing.', 'It gets in the way of my day every day.'] });
  mk(7, { needs: ['Not sure'], priority: 'High', rule: 2, concern: 'severe', referrals: [ref('Counselling')], barriers: ['understand'],
    summary: ["I'm not sure what I need yet.", 'It gets in the way of my day most days.', 'I worry that no one will understand.'] });
  mk(50, { needs: ['Studies'], priority: 'Medium', rule: 3, concern: 'moderate', leavingFlag: true, referrals: [ref('Wellbeing advisers'), ref('Tutor')],
    summary: ['I would like help with my studies. I have seriously thought about leaving my course.', 'It gets in the way of my day most days.'] },
  [['Assigned', 2, { person: 'Jordan Lee' }]]);
  mk(40, { needs: ['Money', 'Studies'], priority: 'Medium', rule: 3, concern: 'moderate', referrals: [ref('Wellbeing advisers'), ref('Finance'), ref('Tutor')], barriers: ['text'],
    contact: { method: 'text' }, deadline: 'month',
    summary: ['I would like help with money and my studies. I have a deadline within a month.', 'It gets in the way of my day some days.', 'I would rather text than talk.'] });
  mk(10, { needs: ['Loneliness'], priority: 'Medium', rule: 3, concern: 'skipped', referrals: [ref('Wellbeing advisers')],
    summary: ['I would like help with feeling lonely.', 'It gets in the way of my day every day.'] });
  mk(20, { needs: ['Money'], priority: 'Low', rule: 4, concern: 'none', referrals: [ref('Finance')],
    summary: ['I would like help with money.', 'It does not get in the way of my day much.'] },
  [['Assigned', 1, {}], ['In touch', 5, {}]]);
  mk(100, { needs: ['Housing'], priority: 'Low', rule: 4, concern: 'mild', referrals: [ref('Housing')], barriers: ['control'],
    summary: ['I would like help with housing.', 'It gets in the way of my day on some days.', 'Please ask me before taking any step.'] });
}
