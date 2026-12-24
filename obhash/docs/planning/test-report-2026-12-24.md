# Test report: static features as a beginner, 24 Dec 2026

We tested the features that used to be static, the way a new learner would use them. We used a local copy with made-up learners, a local database and real AI. We only read from the live database and changed nothing there.

## In short

- The whole journey works locally: sign-in, skills, role, baseline, path, coach, interviews, re-test, uplift report, portfolio and CV.
- About 25 problems were fixed.
- AI now does most of the manual work with questions: it writes them, checks them and marks the answers.
- **Update: all of this went live later the same day.** The tests below were done before that, and none was repeated on the live site. What is left: [todo.md](todo.md#release-the-tested-branch).

## Results

| Feature | Result | Still missing |
|---|---|---|
| Baseline test | Works. Prepared questions open at once | On a role without them, a full baseline takes 6 to 8 minutes to write. The first question comes after 5 to 9 seconds |
| AI marking | Works. A re-test was marked in about 1.5 minutes, after one AI timeout it recovered from by itself | Misses some points in short answers, see the third round. Marks can differ a little between runs |
| Learning path | Works. Each lesson ends with a quick check | 294 of 922 roles have no path |
| Coach | Works | Needs another try with wrong answers after the prompt change |
| Text interview | Works. 2 of 14 marks were wrong | Feedback that waits for the AI does not retry by itself |
| Voice and video interview | The typed route works | Not tested with a real microphone or camera |
| Re-test and uplift report | Works: 21% to 71% for one test learner, whose old baseline was first marked again in the new way | No next step after the report |
| Portfolio | Works | AI could draft samples from finished lessons |
| CV builder | Works | Edits are not saved |
| Export, close and delete account | Works. Nothing was left in the 11 learner tables checked | Stored CV files were not tested |
| Public result page, job matches | Off, as decided | See [todo.md](todo.md) |
| Phone width (390 px) | 20 pages checked, none scrolls sideways | Progress, a running test and real phones |

## Second round: local app with the live database

A new account went through the whole flow on localhost:3000. The live database had the 2 migrations and the new questions by then.

| Step | Result |
|---|---|
| Onboarding with a pasted CV | Works. AI read 1 job as 3 and found no education entry in a CV written on one line |
| Baseline | 39%. The score came within 26 seconds. A test tab that was closed and reopened went on where it was |
| AI marking | The good answer got full marks and the off-topic one 0. **Two short, partly right answers also got 0** |
| Learning path | 9 lessons marked done in 20 seconds count as 2.4 hours of study |
| Re-test | 93%, with 18 new questions |
| Uplift report | 39% to 93%, readiness 31 to 63 |
| CV builder and AI summary | Work. The wrong jobs from the CV show up in the CV |
| Coach, interview, assistant, portfolio | Work, tried on an older account. The coach gives part of the answer away and names a "checklist" the learner cannot see |

Fixed in this round:

- A question that was only loading said that it "is being written". This took about a second for every question on the live database.
- Quotes from the CV could start in the middle of a word. Not tried again with a real CV.

## Third round: the three things that were still wrong

Built and tried on a local database, not on the live one.

- **Marking of short answers.** The AI used one sentence for only one point. With new rules it finds 53 of 71 points on 48 made-up answers, and gives none wrongly. The old rules found 39 of 64 on most of the same answers. 32 of the 48 answers were used to tune the rules. On the 16 that were not, it finds only about 11 to 12 of 22. Five other ways were tried: a second look, piece by piece (two ways) and one check for each point gave 3 to 13 points wrongly, and letting the model think first took too long.
- **Scores from before and after this change are never compared.** The scoring version is now 3, so an older baseline is marked again before a re-test.
- **CV reading.** The CV is split at its headings first, and projects are no longer jobs. In the last run 7 of 10 made-up CVs were read, all correctly. The other 3 were refused because the model was busy, and each was right in an earlier run.
- **Quick check.** A lesson is done when its 2 or 3 questions are answered right, with as many tries as needed. The 24 starter lessons have 48 questions written by AI and not reviewed by a person. For other lessons the free AI writes them. In a try on 2 lessons, all 6 questions it kept were right, and a wrong one was thrown out.
- **Study time** is the time a lesson is open and in use, at most 3 times its planned minutes.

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
