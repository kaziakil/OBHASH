# Todo

Open tasks only. The link has the details. When a task is done, tick it in its main file and delete it here.

## Do next

1. Release `develop`
2. Try the newest fixes in Chrome, best before the release. [QA plan](qa-test-plan.md#built-on-25-dec-2026)
3. Decide about AI capacity
4. Try reminders on real devices
5. Do the [AI tasks at the bottom](#needs-real-ai-calls-do-last), then switch on result sharing

## Release

- [ ] Push `develop` and move it to `mahmudunnabikajal/obhash`, which the live site is built from. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Make a Neon backup, then run the commands after the release. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Read the rewritten Customer Support lessons, and repeat D1.9, X6.15 and the `/docs#team` photos live. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Switch on result sharing, once the AI's marks are compared with a person's. [Plan 7](static-features/07-public-result-page.md)
- [ ] Email alert for contact messages: built, and a test email arrived. Add the three settings on Vercel, release, then send a test report. [S4](../compliance/s4-security-page.md#good-to-know)

## Check by a person

- [ ] Read the 24 Junior Data Analyst lessons, their 48 quick-check questions and the list of allowed skills. [Plan 1](static-features/01-learning-path.md)
- [ ] Read the 47 new learning links, found by AI, and the terms of `opentextbc.ca`. [Plan 1](static-features/01-learning-path.md#links)
- [ ] Read the interview questions of 10 roles (2 done). [Plan 3](static-features/03-text-interview.md)
- [ ] Read the 16 rewritten Customer Support questions, above all 10 and 11. [Questions](../../data/questions/customer-support-specialist.json)
- [ ] Read a sample of the 765 questions with new answer options, and the doubtful ones. [Question writing](../content/question-writing.md#to-check-by-a-person)
- [ ] Health, safety, legal and electrical questions: ask someone who does the job. [Question writing](../content/question-writing.md)
- [ ] Role search: have a Bangla speaker review the test answers and local words. [Code](../../lib/roles/local-words.ts)
- [ ] Self-harm reply and word lists: ask someone with safeguarding experience. [Code](../../lib/ai/safety.ts)
- [ ] Check the benchmarks against their sources before the pitch. [Business model](../business/business-model.md)

## Test in the app

**Chrome**

- [ ] Built on 25 Dec 2026: the rows not marked "Passed". Most need a test, an interview, AI or a spare account. [QA plan](qa-test-plan.md#built-on-25-dec-2026)
- [ ] Fixes from the two code reviews: the rows not marked "Passed". Most need AI or a spare account. [QA plan](qa-test-plan.md#found-by-two-code-reviews-afterwards-and-fixed-in-code)
- [ ] The rest of Part X: a test and an interview offline, time running out. [QA plan](qa-test-plan.md#part-x-edge-cases-for-the-dynamic-features)
- [ ] Webcam check: built, but switched off. Try it in Chrome, approve the privacy text, then set `WEBCAM_CHECK_OPEN` to true. [QA plan](qa-test-plan.md#webcam-check-switched-off)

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

- [ ] New gaps after the re-test make AI write more lessons, which uses the free limit: OK? [Plan 1](static-features/01-learning-path.md)
- [ ] An answer is left out of the score after 7 failed AI tries: right number? [Code](../../lib/assessment/marking-rules.ts)
- [ ] A "Start again" button in the CV builder? [Plan 10](static-features/10-cv-builder.md)
- [ ] AI capacity: 5 requests a minute for the whole app is not enough for a class. A baseline for a new role also takes 6 to 8 minutes to write. [Code](../../lib/ai/rate-limit.ts)
- [ ] What the 294 roles without a learning path should offer. [Plan 1](static-features/01-learning-path.md)
- [ ] What to do when a crisis phrase is used to drop a hard question. [Code](../../lib/assessment/mark.ts)
- [ ] Keep pasted CV text after a refresh, before the learner agrees? [S2](../compliance/s2-gdpr.md)
- [ ] What happens to an old CV file when a new CV is read without the box ticked. [S2](../compliance/s2-gdpr.md)
- [ ] Role search by meaning: built, but switched off. Decide: it needs a paid model, and sends typed searches to an AI company. [QA plan](qa-test-plan.md#role-search-by-meaning-switched-off)

## Not now

- [Job matches](static-features/09-job-matches.md): needs written permission from the source first
- [Plans and checkout](static-features/12-plans-and-checkout.md), and [open price questions](../business/business-model.md)
- [Agent access](static-features/13-agent-access.md)
- [Hard delete and automatic deletion](../compliance/s2-gdpr.md#deleting-an-account)
- AI drafts of portfolio samples from finished lessons. [Plan 11](static-features/11-portfolio.md)
- [Partner pages and admin console](../product/requirements.md)
- Portfolio: remove `addedPortfolio`, not before spring 2027. It still moves old items from learners' browsers to their accounts. [Plan 11](static-features/11-portfolio.md)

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
