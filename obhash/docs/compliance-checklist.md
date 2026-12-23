# Compliance checklist: WCAG 2.1 AA, GDPR and other standards

What OBHASH has, what is missing, and who has to do it. Checked against the code on 23 Dec 2026.

This is a working list, not legal advice. A lawyer should review the GDPR and EU AI Act parts before we make any public claim.

## Summary

| Standard | Does it apply to us? | Where we stand | What we can say today |
|---|---|---|---|
| WCAG 2.1 AA | Yes, it is our own target (NFR-11) | All 15 items are done. The team confirmed the last three on 22 Dec 2026, and the records for them still need to be added | "Designed for WCAG 2.1 AA" |
| GDPR | Yes, if we offer OBHASH to people in the EU. We do not for now, and follow it as our own standard | 17 of 20 items are done or in progress, but only 1 is done and 1 is missing. The code up to AI request logging is live since 23 Dec 2026. The third privacy round is not live yet | "Working towards GDPR" |
| Others | Six we can work on ourselves, listed in table 3 | Not started | Nothing yet |

No regulator hands out an official certificate or logo for WCAG or GDPR. A "compliant" badge is our own claim, so it has to be true.

**Status:** ✅ Done · 🟡 Partly · ❌ Missing · 🔍 To check (nobody has tested it yet)

**Who:** Build = work in the code · Team = a decision, contract or process · Expert = a lawyer or an outside tester

## Done and not done

| Standard | ✅ Done | 🟡 Partly | ❌ Missing | 🔍 To check |
|---|---|---|---|---|
| WCAG 2.1 AA | 15: W1 to W15 | 0 | 0 | 0 |
| GDPR | 1: G7 | 16: G1, G2, G3, G4, G5, G6, G8, G9, G10, G11, G12, G15, G16, G17, G18, G20 | 1: G13 | 2: G14, G19 |
| Other standards | 0 | 0 | 4: S2, S3, S4, S6 | 2: S1, S5 |

## 1. WCAG 2.1 AA

An automated scan (axe-core 4.14) found 0 violations on 9 public pages and 23 signed-in pages, at desktop and phone size. Automated scans miss many problems, so the manual checks below still matter. Details are in [wcag-analysis.md](wcag-analysis.md).

| # | What we need | WCAG | Status | What is left | Who |
|---|---|---|---|---|---|
| W1 | Public pages pass an automated scan | Several | ✅ Done | Run it again after each design change | Build |
| W2 | Signed-in pages pass an automated scan | Several | ✅ Done | Run it again after each design change | Build |
| W3 | Text contrast of at least 4.5:1 (3:1 for large text) | 1.4.3 | ✅ Done | Checked against the real pixels on 14 pages. The footer titles were too faint and are fixed | Build |
| W4 | Icons, borders and focus outlines at 3:1 | 1.4.11 | ✅ Done | Fields, switches and icon buttons on 12 pages pass. Faint chart colours are fixed | Build |
| W5 | Everything works with a keyboard, with no traps | 2.1.1, 2.1.2 | ✅ Done | No traps found. "Try again" in the role list needed a mouse and is fixed | Build |
| W6 | Focus is visible and moves in a sensible order | 2.4.3, 2.4.7 | ✅ Done | Outlines show on all pages. The places that lost focus are fixed | Build |
| W7 | Nothing breaks at 200% zoom or 320 px width | 1.4.4, 1.4.10 | ✅ Done | No sideways scrolling at 320 px on the signed-in pages | Build |
| W8 | Screen readers announce names, roles and updates | 4.1.2, 4.1.3 | ✅ Done | The team confirmed the NVDA and VoiceOver test on 22 Dec 2026. Add who tested and what they found | Build, Expert |
| W9 | Form errors are explained in text | 3.3.1, 3.3.3 | ✅ Done | Sign-in failures showed no message and are fixed | Build |
| W10 | Moving content can be paused | 2.2.2 | ✅ Done | Home page motion and the promo film both have pause buttons | Build |
| W11 | Time limits can be extended | 2.2.1 | ✅ Done | Learners can add 5 minutes to a test as often as they need | Build |
| W12 | Captions on recorded video | 1.2.2 | ✅ Done | The promo film has English captions, and the team checked that captions work on lesson videos. Check again when lessons are added | Build, Team |
| W13 | Audio description for recorded video | 1.2.5 | ✅ Done | The film has a described version and a transcript on `/accessibility`. The team confirmed the lesson videos on 22 Dec 2026. Check again when lessons are added | Build, Team |
| W14 | An accessibility statement with a way to report problems | Good practice | ✅ Done | The page is linked from the footer, and people can report a problem through the contact form. Someone still has to read the messages (G10) | Build, Team |
| W15 | An independent review | Good practice | ✅ Done | Reviewed by an outside team, as confirmed on 22 Dec 2026. Add the reviewer's name and report | Expert |

