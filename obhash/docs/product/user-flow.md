# User flow

The flow every screen must support today. Updated 26 Dec 2026. What is planned is in [feature-flows.md](feature-flows.md).

## Main path (learner)

| # | Screen | Route | What the learner does | Goes to |
|---|---|---|---|---|
| 1 | Landing | `/` | Reads the pitch, clicks "Check my readiness, free" | `/sign-in` |
| 2 | Sign in | `/sign-in` | Clicks "Continue with Google" | `/onboarding` for a new learner, `/chat` for a returning one |
| 3 | Onboarding | `/onboarding` | Confirms they are 16 or older, adds a CV or skips it (with consent, and a separate choice to keep the file), checks name, education and status, chooses a role and weekly hours | `/chat` |
| 4 | Home | `/chat` | Sees the next step, asks the assistant | `/assessment/check` |
| 5 | Skills and role (any time) | `/cv`, `/roles`, `/roles/[id]` | Edits skills, searches 922 roles, sets another target | `/assessment/check` |
| 6 | Integrity notice | `/assessment/check` | Reads what is recorded: window changes and pastes. The learner can turn on an optional webcam check, which records nothing | `/assessment` |
| 7 | Baseline (form A) | `/assessment` | Answers 18 questions in 20 minutes with the assistant off, can add 5 minutes near the end, submits | `/readiness` |
| 8 | Readiness | `/readiness` | Sees score (0.4 × CV + 0.6 × test) and ranked gaps | `/path` |
| 9 | Learning path | `/path` | Reads lessons, ends each with a check of 2 or 3 questions, opens practice tasks. 628 of 922 roles have a path | `/coach?lesson=…`, `/reassess` |
| 10 | Coach | `/coach` | Choose a practice task. Question → hint → explanation (after one try); the help used is saved to the account. AI replies, or prepared steps when AI is busy | back to `/path` |
| 11 | Re-assessment (form B) | `/reassess` | Opens after enough lessons (see Gates). Takes 18 different questions, AI off | `/uplift` |
| 12 | Uplift report | `/uplift` | Sees before and after. Sharing by link is built but switched off | `/verify/[id]` |
| 13 | Verification page | `/verify/[id]` | Public page without sign-in. Shows a result its owner shared. `/verify/example` shows a labelled example | `/` |

## Gates
- Any learner route redirects to `/sign-in` when signed out, and to `/onboarding` before onboarding is finished.
- A closed account can only be reopened, downloaded or deleted.
- `/assessment/check` needs a skills list and a target role; otherwise it sends the learner back to `/cv` or `/roles`.
- `/reassess` needs a baseline and 60% of the path's lessons, rounded up. It stays closed while lessons are still being written. A role without a path needs only the baseline.
- `/uplift` says what is still missing until both tests exist, with a button to the next step.
- The coach is never linked from, and never open during, a test.

## Side routes
Dashboard `/dashboard` (next-step card on top), mock interview `/interview`, voice interview `/voice-interview`, video interview `/video-interview`, pivots `/pivots`, jobs `/jobs` (off until a job source agrees), CV builder `/cv-builder`, portfolio `/portfolio`, reminders `/reminders`, agent access `/agent-access`, plans `/plans`, profile `/profile`, settings `/settings`. Public: `/docs`, `/docs/architecture`, `/pricing`, `/contact`, `/privacy`, `/terms`, `/accessibility`, `/accessibility/report`, `/responsible-ai`, `/security`, `/verify`.

## Not built yet
Partner screens (cohort, insights, employers, API, admin, partner sign-in) are skipped for now.
