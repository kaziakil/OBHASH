# Todo

Open tasks only. The link has the details. When a task is done, tick it in its main file and delete it here.

## Do next

1. Let Claude read the [last 19 lessons](#first-read-by-claude)
2. Try the newest fixes in Chrome, best before the release. [QA plan](qa-test-plan.md#built-on-25-dec-2026)
3. Release `develop`
4. Decide about AI capacity
5. Try reminders on real devices
6. Do the [AI tasks at the bottom](#needs-real-ai-calls-do-last), then switch on result sharing

## Release

- [ ] Push `develop` and move it to `mahmudunnabikajal/obhash`, which the live site is built from. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Agent access (MCP): run its migration before the new code, also while it is switched off. Then test the real sign-in on a Neon test branch. [Plan 13](static-features/13-agent-access.md#release-order)
- [ ] Make a Neon backup and run the `email_log` migration **before** the new code goes live. Run the other commands after it. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Read the rewritten Customer Support lessons, and repeat D1.9, X6.15 and the `/docs#team` photos live. [QA plan](qa-test-plan.md#after-the-release)
- [ ] Switch on result sharing, once the AI's marks are compared with a person's. [Plan 7](static-features/07-public-result-page.md)
- [ ] Email alert for contact messages: built, and a test email arrived. Add the three settings on Vercel, release, then send a test report. [S4](../compliance/s4-security-page.md#good-to-know)

## First read by Claude

Mostly done on 25 Dec 2026: the self-harm text, 5 risky roles and Customer Support. [Results](ai-content-check.md)

- [ ] Read the other 19 of the 24 Junior Data Analyst lessons (about 20,000 tokens). [Lessons](../../data/lessons/junior-data-analyst.json)

## Check by a person

No paid AI needed: people do this. Start after Claude's first read, and look first at what it flagged.

**Before the release**

- [ ] Self-harm reply and word lists: ask someone with safeguarding experience, and a Bangla speaker for the patterns added on 25 Dec 2026. [Code](../../lib/ai/safety.ts)
- [ ] Health, safety, legal and electrical questions: ask someone who does the job. Start with nurse question `onet-29-1141-00-15` and the 12 doubtful questions. Claude read 5 roles and found no unsafe answer. [Question writing](../content/question-writing.md#to-check-by-a-person)
- [ ] Junior Data Analyst: read 5 of the 24 lessons with their quick checks, and the list of allowed skills. Read the rest only if you find mistakes. [Plan 1](static-features/01-learning-path.md)
- [ ] Customer Support: read questions 10 and 11. Claude read all 20 and found no mistake. [Questions](../../data/questions/customer-support-specialist.json)

**Later, a little at a time**

- [ ] Open the 47 new learning links, found by AI, and read the terms of `opentextbc.ca`. [Plan 1](static-features/01-learning-path.md#links)
- [ ] Read the interview questions of the 8 roles left (2 of 10 done). [Plan 3](static-features/03-text-interview.md)
- [ ] Read 20 of the 765 questions with new answer options. Read more only if you find mistakes. [Question writing](../content/question-writing.md#to-check-by-a-person)
- [ ] Role search: have a Bangla speaker review the test answers and local words. [Code](../../lib/roles/local-words.ts)
- [ ] Check the benchmarks against their sources, before the pitch. [Business model](../business/business-model.md)

## Test in the app

**Chrome**

- [ ] Built on 25 Dec 2026: the rows not marked "Passed". Most need a test, an interview, AI or a spare account. [QA plan](qa-test-plan.md#built-on-25-dec-2026)
- [ ] Fixes from the two code reviews: the rows not marked "Passed". Most need AI or a spare account. [QA plan](qa-test-plan.md#found-by-two-code-reviews-afterwards-and-fixed-in-code)
- [ ] The rest of Part X: a test and an interview offline, time running out. [QA plan](qa-test-plan.md#part-x-edge-cases-for-the-dynamic-features)
- [ ] Webcam check: switched on in the code on 26 Dec 2026. Try it in a full test in Chrome before deploying. [QA plan](qa-test-plan.md#webcam-check)

**Spare or second account**

- [ ] Export, delete, close account, sign out, save a CV. [QA plan](qa-test-plan.md#not-tested)
- [ ] Privacy steps C1.4 to C1.7 and F2.23 to F2.28. [QA plan](qa-test-plan.md#f2-settings-settings)

**Real devices and other browsers**

- [ ] Reminders on a computer, Android and iPhone (F3.4 to F3.9). Don't change the VAPID keys. [QA plan](qa-test-plan.md#f3-plans-plans-reminders-reminders-agent-access-agent-access)
- [ ] Signed-in pages on a phone. [QA plan](qa-test-plan.md#not-tested)
- [ ] Lessons, coach level and portfolio on a second device. [Plan 1](static-features/01-learning-path.md), [2](static-features/02-coach.md), [11](static-features/11-portfolio.md)
- [ ] CV as PDF and print in Chrome, Firefox and Safari. [Plan 10](static-features/10-cv-builder.md)

## Compliance and security

The build work was finished on 25 Dec 2026, but nothing is released. What is left needs the owner, a lawyer, a tester or a date. [Owner steps](../compliance/owner-steps.md) says where to click and how long it takes.

**Owner, in the account settings**

- [ ] **2 minutes, today:** in Vercel, Team Settings > Data Preferences, turn off sharing data for AI training
- [ ] Two-step sign-in and access lists for all accounts. [S9](../compliance/s9-soc-2.md)
- [ ] Neon: only Google sign-in, our own Google client, trusted domains. This also settles the 8 supplier rows of the security check. [S5](../compliance/s5-owasp-asvs.md#result-for-each-requirement-25-dec-2026)
- [ ] GitHub: protect `main` and `develop`, turn on secret scanning and Dependabot alerts
- [ ] AI spending limit, and the three email settings on Vercel. They switch on the alerts for contact messages, failed jobs and rising errors
- [ ] Import [reminders.ics](../compliance/reminders.ics) into a calendar: monthly checks, 23 Mar, 22 Jun and `security.txt`

**Owner, decisions and contracts**

- [ ] **Biggest risk:** choose AI providers that don't train on our data. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] Data agreements and security reports from suppliers. [S2](../compliance/s2-gdpr.md#still-to-do), [S9](../compliance/s9-soc-2.md)
- [ ] Registered name and address. Backup people, a score reviewer and the breach roles. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] What "Delete my CV and data" should also remove on the server: the sign-in account and contact messages stay today. [S2](../compliance/s2-gdpr.md)
- [ ] Sign-out (V7.4.1): accept that a copied cookie works for 1 more minute (it was 5), or ask Neon on every call. [S5](../compliance/s5-owasp-asvs.md)
- [ ] Delete old test sessions and webcam values from the live database. [S2](../compliance/s2-gdpr.md#still-to-do)

**Lawyer**

- [ ] Privacy, consent, and ages 16 and 17. [S2](../compliance/s2-gdpr.md#still-to-do)
- [ ] What the EU AI Act asks of us. Our own checks are done. [S8](../compliance/s8-eu-ai-act.md)

**Test by a person**

- [ ] Before the release: Google sign-in, sign-out and one full test. `proxy.ts` is new and covers every API call. Signed-in pages, saving and CV files passed in Chrome on 25 Dec 2026. [Code](../../proxy.ts)
- [ ] Cookies: compare their names and lifetimes with the list, in Chrome's Application tab. Local and session storage matched on 25 Dec 2026. [S2](../compliance/s2-gdpr.md)
- [ ] Screen reader test, marked done by the owner on 25 Dec 2026: write down who did it, with which screen reader, and what was found. [Test](../compliance/screen-reader-test.md)
- [ ] Have a person check the 70 security results. [S5](../compliance/s5-owasp-asvs.md)

**After the release, or on a date**

- [ ] Accessibility scan of the live site. The changed pages had no findings locally on 25 Dec 2026. [S1](../compliance/s1-wcag-2.1.md)
- [ ] Send a test security report. [S4](../compliance/s4-security-page.md)
- [ ] Erasing from the real BigQuery, and the daily job's own start. [AI logging](../technical/ai-logging-plan.md)
- [ ] By 23 Mar 2027: restore test and breach practice. [S9](../compliance/s9-soc-2.md)
- [ ] 22 Jun 2027: finish the SOC 2 period and write the result. [S9](../compliance/s9-soc-2.md)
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
- [Hard delete and automatic deletion](../compliance/s2-gdpr.md#deleting-an-account)
- AI drafts of portfolio samples from finished lessons. [Plan 11](static-features/11-portfolio.md)
- [Partner pages and admin console](../product/requirements.md)
- Portfolio: remove `addedPortfolio`, not before spring 2027. It still moves old items from learners' browsers to their accounts. [Plan 11](static-features/11-portfolio.md)

## Needs real AI calls (do last)

Important, but the free AI allows only 5 requests a minute for the whole app. Do these in small groups, after the rest.

**Fix with AI calls**

- [ ] Marking: short answers miss points. Two more ideas were measured on 25 Dec 2026 and did not help, so this probably needs a better model. [QA plan](qa-test-plan.md#known-limits)
- [ ] The safety check of AI-written questions misses about half of the unsafe ones. A stricter wording refused half of the safe ones, so this probably needs a better model, or a person for risky jobs. [QA plan](qa-test-plan.md#known-limits)
- [ ] Some AI-written questions get a weak answer key past the check, because the same free model writes and checks them. [QA plan](qa-test-plan.md#known-limits)
- [ ] Check the lessons that AI wrote for other roles, with a person or a better model: the free model can't do it. [Plan 1](static-features/01-learning-path.md)

**Test with AI calls**

- [ ] The two stopped tests: role change with lessons, and the coach with AI replies. [QA plan](qa-test-plan.md#test-of-the-fixes-in-chrome-24-dec-2026-local-site)
- [ ] Learning path: the open checks. [Plan 1](static-features/01-learning-path.md)
- [ ] Text interview: the open checks, also during an open test. [Plan 3](static-features/03-text-interview.md)
- [ ] CV reading with real CVs (all 10 made-up ones are right): jobs, education and quotes, also when written on one line. [Code](../../app/api/cv/route.ts)
- [ ] PDF and .docx upload, stored CV files, and several learners reading CVs at once. [QA plan](qa-test-plan.md#not-tested)
- [ ] Voice interview with a real microphone. [Plan 4](static-features/04-voice-interview.md)
- [ ] Video interview with a real camera. [Plan 5](static-features/05-video-interview.md)
- [ ] The whole QA plan once on the live site. [QA plan](qa-test-plan.md)

**Run the AI, then a person checks**

- [ ] Compare the AI's marks on 30 test answers. [Plan 7](static-features/07-public-result-page.md)
- [ ] Compare the AI's marks on 30 interview answers. [Plan 3](static-features/03-text-interview.md)
- [ ] Have a Bangla speaker check the marking of Bangla interview answers (L18): 4 made-up answers got the same marks as in English. [QA plan](qa-test-plan.md#known-limits)
- [ ] Check the coach's replies to 30 answers. [Plan 2](static-features/02-coach.md)