**We can say "WCAG 2.1 AA conformant" when** every A and AA criterion is met on every page covered by the claim. One failing page in a flow, such as the test, fails the whole flow.

## 2. GDPR

The plan is in [gdpr-plan.md](gdpr-plan.md), and the first drafts of the documents are in [gdpr-records.md](gdpr-records.md). A row is Done only when nothing is left to build, decide or review. The first round of code was committed on 23 Dec 2026. So was a second round. AI request logging was built the same day. All three went live on 23 Dec 2026. This table describes the code with all three. A third round, on private details, consent and collecting less, was built locally the same day. It is not live yet, and rows G2, G4, G5, G11, G12, G16 and G20 describe the code with it. Study reminders came later that day and are not live yet. The privacy page, export and deletion cover them. The second round passed its automated tests with made-up data. They are listed in the plan, with what they did not cover. The tests of AI request logging are in [ai-logging-plan.md](ai-logging-plan.md). Saving and copying were also checked on the live site with the real BigQuery and the real AI. Erasing was not. Manual steps with a real account are still pending: F1.5, F1.6, C1.4 to C1.7, F2.5 to F2.28 and the open ones in F4 in [qa-test-plan.md](qa-test-plan.md).

| # | What we need | Article | Status | What is left | Who |
|---|---|---|---|---|---|
| G1 | A legal basis for each use of data | 6 | 🟡 Partly | A first draft is in the plan, the records and the privacy page. Assistant chats are saved by default, on the ground of legitimate interest and not consent. A lawyer has to check this and the rest | Expert |
| G2 | Clear consent where we rely on it, and an easy way to withdraw it | 7 | 🟡 Partly | The text now says that an AI company reads the CV and may keep it or train on it. We save the date when "Read my CV" is pressed, and ask again if the text changes. "Delete CV data" withdraws consent. An out-of-date page cannot record consent: it loads the saved copy first. The server now checks its own record before it reads or stores a CV. During sign-up the real date is kept in a signed cookie until the first save. The page sends the wording version it showed. Keeping the file is a separate box that is not ticked. Still open: that box is not recorded with a date, and someone who never finishes sign-up has no lasting record. Then get the text checked | Build, Expert |
| G3 | Rules for minors | 8 | 🟡 Partly | The minimum age is 16. The server now refuses profile saving, new tests, the assistant, CV reading and CV upload until the person says they are 16 or older. It is still only their own word. A lawyer has to check the rules for ages 16 and 17 | Expert |
| G4 | Special care for sensitive data | 9 | 🟡 Partly | A first rule is in the records. The privacy page and the CV screen ask people to leave these details out. A filter now removes labelled lines, such as religion, blood group or date of birth, before an AI company gets the text. It misses details without a label, so some can still reach an AI company (G13). Get the rule and the filter checked | Expert |
| G5 | A complete privacy notice | 13, 14 | 🟡 Partly | The page has the legal basis, rights, time limits, transfers, who is responsible and how to complain. It now says openly that AI companies may keep or train on what we send. It also covers saved assistant chats, basic facts about AI requests, what we remove before AI gets a text, the separate choice to keep a CV file, and the consent cookie. Add the registered name and address, name the AI companies, and get a legal review | Team, Expert |
| G6 | People can get a copy of all their data | 15, 20 | 🟡 Partly | The export has the saved profile, skills, results, test sessions, sign-in details and contact messages. It now also has the questions and answers in words for finished tests, and a list of every stored CV file. If the file storage cannot be reached, it says so instead of the list. It has the basic facts about AI requests and the chats not yet copied to BigQuery. It leaves out sign-in session records and the chats already in BigQuery, which we look up by hand | Build |
| G7 | People can correct their data | 16 | ✅ Done | Profile and skills can be edited. Every kind of detail read from the CV can be removed on the profile page: headline, location, jobs, education, skills, certificates and languages. Reading a corrected CV replaces them. We correct anything else by hand when asked on the contact page | Build |
| G8 | People can delete everything | 17 | 🟡 Partly | Accounts can be closed, and CV deletion reports failures. The server now refuses an out-of-date page that tries to save deleted data back. This does not cover tabs opened before the release until they are reloaded, or a browser with an unsaved change from before it. A CV uploaded but never saved can stay in storage until the person deletes their data. Deleting data, or switching off saved chats, also erases them from BigQuery. That takes a day or more, and Google keeps erased data recoverable for up to 14 days. "Delete CV data" does not erase saved chats. The sign-in account and contact messages still need deleting by hand. The hard delete is not built, because the owner asked for no data deletion for now | Build |
| G9 | Safeguards for automated scoring | 22 | 🟡 Partly | A first process for questioning a score is in the records and on the privacy page. Name a reviewer, and ask a lawyer whether a score has a serious effect. Written answers are scored by length only, so fix that before employers can see scores | Build, Team, Expert |
| G10 | A working contact for privacy requests, answered within one month | 12 | 🟡 Partly | The project owner is the contact, and the steps are in the records. Name a backup and add an email alert, because nothing tells us when a message arrives | Build, Team |
| G11 | Data is not kept longer than needed | 5 | 🟡 Partly | The limits are set: 24 months for inactive accounts, 12 months for contact messages and 12 months for basic facts about AI requests. None of these is automatic yet: on 23 Dec 2026 the owner decided not to build deletion of old data for now. Saved assistant chats are deleted after 60 days. The real BigQuery table has that expiry date, but none has expired yet | Build |
| G12 | Collect only what we need | 5, 25 | 🟡 Partly | We have reviewed every field and acted on part of it. Full names, contact details, ID numbers and labelled private lines are taken out of CV text and assistant messages where we find them. Location is no longer read, and the assistant no longer gets the name or the list of employers. An employer can still be in the CV headline. Saved chats hold only the newest message and reply, with the same details removed. All of this is best effort, so some can stay in. A CV file is kept only if the learner asks. The webcam value is no longer saved. Switching off saved chats also takes the account ID out of the basic facts about AI requests, but the facts stay. Still to do: delete old test sessions and the webcam value in older results, and decide on the Google photo and the language field | Build, Team |
| G13 | Contracts with companies that handle our data | 28 | ❌ Missing | We tested this on 23 Dec 2026 with made-up text. Vercel AI Gateway refused all three of our AI models when we asked for no training on our data: "No providers that disallow prompt training available". So Vercel has no agreement that they do not train on it. The setting for no storage needs a paid Vercel plan. Neither setting is on. The owner has to choose other models, probably paid ones. Then turn the settings on, and accept data processing agreements with Neon, Vercel, Google Cloud and each AI provider. Google Cloud will store saved chats, in a personal project for now | Team, Build |
| G14 | Safeguards for data leaving the EU | 44 to 49 | 🔍 To check | Our database is in Singapore, and so are the saved chats in Google BigQuery. Put standard contractual clauses in place where they are needed | Team, Expert |
| G15 | A record of how we process data | 30 | 🟡 Partly | The first record is written. Add the registered name and address, who has access, and the facts marked "Not confirmed", then get it checked | Team, Expert |
| G16 | Suitable security | 32 | 🟡 Partly | Sign-in, private CV storage, security headers and basic rate limits are in place. `/api/cv` and `/api/assistant` now need sign-in, an open account and a confirmed age, and their AI errors are logged without CV or chat text. The server checks its own record of consent before it reads or stores a CV, and the consent cookie is signed and cannot be read by the page. The app signs in to Google Cloud without a stored key, and this works live. Add an access review, including who can read saved chats, a backup test and a security test | Build, Team |
| G17 | A plan for data breaches | 33, 34 | 🟡 Partly | The first plan is written, with roles and the 72-hour rule. Name the people, find out which regulator applies, and practise it once | Team |
| G18 | A risk assessment (DPIA) | 35 | 🟡 Partly | A first assessment is written, and now covers saved chats. A draft legitimate-interest check is in the records too. Work through its open actions and get it checked by a lawyer | Build, Team, Expert |
| G19 | An EU representative or data protection officer | 27, 37 | 🔍 To check | We do not offer OBHASH in the EU for now. Ask a lawyer whether we need either before that changes | Expert |
| G20 | Cookies and analytics follow the rules | ePrivacy | 🟡 Partly | Cookies and browser storage are listed in the records and on the privacy page, with the new consent cookie. Compare the list with a live browser, and confirm whether analytics and the bot check need consent | Build, Expert |

