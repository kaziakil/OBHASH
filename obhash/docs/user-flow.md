# User flow (Stage 1)

The flow every screen must support. Browser checks in [implementation-plan.md](implementation-plan.md) phase 6 walk this list.

## Main path (learner)

| # | Screen | Route | What the learner does | Goes to |
|---|---|---|---|---|
| 1 | Landing | `/` | Reads the pitch, clicks "Check my readiness, free" | `/sign-in` |
| 2 | Sign in | `/sign-in` | Clicks "Continue with Google" (demo, no real auth) | `/dashboard` |
| 3 | Dashboard | `/dashboard` | Sees the next-step card (new learner: "Add your CV"); profile is edited later in `/profile` or Settings | `/cv` |
| 4 | CV and skills | `/cv` | Uses the sample CV, reviews extracted skills, ticks consent | `/roles` |
| 5 | Target role | `/roles`, `/roles/[id]` | Opens a role, sees ranked skills, sets it as target | `/assessment/check` |
| 6 | Integrity notice | `/assessment/check` | Reads what is checked, optional webcam | `/assessment` |
| 7 | Baseline (form A) | `/assessment` | Answers 18 items with AI off, submits | `/readiness` |
| 8 | Readiness | `/readiness` | Sees score (0.4 × CV + 0.6 × test) and ranked gaps | `/path` |
| 9 | Learning path | `/path` | Marks modules done, opens practice tasks | `/coach?module=…`, `/reassess` |
| 10 | Coach | `/coach` | Question → hint → explanation, assistance level logged | back to `/path` |
| 11 | Re-assessment (form B) | `/reassess` | Takes the parallel form, AI off | `/uplift` |
| 12 | Uplift report | `/uplift` | Sees before/after, opts in to share | `/verify/[id]` |
| 13 | Verification page | `/verify/[id]` | Public, read-only proof (no sign-in) | `/` |

## Gates
- Any learner route redirects to `/sign-in` when signed out.
- `/assessment/check` needs a skills list and a target role; otherwise it sends the learner back to `/cv` or `/roles`.
- `/reassess` needs a baseline.
- `/uplift` shows a labelled sample report until both tests exist.
- The coach is never linked from, and never open during, a test.

## Side routes
Dashboard `/dashboard` (next-step card on top), mock interview `/interview`, voice interview `/voice-interview`, pivots `/pivots`, jobs `/jobs`, CV builder `/cv-builder`, portfolio `/portfolio`, reminders `/reminders`, agent access `/agent-access`, plans `/plans`, settings `/settings`, public docs `/docs` and `/docs/architecture`.

## Not built yet
Partner screens (cohort, insights, employers, API, admin, partner sign-in) are skipped for now.
