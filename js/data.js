// SAMPLE DATA. Staff names, availability and capacity are invented for the demo (§13).
export const SAMPLE = true;

// state: Open = slot within 2 days, Limited = within a week, Full = nothing within a week (§9)
// Tutor is Full so the demo story shows a fallback; Counselling holds slots for High priority.
export const TEAMS = {
  'Finance':            { state: 'Open',    nextSlotInDays: 1,  time: '10:30', heldForHigh: 0, equivalent: null,                 staff: ['Asha Rao', 'Tom Price'] },
  'Housing':            { state: 'Limited', nextSlotInDays: 4,  time: '14:00', heldForHigh: 0, equivalent: null,                 staff: ['Neha Kapoor', 'Sam Okafor'] },
  'Tutor':              { state: 'Full',    nextSlotInDays: 12, time: '11:00', heldForHigh: 0, equivalent: null,                 staff: ['Dr Meera Iyer', 'Dr Ben Hart'] },
  'Health centre':      { state: 'Limited', nextSlotInDays: 5,  time: '09:15', heldForHigh: 0, equivalent: null,                 staff: ['Nurse Priya Shah'] },
  'Wellbeing advisers': { state: 'Open',    nextSlotInDays: 1,  time: '15:30', heldForHigh: 0, equivalent: 'Peer support',       staff: ['Riya Menon', 'Jordan Lee', 'Kabir Singh'] },
  'Counselling':        { state: 'Full',    nextSlotInDays: 16, time: '13:00', heldForHigh: 2, heldSlotInDays: 0, equivalent: 'Wellbeing advisers', staff: ['Dr Anita Desai', 'Mark Ellis'] },
  'Peer support':       { state: 'Open',    nextSlotInDays: 1,  time: '17:00', heldForHigh: 0, equivalent: null,                 staff: ['Peer supporter (sample)'] },
};

// One useful thing to do tonight (§5 stage 5), by need. Practical, never clinical advice.
export const TIPS = {
  Money: 'Write your bills and their due dates on one page, so they are ready for your Finance appointment.',
  Housing: 'Put any letters or messages from your landlord or accommodation office in one place, to bring along.',
  Studies: 'List the deadlines worrying you most. Your tutor can talk through extensions and options.',
  Health: 'Note when things started and what makes them better or worse, to share at your appointment.',
  Loneliness: "Look at this week's student society events and pick one small one to try.",
  default: 'Do one small thing that usually helps you feel a little calmer, like a short walk or a call with someone you trust.',
};
