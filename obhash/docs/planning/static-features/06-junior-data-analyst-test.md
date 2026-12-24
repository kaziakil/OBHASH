# Plan 6: Junior Data Analyst test questions

Status: live since 24 Dec 2026. The live database has all 36 questions. Still open: taking both tests on the live site. Shared rules and table owners: [init.md](init.md).

**In short:** move the 36 handwritten questions into the database, unchanged and with the same ids. Then remove the special case for this role from the test code.

## What is static today

- The questions, answer keys and rubrics are in `store/data/assessments.json`: 18 for the baseline (form A) and 18 for the re-test (form B).
- `lib/assessment/server.ts` reads that file for this role. Every other role reads the `AssessmentQuestion` table.
- `hasStaticTest()` in `lib/roles/shared.ts` makes the choice. It now means two things: "has a handwritten test" and "has a learning path". `store/api/index.ts` and `lib/reminders/server.ts` use it for the path.
- The clock, marking and saved results are already real. They use the same code as other roles.

**Gap found:** `lib/assessment/session.ts` (line 99) skips the "take the baseline first" check for this role. Only the page checks it. This plan closes that gap.

## What the learner gets

The same questions, time and scoring as now. The only change: the server refuses the re-test until a baseline is saved.

The team gets one way to store tests, so later work (AI marking, reports, reviews) needs no special case for this role.

## How it works

1. A seed script reads the 36 questions and adds them to `AssessmentQuestion`.
2. It adds an `AssessmentPrep` row with status `ready`, so AI never writes questions for this role.
3. The test code then reads this role from the database, like any other.

How each field is stored:

| Column | Value |
|---|---|
| `id` | The id in the file: `a1` to `a18` and `b1` to `b18`, some with `-v2` at the end. A changed question gets a new id, and the old row is retired |
| `roleId` | `junior-data-analyst` |
| `form`, `position` | A or B, and the place in the file, from 0 |
| `batch` | 0 |
| `options`, `answerIndex` | Same order as the file. Empty list and null for written answers |
| `rubric` | From the file. Null for multiple choice |
| `points` | From the file |

Why this is safe:

- **Same ids.** Saved results, open tests and the data export find questions by id. A new id would lose the link to old answers.
- **No clashes.** The 36 ids are all different, and AI-written questions use long random ids.
- **Same option order.** Answers are saved as the position in the original list, so the order must not change.
- **Same size and time.** The file has 18 questions per form and 20 minutes. So do `FORM_SIZE` and `DURATION_MINUTES`.
- **Different points are fine.** Here a short answer is worth 3 and the practical task 5. AI-written tests use 2 and 4. Scoring reads the points of each question.
- **The practical task still comes last.** In the file it is 17th of 18, but the server always serves it last.

## Database

No schema change. `AssessmentQuestion` and `AssessmentPrep` already have every column.

## API

No new routes. One answer changes: `POST /api/assessment/junior-data-analyst/session` with form B returns 403 when no baseline is saved.

## Files to change

| File | Change |
|---|---|
| `data/tests/junior-data-analyst.json` | New place for the questions, outside `store/`. Moved in the last step |
| `scripts/seed-tests.mjs` | New. Adds the questions, with the same `--confirm-production` guard as the other seeds |
| `scripts/seed.mjs` | Run `seed-tests.mjs` after the role seed |
| `lib/roles/shared.ts` | Replace `hasStaticTest` with `hasPath`, used only for the learning path until [plan 1](01-learning-path.md) replaces it |
| `lib/assessment/server.ts` | Remove the file import and both special cases |
| `lib/assessment/session.ts` | Always check the baseline for form B, and always use `DURATION_MINUTES` |
| `lib/assessment/plan.ts`, `app/(learner)/reassess/view.tsx`, `store/client/learner-store.ts` | A learner whose baseline is only in their browser is told to take it again, and the browser copy is dropped so they can |
| `lib/assessment/generate.ts` | Remove the special case. A `ready` role is never written again |
| `store/api/index.ts`, `lib/reminders/server.ts` | Use `hasPath` |
| `scripts/check-answers.mjs` | Read the new file, and allow no app file to import it |
| `components/docs/docs-sections.tsx` | Update the comment. The counts stay 36 and 2 |

## Build steps

- [x] Write `scripts/seed-tests.mjs`. It runs in one transaction and:
  - [x] adds missing rows and changes nothing when run again
  - [x] stops with an error if a saved question differs from the file, or if the role has questions that are not in the file
  - [x] ends by checking that there are 18 + 18 rows and a `ready` row
- [x] Run it on a local or test database, and compare every row with the file
- [x] Run it on the live database (24 Dec 2026)
- [x] Release the code that reads the database
- [ ] Take both tests on the live site with a test account
- [x] Later, move the JSON to `data/tests/`, update both scripts and delete `store/data/assessments.json`

**To undo:** release the previous code. It reads the file again, and results saved in between still match because the ids are the same. Leave the rows in place.

## Limits and risks

| Risk | What we do |
|---|---|
| The code goes live before the questions | The app would treat the role as new and start writing an AI test. Always run the seed first, on every database that gets the new code, including test copies |
| Someone edits a question later | Old answers would show the new wording in the data export. Add a new question with a new id instead |
| A learner's baseline is only in their browser | The server will now ask them to take the baseline again. We have not counted how many this affects |
| The database is down | This test stops too, like every other role. Today sign-in and test sessions already need the database |

Not fixed here:

- AI marks written answers with the checklists in `lib/assessment/checklists.ts`, and each test can be taken once (live since 24 Dec 2026).
- The re-test repeated 11 baseline questions, a3 had two right answers, and the scoring note of b17 belonged to another question. All 13 have new ids. The live site has the new ones since 24 Dec 2026.
- One question per form tests `business-communication`, which is not on this role's skill list. It counts in the total score, but never shows as a skill gap.

## Decisions for the owner

1. **Which questions to use?**
   - **Recommended: keep the 36 handwritten ones.** Old and new scores stay comparable, and both forms cover the same skills in the same amounts.
   - Use `data/questions/junior-data-analyst.json` instead. It has 20 baseline questions and no re-test, and the app expects 18. Of the 308 files, only one has a re-test.
   - Let AI write a new test. The keys would not be double-checked.
2. **Swap the `business-communication` question for a skill on the list?** Recommended: not now. It would make new scores differ from old ones.

## Done when

- [x] No file in `app`, `components`, `lib` or `store` imports the question file, and `npm run check:answers` passes
- [x] The database has 18 + 18 questions for this role, equal to the file
- [x] Running the seed twice changes nothing
- [x] The same answers give the same score before and after the change
- [x] A test started before the release can be finished after it
- [x] The data export still shows the question text for an old result
- [x] Asking the server for the re-test without a baseline returns 403
- [x] No AI request is made when a learner chooses this role
- [x] `/path` and study reminders work as before for this role
