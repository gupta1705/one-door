// Check-in steps (§6). Pure data and helpers; student.js draws them.
// Answers are a flat object, e.g. { needs: ['Money'], 'Money.stress': 'Very', phq0: '2', safety: 'Yes' }.

const STRESS = ['Not stressed', 'A little', 'Quite', 'Very'].map(x => [x, x]);
const YESNO = [['yes', 'Yes'], ['no', 'No']];
const FREQ = [['0', 'Not at all'], ['1', 'Several days'], ['2', 'More than half the days'], ['3', 'Nearly every day']];
const FOLLOW_UP_NEEDS = ['Money', 'Housing', 'Studies', 'Loneliness'];

const full = a => !a.quickStart;
const picked = need => a => full(a) && (a.needs || []).includes(need);
const leaving = need => ({ key: `${need}.leaving`, label: 'Have you seriously thought about leaving your course because of it?', options: YESNO });

export const STEPS = [
  { id: 'needs', title: "What's on your mind?", show: full, questions: [
    { key: 'needs', multi: true, label: 'Pick any that apply.', options: ['Money', 'Housing', 'Studies', 'Health', 'Loneliness', 'Not sure'].map(x => [x, x]) },
  ] },
  { id: 'money', title: 'Money', show: picked('Money'), questions: [
    { key: 'Money.stress', label: 'How stressed do you feel about money?', options: STRESS },
    { key: 'Money.missedBill', label: 'Have you missed rent or a bill recently?', options: YESNO },
    leaving('Money'),
  ] },
  ...[['Housing', 'your housing'], ['Studies', 'your studies'], ['Loneliness', 'feeling lonely']].map(([need, what]) => ({
    id: need.toLowerCase(), title: need, show: picked(need), questions: [
      { key: `${need}.stress`, label: `How stressed do you feel about ${what}?`, options: STRESS },
      leaving(need),
    ],
  })),
  { id: 'deadline', title: 'Any deadlines?', skippable: true, show: full, questions: [
    { key: 'deadline', label: 'Is there a deadline coming up (rent, fees, exam, a form)?', options: [['week', 'Within a week'], ['month', 'Within a month'], ['no', 'No']] },
  ] },
  { id: 'phq', title: 'How have you felt?', skippable: true, show: full,
    intro: 'You can skip this, but it helps us match you with the right person. Over the last 2 weeks, how often have you been bothered by:',
    questions: ['Feeling nervous, anxious or on edge', 'Not being able to stop or control worrying', 'Little interest or pleasure in doing things', 'Feeling down, depressed or hopeless']
      .map((label, i) => ({ key: `phq${i}`, label, options: FREQ })) },
  { id: 'impact', title: 'Your day', show: full, questions: [
    { key: 'impact', label: 'How much is this getting in the way of your day?', options: ['Not much', 'Some days', 'Most days', 'Every day'].map(x => [x, x]) },
  ] },
  { id: 'safety', title: 'Your safety', show: () => true, questions: [
    { key: 'safety', label: 'Do you feel safe right now?', options: ['Yes', 'Not sure', 'No'].map(x => [x, x]) },
  ] },
  { id: 'contact', title: 'How should we reach you?', show: a => !!a.quickStart, questions: [
    { key: 'contact', label: 'Pick the way that suits you.', options: [['phone', 'Phone call'], ['text', 'Text message'], ['email', 'Email']] },
  ] },
  { id: 'barriers', title: 'What would make reaching out hard?', optional: true, show: full, questions: [
    { key: 'barriers', multi: true, label: 'Optional. Pick any.', options: [
      ['who-sees', "I'm worried who will see this"],
      ['understand', "I don't think anyone will understand"],
      ['text', "I'd rather text than talk"],
      ['control', "I don't want things taken out of my hands"],
    ] },
  ] },
];

export const visibleSteps = a => STEPS.filter(s => s.show(a));

export const isComplete = (step, a) =>
  step.optional || step.questions.every(q => (q.multi ? (a[q.key] || []).length > 0 : a[q.key] != null));

// Flat answers into the shape rules.route() expects. Follow-ups for needs no longer picked are dropped.
export function toAnswers(a) {
  const needs = a.needs || [];
  const followUps = {};
  for (const n of FOLLOW_UP_NEEDS.filter(n => needs.includes(n))) {
    followUps[n] = { stress: a[`${n}.stress`], leaving: a[`${n}.leaving`] === 'yes', ...(n === 'Money' && { missedBill: a['Money.missedBill'] === 'yes' }) };
  }
  const barriers = a.barriers || [];
  return {
    quickStart: !!a.quickStart,
    needs,
    followUps,
    deadline: a.deadline,
    phq: a.quickStart || a.phqSkipped ? null : [0, 1, 2, 3].map(i => Number(a[`phq${i}`])),
    impact: a.impact,
    safety: a.safety,
    contact: a.contact ?? (barriers.includes('text') ? 'text' : undefined),
    barriers,
  };
}
