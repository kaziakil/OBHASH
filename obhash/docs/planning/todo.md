# Todo

Open tasks only. The link has the details. When a task is done, tick it in its main file and delete it here.

## Do next

1. Release `develop`
2. Try the newest fixes in Chrome
3. Decide about AI capacity
4. Try reminders on real devices
5. Fix the prepared questions that are easy to guess
6. Do the [AI tasks at the bottom](#needs-real-ai-calls-do-last), then switch on result sharing

## Release

- [ ] Push `develop` and move it to `mahmudunnabikajal/obhash`, which the live site is built from. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Make a Neon backup, then run the commands after the release. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Read the rewritten Customer Support lessons, and repeat D1.9, X6.15 and the `/docs#team` photos live. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Switch on result sharing, once the AI's marks are compared with a person's. [Plan 7](static-features/07-public-result-page.md)

## Fix and build

- [ ] Stop endless marking tries when the AI always fails on one answer. [QA plan](qa-test-plan.md#found-by-two-code-reviews-afterwards-and-fixed-in-code)
- [ ] Keep two devices from overwriting each other's profile. [QA plan](qa-test-plan.md#found-by-two-code-reviews-afterwards-and-fixed-in-code)
- [ ] Assistant: one message over 2,000 characters also blocks the next ones, and a very long chat stops working. [Code](../../app/api/assistant/route.ts)
- [ ] Test: a clash while saving an answer ("Try again") hands in the whole test early. [Code](../../store/queries/test-session.ts)
- [ ] Test: earlier answers can still be changed while the clock is paused for a new question. [Code](../../lib/assessment/session.ts)
- [ ] CV reading and upload limits count per network, so a class on one Wi-Fi blocks each other. [Code](../../app/api/cv/route.ts)
- [ ] CV builder: edits are lost after a refresh or leaving the page. [Code](../../app/%28learner%29/cv-builder/view.tsx)
- [ ] Interview: feedback that waits for the AI should try again by itself. [Plan 3](static-features/03-text-interview.md)
- [ ] Clear the assistant chat and onboarding draft when a session ends without the Sign out button. [Code](../../components/auth/session-sync.tsx)
- [ ] Onboarding: "Try another CV" can leave the first CV file in storage. [Code](../../components/app/cv-reader.tsx)
- [ ] Add an error page, so a crash does not show the plain default one. [Code](../../app/not-found.tsx)
- [ ] `/pricing`: find the cause of the hydration warning in the console. The page works. [QA plan](qa-test-plan.md#known-limits)
- [ ] Replace the silly wrong options in the Customer Support test. [QA plan](qa-test-plan.md#test-of-the-fixes-in-chrome-24-dec-2026-local-site)
- [ ] Rewrite the 765 prepared questions that can be guessed from option length. [QA plan](qa-test-plan.md#known-limits)
- [ ] Give each question a difficulty, so both tests are equally hard. [Code](../../lib/assessment/generate.ts)
- [ ] Build the optional webcam check: count faces in the browser, upload nothing. [Requirements, FR-22](../product/requirements.md)
- [ ] Use the re-test results for the path and the next step. [Plan 1](static-features/01-learning-path.md)
- [ ] Add learning links for more skills (only 10 links now). [Plan 1](static-features/01-learning-path.md)
- [ ] Save settings to the account, not only in the browser. [Database schema](../technical/database-schema.md)
- [ ] Record the choice to keep a CV file, with a date. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] Role search: better order for "driver" and "engineer". [Code](../../lib/roles/search.ts)
- [ ] Role search by meaning, with `pgvector`. Check cost and privacy first. [Code](../../lib/roles/search.ts)
- [ ] Portfolio: remove `addedPortfolio` in a later release. [Plan 11](static-features/11-portfolio.md)
- [ ] Add automatic tests for test sessions and sharing. [Code](../../lib/assessment/session.ts)
- [ ] Email alert for contact messages and security reports. [S4](../compliance/s4-security-page.md#good-to-know)

## Check by a person

- [ ] Read the 24 Junior Data Analyst lessons, their 48 quick-check questions and the list of allowed skills. [Plan 1](static-features/01-learning-path.md)
- [ ] Read the interview questions of 10 roles (2 done). [Plan 3](static-features/03-text-interview.md)
- [ ] Health, safety, legal and electrical questions: ask someone who does the job. [Question writing](../content/question-writing.md)
- [ ] Role search: have a Bangla speaker review the test answers and local words. [Code](../../lib/roles/local-words.ts)
- [ ] Self-harm reply and word lists: ask someone with safeguarding experience. [Code](../../lib/ai/safety.ts)
- [ ] Check the benchmarks against their sources before the pitch. [Business model](../business/business-model.md)

## Test in the app

**Chrome**

- [ ] Fixes from the two code reviews. [QA plan](qa-test-plan.md#found-by-two-code-reviews-afterwards-and-fixed-in-code)
- [ ] The rest of Part X: offline, time running out. [QA plan](qa-test-plan.md#part-x-edge-cases-for-the-dynamic-features)

**Spare or second account**

- [ ] Export, delete, close account, sign out, save a CV. [QA plan](qa-test-plan.md#not-tested)
- [ ] Privacy steps C1.4 to C1.7 and F2.23 to F2.28. [QA plan](qa-test-plan.md#f2-settings-settings)

**Real devices and other browsers**

- [ ] Reminders on a computer, Android and iPhone (F3.4 to F3.9). Don't change the VAPID keys. [QA plan](qa-test-plan.md#f3-plans-plans-reminders-reminders-agent-access-agent-access)
- [ ] Signed-in pages on a phone. [QA plan](qa-test-plan.md#not-tested)
- [ ] Lessons, coach level and portfolio on a second device. [Plan 1](static-features/01-learning-path.md), [2](static-features/02-coach.md), [11](static-features/11-portfolio.md)
- [ ] CV as PDF and print in Chrome, Firefox and Safari. [Plan 10](static-features/10-cv-builder.md)

## Compliance and security

- [ ] **Biggest risk:** choose AI providers that don't train on our data. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] Data agreements and security reports from suppliers. [S2](../compliance/s2-gdpr.md#still-to-do), [S9](../compliance/s9-soc-2.md)
- [ ] Erasing from the real BigQuery, and the daily job's own start. [AI logging](../technical/ai-logging-plan.md)
- [ ] Legal review of privacy, consent and ages 16 and 17. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] Finish the review of collected fields, the export and the cookie list. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] Delete old test sessions and webcam values. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] Add the registered name and address. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] Name backups, a score reviewer and the breach roles. [S2](../compliance/s2-gdpr.md#still-to-do), [S4](../compliance/s4-security-page.md), [S9](../compliance/s9-soc-2.md)
- [ ] Two-step sign-in and access lists for all accounts. [S9](../compliance/s9-soc-2.md)
- [ ] Rename `_.github` back to `.github`, or say why the automatic checks are off. [S9](../compliance/s9-soc-2.md)
- [ ] GitHub: protect `main` and `develop`, turn on secret scanning and Dependabot. [S9](../compliance/s9-soc-2.md)
- [ ] Neon: only Google sign-in, our own Google client, trusted domains. [Google sign-in](../technical/database-schema.md#google-sign-in)
- [ ] AI spending limit, and alerts for failed jobs. [S9](../compliance/s9-soc-2.md)
- [ ] Send a test security report. [S4](../compliance/s4-security-page.md)
- [ ] Calendar: renew `security.txt` by 31 Oct 2027, plus the monthly and 3-month checks. [S4](../compliance/s4-security-page.md), [S9](../compliance/s9-soc-2.md)
- [ ] Security check against OWASP ASVS level 1. [S5](../compliance/s5-owasp-asvs.md)
- [ ] Restore test and breach practice. [S9](../compliance/s9-soc-2.md)
- [ ] Finish the SOC 2 period on 22 Jun 2027 and write the result. [S9](../compliance/s9-soc-2.md)
- [ ] Accessibility: scan the live site, test with a screen reader, write down the proof. [S1](../compliance/s1-wcag-2.1.md), [S7](../compliance/s7-accessibility-report.md)
- [ ] EU AI Act: finish our own checks, then ask a lawyer what applies. [S8](../compliance/s8-eu-ai-act.md)
- [ ] Ongoing: update `/responsible-ai` when a model or the scoring changes. [S3](../compliance/s3-responsible-ai.md)

## Decide

- [ ] AI capacity: 5 requests a minute for the whole app is not enough for a class. A baseline for a new role also takes 6 to 8 minutes to write. [Code](../../lib/ai/rate-limit.ts)
- [ ] What the 294 roles without a learning path should offer. [Plan 1](static-features/01-learning-path.md)
- [ ] What to do when a crisis phrase is used to drop a hard question. [Code](../../lib/assessment/mark.ts)
- [ ] Keep pasted CV text after a refresh, before the learner agrees? [S2](../compliance/s2-gdpr.md)
- [ ] What happens to an old CV file when a new CV is read without the box ticked. [S2](../compliance/s2-gdpr.md)

## Not now

- [Job matches](static-features/09-job-matches.md): needs written permission from the source first
- [Plans and checkout](static-features/12-plans-and-checkout.md), and [open price questions](../business/business-model.md)
- [Agent access](static-features/13-agent-access.md)
- [Hard delete and automatic deletion](../compliance/s2-gdpr.md#deleting-an-account)
- AI drafts of portfolio samples from finished lessons. [Plan 11](static-features/11-portfolio.md)
- [Partner pages and admin console](../product/requirements.md)

## Needs real AI calls (do last)

Important, but the free AI allows only 5 requests a minute for the whole app. Do these in small groups, after the rest.

**Fix with AI calls**

- [ ] Find out why a sensible answer to task Q18 (Customer Support) gets 0 of 4. [QA plan](qa-test-plan.md#test-of-the-fixes-in-chrome-24-dec-2026-local-site)
- [ ] Marking: short answers miss points, about 11 of 22 found on new answers. [QA plan](qa-test-plan.md#known-limits)
- [ ] Coach: stop giving points away after a wrong answer (L7). [QA plan](qa-test-plan.md#issues)
- [ ] Assistant: right order of gaps, right test name, at most 80 words, answer the newest question. [QA plan](qa-test-plan.md#test-of-the-fixes-in-chrome-24-dec-2026-local-site)
- [ ] Quick checks: no lesson numbers, and the answer must match the question. [QA plan](qa-test-plan.md#test-of-the-fixes-in-chrome-24-dec-2026-local-site)
- [ ] Check all prepared answer keys with AI (10 roles done). [Question writing](../content/question-writing.md)
- [ ] Try AI-written questions for 20 roles, and check that the safety rule works. [Code](../../lib/assessment/generate.ts)
- [ ] Have AI check its own lessons. [Plan 1](static-features/01-learning-path.md)

**Test with AI calls**

- [ ] The two stopped tests: role change with lessons, and assistant and coach. [QA plan](qa-test-plan.md#test-of-the-fixes-in-chrome-24-dec-2026-local-site)
- [ ] Learning path: the open checks. [Plan 1](static-features/01-learning-path.md)
- [ ] Text interview: the open checks, also during an open test. [Plan 3](static-features/03-text-interview.md)
- [ ] Trick messages to the assistant, also hidden in a CV. [Code](../../app/api/assistant/route.ts)
- [ ] CV reading with real CVs: jobs, education and quotes are right, also when written on one line. [Code](../../app/api/cv/route.ts)
- [ ] CV summary on 20 made-up profiles. [Plan 10](static-features/10-cv-builder.md)
- [ ] PDF and .docx upload, stored CV files, and several learners reading CVs at once. [QA plan](qa-test-plan.md#not-tested)
- [ ] Two learners: different paths, and shared lessons for the same new skill. [Plan 1](static-features/01-learning-path.md)
- [ ] Voice interview with a real microphone. [Plan 4](static-features/04-voice-interview.md)
- [ ] Video interview with a real camera. [Plan 5](static-features/05-video-interview.md)
- [ ] The whole QA plan once on the live site. [QA plan](qa-test-plan.md)

**Run the AI, then a person checks**

- [ ] Compare the AI's marks on 30 test answers. [Plan 7](static-features/07-public-result-page.md)
- [ ] Compare the AI's marks on 30 interview answers. [Plan 3](static-features/03-text-interview.md)
- [ ] Check the marking of Bangla interview answers (L18). [QA plan](qa-test-plan.md#known-limits)
- [ ] Check the coach's replies to 30 answers. [Plan 2](static-features/02-coach.md)