**We can say "GDPR compliant" when** no row is Missing or To check, and a lawyer has reviewed the result.

## 3. Other standards

### Worth adding ourselves

No outside auditor is needed for these. The order is the order we suggest.

| # | Standard | Why it helps us | Status | What to do | Who | What we could then say |
|---|---|---|---|---|---|---|
| S1 | WCAG 2.2 AA | The newer version of the standard. It adds 6 A and AA checks to WCAG 2.1, such as larger tap targets and easier sign-in | 🔍 To check | Test the 6 extra checks while doing table 1 | Build | "Designed for WCAG 2.2 AA" |
| S2 | Accessibility Conformance Report (a filled-in VPAT) | Universities and large buyers often ask for one. The template is free | ❌ Missing | Fill in the WCAG edition after table 1 is finished, and be open about what fails | Build | "Accessibility report available" |
| S3 | OWASP ASVS 5.0, level 1 | A public list of security checks for web apps | ❌ Missing | Check the app against level 1, fix the gaps and keep the results | Build | "Security self-assessed against OWASP ASVS 5.0 level 1" |
| S4 | Security page and `security.txt` | Tells people how to report a security problem | ❌ Missing | Add both, with an inbox that someone reads | Build, Team | "Report a vulnerability" link |
| S5 | EU AI Act | It has rules for AI used in education and hiring. AI writes our test questions, coaches learners and will help score answers | 🔍 To check | Tell people clearly when they are using AI, write down how scoring works, and ask a lawyer whether we count as high-risk | Build, Expert | Nothing until a lawyer confirms |
| S6 | Responsible AI page | Our main promise is a score earned without AI, so we should explain where AI is and is not used | ❌ Missing | Say what the AI does, its limits, how scores are worked out and how to question one | Build, Team | "How we use AI" link |

