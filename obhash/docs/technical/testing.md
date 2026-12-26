# Automated tests

What each kind of test covers, how to run it, and what none of them can prove. The manual walkthrough is in [qa-test-plan.md](../planning/qa-test-plan.md).

## Run them

| Command | What runs | Needs |
|---|---|---|
| `npm test` | Unit, then integration | Nothing. No database, keys or network |
| `npm run test:unit` | Unit only | Nothing |
| `npm run test:integration` | Integration only | Nothing |
| `npm run test:e2e` | Every browser test, on desktop and phone size | Google Chrome, and `npm run dev` running in another terminal |
| `npm run test:e2e:desktop`, `npm run test:e2e:phone` | One screen size | The same |
| `npm run test:all` | Types, lint, unit, integration, browser | The same |

Before a commit, run `npm test`. Before a release, run `npm run test:all`.

One file: `node --test tests/unit/scoring.test.mjs`, or `npx playwright test tests/e2e/path.spec.ts --project=desktop`. After a failed browser test, `npx playwright show-report` shows its steps and screenshots.

Use Node 24. `server.spec.ts` also needs the dev server to have its database set up. The job match tests follow the dev server: with `JOB_SOURCE` set they test the open page, without it the closed one.

## Which kind of test to write

| Kind | Question it answers | Replaced by fakes |
|---|---|---|
| Unit (`tests/unit`) | Does this rule give the right answer? | Database, network, AI |
| Integration (`tests/integration`) | Does this API route check access, save the right rows and give the right status? | Sign-in, AI, file storage, email, push, bot check. The database is a real Postgres in memory, made from our migrations |
| E2E (`tests/e2e`) | Can a learner finish this on the screen? | Every `/api` answer, except in `server.spec.ts` |

Write a unit test for a rule, an integration test for a route, and a browser test only for a path a learner takes.

## Unit

| File | What we test |
|---|---|
| `scoring.test.mjs` | Test scores, skill match, readiness, gap order, scoring versions |
| `assessment-rules.test.mjs` | Test plan, question rules, marking rules, AI replies to marking, session time rules, webcam rules |
| `skills-roles.test.mjs` | Finding a skill by another name, merging skills, role order, local job words, role results |
| `cv.test.mjs` | Consent wording, file owner, CV sections, name removal, summary checks |
| `profile.test.mjs` | Profile shape and limits, merging two devices, export |
| `path-coach.test.mjs` | Lesson text rules, quick checks, next step, when the coach may explain, no leaked solutions |
| `interview.test.mjs` | Interview rules, delivery counts, marks, retry |
| `uplift-portfolio.test.mjs` | Public name, report shape, sharing rules, work sample rules (https links, dates, limits) |
| `ai-safety.test.mjs` | Danger words, private text removal, text cleaning |
| `reminders-jobs.test.mjs` | Next reminder in each time zone, advert text, job source switch |
| `request-security.test.mjs` | Other websites are refused (`proxy.ts`), cron secret, body limits, rate limit, security.txt |
| `assistant.test.mjs` | Chat history limits, tools, exam pages, tab data |
| `learner-store.test.mjs` | Onboarding, changing role keeps results, consent withdrawal, sign-out clears everything |

## Integration

For each route: signed out, account closed, age not confirmed, another learner's data, wrong input, and the normal case, wherever they apply.

