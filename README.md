# One Door

**Tell your story once. Never wait in silence.**

A prototype student triage and routing tool. A student completes one short check-in, approves a summary, and gets one case with a named person and a visible status. Staff get one queue ordered by priority, with honest capacity and fallbacks.

- **Student page:** `index.html`
- **Staff page:** `staff.html` (open in the same browser as the student page)
- **How it works, why each question is asked, and how to operate it:** [GUIDE.md](GUIDE.md)

Plain HTML, CSS and JavaScript. No build step and no dependencies. Run `python -m http.server 8080` to serve it, and `npm test` to run the tests.

> Prototype. Not clinically reviewed. Staff, capacity, crisis numbers and notifications are sample data.
