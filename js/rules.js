// One Door routing rules (§7 of the v2 plan). Pure functions: same answers, same route.
// The defaults marked "plan §0.2" are our own choices and need clinician review.

export const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
export const ADVISER = 'Wellbeing advisers';
export const COUNSELLING = 'Counselling';

// plan §0.2: which needs count as a practical problem
const PRACTICAL = { Money: 'Finance', Housing: 'Housing', Studies: 'Tutor', Health: 'Health centre' };

// plan §0.2: calendar hours stand in for working days in the prototype
const TARGET_HOURS = { High: 8, Medium: 48, Low: 120 };

const raise = (p, floor) => PRIORITIES[Math.max(PRIORITIES.indexOf(p), PRIORITIES.indexOf(floor))];

// PHQ-4: four answers, each 0 to 3. null means the student skipped it.
export function phqLevel(items) {
  if (items == null) return 'skipped';
  if (!Array.isArray(items) || items.length !== 4 || !items.every(n => Number.isInteger(n) && n >= 0 && n <= 3)) {
    throw new Error('PHQ-4 needs four answers from 0 to 3');
  }
  const total = items.reduce((a, b) => a + b, 0);
  return total <= 2 ? 'none' : total <= 5 ? 'mild' : total <= 8 ? 'moderate' : 'severe';
}

// answers: { quickStart, needs[], followUps{need:{stress, missedBill, leaving}}, deadline, phq, impact, safety }
// Returns { rule, services[], priority, leavingFlag }. Priority is staff-only.
export function route(a) {
  if (!['Yes', 'Not sure', 'No'].includes(a.safety)) throw new Error('Safety question must be answered');

  // Rule 1 wins over everything
  if (a.safety !== 'Yes') return { rule: 1, services: ['Urgent'], priority: 'Critical', leavingFlag: false };

  if (a.quickStart) return { rule: 'quick', services: [ADVISER], priority: 'Medium', leavingFlag: false };

  // plan §0.2: "Not sure" counts only when it is the sole pick
  const needs = (a.needs || []).filter(n => n !== 'Not sure');
  const practical = needs.map(n => PRACTICAL[n]).filter(Boolean);
  const followUps = Object.values(a.followUps || {});
  const level = phqLevel(a.phq);
  const heavyImpact = a.impact === 'Most days' || a.impact === 'Every day';
  const veryStressed = followUps.some(f => f.stress === 'Very');

  let rule, services, priority;
  if (level === 'severe') {
    [rule, services, priority] = [2, [COUNSELLING, ...practical], 'High'];
  } else if (level === 'moderate' || heavyImpact || (level === 'skipped' && veryStressed)) {
    [rule, services, priority] = [3, [ADVISER, ...practical], 'Medium'];
  } else if (practical.length) {
    [rule, services, priority] = [4, practical, 'Low'];
  } else {
    // "Not sure" alone, or Loneliness (plan §0.2)
    [rule, services, priority] = [5, [ADVISER], 'Low'];
  }

  // plan §0.2: Loneliness goes to an adviser alongside any practical service
  if (needs.includes('Loneliness')) services.push(ADVISER);

  const leavingFlag = followUps.some(f => f.leaving === true);
  if (leavingFlag) {
    services.push(ADVISER);
    priority = raise(priority, 'Medium');
  }

  // Deadline within a week: +1 level, capped at High
  if (a.deadline === 'week') priority = PRIORITIES[Math.min(PRIORITIES.indexOf(priority) + 1, 2)];

  return { rule, services: [...new Set(services)], priority, leavingFlag };
}

export const targetHours = priority => TARGET_HOURS[priority] ?? 0;

// 'ok', 'amber' (75% of target used) or 'red' (target missed). Times in ms.
export function clockState(createdAt, priority, now) {
  if (priority === 'Critical') return 'red'; // plan §0.2: no clock, red and pinned from creation
  const used = (now - createdAt) / (targetHours(priority) * 3600e3);
  return used > 1 ? 'red' : used >= 0.75 ? 'amber' : 'ok';
}

// §9 fallback ladder. Returns the options in the order the student should see them.
// teams: { [name]: { state: 'Open'|'Limited'|'Full', nextSlotInDays, heldForHigh, heldSlotInDays, equivalent } }
export function pickSlot(service, priority, teams) {
  const t = teams[service];
  if (!t) throw new Error(`Unknown service: ${service}`);
  if (t.state !== 'Full') return [{ kind: 'slot', team: service, inDays: t.nextSlotInDays }];
  if (priority === 'High' && t.heldForHigh > 0) return [{ kind: 'slot', team: service, inDays: t.heldSlotInDays }];

  const options = [];
  if (t.nextSlotInDays != null) options.push({ kind: 'slot', team: service, inDays: t.nextSlotInDays });
  const eq = teams[t.equivalent];
  if (eq && eq.state !== 'Full') options.push({ kind: 'equivalent', team: t.equivalent, inDays: eq.nextSlotInDays });
  options.push({ kind: 'self-help', team: 'Guided self-help or drop-in' });
  options.push({ kind: 'helpline', team: 'Tele-support or helpline' });
  return options;
}
