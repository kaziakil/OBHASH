# Compliance checklist: WCAG 2.1 AA, GDPR and other standards

What OBHASH has, what is missing, and who has to do it. Checked against the code on 22 Dec 2026.

This is a working list, not legal advice. A lawyer should review the GDPR and EU AI Act parts before we make any public claim.

## Summary

| Standard | Does it apply to us? | Where we stand | What we can say today |
|---|---|---|---|
| WCAG 2.1 AA | Yes, it is our own target (NFR-11) | All 15 items are done. The team confirmed the last three on 22 Dec 2026, and the records for them still need to be added | "Designed for WCAG 2.1 AA" |
| GDPR | Yes, if we offer OBHASH to people in the EU. We do not for now, and follow it as our own standard | 17 of 20 items are done or in progress, but only 1 is done. The code is not released yet | "Working towards GDPR" |
| Others | Six we can work on ourselves, listed in table 3 | Not started | Nothing yet |

No regulator hands out an official certificate or logo for WCAG or GDPR. A "compliant" badge is our own claim, so it has to be true.

**Status:** ✅ Done · 🟡 Partly · ❌ Missing · 🔍 To check (nobody has tested it yet)

**Who:** Build = work in the code · Team = a decision, contract or process · Expert = a lawyer or an outside tester

## Done and not done

| Standard | ✅ Done | 🟡 Partly | ❌ Missing | 🔍 To check |
|---|---|---|---|---|
| WCAG 2.1 AA | 15: W1 to W15 | 0 | 0 | 0 |
| GDPR | 1: G7 | 16: G1, G2, G3, G4, G5, G6, G8, G9, G10, G11, G12, G15, G16, G17, G18, G20 | 0 | 3: G13, G14, G19 |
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

The plan is in [gdpr-plan.md](gdpr-plan.md), and the first drafts of the documents are in [gdpr-records.md](gdpr-records.md). A row is Done only when nothing is left to build, decide or review. The new code is in the working folder. It was checked in Chrome but has not been released.

| # | What we need | Article | Status | What is left | Who |
|---|---|---|---|---|---|
| G1 | A legal basis for each use of data | 6 | 🟡 Partly | A first draft is in the plan, the records and the privacy page. A lawyer has to check it | Expert |
| G2 | Clear consent where we rely on it, and an easy way to withdraw it | 7 | 🟡 Partly | We now save the date and wording version, and "Delete CV data" withdraws consent. Still to fix: a page left open on another device can save old CV details back, the date is saved with the profile and not when the box is ticked, and `/api/cv` relies on a value from the browser | Build |
| G3 | Rules for minors | 8 | 🟡 Partly | The minimum age is 16, in the terms and on a screen before onboarding. The server records the answer but does not enforce it. A lawyer has to check the rules for ages 16 and 17 | Build, Expert |
| G4 | Special care for sensitive data | 9 | 🟡 Partly | A first rule is in the records, and the privacy page asks people to leave these details out. Nothing in the app finds or removes them. Add a warning where people add a CV, and get the rule checked | Build, Expert |
| G5 | A complete privacy notice | 13, 14 | 🟡 Partly | The page now has the legal basis, rights, time limits, transfers, who is responsible and how to complain. Add the registered name and address, name the AI companies, and get a legal review | Team, Expert |
| G6 | People can get a copy of all their data | 15, 20 | 🟡 Partly | The export now has the saved profile, skills, results, test sessions, sign-in details and contact messages, and the saved CV file can be downloaded. It leaves out sign-in session records, uploaded CV files that were never saved, and the assistant chat | Build |
| G7 | People can correct their data | 16 | ✅ Done | Profile and skills can be edited in the app. CV details change when a corrected CV is read. Other corrections go through the contact page | Build |
| G8 | People can delete everything | 17 | 🟡 Partly | Accounts can be closed, and CV deletion now reports failures. The sign-in account and contact messages still need deleting by hand. A page left open on another device during the deletion can still save data back, which must be fixed | Build |
| G9 | Safeguards for automated scoring | 22 | 🟡 Partly | A first process for questioning a score is in the records and on the privacy page. Name a reviewer, and ask a lawyer whether a score has a serious effect. Written answers are scored by length only, so fix that before employers can see scores | Build, Team, Expert |
| G10 | A working contact for privacy requests, answered within one month | 12 | 🟡 Partly | The project owner is the contact, and the steps are in the records. Name a backup and add an email alert, because nothing tells us when a message arrives | Build, Team |
| G11 | Data is not kept longer than needed | 5 | 🟡 Partly | The limits are set: 24 months for inactive accounts and 12 months for contact messages. Nothing is deleted automatically yet | Build |
| G12 | Collect only what we need | 5, 25 | 🟡 Partly | The assistant no longer adds the learner's name, and we have reviewed every field. Still to do: act on the review, such as dropping the webcam value, deleting old test sessions and removing the name from CV text | Build |
| G13 | Contracts with companies that handle our data | 28 | 🔍 To check | Accept data processing agreements with Neon, Vercel and each AI model provider. Check that none of them train on our data. Our code does not ask the AI Gateway to exclude providers that do | Build, Team |
| G14 | Safeguards for data leaving the EU | 44 to 49 | 🔍 To check | Our database is in Singapore. Put standard contractual clauses in place where they are needed | Team, Expert |
| G15 | A record of how we process data | 30 | 🟡 Partly | The first record is written. Add the registered name and address, who has access, and the facts marked "Not confirmed", then get it checked | Team, Expert |
| G16 | Suitable security | 32 | 🟡 Partly | Sign-in, private CV storage, security headers and basic rate limits are in place. Add an access review, a backup test and a security test. `/api/cv` and `/api/assistant` have no sign-in check | Build, Team |
| G17 | A plan for data breaches | 33, 34 | 🟡 Partly | The first plan is written, with roles and the 72-hour rule. Name the people, find out which regulator applies, and practise it once | Team |
| G18 | A risk assessment (DPIA) | 35 | 🟡 Partly | A first assessment is written. Work through its open actions and get it checked by a lawyer | Build, Team, Expert |
| G19 | An EU representative or data protection officer | 27, 37 | 🔍 To check | We do not offer OBHASH in the EU for now. Ask a lawyer whether we need either before that changes | Expert |
| G20 | Cookies and analytics follow the rules | ePrivacy | 🟡 Partly | Cookies and browser storage are listed in the records and on the privacy page. Compare the list with a live browser, and confirm whether analytics and the bot check need consent | Build, Expert |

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
| 1 | Stop pages left open on other devices from saving deleted or withdrawn data back | G2, G8 | Build |
| 2 | Keep AI providers that train on data or store it out of our requests, and accept the supplier agreements | G13, G14 | Build, Team |
| 3 | Enforce the age check on the server, and add a sign-in check to `/api/cv` and `/api/assistant` | G3, G16 | Build |
| 4 | Name a backup for privacy requests, a score reviewer and the breach roles, and add an email alert | G9, G10, G17 | Build, Team |
| 5 | Score written answers on quality, not length, before anyone else can see scores | G9, G18 | Build |
| 6 | Build the hard delete, the automatic time limits and the missing parts of the export | G6, G8, G11 | Build |
| 7 | Act on the field review, and fill in the facts marked "Not confirmed" in the records | G12, G15, G20 | Build, Team |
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
