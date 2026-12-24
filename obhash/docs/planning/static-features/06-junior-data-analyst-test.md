# Plan 6: Junior Data Analyst test questions

Status: live since 24 Dec 2026, and both tests were taken on the live site. The 36 handwritten questions are in the database with their old ids, so old and new scores stay comparable. Shared rules and tables: [init.md](init.md).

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

## API

No new routes. One answer changes: `POST /api/assessment/junior-data-analyst/session` with form B returns 403 when no baseline is saved.

## Limits and risks

| Risk | What we do |
|---|---|
| The code goes live before the questions | The app would treat the role as new and start writing an AI test. Always run the seed first, on every database that gets the new code, including test copies |
| Someone edits a question later | Old answers would show the new wording in the data export. Add a new question with a new id instead |
| The database is down | This test stops too, like every other role. |

## Still open

- [ ] Run the seed command after the next release. It loads the reworded questions `a15`, `b15`, `a16` and `b16`

One question in each form tests `business-communication`, which is not on the role's skill list. It stays, because a swap would make new scores differ from old ones.

**To undo:** release the older code that reads the file. The ids are the same, so leave the rows in place.
