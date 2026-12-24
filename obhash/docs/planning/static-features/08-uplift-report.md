# Plan 8: Uplift report

Status: live since 24 Dec 2026. The report after a real re-test on the live site was correct ([full live test](../qa-test-plan.md#full-live-test-in-chrome-24-dec-2026)). Sharing it is [plan 7](07-public-result-page.md). Shared rules and tables: [init.md](init.md).

**Goal:** the server makes one fixed before-and-after report from the learner's two tests. Test answers are not copied into it.

There is one re-test per role until a third set of questions exists. Learners who repeated the re-test before this rule have a report but cannot share it.

## What the learner gets

1. Before both tests are done: a short page that says what is missing, with one button to the next step. No sample numbers.
2. After the re-test: their own report, the same on every device.
3. First the AI-free test score, before and after. Readiness comes below it, with a note that it also counts CV skills they confirmed themselves.
4. Scores by skill, gaps closed, both dates and the integrity counts.
5. A report that stays the same when they edit their CV.

## How it works

1. The learner submits form B. `submitSession()` scores it.
2. In one transaction, the server saves the `TestResult` and creates the `UpliftReport`, if this learner and role have none.
3. The report copies the numbers from the saved form A and form B results. It takes no score from the browser.
4. The CV match comes from the learner's `LearnerSkill` rows and the role's `RoleSkill` rows at that moment, with `cvMatch()`. It is saved with the report.
5. `/uplift` reads the saved report. The browser no longer calculates it.

**Later tests.** The first report stays. A later re-test uses the same form B questions, so a higher score may only show that the learner remembers them. So the server refuses a second form B for the same role, and a new baseline once a report exists.

**Scoring version.** `SCORING_VERSION` in `lib/scoring.ts` is saved on each result and report. Scores from different versions are never compared: an older baseline is marked again from its stored answers first.

**If saving fails.** Today `submitSession()` closes the session first, then saves the result. If the save fails, the learner sees a score that is not on their account. The answers are still in `TestSession`, so the backfill script can score them again.

## API

| Route | Does | Returns |
|---|---|---|
| `POST /api/assessment/session/[id]/submit` (exists) | Also creates the report for form B | Same as before |
| `POST /api/assessment/[roleId]/session` (exists) | Refuses a second form B, and a new baseline after a report | 409 with a clear message |
| `GET /api/uplift/[roleId]` | The learner's own report for that role | The report, or 404 when there is none |

The new route uses `requireLearner()` and finds the report by the signed-in learner and role. It never takes a report id.

## Limits and risks

| Risk | What we do |
|---|---|
| Old re-tests may have been repeated. Only the last score is kept | The backfill counts submitted form B sessions, and prints how many learners have more than one. The owner decides if they get a report |
| Some old results may exist only in a browser | They are not imported, because the server cannot check them |
| The two dates are close together | Say "days between tests". Drop the label "Time to ready": it is only the time between two tests |
| Learning time lives in the browser | Leave it out until [plan 1](01-learning-path.md) saves progress |

## Still open

- [ ] Show a next step after the report
- [ ] A missing report must be made by hand with `scripts/backfill-uplift.mjs`
