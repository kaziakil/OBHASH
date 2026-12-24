# Test report: static features as a beginner, 24 Dec 2026

We tested the features that used to be static, the way a new learner would use them. We used a local copy with made-up learners, a local database and real AI. We only read from the live database and changed nothing there.

## In short

- The whole journey works locally: sign-in, skills, role, baseline, path, coach, interviews, re-test, uplift report, portfolio and CV.
- About 25 problems were fixed.
- AI now does most of the manual work with questions: it writes them, checks them and marks the answers.
- **Nothing in this report is live yet.** The steps are in [todo.md](todo.md#release-the-tested-branch).

## Results

| Feature | Result | Still missing |
|---|---|---|
| Baseline test | Works. Prepared questions open at once | On a role without them, a full baseline takes 6 to 8 minutes to write. The first question comes after 5 to 9 seconds |
| AI marking | Works. A re-test was marked in about 1.5 minutes, after one AI timeout it recovered from by itself | Strict: short answers that are partly right can get 0. Marks can differ a little between runs |
| Learning path | Works | "Mark done" checks nothing. 294 of 922 roles have no path |
| Coach | Works | Needs another try with wrong answers after the prompt change |
| Text interview | Works. 2 of 14 marks were wrong | Feedback that waits for the AI does not retry by itself |
| Voice and video interview | The typed route works | Not tested with a real microphone or camera |
| Re-test and uplift report | Works: 21% to 71% for one test learner, whose old baseline was first marked again in the new way | No next step after the report |
| Portfolio | Works | AI could draft samples from finished lessons |
| CV builder | Works | Edits are not saved |
| Export, close and delete account | Works. Nothing was left in the 11 learner tables checked | Stored CV files were not tested |
| Public result page, job matches | Off, as decided | See [todo.md](todo.md) |
| Phone width (390 px) | 20 pages checked, none scrolls sideways | Progress, a running test and real phones |

## What was built to cut manual work

- **AI marking** of written answers. AI finds which points are covered, and code works out the score.
- **AI check of questions.** A second pass answers each question without the key. Wrong, ambiguous or unsafe ones are taken out and written again.
- **Prepared tests** for 307 roles, loaded by script.
- **"Report this question"** starts a new AI check.
- **Limit of 3 new roles** a day for each learner, to protect the free AI.

## Main fixes

- The re-test repeated 11 of 18 baseline questions. It now asks new ones.
- Learning links stayed hidden until a weekly job ran. New links are now checked within a day.
- The sample CV is gone, so no made-up skills get into a real profile.
- A slow backup AI model kept learners waiting. It is only used for background checks now.
- A refresh keeps the chosen answer and flags.
- Writing the re-test no longer uses up the AI requests that waiting learners need.
- A complete test no longer says that questions are still being written.

## Biggest risks

1. **AI capacity.** The free model allows 5 requests a minute for the whole app. That is enough for a demo, not for a class.
2. **Marks were not compared with a person's.** Do that before results are shared with employers.
3. **Guessable questions.** The right option is the shortest one in 45% of the prepared questions. Chance is 25%.
4. **AI lessons are not reviewed** by a person or a second AI pass.
5. **Privacy.** Written test answers now go to an AI company, which may use them for training. The privacy page says so, but it is not solved.

## Not tested

A real microphone and camera, real phones, study reminders, PDF and .docx upload, stored CV files, printing, and the live site. Most fixes were checked by the tester who made them, and not again after everything was joined together.

The full answer-key check ran on 10 roles only: 140 of 140 agreed.

## Checks that pass

Build, types, lint, and the check scripts for lessons, safety, privacy, scoring, interviews, delivery, CV summary, questions, question sets, question rules, answers and advert skills. After the last two small fixes only the build was run again, with types and lint for the changed files.
