# OBHASH SkillBridge: requirements

What OBHASH must do, and what is built. Updated 24 Dec 2026. Open tasks: [todo.md](../planning/todo.md). Diagrams: [diagrams.md](../technical/diagrams.md).

## 0. The idea

**"From CV to proven job-readiness: AI coaches you, but your score is earned without AI."**

The challenge is SkillBridge: show a real rise in job-readiness. We prove it with a test before and after learning, both without AI help.

**Rules**

1. Every feature must serve the core loop. Technology is used only where a feature needs it.
2. Claim only what is really built.
3. Design for affordable phones, slow internet, local payments and local languages, without naming a market.

**Next date:** Congress Day, 26 Dec 2026. Pre-judging is from 9:00 to 11:00.

## 1. Users

| Who | Needs | Gets |
|---|---|---|
| Learner, 18 to 30 | To know which skills a job needs, what is missing, and how to prove they are ready | Gap report, free learning path, coach, readiness score |
| Institution (planned) | Proof that its programs work | Uplift reports for a group |
| Employer (planned) | People who are really ready | Readiness profiles, with the learner's consent |
| Agency (planned) | To know where training is needed | Regional skill demand |

**Core loop:** CV → target role → test without AI → score and gaps → learning path and coach → second test without AI → uplift report

## 2. Core features

| ID | Feature | Must do | Status |
|---|---|---|---|
| FR-01 | Account and profile | Google sign-in only. Learners reach only their own data | Live |
| FR-02 | CV reading | Show the CV line behind each skill. The learner confirms. Store nothing without consent | Live for PDF, Word and text. Photos and scans (OCR) are not built |
| FR-03 | Target role | Rank the skills of each role and name the source | Live: 922 O*NET roles. Demand from real job adverts is not built |
| FR-04 | Baseline test | AI help is locked by the server. Scores can be repeated from the stored answers | Live |
| FR-05 | Readiness and gaps | Score from 0 to 100, with a reason for every gap | Live |
| FR-06 | Learning path | Real links only, checked by code. Fits the learner's weekly hours | Live for 628 roles. No person has checked the AI lessons |
| FR-07 | Coach | Question first, then a hint, then an explanation. Off during tests. Records the help used | Live. It does not cite sources |
| FR-08 | Progress | Lessons done, reflections and next step | Live |
| FR-09 | Re-test and uplift report | Different questions, no AI. Uplift comes only from the two tests | Live. Public sharing is switched off |
| FR-10 | `/docs` page | Matches what is really built | Live |
| FR-11 | Text interview | 5 questions with feedback. Practice only, never part of the score | Live |
| FR-12 | Nearby roles | Show shared and missing skills | Live |
| FR-22 | Test integrity | Count window changes and pastes. Flag, never fail | Live. The optional webcam check is switched on in the code since 26 Dec 2026, not yet tried in a full test. It only counts faces, in the browser, and uploads nothing |

## 3. More features

| ID | Feature | Status |
|---|---|---|
| FR-13 | Institution dashboard: uplift for a group, with privacy protected | Not built |
| FR-14 | Employer view of ready candidates, with consent for each employer | Not built |
| FR-15 | Regional demand | Not built |
| FR-16 | Voice and video interviews | Live |
| FR-17 | Plans and payments | Demo, see below |
| FR-18 | Partner API and exports | Not built |
| FR-19 | Reminders in the browser, no email | Live, no real one sent yet |
| FR-20 | Agent access through MCP, read-only | Built, switched off until the real sign-in is tested |
| FR-21 | Portfolio | Live |
| FR-23 | Job matches | Built, switched off until a job source agrees |
| FR-24 | CV builder from confirmed skills | Live |
| FR-25 | [Admin area](feature-flows.md) | Built, not released: admin sign-in, learners, messages and log ([plan 14](../planning/static-features/14-admin-panel.md)). Reports, questions, skills, links and roles are not built |
| FR-26 | Partner sign-in | Not built, see below |

**Not planned:** other languages, and real payments for now.

### FR-17 note: payments

`/plans` is a labelled demo, on hold since 23 Dec 2026. During judging, the demo account has full Plus access through order `OBH-2026-0001` with coupon `HACKATHON100` (100% off). The payment design is in [plan 12](../planning/static-features/12-plans-and-checkout.md).

### FR-26 note: partner sign-in

- Partners use the same sign-in system as learners, and may also use Microsoft accounts.
- By invitation only. An invitation ends after 7 days and can be cancelled.
- The server checks the person's role and organisation on every request. Every role change is logged.

## 4. Judging criteria

| Criterion | Points | Where we earn it |
|---|---:|---|
| Innovation | 20 | Uplift proven without AI help, integrity checks, the coach |
| Technical execution | 20 | CV to gaps to path, AI lock on the server, scores that can be explained |
| Business model | 20 | Free for learners, paid by institutions and employers ([business-model.md](../business/business-model.md)) |
| Impact and ethics | 20 | Uplift per learner, consent, storing little data |
| Scalability and NRB | 10 | O*NET roles, cloud hosting, NRB team member |
| Presentation | 10 | Live demo of the whole loop, and `/docs` |

The form answers and scores are in [pre-judgment-score.md](../business/pre-judgment-score.md) and [submission-score.md](../business/submission-score.md).

## 5. Not built yet, by technology

RAG, vector and graph databases, a data warehouse, OCR, MCP servers, n8n, CASL and local AI models. Always describe these as planned.

## 6. Quality rules

These are goals, not test results.

| Area | Goal |
|---|---|
| Mobile and slow internet | Mobile first, usable on slow 3G, about 300 KB of JavaScript on key pages |
| Speed | Gap report within 10 seconds of a CV upload. First words from the coach within 3 seconds |
| Cost | Free AI models, except CV reading |
| Privacy | Consent first, store little, let people delete their data. Public pages only if the learner chooses |
| Security | The server checks access and input on every request. Secrets stay on the server |
| AI safety | AI cannot change a score, open a test or answer test questions |
| Fairness | Score only skills and answers, never name, gender, school or location |
| Explaining | Every score and gap shows its reason in plain words |
| Reliability | Useful fallback when an AI model or outside service is down |
| Accessibility | WCAG 2.1 AA |
| Evaluation | Compare AI marks with a person's marks, and check CV reading and links |
