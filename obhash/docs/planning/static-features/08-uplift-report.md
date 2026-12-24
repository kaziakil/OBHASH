# Plan 8: Uplift report

Status: **live since 24 Dec 2026.** The backfill (`scripts/backfill-uplift.mjs`) ran on the live database the same day and made 1 report. Build order and shared rules: [init.md](init.md). Sharing the report is [plan 7](07-public-result-page.md).

**Tested as a beginner on 24 Dec 2026 (local):** works. Fixed: wording when a score falls, and menus in the print. Missing: a next step after the report, and a report that is missing has to be made with a script.

**Goal:** the server makes one fixed before-and-after report from the learner's two tests. Nobody sees a sample as if it were their own.

## What is static today

The page is half real already.

- With both tests done, `app/(learner)/uplift/view.tsx` calculates the report in the browser from the saved results. Nothing is stored as a report.
- Without both tests, it shows Nadia's scores from `store/data/uplift.json`, with a "Sample report" label and a made-up learning time of 24 hours.
- The report can change later: a new re-test replaces the old `TestResult`, and a CV change moves both readiness scores.
- Readiness in the report uses today's CV skills for both dates. So the change shown is only the test change times 0.6.

## What the learner gets

1. Before both tests are done: a short page that says what is missing, with one button to the next step. No sample numbers.
2. After the re-test: their own report, the same on every device.
3. First the AI-free test score, before and after. Readiness comes below it, with a note that it also counts CV skills they confirmed themselves.
4. Scores by skill, gaps closed, both dates and the integrity counts.
5. A report that stays the same when they edit their CV.

## How it works

1. The learner submits form B. `submitSession()` scores it as today.
2. In one transaction, the server saves the `TestResult` and creates the `UpliftReport`, if this learner and role have none.
3. The report copies the numbers from the saved form A and form B results. It takes no score from the browser.
4. The CV match comes from the learner's `LearnerSkill` rows and the role's `RoleSkill` rows at that moment, with `cvMatch()`. It is saved with the report.
5. `/uplift` reads the saved report. The browser no longer calculates it.

**Later tests.** The first report stays. A later re-test uses the same form B questions, so a higher score may only show that the learner remembers them. The server should refuse a second form B for the same role (see Decisions). It should also refuse a new baseline once a report exists.

**Scoring version.** `lib/scoring.ts` gets `SCORING_VERSION = 1`, saved on each report. When AI marking of written answers arrives, it becomes 2. A before score and an after score from different versions must not be compared. So a baseline marked by version 1 is marked again from its stored answers before a version 2 report is made.

**If saving fails.** Today `submitSession()` closes the session first, then saves the result. If the save fails, the learner sees a score that is not on their account. The answers are still in `TestSession`, so the backfill script can score them again.

## Database

`UpliftReport` belongs to this plan. Plan 7 adds the sharing fields.

```prisma
/// A learner's before and after for one role, fixed when the re-test is submitted.
/// Written only by the server, from its own scoring.
model UpliftReport {
  id             String         @id @default(uuid(7))
  learnerId      String
  learner        LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  roleId         String
  /// { takenAt, scorePct, bySkill, integrity: { tabSwitches, pastes } }, copied from TestResult
  before         Json
  after          Json
  /// CV match when the report was made, 0 to 100. Counts skills the learner confirmed themselves.
  cvMatchPct     Int
  /// SCORING_VERSION in lib/scoring.ts
  scoringVersion Int
  createdAt      DateTime       @default(now())

  @@unique([learnerId, roleId])
}
```

Also add `upliftReports UpliftReport[]` to `LearnerProfile`. Test answers are not copied into the report.

## API

| Route | Does | Returns |
|---|---|---|
| `POST /api/assessment/session/[id]/submit` (exists) | Also creates the report for form B | Same as today |
| `POST /api/assessment/[roleId]/session` (exists) | Refuses a second form B, and a new baseline after a report | 409 with a clear message |
| `GET /api/uplift/[roleId]` | The learner's own report for that role | The report, or 404 when there is none |

The new route uses `requireLearner()` and finds the report by the signed-in learner and role. It never takes a report id.

## Files to change

| File | Change |
|---|---|
| `prisma/schema.prisma` | Add the table |
| `lib/scoring.ts` | Add `SCORING_VERSION` |
| `lib/uplift/server.ts` (new) | Create and read a report |
| `lib/profile/server.ts` | `saveTestResult()` creates the report in the same transaction |
| `lib/assessment/session.ts` | Refuse repeated tests when a session starts |
| `app/api/uplift/[roleId]/route.ts` (new) | Read route |
| `store/types.ts`, `store/api/index.ts`, `store/queries/` | `getUplift(roleId)` calls the route. Remove `getDemoUplift` and `useDemoUplift`. Refresh the report after a submit |
| `app/(learner)/uplift/view.tsx` | Use the report. Remove the sample and add the empty state |
| `app/(learner)/reassess/view.tsx` | When form B is done, link to the report instead of the start button |
| `lib/profile/export.ts` | Add the reports to the download |
| `scripts/backfill-uplift.mjs` (new) | One run for learners who already have both results |
| `components/docs/docs-sections.tsx` | It reads `uplift.json` for figures. Remove or label them |

`store/data/uplift.json` stays until plan 7 moves it to the example page.

## Build steps

- [x] 1. Replace the sample on `/uplift` with the empty state. Safe to release alone
- [x] 2. Add the table and `SCORING_VERSION`, and create reports on submit
- [x] 3. Refuse a second form B and a late baseline on the server
- [x] 4. Run the backfill: first a dry run that only prints counts, then the real run. It skips learners who already have a report
- [x] 5. Add the read route and move `/uplift` to it
- [x] 6. Add reports to the data download and update the privacy page

Step 3 needs [plan 6](06-junior-data-analyst-test.md) first. Today the server skips the "baseline first" check for Junior Data Analyst (`openSession()` in `lib/assessment/session.ts`).

## Limits and risks

| Risk | What we do |
|---|---|
| Written answers are scored by word count, so a long wrong answer gets full marks | Fixed with AI marking (in `develop-static`, not live). The report waits until both tests are marked in the same way |
| Old re-tests may have been repeated. Only the last score is kept | The backfill counts submitted form B sessions, and prints how many learners have more than one. The owner decides if they get a report |
| Some old results may exist only in a browser | They are not imported, because the server cannot check them |
| The two dates are close together | Say "days between tests". Drop the label "Time to ready": it is only the time between two tests |
| Learning time lives in the browser | Leave it out until [plan 1](01-learning-path.md) saves progress |

## Decisions for the owner

1. **Retakes.** Recommended: one re-test per role until there is a third set of questions. Other choice: allow it, but mark the later score as "practice".
2. **Learners who repeated the re-test before this.** Recommended: make their report, but do not let them share it.
3. **Main number.** Recommended: the AI-free test score, with readiness below it.

## Done when

- [x] A new learner sees no sample numbers on `/uplift`
- [x] Submitting form B creates exactly one report, also when the request is sent twice
- [x] The report's scores equal the two saved `TestResult` rows
- [x] Adding a CV skill afterwards does not change the report
- [x] A second form B request gets 409, and so does a direct call to the route
- [x] One learner cannot read another learner's report
- [ ] (row deletion checked with SQL only, not with the button) "Delete my CV and data" removes the report, and the download includes it before that
- [x] The backfill can run twice without making a second report