| File | Routes |
|---|---|
| `profile.test.mjs` | `/api/profile` |
| `account.test.mjs` | `/api/account/*`, `/api/auth/*` |
| `cv.test.mjs` | `/api/cv`, `/api/cv/file`, `/api/cv/consent`, `/api/cv/summary` |
| `assessment.test.mjs` | `/api/assessment/[roleId]` and its prepare, open and results routes |
| `assessment-session.test.mjs` | Start, question, answer, extend, report, submit, continue |
| `path.test.mjs` | `/api/path/*` |
| `coach.test.mjs` | `/api/coach` |
| `interview.test.mjs` | `/api/interview/*` |
| `uplift.test.mjs` | `/api/uplift/*`, and what the public page can read |
| `portfolio.test.mjs` | `/api/portfolio/*` |
| `reminders.test.mjs` | `/api/reminders/*` |
| `contact.test.mjs` | `/api/contact` |
| `catalog.test.mjs` | `/api/roles/*`, `/api/skills`, `/api/job-matches` |
| `cron.test.mjs` | `/api/jobs/*` |
| `assistant.test.mjs` | `/api/assistant` |
| `admin.test.mjs` | `/api/admin/session`, `/api/admin/me`, and the 401 check of every admin route |
| `admin-learners.test.mjs` | `/api/admin/learners/*`, and the check that no private field reaches an admin answer |
| `admin-actions.test.mjs` | Block, unblock and delete of a learner, with the log |
| `admin-overview.test.mjs` | `/api/admin/overview` and `/api/admin/messages/*` |
| `blocking.test.mjs` | A blocked learner is stopped in each place that checks an account |

## E2E

| File | What we test |
|---|---|
| `public.spec.ts` | Landing page, footer and header links, legal pages, pricing, sample result, contact form |
| `auth.spec.ts` | Sign-in page, private pages send visitors to sign-in, sign-out, closed account, age and consent questions |
| `onboarding.spec.ts` | The three steps, with and without a CV, going back, refresh |
| `navigation.spec.ts` | Every learner page opens, sidebar and phone menu, assistant panel, keyboard skip link |
| `skills-roles.spec.ts` | CV page, adding and removing skills, role search, role page, choosing a target |
| `account.spec.ts` | Profile edits, settings, export, delete, reminders, plans |
| `assessment.spec.ts` | Check page, taking a test, time running out, lost connection, submit, result |
| `learning.spec.ts` | Readiness, path, lesson check, reflection, coach |
| `interview.spec.ts` | Text interview from start to feedback, limits, errors |
| `uplift.spec.ts` | Re-assessment lock, re-test, report, sharing |
| `admin.spec.ts` | Admin panel: sign-in, the learner list and its redirect, blocking with a reason, delete stays off until `DELETE` is typed. **Written, not run yet.** The owner runs it with their dev server |
| `career.spec.ts` | Portfolio, CV builder, explore roles, job matches |
| `chat.spec.ts` | Chat home, streaming reply, failed reply, stored chat |
| `dashboard.spec.ts` | Progress for a new learner, after the baseline and after the re-test |
| `server.spec.ts` | The real dev server: private routes refuse visitors, other websites are refused, security headers. Sends only requests that are refused or read public data |

## Real data stays safe

- Unit and integration tests delete every key from their process and refuse all network connections.
- Browser tests answer `/api` requests inside the browser (`tests/e2e/fixtures.ts`), so nothing is saved and no AI is called. A request without a fake answer fails the test.
- Browser tests refuse to run against anything but localhost.

## What these tests don't prove

- Google sign-in itself, real AI answers, real file storage, real email and push delivery.
- Camera, microphone and speech in a real interview.
- Two servers changing the same row at the same moment: the in-memory database has one connection.
- That the fake answers in the browser tests match the server. They share TypeScript types, which catches a changed shape but not a changed meaning.

The older `npm run check:*` scripts still work. Some of them check the question bank and the AI prompts, which these tests don't.

## Add a test

- Unit: import `tests/helpers/unit.mjs`, then `await load("lib/...")`.
- Integration: import `tests/helpers/server.mjs`, call `reset` in `beforeEach`, `signIn("id")`, then `call(handler, { json })`.
- E2E: import `test`, `expect`, `open` and `data` from `./fixtures`. `api.signIn()` signs in, `api.on("GET /api/...", { json })` sets an answer, `api.sent("PUT /api/profile")` lists what the page sent.
