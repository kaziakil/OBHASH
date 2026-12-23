# Implementation plan: Stage 1 (static frontend)

**Done, kept as history** (note added 23 Dec 2026). Sign-in, profiles, roles, tests and results have since moved to a real backend. For what is left, see [todo.md](todo.md). For the data, see [database-schema.md](../technical/database-schema.md).

Scope: every screen on the design canvas, built one by one in the Next.js app. Stage 1 rules from [requirements.md](../product/requirements.md) section 5 apply: static JSON in `store/data`, access through `store/api`, `store/queries` and `store/client`, anything simulated is labelled "Demo".

Design source: the Claude Design canvas (boards in MVP 1–3 and Next v1). Tick a box only when the page renders, passes `npm run lint` and `npm run build`, and works on a 390px-wide phone.

## Conventions
- Routes: public pages at the root, learner pages in `app/(learner)/`, partner pages in `app/(partner)/partners/`.
- Learner pages share `LearnerShell` (grouped sidebar, "Your next step" card). Partner pages share `PartnerShell` (dark sidebar).
- Shared UI in `components/` (`ui/` is shadcn). Scoring and gap ranking are pure functions in `lib/scoring.ts`.
- Mock sign-in picks a demo learner or partner (FR-01, FR-26). Plan: full access by default, with the 100% coupon order in purchase history.
- No country, currency or wallet names in copy outside the Plans screen.

## Phase 0: foundation
- [x] This plan file
- [x] Types and JSON: assessments (form A and B), resources, path, coach scripts, interview scripts, uplift, jobs, orders, cohort, employer candidates, admin data
- [x] `store/api`, `store/queries`, `store/client` extended for the above
- [x] `lib/scoring.ts` (readiness score, gap ranking, uplift)
- [x] `LearnerShell` (PartnerShell skipped with Phase 5), `PageHeader`, `Stat`, `ScoreRing`, `DemoBadge`
- [x] Layout metadata (title, description), global tokens, shadcn components needed (card, badge, progress, tabs, input, textarea, table, switch, dialog)

Data sources: ESCO skill and occupation links are fetched from the public ESCO API into `store/data` (no key). O*NET, Adzuna, Lightcast and Coursera need keys; their fields are filled by hand until Stage 2 (B3).

## Phase 1: MVP 1, Get started
- [x] `/` Landing (v2 marketing page with scroll effects)
- [x] `/sign-in` Sign in (mock, Google only)
- [x] `/profile` Profile and time budget
- [x] `/cv` CV upload and skills confirmation
- [x] `/roles` Role catalog and role page (`/roles/[id]`)

## Phase 2: MVP 2, Find the gap and learn
- [x] `/assessment/check` Integrity notice (FR-22)
- [x] `/assessment` Baseline assessment (timer, AI locked)
- [x] `/readiness` Readiness score and gap report
- [x] `/path` Learning path
- [x] `/coach` Socratic coach
- [x] `/dashboard` Progress

## Phase 3: MVP 3, Prove it
- [x] `/reassess` Re-assessment (form B)
- [x] `/uplift` Verified uplift report
- [x] `/verify/[id]` Public verification page
- [x] `/interview` Text mock interview
- [x] `/pivots` Skill distance and pivots
- [x] `/settings` Settings and consent
- [x] `/docs` and `/docs/architecture` Live documentation

## Phase 4: Next (v1), Learner
- [x] `/voice-interview` Voice mock interview
- [x] `/jobs` Job matches
- [x] `/cv-builder` CV builder
- [x] `/portfolio` Portfolio
- [x] `/reminders` Reminders
- [x] `/agent-access` Agent access (MCP)
- [x] `/plans` Plans, checkout and purchase history

## Phase 5: Next (v1), Institutions and employers
Skipped for now (decision: build later). Not part of this build.

## Phase 6: finish
- [x] Navigation links all resolve, no dead ends
- [x] `npm run lint` and `npm run build` clean
- [x] Walk the full loop in a browser: sign in → CV → role → assessment → readiness → path → coach → re-assess → uplift → verify
- [x] Mobile check at 390px
- [x] Update requirements.md build status

## Test notes (13 Dec 2026)
- Walked the full loop in Chrome: sign-in → dashboard → CV (sample) → role → integrity → baseline → readiness (49) → path → coach (question, hint, explanation logged) → re-assessment → uplift (49 → 79). All 28 routes render with no errors.
- 390px check: no horizontal overflow on any page after fixing agent access.
- Fixed during testing: sign-in goes straight to the dashboard (no profile step), rubric text no longer shown during the test, gap reasons no longer repeat the skill name, build error on `/verify/[id]` (route params under Suspense).
- O*NET: role titles, codes and top skills are fetched from the public O*NET demo service into `store/data/roles.json`; ESCO links come from the public ESCO API.
- Polish pass (13 Dec 2026): sidebar badges and sub-item indent, one content width on every learner page, custom scrollbars, sidebar active state (no false match on `/cv` vs `/cv-builder`), role skills added for the marketing and support roles so Explore roles ranks correctly.
- Stage 1 limit: one assessment bank and one learning path (data analyst) are reused for every role. Stage 2 adds one per role.
- Known dev-only warning: the Next.js dev badge shows "instant navigation" notices for learner pages (the shell waits for the saved sign-in). The production build is clean.