**About S5:** the date for most high-risk rules, including education and hiring, has moved from 2 August 2026 to 2 December 2027. Sources disagree on whether some AI transparency rules already apply, so ask the lawyer about those first. Like GDPR, the Act matters if we offer OBHASH in the EU.

### Later, with an outside auditor

These cost real money and take months. Start only when a customer asks for one.

| Standard | When it makes sense | Who asks for it |
|---|---|---|
| SOC 2 | When we sell to large companies | Mostly US business customers |
| ISO 27001 | When we sell to large organizations in several countries | Enterprises, universities and public bodies |
| ISO 42001 (managing AI) | After ISO 27001, if buyers ask how we control our AI | Enterprises buying AI products |

### Check only if it applies

| Law | When it would apply |
|---|---|
| European Accessibility Act | If we sell to consumers in the EU. Service companies with fewer than 10 people and at most €2 million in turnover or balance sheet are exempt. Finishing table 1 covers much of the work |
| CCPA (California) | If we pass one of its limits: about $26.6 million in yearly revenue, data on 100,000 Californians bought, sold or shared, or half our revenue from selling data. We are unlikely to be near any of them |

## What to do first

| Order | Task | Covers | Who |
|---|---|---|---|
| 1 | Choose AI models whose providers agree not to train on our data, probably paid ones. Then turn on the setting and accept the supplier agreements | G4, G13, G14 | Team, Build |
| 2 | Finish the Chrome check and the manual tests with real sign-in, file storage and AI, and test erasing chats from the real BigQuery (F4.6 and F4.7 in the QA plan). Test reminders before they go live (F3.4 to F3.8) | G2, G3, G6, G7, G8 | Build, Team |
| 3 | Name a backup for privacy requests, a score reviewer and the breach roles, and add an email alert | G9, G10, G17 | Build, Team |
| 4 | Score written answers on quality, not length, before anyone else can see scores | G9, G18 | Build |
| 5 | Decide when data may be deleted, then build the hard delete and the automatic time limits | G8, G11, G12 | Team, Build |
| 6 | Finish the field review and the export, and fill in the facts marked "Not confirmed" in the records | G6, G12, G15 | Build, Team |
| 7 | Compare the cookie list with a live browser | G20 | Build |
| 8 | Do the access review, the backup test and the security test | G16 | Build, Team |
| 9 | Get the legal review, including the EU AI Act, then update the footer badges | All | Expert |
| 10 | Add the security page, `security.txt` and the responsible AI page | S4, S6 | Build, Team |
| 11 | Do the OWASP check, then fill in the accessibility report | S2, S3 | Build |

## Sources

- [WCAG 2.1](https://www.w3.org/TR/WCAG21/)
- [GDPR full text](https://eur-lex.europa.eu/eli/reg/2016/679/oj)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
- [How to create an accessibility report with a VPAT (Section508.gov)](https://www.section508.gov/sell/how-to-create-acr-with-vpat/)
- [OWASP ASVS](https://owasp.org/projects/asvs)
- [EU AI Act dates after the 2026 change (Jones Walker)](https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html)
- [European Accessibility Act: rules for very small companies (CCPC Ireland)](https://www.ccpc.ie/business/enforcement/accessibility/european-accessibility-act-guidelines-for-microenterprises/)
- [Who the CCPA applies to (CookieYes)](https://www.cookieyes.com/blog/who-does-ccpa-apply-to/)

Laws and guidance change. Check these again before making a public claim.
