# Todo

Status: updated on 24 Dec 2026 after a full local test as a beginner. A tick means the code is there. It does not mean it is tested with real learners.

**Second release, 24 Dec 2026, 13:25 (Bangladesh time):** AI marking of written answers, AI checks of its own questions, the prepared question sets for 307 roles, a quick check at the end of each lesson, better CV reading, and about 25 fixes. The live code was compared with `develop` and matches. Nobody has taken a test on the live site since. What is left: [below](#release-the-tested-branch). Local results: [test-report-2026-12-24.md](test-report-2026-12-24.md).

**First release, 24 Dec 2026:** the static features (plans 1 to 11), spelling correction and local words in role search, study reminders, the hidden language options, the assistant guardrails and the third privacy round. They were tested locally, and only a few pages were checked on the live site. The VAPID keys that reminders need are on Vercel since the second release. No real reminder has been sent yet.

The third privacy round removes private details before AI gets a text, checks consent on the server, asks separately before keeping a CV file, and drops the webcam value. See [s2-gdpr.md](../compliance/s2-gdpr.md).

| Part | Status |
|---|---|
| 1. Dynamic target role | Live |
| 2. Questions for each role and skill | Live: 307 roles have a prepared baseline, AI writes the rest. A second AI pass checks the answers |
| 3. Dynamic test | Mostly live. AI marking of written answers is released but not tried on the live site. No webcam check |
| 4. Path, coach and interviews for every role | Live. AI writes lessons and interview questions for other roles, and no person has checked them. Some roles have no path on purpose |
| 5. Results employers can check | Live but switched off (`SHARING_OPEN` in `lib/uplift/shared.ts`). Can open once the AI's marks are compared with a person's |
| 6. Before real learners use it | Started. Reminders are released but not tested on real devices. No automatic tests yet |
| 7. Update and test the compliance and QA docs | Started. The docs now say what is live. The checks on the live site are not done |

## Do next

In this order:

1. **Fix the issues from [the full live test](qa-test-plan.md#full-live-test-in-chrome-24-dec-2026)**, L1 to L3 first. The list is in [section 7](#issues-from-the-full-live-test). Two baselines and a re-test were taken there, and all were marked within about 15 seconds.
2. **Decide about AI capacity.** The free model allows 5 requests a minute for the whole app. That is enough for a demo, not for a class. The second free model (Flint) is no longer used for anything a learner waits for: it gave no usable questions in 17 tries.
3. **Try it on real devices:** a voice and a video interview with a real microphone and camera, on a computer, an Android phone and an iPhone.
4. **Compare the AI's marks with a person's** on 30 test answers and 30 interview answers. On 48 made-up answers (`npm run check:marking`) the AI finds 53 of the 71 points a person would give and gives none wrongly. It still misses a second or third point in one short sentence. The marks for these samples were written by AI, so a person has to check them first.
5. **Check the prepared questions for guessing:** the right option is the shortest one in 45% of them (chance is 25%).
6. **Open the public result page** (step 5), after item 4.

## Release the tested branch

Done on 24 Dec 2026, except the last step:

- [x] Make a Neon backup branch
- [x] `npm run db:deploy`: 3 migrations that only add tables and columns (`20261224033944_mark_written_answers`, `20261224040243_question_checks`, `20261224070000_lesson_checks`)
- [x] Add `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `COACH_AI` and `ASSESSMENT_JOB_SECRET` to Vercel (production)
- [x] Deploy the code. The live site builds from `main` in `mahmudunnabikajal/obhash`, not from `kaziakil/OBHASH`, so new code has to reach that repository first
- [x] `npm run db:seed -- --confirm-production`: swaps 13 questions of the handwritten test and loads the 307 prepared sets. Used questions are taken out of use, never deleted
- [x] Open `/api/jobs/links` once with the cron secret, so that learning links show the same day
- [ ] Take one test on the live site and wait for its score

## Manual work: what AI does now, and what is left

| Work | Who does it now |
|---|---|
| Writing test questions | AI, or the prepared sets. Nobody adds a question by hand |
| Checking answer keys | A second AI pass without the key. Wrong, ambiguous or unsafe questions are taken out and written again |
| Reported questions | "Report this question" starts an AI check |
| Marking written answers | AI finds the points, code works out the score |
| Writing lessons and interview questions | AI |
| Reviewing AI lessons and reported lessons | **A person**, with `scripts/review-lessons.mjs`. An AI first pass, like the one for questions, is the next thing to build |
| Finding learning links for a skill | **A person.** Statistics and Critical thinking have none |
| Lessons for health, electrical and similar skills | **A person.** Held back on purpose |
| Local job words in role search | **A person**, in `lib/roles/local-words.ts`. AI could suggest them from failed searches |

## Static features

1 to 11 are live since 24 Dec 2026. Sharing a result (7) and job matches (9) are switched off. Each links to its plan. Build order and what to fix first: [static-features/init.md](static-features/init.md).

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
- [x] Release the better role search (spelling correction and local words): live on 24 Dec 2026. See [recall-plan.md](recall-plan.md)

**Done when:** a nurse can find and choose a nursing role on the live site, and sees the skills that role needs.

## 2. Questions that depend on role and skill

When a learner chooses a role, AI writes its questions in the background from the role's skills and O*NET tasks. They are saved and shared by everyone who chooses that role. Junior Data Analyst uses its handwritten test, now also in the database.

Code: `lib/assessment/generate.ts`. Original plan: [on-demand-questions-plan.md](on-demand-questions-plan.md).

### Written by the app

- [x] Add the question tables
- [x] Write 18 questions for the baseline (form A) and 18 for the re-test (form B)
- [x] Let the learner start after the first few questions, while the rest are written
- [x] Carry on if the page is closed, and try again after a failure
- [x] Limit requests to the free AI models
- [x] Reject broken questions: repeats, missing options, no scoring notes
- [x] Have a second AI pass answer each multiple-choice question without seeing the key, and rewrite any it disagrees with
- [x] Use the rules from `scripts/check-questions.mjs` that fit AI questions in the app too
- [x] Limit how many new roles one learner can start in a day: 3
- [x] Add a "Report this question" button
- [x] Take the workplace in a question from the role's own tasks. Random ones gave nurses questions about stitching
- [x] Keep 2 of the 5 AI requests a minute free for waiting learners while the re-test is written
- [ ] Try 20 roles, and write down the time, failures and wrong answers. So far: the first question after 5 to 9 seconds, a full baseline after 6 to 8 minutes, and 2 of 21 checked questions taken out
- [ ] Check that the safety rule works: it has not stopped a question in a real run yet

### Written ahead of time

308 of 922 roles have a file in `data/questions/`: 6,180 questions. All pass the checker. 307 are loaded with 18 questions each; Junior Data Analyst keeps its handwritten test. AI writes only their re-test.

- [x] Make the role list, the question checker and the prompt for each role
- [x] Vary the answer positions between roles
- [x] Write the 5 main roles, and 303 more
- [x] Load the sets into the database as form A (`npm run db:seed:questions`)
- [ ] Check all answer keys with AI: `npm run check:answer-keys`, about 1 to 3 hours. Done for 10 roles: 140 of 140 agree
- [ ] Rewrite questions that can be guessed from the length of the options, above all in 58 engineering and science roles
- [ ] Have someone who does the job check health, safety, legal and electrical questions
- [x] The other 614 roles are left to the app

**Done when:** Software Engineer and Data Scientist get different Python questions, and a second check agrees with every answer key.

## 3. Dynamic test

### Test

- [x] Give each role its own test
- [x] Cover the role's top 8 skills, including ones missing from the CV
- [x] Use different questions in the re-test, and open it only after the baseline. The handwritten re-test repeated 11 baseline questions until 24 Dec 2026
- [x] Mark answers on the server, and never send the correct answers to the browser
- [x] Keep the clock on the server, show one question at a time, and mix the order of questions and options
- [x] Save results to the learner's account
- [x] Have AI check written answers against the scoring notes (`lib/assessment/mark.ts`). Old baselines are marked again before the re-test
- [x] Make marking fairer for short answers that are partly right: released on 24 Dec 2026. It finds 53 of 71 points on made-up answers. Comparing it with a person's marks is item 4 of [Do next](#do-next)
- [ ] Decide what happens when someone writes a crisis phrase to drop a hard question from the score
- [x] Limit retakes on the server: one baseline and one re-test for each role
- [x] Ask for the baseline before the re-test on the server too
- [ ] Give each question a difficulty, so both tests are equally hard

### Webcam

- [ ] Count faces inside the browser with MediaPipe (free)
- [ ] Note "no face" or "more than one face", with the time
- [ ] Keep it optional, upload no video, and never fail anyone automatically
- [ ] Show the webcam option again only when this works. Since 23 Dec 2026 results no longer save a webcam value, so add it back then

**Done when:** a long wrong answer scores low, the re-test repeats no question, and covering the camera is noted in the result.

## 4. Path, coach and interviews for every role

Live since 24 Dec 2026. Junior Data Analyst has prepared lessons. For other roles AI writes them when a learner needs them. Full plan: [role-content-plan.md](../content/role-content-plan.md).

- [x] Build a learning path from the learner's biggest gaps, with free resources
- [x] Check that every link works before showing it (weekly job)
- [x] Make the coach reply to what the learner writes
- [x] Write interview questions for each role, by AI when a learner starts
- [x] Save path progress and portfolio to the account
- [ ] Save settings to the account. Most still stay in one browser
- [ ] Have AI check its own lessons, as it does for questions, and a person only the ones it doubts
- [x] Make "Mark done" mean something: a quick check with 2 or 3 questions ends each lesson, and study time is the time a lesson was really open. AI writes the questions for new lessons and has to answer them itself before they are used
- [ ] After the re-test, use its results for the path and the next step. Both still use the baseline
- [ ] Decide what learners without a path should do: 294 of 922 roles have none on purpose

**Done when:** a nurse can go from baseline to path to re-test without a "being prepared" page.

## 5. Results employers can check

Built, but switched off (`SHARING_OPEN`) until written answers are marked properly. The public page only shows an example.

- [x] Give each real result its own public link
- [x] Share only when the learner turns it on, and stop when they turn it off
- [x] Show the score change, the dates and the test conditions
- [x] Mark written answers on quality
- [ ] Switch sharing on

**Done when:** an employer can open a learner's link and see their real result.

## 6. Before real learners use it

- [ ] Add automatic tests for test sessions and sharing. Scoring, marking and question rules have them (`npm run check:scoring`, `check:question-rules`)
- [x] Release AI request logging: live since 23 Dec 2026
- [ ] Test erasing from the real BigQuery, and check that the daily job starts by itself. See [ai-logging-plan.md](../technical/ai-logging-plan.md)
- [x] Study reminders by browser notification: built on 23 Dec 2026
- [ ] Finish releasing reminders. The tables, the code and the VAPID keys are live. Send a test on a computer, an Android phone and an iPhone. Keep the keys: changing them stops reminders until each learner turns them on again
- [x] Assistant off on every page and device while a test is open, checked on the server
- [x] Fixed reply with a helpline directory for messages about self-harm or abuse, and a refusal for harmful requests (`npm run check:safety`)
- [ ] Have someone with safeguarding experience review the reply and the word lists, above all the Bangla ones
- [ ] Test the assistant with trick messages against the real AI: off topic, asking for its instructions, commands hidden in a CV
- [x] Take emails, phone and ID numbers, links, full names and labelled private lines out of chat messages and CV text before the AI gets them (`npm run check:private`). Best effort: private details without a label can stay in
- [x] Check consent on the server before reading or storing a CV, and ask separately before keeping the file
- [x] Release the third privacy round: live on 24 Dec 2026
- [x] Read a CV without line breaks correctly: one job became three (`npm run check:cv-reading`)
- [ ] The CV model refuses after a few requests a minute, then the free one takes over. Try it with several learners at once
- [ ] Decide: a refresh loses pasted CV text that was not read yet. Keeping it means storing it before the learner agrees
- [ ] Record the choice to keep a CV file with a date. Decide what happens to an old file when a new CV is read without the box
- [ ] Automatic deletion of old data: not now (decided on 23 Dec 2026)
- [x] Local language: not planned (decided on 23 Dec 2026). The choices are hidden and the app is in English
- [x] Payments: decided on 23 Dec 2026 not to take real payments for now. Checkout stays a labelled demo

## 7. Update and test the compliance and QA docs

The docs were brought up to date after the second release of 24 Dec 2026. The live checks below are still to do.

### Compliance docs

- [x] Change "not live" to live in [compliance/init.md](../compliance/init.md), [s3-responsible-ai.md](../compliance/s3-responsible-ai.md), [s4-security-page.md](../compliance/s4-security-page.md), [s7-accessibility-report.md](../compliance/s7-accessibility-report.md) and the docs index, [init.md](../init.md). `/responsible-ai`, `/security`, `/accessibility` and `security.txt` all open on the live site
- [x] Update [s2-gdpr.md](../compliance/s2-gdpr.md): the third privacy round and reminders are live, and the new learner data is in the records
- [x] Test the coach lock during a real test on the live site (S3): coach, assistant and CV rewrite were locked on 24 Dec 2026
- [ ] Send a test security report through the live site, and name a backup person (S4)
- [ ] Scan the live site for accessibility problems, including the new pages, and test them with a screen reader (S1, S7)
- [ ] On the live site with a spare account, check that the data download includes the new data and that "Delete my CV and data" removes it (S2)
- [x] Run `npm run evidence:soc2` again: [all required checks passed](../compliance/evidence/2026-12-24-0946.md) on 24 Dec 2026

### QA plan

- [x] Update [qa-test-plan.md](qa-test-plan.md): the third privacy round is live, and the old results for the path, coach, interviews, portfolio and CV builder are marked as out of date
- [x] Add steps for the new behaviour: one re-test for each role, 2 interviews in 24 hours, reporting a lesson, and a role whose lessons AI still has to write
- [x] Run D1 to E4 again on the live site: done on 24 Dec 2026, see [the full live test](qa-test-plan.md#full-live-test-in-chrome-24-dec-2026). Steps that need a spare account, a device or printing are still open
- [ ] Run C1.4 to C1.7 and F2.23 to F2.28 (privacy) and F3.4 to F3.9 (reminders)
- [ ] Run the whole plan once on the live site, also on a phone. Pages were opened and read on 24 Dec 2026, see [the live check](qa-test-plan.md#live-check-after-the-second-release-24-dec-2026)
- [x] Fix three small bugs from that check: `/jobs` answered 200 instead of 404, `/pivots` showed "Nothing missing" while skills load, and pages were slow because the server ran in Washington, far from the database in Singapore
- [x] After the next release, check those three on the live site: all three work since the release of 24 Dec 2026, 15:07
- [ ] Run the rest of [Part X](qa-test-plan.md#part-x-edge-cases-for-the-dynamic-features). About half was tried on 24 Dec 2026. Sign-out, a second account, offline and time running out are open
- [x] Give the helpline text also when an interview answer mentions self-harm during an open test or after too many tries (`app/api/interview/[id]/answer/route.ts`). Not released yet

### Issues from the full live test

Details and causes are in [the QA plan](qa-test-plan.md#full-live-test-in-chrome-24-dec-2026). L1 is the only blocker.

Next session, first:

- [ ] Finish the two Chrome tests that were stopped on 24 Dec 2026: role change with a new baseline and lessons, and assistant and coach
- [ ] Try the fixes from the two code reviews in Chrome (table in the QA plan)
- [ ] Find out why a short, sensible answer to practical task Q18 (Customer Support Specialist) seems to get 0 of 4
- [ ] Customer Support Specialist test: replace the plainly silly wrong options (about 7 of 14 choice questions)
- [ ] Quick checks: no "Lesson 1" or "Lesson 3" in the text, and the right answer must match the question
- [ ] Assistant: name the top gaps in the order of `/readiness`, say re-assessment and not baseline, keep to 80 words, and answer the newest question after a failed one
- [ ] Push `develop`, move it to the live repo, then run the commands under "After the release" in the QA plan
- [ ] Stop endless marking tries when the AI provider always fails on one answer
- [ ] Keep two devices from overwriting each other's profile

Fixed in code on `develop`, not released:

- [x] **L1:** open the running test after a reload, also when an old baseline is saved
- [x] **L2:** the coach's "Explain it" uses the example of the lesson, never the solution
- [x] **L3, L4:** the assistant gets the re-test results and the real lesson rule
- [x] **L5:** say that the baseline is too old before offering the re-test
- [x] **L6:** decided: while the AI is busy the coach shows a hint, not the checklist
- [x] **L8, L9, L10:** work samples: warn about a newer version, keep a skill that is not in the list, ask before closing with typed text
- [x] **L11, L12:** say that results stay saved when changing the role, and keep the old role on `/pivots`
- [x] **L13:** write quick checks sooner for new lessons
- [x] **L15, L16, L17:** assistant: confirm "New chat", answer in English only and say so, keep "Try again" when there is no answer
- [x] **L19, L20:** CV builder: learners can correct a job text, and the summary uses only ticked items
- [x] **L21, L22:** payment texts match what is switched on, and a note under the film says what is not open yet
- [x] **L23, L24:** team photos come through our own site, and the privacy page says that a name of one word can stay
- [x] **L26, L27:** "Settings" link in the line about saved chats, and focus back after Escape in the phone menu
- [x] The small ones under "Polish" in the QA plan, without the prepared test questions

Still open:

- [ ] Release `develop`, then run [the commands after the release](qa-test-plan.md#after-the-release)
- [ ] **L7:** the coach still gives points away in words after a wrong answer. The free model does not follow the rule. Try a better model, or let our code write this reply
- [ ] **L18:** try the marking of Bangla answers with more samples: `npm run check:interview -- --ai`
- [ ] **L14:** write the weak Customer Support Specialist lessons again (a command after the release) and read them. A quick check that does not match can still get through
- [ ] **L25:** the two questions are changed in the file. The command after the release puts them live
- [ ] Prepared test questions: 765 of 4,944 have answers of very uneven length, so they are easier to guess
- [ ] Four more questions of the Junior Data Analyst test (`a15`, `b15`, `a16`, `b16`) ask for less than their scoring notes want
- [ ] `/pricing`: find the cause of the hydration warning in the console
- [ ] Portfolio: warn before removing a sample that was just changed in another tab
- [ ] CV builder: let learners leave out the education level when the CV has no degree
- [ ] The assistant often writes more than 80 words
- [ ] Test on a phone, signed in: Chrome did not go to phone width for these pages

**Done when:** no doc says "not live" about something that is live, and every step in the QA plan has a result from the live site.
