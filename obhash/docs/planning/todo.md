# Todo

Status: checked against the code and the live site on 23 Dec 2026. A tick means the code is there. It does not mean it is tested with real learners.

**On `develop`, not live yet:** spelling correction and local words in role search, study reminders, the hidden language options, and the assistant guardrails.

**Built and tested locally, not live yet:** the third privacy round. It removes private details before AI gets a text, checks consent on the server, asks separately before keeping a CV file, and drops the webcam value. See [s2-gdpr.md](../compliance/s2-gdpr.md).

| Part | Status |
|---|---|
| 1. Dynamic target role | Live |
| 2. Questions for each role and skill | Built: AI writes them when a learner chooses a role. Answers are not double-checked yet |
| 3. Dynamic test | Mostly built. Written answers are still scored by length. No webcam check |
| 4. Path, coach and interviews for every role | Built, not live. AI writes lessons and interview questions for other roles, and no person has checked them. Some roles have no path on purpose |
| 5. Results employers can check | Built, switched off until written answers are marked properly (`SHARING_OPEN` in `lib/uplift/shared.ts`) |
| 6. Before real learners use it | Started. Reminders are built but not live. No automatic tests yet |

## Do next

In this order:

1. **Score written answers properly** (step 3). A long wrong answer still gets full marks, which makes every score less reliable.
2. **Check the AI's answer keys** (step 2). A wrong key marks a right answer as wrong.
3. **Load the 308 finished question sets** (step 2). They are written and pass the checker, but the app does not use them.
4. **Release the static features** (steps 4 and 5). Order: `npm run db:deploy`, then `npm run db:seed`, then the code, then `scripts/backfill-uplift.mjs`.
5. **Review the AI lessons** (step 4). The trial SQL and Power BI lessons from the free model had wrong facts.
6. **Open the public result page** (step 5), after item 1.

## Static features

1 to 11 are built on `feat/static-features` and tested locally, not live. Each links to its plan. Build order and what to fix first: [static-features/init.md](static-features/init.md).

| # | Static feature |
|---|---|
| 1 | [Learning path](static-features/01-learning-path.md) |
| 2 | [Coach](static-features/02-coach.md) |
| 3 | [Text mock interview](static-features/03-text-interview.md) |
| 4 | [Voice mock interview](static-features/04-voice-interview.md) |
| 5 | [Video mock interview](static-features/05-video-interview.md) |
| 6 | [Junior Data Analyst test questions](static-features/06-junior-data-analyst-test.md) |
| 7 | [Public result page](static-features/07-public-result-page.md) |
| 8 | [Sample uplift report](static-features/08-uplift-report.md) |
| 9 | [Job matches](static-features/09-job-matches.md) |
| 10 | [CV builder](static-features/10-cv-builder.md) |
| 11 | [Portfolio sample items](static-features/11-portfolio.md) |
| 12 | [Plans, checkout and purchase history](static-features/12-plans-and-checkout.md) (ignore) |
| 13 | [Agent access](static-features/13-agent-access.md) (ignore) |

## 1. Dynamic target role

Full plan: [dynamic-target-role-plan.md](dynamic-target-role-plan.md).

- [x] Load the 922 roles from `data/onet-roles.json` into the database, with their skills and daily tasks
- [x] Make `/roles` a searchable dropdown, the same as skills, and search by job title too
- [x] Use the same roles in onboarding, the role page, profile, pivots, readiness and the assistant
- [x] Let learners change the order of a role's skills, without changing their score
- [x] Remove the made-up job-post figures
- [x] Add an "Other" role for people whose job is not listed
- [x] Hide the webcam option (see step 3)
- [x] Release: live on 23 Dec 2026. The live search finds nursing roles
- [ ] Release the better role search (spelling correction and local words). See [recall-plan.md](recall-plan.md)

**Done when:** a nurse can find and choose a nursing role on the live site, and sees the skills that role needs.

## 2. Questions that depend on role and skill

When a learner chooses a role, AI writes its questions in the background from the role's skills and O*NET tasks. They are saved and shared by everyone who chooses that role. Junior Data Analyst still uses its handwritten test.

Code: `lib/assessment/generate.ts`. Original plan: [on-demand-questions-plan.md](on-demand-questions-plan.md).

### Written by the app

- [x] Add the question tables
- [x] Write 18 questions for the baseline (form A) and 18 for the re-test (form B)
- [x] Let the learner start after the first few questions, while the rest are written
- [x] Carry on if the page is closed, and try again after a failure
- [x] Limit requests to the free AI models
- [x] Reject broken questions: repeats, missing options, no scoring notes
- [ ] Have a second AI answer each multiple-choice question without seeing the key, and rewrite any it disagrees with
- [ ] Use the full rules from `scripts/check-questions.mjs` in the app too
- [ ] Limit how many new roles one learner can start in a day
- [ ] Add a "Report this question" button
- [ ] Try 20 roles, and write down the time, failures and wrong answers

