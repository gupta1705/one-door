# One Door: how it works

**Tell your story once. Never wait in silence.**

One Door is a prototype student triage and routing tool for a mid-size university. Today a student who needs help has to find the right one of 12 departments, often waits about three weeks, and usually hears nothing in between. One Door gives the student one place to start, one short check-in, one case with a named person, and a visible status. Staff get a single queue ordered by priority.

> Prototype. Not clinically reviewed. Staff names, availability, crisis numbers and notifications are sample data, and the site labels them as samples.

Contents

1. [Try it](#1-try-it)
2. [The workflow, end to end](#2-the-workflow-end-to-end)
3. [The questions and why we ask them](#3-the-questions-and-why-we-ask-them)
4. [Routing rules and priority](#4-routing-rules-and-priority)
5. [Capacity and fallback](#5-capacity-and-fallback)
6. [The safety path](#6-the-safety-path)
7. [How to operate it](#7-how-to-operate-it)
8. [Privacy](#8-privacy)
9. [What is real and what is simulated](#9-what-is-real-and-what-is-simulated)
10. [Limits we state openly](#10-limits-we-state-openly)
11. [Sources](#11-sources)

---

## 1. Try it

| Page | What it is |
|---|---|
| `index.html` | The student side: check-in, plan, summary, case tracker |
| `staff.html` | The staff side: priority queue, case panel, capacity |

Open both in **the same browser**, in two tabs. They share data through the browser's local storage, so a case approved in the student tab appears in the staff tab straight away, and staff changes show up on the student's tracker.

---

## 2. The workflow, end to end

```
Student                         System                              Staff
───────                         ──────                              ─────
0 Promise screen         →      nothing stored yet                  –
1 Check-in (~90 s)       →      answers held as a draft only        –
2 Safety "No/Not sure"   →      Critical case raised at once   →    on-duty person responds
3 "Your plan"            →      rules pick route + hidden priority,
                                checks capacity, picks fallback
4 Approve summary        →      case ID created, clock starts  →    case appears in queue
5 While you wait         →      reference, named people, a tip
6 Tracker                ←      status updates                 ←    Accept / In touch /
                                amber at 75% of target, red         In progress / Reassign
                                when missed                         (with handover note)
7 Day-2 check-in         →      "No one in touch" escalates    →    team lead alerted
                                "Didn't help" reopens the case
8 Resolved               ←      student confirms or reopens    ←    Resolve with outcome
```

The key points:

- **Nothing is sent until the student approves.** Before Approve, the answers are a draft on the device and "Delete my answers" removes everything. The only exception is the safety answer (section 6).
- **One case, one named person.** On Approve the student gets a reference like `OD-2026-0001` and sees who has the case.
- **No retelling.** When staff reassign a case they must write a handover note. The new person sees the approved summary and the note.
- **No silence.** The tracker shows the status in plain words ("Asha Rao has your case"). On day 2 the student is asked whether anyone has been in touch.

Source: Workflow and Research Basis v2, §5 (end-to-end workflow) and §8 (case management).

---

## 3. The questions and why we ask them

One question per screen. Questions that do not apply are skipped. Answers are saved, so the student can leave and resume. Tapping an answer on a single-choice screen moves on by itself. Keyboard users still press Continue, so arrow keys never skip ahead.

### Step 0: the promise (no question)

> Nothing you tell us is shared without your OK. There is one exception: if you tell us you may not be safe, a trained person will contact you. You can delete your answers before you approve…

**Why:** Bennett et al. (2024) found that among students with severe depression, worry about confidentiality got *worse* after new services were introduced (odds ratio 1.83). So the privacy promise comes first, and it states the safety exception up front so that the promise matches what the system does. Research basis §4, §6, §10.

**Quick start:** "I just need to talk to someone" skips straight to the safety question and a contact method, then routes to a wellbeing adviser at Medium priority. This exists because five or more screens is a lot to ask of someone in distress (Research basis, change 9).

### Step 1: What's on your mind?

Pick any: Money, Housing, Studies, Health, Loneliness, Not sure.

**Why:** The core problem is finding the right first door among 12 departments. Picking a topic routes practical problems to practical services (Finance, Housing, Tutor) instead of sending everything to counselling. "Not sure" is allowed because not knowing where to go is itself one of the barriers Bennett reports. Our hypothesis H5, to be tested, is that many counselling referrals are really money, housing or study problems.

### Step 2: one short follow-up per topic

| Topic | Questions | Basis |
|---|---|---|
| Money | How stressed do you feel about money? (Not stressed / A little / Quite / Very). Have you missed rent or a bill recently? Have you seriously thought about leaving your course because of it? | **Richardson et al. (2017).** In 454 UK first-year students, stress about money predicted worse mental health later, while family wealth did not. Financial stress predicted worse anxiety 3–4 months later. Having seriously considered leaving the course for financial reasons predicted worse depression 6–12 months later. So we ask about *stress*, not debt amounts. |
| Housing, Studies, Loneliness | How stressed do you feel about it? Have you seriously thought about leaving your course because of it? | **Our own wording.** It mirrors the Richardson money questions, but the evidence covers financial difficulty only. For these topics it is our proposal, not an evidenced predictor. |
| Deadline (skippable) | Is there a deadline coming up (rent, fees, exam, a form)? Within a week / Within a month / No | **Our own wording.** A deadline within a week raises the priority by one level, because waiting three weeks past a rent or exam deadline turns a fixable problem into a crisis. |

A "yes" to *thinking about leaving* sets a **leaving flag**. The case gets at least Medium priority, a wellbeing adviser is added, and a 3-month check-in is noted.

### Step 3: How have you felt? (PHQ-4, skippable)

Over the last 2 weeks, how often have you been bothered by: feeling nervous, anxious or on edge; not being able to stop or control worrying; little interest or pleasure in doing things; feeling down, depressed or hopeless. Answers are Not at all (0), Several days (1), More than half the days (2), Nearly every day (3).

**Why:** The PHQ-4 (Kroenke et al. 2009) is an ultra-brief, widely used screener for anxiety and depression. We use the published wording word for word. The total (0–12) gives a level of concern: 0–2 none, 3–5 mild, 6–8 moderate, 9–12 severe. The student never sees a score or label. Staff see the level of concern, never the individual answers. It is a screener, not a diagnosis. If it is skipped, routing uses the stress and impact answers instead.

The severe band goes to a **person**, not a menu. Bennett et al. found that among students with severe depression, "did not know where to find help" got worse (odds ratio 1.60) even as it improved for students overall. High-need students therefore get contacted.

### Step 4: impact and safety

- **How much is this getting in the way of your day?** Not much / Some days / Most days / Every day. *Our own wording.* "Most days" or "Every day" routes to a wellbeing adviser even if the PHQ-4 was skipped.
- **Do you feel safe right now?** Yes / Not sure / No. The PHQ-4 does not cover safety, so this is a separate question. *Our own wording, modelled on the NIMH ASQ pathway; it needs clinician review.* Anything other than "Yes" goes to the safety path (section 6).

### Step 5: What would make reaching out hard? (optional)

I'm worried who will see this / I don't think anyone will understand / I'd rather text than talk / I don't want things taken out of my hands.

**Why:** These are the help-seeking barriers reported by Bennett et al. (confidentiality, fear of unwanted intervention, not feeling understood). The answers change the handoff:

- "Rather text" sets text as the default contact.
- Staff see each barrier as a plain note on the case, for example "Prefers text" or "Wants to be asked before any step".

### Then: Your plan → Your summary → Approve

- **Your plan** shows the named people, their departments and honest dates. When a service is full it says so and shows what to do in the meantime.
- **Your summary** is three plain lines that the student can edit, plus how to contact them and exactly who will see it. Pressing **Approve and send** is the moment a case is created.

---

## 4. Routing rules and priority

Plain rules, checked in order. **No AI decides anything:** the same answers always give the same route, so every decision can be explained and audited. Priority is staff-only. Students see a status, never a priority label.

| Rule | Condition | Route | Priority |
|---|---|---|---|
| 1 | Safety is "No" or "Not sure" | Urgent path, skip everything else | **Critical** |
| 2 | PHQ-4 total 9–12 | Priority counselling, a named person contacts the student, plus the practical service if one was picked | **High** |
| 3 | PHQ-4 6–8, or impact "Most days"/"Every day" (or PHQ-4 skipped and any stress "Very") | Wellbeing adviser plus the practical service | **Medium** |
| 4 | PHQ-4 0–5 and a practical problem | The practical service only, plus self-help | **Low** |
| 5 | PHQ-4 0–5 and "Not sure" as the only pick, or Loneliness | Wellbeing adviser for a first conversation | **Low** |
| Always | Thought about leaving = Yes | Add a wellbeing adviser and a 3-month check-in | at least Medium |
| Deadline | Within a week | Raise one level (never above High) | +1 |
| Quick start | "I just need to talk", safe | Wellbeing adviser | Medium |

**Target time to first human contact** (placeholders the university would set): Critical immediately, High 8 h, Medium 48 h, Low 120 h. The staff queue turns **amber at 75%** of the target and **red** when it is missed, and alerts the team lead (simulated).

**Basis:** Stepped Care 2.0 (Cornish; Mental Health Commission of Canada). It matches the intensity of support to the need, lets people use more than one kind of support at once (hence two or three cards on the plan), and treats every contact as useful on its own (hence "While you wait"). The 75% threshold and the target times are our own choices; no paper sets them.

Code: [`js/rules.js`](js/rules.js), tested in [`tests/rules.test.js`](tests/rules.test.js).

---

## 5. Capacity and fallback

Each team has a state: **Open** (a slot within 2 days), **Limited** (within a week) or **Full** (nothing within a week). Counselling holds a few slots for High priority only.

When the first choice is full, the student is offered, in order:

1. The next slot with the same service, **with an honest date**.
2. An equivalent service (another adviser, a peer supporter).
3. Guided self-help, or a drop-in or group session.
4. Tele-support or a helpline.

The student reads "The earliest appointment is Thu 24 Dec. In the meantime: …". We never promise a time the service cannot offer. Research basis §9.

---

## 6. The safety path

If the safety answer is **No** or **Not sure**:

1. A **Critical** case is raised at once and pinned to the top of the staff queue. This is the one exception stated on the promise screen.
2. The student sees one screen with the crisis contact, a text option and the emergency number (112).
3. They can optionally leave a phone number and choose call or text.
4. We never say "someone is joining" unless a live person is actually staffed.

"Need help now?" in the header opens the same screen at any time. From there, a case is raised only if the student asks to be contacted.

Whether "Not sure" should count as Critical is a clinical decision. The prototype takes the cautious option. **This screen must be reviewed by a clinician before any real use.** Research basis §10.

---

## 7. How to operate it

### Run it locally

No build step and no dependencies. Serve the folder with any static server:

```
python -m http.server 8080
```

Then open `http://localhost:8080/` (student) and `http://localhost:8080/staff.html` (staff) in two tabs of the same browser.

Run the tests (Node 20 or newer):

```
npm test
```

### As a student

1. Press **Start the check-in**, or **I just need to talk to someone** for the short route.
2. Answer, or skip where offered. **← Back** changes an earlier answer.
3. Read **Your plan**, then **Review my summary**. Edit the three lines, choose how to be contacted, and press **Approve and send**.
4. Keep the case reference. Press **Copy** to copy it, then **Track my case**.
5. Come back any time: on the start screen, **Already have a case?** takes the reference.
6. **Need help now?** and **Delete my answers** are on every screen.

### As staff

1. The queue is sorted most urgent first: Critical, then High, Medium and Low, then least time left. The header counts critical, over-target, due-soon and open cases.
2. Click any row to open the case on the right. It shows only what the student approved, their barriers, contact, deadline, level of concern, referrals and history.
3. **Accept**, then **Mark in touch** and **Mark in progress** as you go. Marking in touch clears a day-2 escalation.
4. **Reassign** needs a handover note. **Mark resolved** needs an outcome. The student then confirms or reopens.
5. With no case open, the right panel shows **Capacity** for each team.

### Demo script (about 5 minutes)

1. Staff tab: press **Reset demo** to load 8 sample cases.
2. Student tab: pick Money and Studies, answer Money "Very" and missed a bill "Yes", deadline "Within a week", PHQ-4 mostly "More than half the days", impact "Most days", safe "Yes", barrier "Worried who will see this".
3. Show the plan. There are three people, and the Tutor is full, so the plan shows an honest date and the fallback.
4. Edit the summary, choose Text, press **Approve and send**, then **Track my case**.
5. Staff tab: the new case is in the queue. Open it, **Accept**, then **Reassign** with a note. The student tab updates on its own.
6. Student tab: press **Demo: jump to day 2**, answer "No, not yet". The staff side shows the case as escalated.
7. Safety path: start a new check-in, answer "Not sure" to safety. The urgent screen appears and a Critical case pins to the top of the staff queue.

### Configure

| What | Where |
|---|---|
| Teams, staff, slots, capacity | `js/data.js` (`TEAMS`) |
| "One useful thing tonight" tips | `js/data.js` (`TIPS`) |
| Questions and wording | `js/checkin.js` (`STEPS`) |
| Rules, priorities, target hours | `js/rules.js` |
| Status wording for students | `js/view.js` (`STATUSES`, `meaning`) |
| Crisis numbers (placeholders) | `js/student.js`, `urgent()` |

---

## 8. Privacy

- **Collected:** the check-in answers only. No debt figures, no bank details, no free-text diaries.
- **Before Approve:** a draft on the device, fully deletable.
- **After Approve:** only whitelisted fields are stored on the case. The individual PHQ-4 answers are never stored; only the level of concern is.
- **Access:** only the people the student approved, plus the on-duty person if the safety exception applies.
- **Retention period** and **separation from the academic record** are placeholders that the university must confirm. They appear highlighted in amber on the promise screen.
- India's Digital Personal Data Protection Act 2023 and university policy must be checked before real use.

Research basis §12.

---

## 9. What is real and what is simulated

| Working in the prototype | Simulated, and labelled on screen | Not built |
|---|---|---|
| Adaptive check-in, save and resume, delete | Staff names and availability | Real accounts and a server (data lives in one browser) |
| Rule engine and priority levels | Capacity numbers | Real notifications |
| Case ID on approval, the tracker, reopen | Notifications ("Simulated notification") | Anonymous aggregate reports |
| Staff queue, clocks, escalation colours | Crisis numbers and the on-duty alert | The 3-month check-in schedule |
| Reassign with handover, resolve with outcome | Team-lead alerts | Clinical and legal review |

---

## 10. Limits we state openly

- This is a prototype. No clinician has reviewed the routing rules or the safety path.
- Bennett et al. studied one university with no comparison group. Counselling referrals fell by 7%, depression did not improve, and the gains came with about £1 million of extra staff. Routing alone cannot promise the same effect.
- Richardson et al.'s sample was 78% female and 90% white, with many dropouts during the year, and was British.
- The follow-ups for housing, studies and loneliness, and the impact, safety and deadline questions, are our own wording.
- The day-2 check-in, the target times and the 75% threshold are our own choices.
- The problem figures (40% more referrals, 12 departments, a 3-week wait) come from the event brief for a fictional university.
- PHQ-4 licence terms should be checked at phqscreeners.com before real use.

---

## 11. Sources

The full argument is in our **Workflow and Research Basis (v2)**, 10 Dec 2026. Section references in this guide (§) point to it.

**Read in full**

- Bennett J, et al. (2024). Investigating changes in student mental health and help-seeking behaviour after the introduction of new well-being support services at a UK university. *BJPsych Open*, 10, e121. https://doi.org/10.1192/bjo.2024.711
- Richardson T, et al. (2017). A longitudinal study of financial difficulties and mental health in a national sample of British undergraduate students. *Community Mental Health Journal*, 53, 344–352. https://doi.org/10.1007/s10597-016-0052-0

**Checked from summaries and official pages**

- Kroenke K, et al. (2009). An ultra-brief screening scale for anxiety and depression: the PHQ-4. *Psychosomatics*, 50, 613–621.
- Cornish PA, et al. (2017). Meeting the mental health needs of today's college student: reinventing services through Stepped Care 2.0. *Psychological Services*, 14(4). Also see the Mental Health Commission of Canada, Stepped Care 2.0: https://mentalhealthcommission.ca/what-we-do/access/stepped-care-2-0
- NIMH, Ask Suicide-Screening Questions (ASQ) Toolkit: https://www.nimh.nih.gov/ASQ
- Habicht J, et al. (2024). Closing the accessibility gap to mental health treatment with a personalized self-referral chatbot. *Nature Medicine*.
- Newman MG, Fitzsimmons-Craft EE, et al. (2026). Population-based RCT of a digital CBT guided self-help intervention in college students. *Nature Human Behaviour*. https://doi.org/10.1038/s41562-026-02454-z
- American Psychological Association (Nov 2025). Health advisory on generative AI chatbots and wellness apps. This is why One Door uses plain rules instead of a chatbot.
