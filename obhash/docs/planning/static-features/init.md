# Static features: plans to make them real

Status: plans 1 to 11 are live since 24 Dec 2026, with migration `20261223191303_static_features`. Two are switched off on purpose: sharing a result (plan 7) and job matches (plan 9). Each plan ends with what is still open. All were tested as a beginner on 24 Dec 2026, and most of them on the live site the same day ([full live test](../qa-test-plan.md#full-live-test-in-chrome-24-dec-2026)).

One file for each static feature. Open tasks are in [todo.md](../todo.md). This page holds the build order and the rules they share.

## Plans, in build order

| Order | Plan | Needs first |
|---|---|---|
| 1 | [Junior Data Analyst test questions](06-junior-data-analyst-test.md) | Nothing |
| 2 | [Sample uplift report](08-uplift-report.md) | 1 |
| 3 | [Public result page](07-public-result-page.md) | 2, and AI marking of written answers (live, not yet compared with a person's marks) |
| 4 | [Portfolio sample items](11-portfolio.md) | Nothing |
| 5 | [CV builder](10-cv-builder.md) | 4 |
| 6 | [Learning path](01-learning-path.md) | 1 |
| 7 | [Coach](02-coach.md) | 6 |
| 8 | [Text mock interview](03-text-interview.md) | Nothing |
| 9 | [Voice mock interview](04-voice-interview.md) | 8 |
| 10 | [Video mock interview](05-video-interview.md) | 8, 9 |
| 11 | [Job matches](09-job-matches.md) | A job source with written permission |

**Ignored for now** (owner, 24 Dec 2026): [Plans, checkout and purchase history](12-plans-and-checkout.md). The plan is kept, but nothing is scheduled.

**Built, switched off** (27 Dec 2026): [Agent access](13-agent-access.md), MCP for Claude, ChatGPT and Gemini.

**Built, not released:** [Admin panel](14-admin-panel.md) for learner data. The migration has not run on the live database and no admin exists yet. The owner releases it.

## Which plan owns which table

A plan may use another plan's table, but only its owner defines it.

| Table | Owner |
|---|---|
| `AssessmentQuestion` (exists already) | 06 |
| `UpliftReport` | 08. Plan 07 adds the sharing fields |
| `PortfolioItem` | 11 |
| `Lesson`, `LessonPrep`, `LessonProgress`, `Resource` | 01 |
| `CoachUse` | 02 |
| `InterviewQuestion`, `InterviewSession` | 03. Plans 04 and 05 add no tables |
| `Job` | 09 |
| `Order` | 12, part 2 only |
| `AgentConnection`, `AgentCall` | 13 |
| `AdminUser`, `AdminAccount`, `AdminSession`, `AdminVerification`, `AdminLog` | 14 |

## Rules for every plan

- **Data flow:** screen, then hook in `store/queries`, then function in `store/api`, then route in `app/api`. Keep the function names in `store/api/index.ts`, so screens change little.
- **Access:** a new route calls `requireLearner()` and checks input with zod. `/api/mcp` in plan 13 makes the same checks from an OAuth token. `proxy.ts` refuses calls from other websites. The exceptions today:
  - Signed out: skills, roles, the contact form and a result that a learner shared.
  - Closed account: may still download or delete the CV, export or delete all data, change the saved-chats choice, and reopen the account.
  - Age not confirmed: may still save the profile and finish a test that was already started, but not start one.
  - Daily jobs need the job secret, and the job hand-over needs a signature.
- A learner reaches only their own rows. Learner tables link to `LearnerProfile` with `onDelete: Cascade`.
- **AI models:** free models only, chosen with `pickModel()`. The main one is limited to 5 requests a minute for the whole app, and learners never wait for the second one (Flint). Every AI feature needs a daily limit per learner and a useful fallback when no model is free.
- **AI input:** send learner text only through `textForAi()`, and check it with `concernIn()` first. Refuse AI help while `hasOpenTest()` is true.
- **AI output:** code checks the reply and calculates every score. AI never sets a score.
- **AI logs:** add the feature to `AiLogEntry` in `lib/ai/request-log.ts`. Save basic facts only, not the text.
- **Privacy:** add new learner data to `lib/profile/export.ts`, check that "Delete my CV and data" removes it, and update the privacy page.
- **Old browser data:** import what the learner made, once, then remove it from the browser store. Never import sample data. Plan 01 is an exception: its old modules no longer exist, so old progress is not imported.
- **Release:** add the table first (`npm run db:deploy`), then the code. Remove the `DemoBadge` and the static file only when the real feature works.