### Written ahead of time

308 of 922 roles have a file in `data/questions/`: 6,180 questions. All pass the checker. None is marked as reviewed.

- [x] Make the role list, the question checker and the prompt for each role
- [x] Vary the answer positions between roles
- [x] Write the 5 main roles, and 303 more
- [ ] Load the 308 sets into the database as form A. They have 20 questions or more and the app expects 18, so settle the size first
- [ ] Have someone who does the job check health, safety, legal and electrical questions
- [ ] Decide: write the other 614 roles ahead of time, or leave them to the app

**Done when:** Software Engineer and Data Scientist get different Python questions, and a second check agrees with every answer key.

## 3. Dynamic test

### Test

- [x] Give each role its own test
- [x] Cover the role's top 8 skills, including ones missing from the CV
- [x] Use different questions in the re-test, and open it only after the baseline
- [x] Mark answers on the server, and never send the correct answers to the browser
- [x] Keep the clock on the server, show one question at a time, and mix the order of questions and options
- [x] Save results to the learner's account
- [ ] Have AI check written answers against the scoring notes. Today `openScore` in `lib/scoring.ts` only counts words
- [ ] Limit retakes on the server. Today the re-test can be taken again with the same questions, and the new score replaces the old one. The baseline is blocked only by the page
- [ ] Ask for the baseline before the Junior Data Analyst re-test on the server too. Today only the page checks
- [ ] Give each question a difficulty, so both tests are equally hard

### Webcam

- [ ] Count faces inside the browser with MediaPipe (free)
- [ ] Note "no face" or "more than one face", with the time
- [ ] Keep it optional, upload no video, and never fail anyone automatically
- [ ] Show the webcam option again only when this works. Since 23 Dec 2026 results no longer save a webcam value, so add it back then

**Done when:** a long wrong answer scores low, the re-test repeats no question, and covering the camera is noted in the result.

## 4. Path, coach and interviews for every role

Only Junior Data Analyst has these, from fixed files in `store/data/`. Other roles see a "being prepared" message. Full plan: [role-content-plan.md](../content/role-content-plan.md).

- [ ] Build a learning path from the learner's biggest gaps, with free resources
- [ ] Check that every link works before showing it
- [ ] Make the coach reply to what the learner writes. Today it follows a script
- [ ] Write interview questions for each role
- [ ] Save path progress, portfolio and settings to the account. Today they stay in one browser

**Done when:** a nurse can go from baseline to path to re-test without a "being prepared" page.

## 5. Results employers can check

The public page only shows the sample learner, Nadia R.

- [ ] Give each real result its own public link
- [ ] Share only when the learner turns it on, and stop when they turn it off
- [ ] Show the score change, the dates and the test conditions

**Done when:** an employer can open a learner's link and see their real result.

## 6. Before real learners use it

- [ ] Add automatic tests for scoring, test sessions and sharing. The project has none
- [ ] Run [qa-test-plan.md](qa-test-plan.md) on the live site
- [x] Release AI request logging: live since 23 Dec 2026
- [ ] Test erasing from the real BigQuery, and check that the daily job starts by itself. See [ai-logging-plan.md](../technical/ai-logging-plan.md)
- [x] Study reminders by browser notification: built on 23 Dec 2026
- [ ] Release reminders: add `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY` on Vercel, run `npm run db:deploy`, deploy, then send a test on a computer, an Android phone and an iPhone
- [x] Assistant off on every page and device while a test is open, checked on the server
- [x] Fixed reply with a helpline directory for messages about self-harm or abuse, and a refusal for harmful requests (`npm run check:safety`)
- [ ] Have someone with safeguarding experience review the reply and the word lists, above all the Bangla ones
- [ ] Test the assistant with trick messages against the real AI: off topic, asking for its instructions, commands hidden in a CV
- [x] Take emails, phone and ID numbers, links, full names and labelled private lines out of chat messages and CV text before the AI gets them (`npm run check:private`). Best effort: private details without a label can stay in
- [x] Check consent on the server before reading or storing a CV, and ask separately before keeping the file
- [ ] Release the third privacy round, then run C1.4 to C1.7 and F2.23 to F2.28 in the QA plan
- [ ] Record the choice to keep a CV file with a date. Decide what happens to an old file when a new CV is read without the box
- [ ] Automatic deletion of old data: not now (decided on 23 Dec 2026)
- [x] Local language: not planned (decided on 23 Dec 2026). The choices are hidden and the app is in English
- [x] Payments: decided on 23 Dec 2026 not to take real payments for now. Checkout stays a labelled demo
