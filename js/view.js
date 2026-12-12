// Shared display helpers for the tracker and the staff dashboard (§8, §11).
import { PRIORITIES, clockState, targetHours } from './rules.js';
import { caseStatus } from './store.js';

// Case text is typed by students; escape it before it goes into HTML.
export const esc = s => String(s ?? '').replace(/[&<>"']/g, ch => `&#${ch.charCodeAt(0)};`);

export const STATUSES = ['Received', 'Assigned', 'In touch', 'In progress', 'Resolved'];
export function meaning(status, c) {
  const name = c.person ?? 'The person on duty';
  return {
    Received: 'We have your request',
    Assigned: `${name} has your case`,
    'In touch': `${name} has contacted you`,
    'In progress': 'Support is under way',
    Resolved: 'Staff marked it resolved. You can confirm or reopen',
    Reopened: 'You said it did not help; it goes back to the queue',
  }[status];
}

export const BARRIER_STAFF = {
  'who-sees': 'Worried about who will see this',
  understand: "Doesn't think anyone will understand",
  text: 'Prefers text',
  control: 'Wants to be asked before any step',
};

// Reopened cases restart the clock from clockFrom (set in Phase 6).
const clockStart = c => c.clockFrom ?? c.createdAt;
export const msLeft = (c, now) => clockStart(c) + targetHours(c.priority) * 3600e3 - now;
export const clock = (c, now) => clockState(clockStart(c), c.priority, now);
export const STATE_LABEL = { ok: 'On track', amber: 'Due soon', red: 'Target missed, team lead alerted (simulated)' };

// Open cases only. Critical pinned first (oldest first), then priority, then least time left.
export const sortQueue = (cases, now) => cases
  .filter(c => caseStatus(c) !== 'Resolved')
  .sort((x, y) => PRIORITIES.indexOf(y.priority) - PRIORITIES.indexOf(x.priority)
    || (x.priority === 'Critical' ? x.createdAt - y.createdAt : msLeft(x, now) - msLeft(y, now)));

export function duration(ms) {
  const m = Math.round(Math.abs(ms) / 60000);
  const d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60);
  return d ? `${d}d ${h}h` : h ? `${h}h ${m % 60}m` : `${m % 60}m`;
}

// Day-2 check-in (§5 stage 7): due two days after approval, or at once after the demo jump.
export const day2Due = (c, now) => !c.day2 && !['Resolved', 'Reopened'].includes(caseStatus(c))
  && (c.day2Demo || now - c.createdAt >= 48 * 3600e3);
