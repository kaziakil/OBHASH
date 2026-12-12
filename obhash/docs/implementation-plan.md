# Implementation plan: Stage 1 (static frontend)

Scope: every screen on the design canvas, built one by one in the Next.js app. Stage 1 rules from [requirements.md](requirements.md) section 5 apply: static JSON in `store/data`, access through `store/api`, `store/queries` and `store/client`, anything simulated is labelled "Demo".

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
- [ ] `/` Landing (v2 marketing page with scroll effects)
- [ ] `/sign-in` Sign in (mock, Google only)
- [ ] `/profile` Profile and time budget
- [ ] `/cv` CV upload and skills confirmation
- [ ] `/roles` Role catalog and role page (`/roles/[id]`)

## Phase 2: MVP 2, Find the gap and learn
- [ ] `/assessment/check` Integrity notice (FR-22)
- [ ] `/assessment` Baseline assessment (timer, AI locked)
- [ ] `/readiness` Readiness score and gap report
- [ ] `/path` Learning path
- [ ] `/coach` Socratic coach
- [ ] `/dashboard` Progress

## Phase 3: MVP 3, Prove it
- [ ] `/reassess` Re-assessment (form B)
- [ ] `/uplift` Verified uplift report
- [ ] `/verify/[id]` Public verification page
- [ ] `/interview` Text mock interview
- [ ] `/pivots` Skill distance and pivots
- [ ] `/settings` Settings and consent
- [ ] `/docs` and `/docs/architecture` Live documentation

## Phase 4: Next (v1), Learner
- [ ] `/voice-interview` Voice mock interview
- [ ] `/jobs` Job matches
- [ ] `/cv-builder` CV builder
- [ ] `/portfolio` Portfolio
- [ ] `/reminders` Reminders
- [ ] `/agent-access` Agent access (MCP)
- [ ] `/plans` Plans, checkout and purchase history

## Phase 5: Next (v1), Institutions and employers
Skipped for now (decision: build later). Not part of this build.

## Phase 6: finish
- [ ] Navigation links all resolve, no dead ends
- [ ] `npm run lint` and `npm run build` clean
- [ ] Walk the full loop in a browser: sign in → CV → role → assessment → readiness → path → coach → re-assess → uplift → verify
- [ ] Mobile check at 390px
- [ ] Update requirements.md build status
