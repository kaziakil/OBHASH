# S2: GDPR

**Not finished:** of 20 items, 1 is done, 16 are partly done and 3 are open. Updated 24 Dec 2026. This is a working file, not legal advice.

**What we can say:** "Working towards GDPR". Never "GDPR compliant", and no percentage, until no item is Missing or To check and a lawyer has reviewed the result.

To test the filter for private details, run `npm run check:private`.

## Decisions

| Question | Decision |
|---|---|
| Do we offer OBHASH in the EU? | Not for now. GDPR is our own standard |
| Minimum age | 16 |
| How long we keep data | 24 months for inactive accounts, 12 months for contact messages and basic facts about AI requests, 60 days for saved chats. Only the 60 days is automatic |
| Automatic deletion of old data | Not built for now, because deleted data cannot come back. The privacy page must not say it is automatic |
| Who answers privacy requests | The project owner, within one month. No backup person yet |
| Saving assistant chats | On by default, with a switch. A lawyer has to check this, above all for ages 16 and 17 |
| Legal basis for each use | First draft in record 1. A lawyer has to check it |

## Deleting an account

1. **Close: built.** Settings closes the account. We stop using the data but keep it, and signing in again can reopen it. "Delete my CV and data" still works on a closed account.
2. **Hard delete: not built.** After a grace period, such as 30 days, delete the person's rows, CV files, sign-in account and contact messages. First check that Neon Auth can delete a user. Don't mention 30 days to users until this runs.

Until then, we erase everything by hand on request, normally within one month.

## Still to do

- [ ] **Biggest risk:** choose AI models whose providers agree not to train on our data. All three failed our test. Others will probably cost money (G13).
- [ ] Accept data agreements with Neon, Vercel, Google Cloud and each AI provider, and check safeguards for data in Singapore (G13, G14).
- [ ] Test study reminders on real devices (F3.4 to F3.9 in the QA plan).
- [ ] Finish the manual tests with a real account, and test erasing chats from the real BigQuery: [qa-test-plan.md](../planning/qa-test-plan.md) (G2, G3, G6, G7, G8).
- [ ] Get a legal review of the privacy page, legal basis, consent text, ages 16 and 17, risk assessment, analytics and AI request logging. Ask about an EU representative before we offer OBHASH in the EU (G1 to G5, G9, G18 to G20).
- [ ] Name a backup for privacy requests, a score reviewer and the breach roles. Switch on the email alert for contact messages (G9, G10, G17).
- [ ] Compare the AI's marks for written answers with a person's (G9).
- [ ] Build the hard delete and the time limits, once the owner agrees to delete data (G8, G11).
- [x] Compare every table with the export (G6, G12). Done in the code on 25 Dec 2026, not tried with a real account.
- [ ] Decide what to do with data left behind after deleting (record 1, "Left behind").
- [ ] Fill in the facts still marked "Not confirmed". They need the Neon, Vercel and Google dashboards (G15).
- [ ] Delete old test sessions and the webcam value in older results (G12).
- [ ] Do an access review, a backup test and a security test (G16).
- [ ] Compare the cookie list with a live browser (G20).
- [ ] Add the registered name and address (G5, G15).

## Status of each item

✅ Done · 🟡 Partly · ❌ Missing · 🔍 To check. **Who:** Build = code · Team = a decision or contract · Expert = a lawyer or outside tester. It describes the code live since 24 Dec 2026.

| # | What we need | Article | Status | What works | What is left | Who |
|---|---|---|---|---|---|---|
| G1 | A legal basis for each use | 6 | 🟡 | First draft in the records and on the privacy page | Legal check, above all of chats saved by default | Expert |
| G2 | Clear consent, easy to withdraw | 7 | 🟡 | Consent is dated, versioned and checked on the server. Keeping the file is a separate box, recorded with date and version. In onboarding both boxes start ticked, which GDPR does not accept as consent (recital 32); on `/cv` they start unticked. "Delete CV data" withdraws consent | Someone who never finishes sign-up has no lasting record. Check the text | Build, Expert |
| G3 | Rules for minors | 8 | 🟡 | The server refuses profile saving, tests, the assistant and CV use until the person says they are 16 or older | It is only their word. Check the rules for ages 16 and 17 | Expert |
| G4 | Care for sensitive data | 9 | 🟡 | We ask people to leave it out, and a filter removes labelled lines before AI gets the text | Details without a label can still reach an AI company. Check the rule and filter | Expert |
| G5 | A complete privacy notice | 13, 14 | 🟡 | Covers legal basis, rights, time limits, transfers, complaints and AI training | Add the registered name and address, name the AI companies, legal review | Team, Expert |
| G6 | A copy of all their data | 15, 20 | 🟡 | The export has everything saved on the account, a list of CV files and chats not yet in BigQuery | Sign-in sessions and chats in BigQuery are looked up by hand. Every table was compared with the export on 25 Dec 2026: see record 1 | Build |
| G7 | Correct their data | 16 | ✅ | Profile, skills and every CV detail can be changed or removed. Anything else by hand on request | – | Build |
| G8 | Delete everything | 17 | 🟡 | Accounts can be closed. CV and data can be deleted, which also erases chats from BigQuery. That takes a day or more, and Google can recover them for up to 14 days | Sign-in account and contact messages are deleted by hand. "Delete CV data" does not erase chats. An uploaded CV that was never saved stays until the person deletes their data | Build |
| G9 | Safeguards for automated scoring | 22 | 🟡 | A way to question a score. AI marks written answers against a fixed list | Name a reviewer, compare marks with a person's before employers see scores, legal check | Build, Team, Expert |
| G10 | A contact, with answers in one month | 12 | 🟡 | The project owner, with written steps | A backup person, and the email alert switched on | Build, Team |
| G11 | No data kept too long | 5 | 🟡 | Limits are set. The BigQuery table deletes chats after 60 days, though none has expired yet | The 24-month and 12-month limits are not automatic, by the owner's decision | Build |
| G12 | Collect only what we need | 5, 25 | 🟡 | Every field reviewed. Names, contact details, ID numbers and labelled private lines are removed where found. No location, no webcam value, CV file only if asked | An employer can still be in the headline. Delete old test sessions and webcam values. Decide on the Google photo and language field | Build, Team |
| G13 | Contracts with companies that handle our data | 28 | ❌ | – | All three AI models failed our no-training test (record 1). Choose other models, then accept agreements with Neon, Vercel, Google Cloud and each AI provider | Team, Build |
| G14 | Safeguards for data leaving the EU | 44 to 49 | 🔍 | – | The database and saved chats are in Singapore. Add standard contractual clauses where needed | Team, Expert |
| G15 | A record of processing | 30 | 🟡 | Record 1 | Registered name and address, who has access, the facts marked "Not confirmed", legal check | Team, Expert |
| G16 | Suitable security | 32 | 🟡 | Sign-in, private files, security headers, light rate limits, no CV or chat text in error logs, no stored Google Cloud key | Access review, backup test, security test | Build, Team |
| G17 | A breach plan | 33, 34 | 🟡 | Record 2 | Name the people, find the regulator, practise once | Team |
| G18 | A risk assessment (DPIA) | 35 | 🟡 | Record 3 and record 9 | Work through the open actions, legal check | Build, Team, Expert |
| G19 | An EU representative or data protection officer | 27, 37 | 🔍 | – | Ask a lawyer before we offer OBHASH in the EU | Expert |
| G20 | Cookies and analytics | ePrivacy | 🟡 | Listed in record 6 and on the privacy page | Compare with a live browser. Check whether analytics and the bot check need consent | Build, Expert |

## Records

**All first drafts. No lawyer has reviewed them.** They describe the code live since 24 Dec 2026. "Not confirmed" means the code does not show it and nobody has checked.

### 1. Data processing record

**Responsible:** Team PastForward, who run OBHASH. Contact: the project owner, through the contact page. Registered name and address: still to add.

**Whose data:** learners aged 16 and over, and anyone who uses the contact form or visits the site.

#### Data on our servers

How to read the table, unless a row says otherwise:
- **Where:** Neon Postgres, Singapore.
- **Who can see it:** database admins, and the learner in the app or the export. Once plan 14 is released, the team's admins also see a learner's profile, skills, scores, counts and flags in the admin panel, but not CVs, answers, chats or reflections. Each opened learner is logged (`AdminLog`).
- **Time limit:** 24 months unused. This is planned, not automatic.
- **Legal basis (draft):** *Service* = needed to provide the service. *Interest* = our legitimate interest. *Consent* = the person agreed.

| Data | Purpose | Basis | Different from the above |
|---|---|---|---|
| Sign-in account: name, email, photo, date created | Sign-in | Service | In Neon Auth |
| Sign-in sessions, with fields for IP address and browser type | Stay signed in | Service | In Neon Auth. Admins only. Time limit not confirmed |
| Link to the Google account. The installed package has fields for its ID and Google access tokens; what Neon fills in is not confirmed | Sign-in | Service | In Neon Auth. Admins only. Not in the export |
| Profile: name, status, education, weekly hours, language, target role, skill order (`LearnerProfile`) | Gaps and learning path | Service | |
| Details read from the CV: headline, jobs, education, skills, certifications, languages (`cvProfile`). Older ones may have a location | Fill in the profile, find skills, personalise the assistant | Consent | Until deleted or 24 months unused |
| Original CV file, with name, size, type and date. Only if the learner ticks "Also keep my file". Before 24 Dec 2026, every readable upload was kept | Download it again | Consent, separate | Private Vercel Blob store, region not confirmed. Vercel admins can see it. Until replaced or deleted |
| Confirmed skills and evidence, which can be a CV line (`LearnerSkill`) | Gaps and score | Service. Consent for CV lines | |
| Consent record: yes or no, dates, wording version. During sign-up it waits in a signed cookie for up to 24 hours. Without that proof, the person is asked again | Show what they agreed to | Interest | Deleted with the profile. How long to keep proof is not decided |
| Age confirmation date | Show they said they are 16 or older | Interest | Same as the consent record |
| Account closing date (`deletionRequestedAt`) | Stop using a closed account | Interest | Cleared on reopening |
| Block date (`blockedAt`), set by an admin. The reason is not here, it is in `AdminLog` | Stop a learner's account | Interest. To confirm with a lawyer | Cleared on unblocking. In the export, as a profile field. Deleted with the profile |
| Latest result for each role and test: score, skills, answers, date (`TestResult`) | Readiness score | Service | |
| Test sessions: questions, answers, times (`TestSession`) | Run the test and its clock | Service | Every session is kept, not only the latest |
| Window changes and pastes in a test (`TestResult.integrity`) | Fair scores | Interest | Older results also hold an unused webcam value |
| Questions the learner reported (`QuestionReport`) | Have AI check the question again | Interest | Until they delete their data |
| Roles the learner was first to start a test for (`RoleStart`) | Limit new tests to 3 a day | Interest | Rows older than a day go at the next new role |
| Lesson progress: finished lessons, checks passed, time open, what they wrote, reports (`LessonProgress`) | Learning path | Service | |
| Coach use for each task: highest help, tries, messages on the last day (`CoachUse`). Never the words | Show help used, limit messages | Service | |
| Mock interviews: role, mode, questions, points covered, score, dates, speaking counts (`InterviewSession`). Since 26 Dec 2026 also the answers as text and their feedback. The learner can delete these for each interview. No time limit is set yet | Show the result, let the learner read it again, limit to 4 in 24 hours | Service | |
| Work samples: title, summary, skills, link, date (`PortfolioItem`) | Portfolio and CV builder | Service | |
| Uplift report: scores, dates, window changes, pastes, skill match (`UpliftReport`). Sharing is off, so no public link exists | Show progress | Service | |
| Study reminders: days, time, time zone, next date (`Reminder`), and each browser's push address and keys (`PushDevice`). Only if turned on | Send reminders | Service | Sent encrypted through the browser maker's push service. The export leaves out the keys. Deleted when turned off or with the profile; a browser that is gone is removed at the next send |
| Contact messages: name, email, topic, message, dates (`ContactMessage`) | Answer people | Interest | The export has them only if the sign-in email matches. 12 months, planned |
| Saved assistant chats: the newest message and the reply (`AiRequestText`, then BigQuery). On by default, only with a saved profile | Find wrong answers, improve OBHASH | Interest (record 9), not consent | Neon until the daily copy, then BigQuery, both in Singapore, with a request number and no account ID. Google Cloud admins can see it. The export has it only while in Neon. 60 days, if the daily job or BigQuery's limit works. To object: the switch in Settings, which also erases saved chats |
| Basic facts about each AI request: account ID, feature, model, size, duration, result, error type, date (`AiRequestLog`). Never the words | See failures, speed and use | Interest (record 9) | 12 months, not automatic. No account ID without a saved profile or with saved chats off. Deleting data removes the ID and keeps the rest. To object: the contact page |
| AI apps the learner connected, their permissions, and each call: tool, result, time (`AgentConnection`, `AgentCall`). Switched off | Let the learner share results with their own AI app, and show them what it read | The learner's choice: a lawyer should confirm the legal basis before it is switched on | Calls go after 30 days, connections with the profile |
| Alert email log (contact messages and daily jobs): subject, number of addresses, result, date (`EmailLog`). No name, address or message | See if alerts are sent | Interest | Admins only. No time limit set. Not in the export, because it names nobody |
| Team sign-in for the admin panel: name, email, role, switched-off flag, password hash (`AdminUser`, `AdminAccount`). Not learners' accounts | Let our team sign in to `/admin` | Interest (security). To confirm with a lawyer | Admins only. Made and switched off by the owner's script. Not in the export. No time limit set |
| Admin sign-in sessions: token, end time, browser type where the browser sends one (`AdminSession`). IP addresses are not stored | Keep an admin signed in for up to 8 hours | Interest (security) | Admins only. Expired rows are not deleted automatically yet. Not in the export |
| Admin log: admin's email, what they did, the learner or message id, the reason they gave, date (`AdminLog`). The reason must not hold private details, and the form says so | Show who opened or changed what, and why | Interest (security) | Admins only. Rows are never edited or deleted. **No time limit yet.** The owner's choice is 24 months, not built. Not in the export |
| Date saved chats were switched off (`aiTextOptOutAt`) | Respect the choice | Interest | Cleared when switched on again. Deleted with the profile |
| IP address | Limit frequent requests | Interest (security) | Server memory only. Lost when the server stops |
| Hosting logs | Run and fix the site | Interest (security) | Vercel admins. Time limit not confirmed |
| Page visits: page, referrer, rough location, browser, device | Improve the site | Interest, unless the lawyer says consent | Vercel Web Analytics. Vercel says it drops the visitor session after 24 hours. Statistics: not confirmed |

**Sent to an AI provider,** through our server and Vercel AI Gateway. Our filter removes the private details it finds first. We do not know how long a provider keeps the text, and it may train on it. Error logs hold only the type and status of an error.

| Text | Purpose | Basis | Do we save it? |
|---|---|---|---|
| CV text. Filtered in the browser and again on the server | Find skills and work history | Consent | No |
| Assistant messages and a summary of the learner | Answer | Service. Consent for the CV part | Only the newest message and reply, see above |
| The last few coach messages, with the task | Answer | Service | No |
| Mock interview answers, as text. No voice or video | Mark and give feedback | Service | No |
| Written test answers, after submitting | Find which points are covered. Our code sets the score | Service | Yes, with the result and session |

**Messages that clearly mention self-harm or abuse** can be health data. They are checked in memory, answered with helplines, not sent to AI and not saved. Messages the check misses are handled like other chats. Legal basis: to confirm with a lawyer.

**Tables without personal data:** `Skill`, `Role`, `RoleMeaning`, `RoleSkill`, `AssessmentQuestion`, `AssessmentPrep`, `Lesson`, `LessonPrep`, `Resource`, `InterviewQuestion`, `Job`, `AiRequest`, `AiTextBatch`. AI writes questions from the role and its skills only; that text, with answer keys, is also copied to BigQuery. `AiTextErase` lists only request numbers.

#### Left out of the export

Checked against every table on 25 Dec 2026. All other saved fields about the learner are in the file.

| Left out | Why |
|---|---|
| Sign-in sessions and the Google link | Neon Auth holds them, and our code does not read them. By hand, on request |
| Chats already in BigQuery | Not in our database. By hand, on request |
| Admin accounts, sessions and the admin log (`AdminUser`, `AdminAccount`, `AdminSession`, `AdminLog`) | Team data, not the learner's own. The log names the team's admins |
| Reminder keys (`p256dh`, `auth`) | They are secrets |
| Which multiple-choice answers were right (`TestSession.sheet`) | It would give away the answer key. Marks for written answers are in |
| Internal row numbers, `importKey`, `markAfter`, `markTries` | Technical. They say nothing about the person |
| `AiTextErase` | Only request numbers of erased chats |
| Chat, CV builder changes and sign-up answers in the open tab | Not on our servers. The person sees them in the tab |

Mock interviews list the IDs of the questions, not their text.

#### Left behind after deleting or closing

**"Delete my CV and data" leaves:**
- The sign-in account, its sessions and the Google link in Neon Auth.
- Contact messages (`ContactMessage`).
- Basic facts about AI requests, without the account ID (`AiRequestLog`).
- Chats in BigQuery until the daily job erases them, and their request numbers in `AiTextErase` for good.
- In this browser: the sign-in cookies, because the person stays signed in, and the reminder service worker. In the open tab: `obhash-tab-owner`, which is set again because the person stays signed in.
- Copies on other devices, until OBHASH is reloaded there. Other open tabs in this browser keep their own two test keys until they are closed.

**Deleting a learner from the admin panel** removes the same data as "Delete my CV and data", and leaves the same things. It also leaves the admin log rows about that learner (`AdminLog`), which keep the learner's id and the reason. A blocked learner who deletes their data can sign up again (a known limit in plan 14).

**"Close my account" leaves** everything on our servers, on purpose. It signs the person out, so the browser also loses the sign-in cookies and `obhash-tab-owner`. The service worker stays, and so do the test keys in other open tabs.

Since 25 Dec 2026 both also clear the two test keys in the open tab and `better-auth.message`. The sign-in package can write that message again while the person is signed in.

The owner has to decide if any of these should also be deleted.

#### Data only in the browser

Settings and unfinished sign-up answers are not saved in our database, except the saved-chats choice and reminders. The open tab keeps its own copy of the assistant chat (record 6). Interview recordings stay in the open tab. A browser's own speech service may send audio to its maker.

#### Companies that handle data for us

| Company | What it handles | Agreement |
|---|---|---|
| Neon | Database and sign-in, Singapore | Not confirmed (G13) |
| Google | Sign-in, and the profile photo, which the browser loads from Google | Not confirmed |
| Google Cloud (BigQuery, free, Singapore) | Saved chats and the text of question writing, in a personal project for now | None recorded (G13) |
| Vercel | Hosting, CV files, visit statistics, bot check, AI Gateway | Not confirmed (G13) |
| AI model providers: `inference-net/schematron-v2-turbo` (CV), `nvidia/nemotron-3.5-lightning-free` (CV backup, assistant), `recursive/flint-v1.1` (assistant backup) | The texts listed above | None against training. We have not checked which companies run each model, or where |
| Push services: Google, Apple, Mozilla, Microsoft | Encrypted reminders. They see the push address and time | None recorded (G13) |
| Supabase | Team photos on `/docs`. Our server fetches them once the change of 24 Dec 2026 is released. Before that, it saw visitors' IP addresses | Not needed for visitor data |

**AI training test, 23 Dec 2026:** with made-up text and `disallowPromptTraining` on, Vercel AI Gateway refused all three models: "No providers that disallow prompt training available". So we must assume providers may train on what we send. The no-storage setting, `zeroDataRetention`, needs a paid Vercel plan. Both are off, because CV reading and the assistant would stop. The owner has to choose other models, probably paid.

**Transfers:** the database is in Singapore, and other services may use other countries. No safeguards are recorded yet (G14).

**Who has access:** no list exists. Write down who can reach Neon, Vercel and Google Cloud, and remove anyone who does not need it (G16).

### 2. Breach plan

A breach is any loss, leak, change or lockout of personal data, such as a leaked database password or a CV shown to the wrong person.

| Role | Job | Who |
|---|---|---|
| Lead | Decides who must be told, contacts the regulator | Project owner |
| Developer on call | Stops the breach, saves evidence, finds who is affected | Not named |
| Message writer | Writes to the people affected | Not named |
| Backup lead | Leads when the project owner is away | Not named |

One person can have more than one role. Security reports arrive through the contact form ("Report a security problem", see [s4-security-page.md](s4-security-page.md)). The email alert is built but [not switched on](s4-security-page.md#good-to-know), so the project owner checks every working day.

| When | What to do |
|---|---|
| Straight away | Write down the time we became aware. The 72 hours start here |
| First hours | Stop the leak: change passwords and keys, close the route, end sessions. Save the logs. Do not delete evidence |
| First day | Find out what data, how many people and what could happen to them. Ask the supplier for facts if it started there |
| Within 72 hours | Tell the data protection authority, unless a risk to people is unlikely. Send what we have and add the rest later. If late, say why |
| Without undue delay | Tell the people affected if the risk to them is high |
| Within 2 weeks | Write what went wrong and what we changed |

- **The regulator needs:** what happened, the kinds and rough numbers of people and records, a contact, the likely effects, and what we did.
- **People need, in plain words:** what happened, what it could mean, what we did, what they can do and who to contact. GDPR allows exceptions, for example if the data cannot be read. The project owner decides and writes down why.
- **Record every breach,** also when we do not tell the regulator: facts, effects, what we did and why.

**Open:** which regulator applies, who fills the roles, how alerts reach us, and one practice run.

### 3. First risk assessment

We probably need a DPIA, because we score people, some aged 16 or 17, and track events in a test. We need answers to make a score, and some checks so it is harder to fake. We only count events: no screen, webcam or pasted text is recorded. The optional webcam check counts faces in the browser, and saves and sends nothing.

| Risk | Level | What protects people today | Open actions |
|---|---|---|---|
| **Young people** may not understand scoring or consent. Children under 16 may use the app | High | An age question, enforced by the server. Plain language | It is only the person's word. Ask the lawyer about ages 16 and 17 |
| **Unfair scores** could hurt confidence or job chances | High | AI only says which points of a fixed list are covered; our code sets the score. Employers cannot see scores. A person can review one | AI misses some points in short answers. Compare with a person's marks before others see scores, then check for bias |
| **Counting window changes and pastes.** A notification or assistive software can count | Medium | People are told before both tests. Counts never fail anyone | The browser sends them, so they can be wrong or faked. Not proof |
| **CVs** hold a lot of detail, sometimes sensitive | High | Consent checked on the server, a separate choice for the file, a warning, private storage, the filter, and deletion | Known gaps below, and record 4 |
| **AI providers** may keep the data or train on it | High | The filter. No name or list of employers from the assistant. We say this openly | None of our three models agrees not to train. Choose others and get agreements. **Most urgent** |
| **Saved chats** can hold private things | High | A notice, a switch, a 60-day limit, the filter, only the newest message and reply, no account ID in BigQuery | Legal check of record 9. Test erasing on the real BigQuery. Move to a company account. Name who may read chats |
| **Data kept too long** | Medium | People can delete most data. Saved chats expire in BigQuery | Nothing else is automatic. Sign-in accounts and contact messages are deleted by hand |
| **A leak or wrong access** | High | Sign-in on private routes, user taken from the session, no CV or chat text in error logs, security headers | Access review, backup test, security test |

**Result:** risks are still high for CVs, saved chats, AI providers, young people and scoring. Before public results or employer access: compare the marks, settle the AI provider terms, and get a legal review.

#### Known gaps

Found on 22 and 23 Dec 2026. The numbers stay the same, because this file refers to them.

1. **Tabs opened before the release are not checked** until reloaded, so they can overwrite newer data or save deleted data back. After a reload, one case is left: a browser with an unsaved change from before the release can save its copy back once, if the profile was deleted elsewhere.
2. **Consent during sign-up is in a cookie. Reduced.** It ends after 24 hours. Someone who leaves has no lasting record. Someone who finishes later, or in another browser, gets the date of the save and is asked again.
3. **CV routes trusted the browser about consent. Closed.** The server checks its own record.
4. **A changed consent text. Closed.** The version shown is recorded, and unknown versions are refused. A tab from before 24 Dec 2026 is recorded as "2026-12-23", the text it showed.
5. **A CV file can stay in storage** if it was uploaded but never saved, or if deleting a replaced file fails. It stays until the person deletes their data. "Delete CV data" shows only when CV details, a consent or a file are saved. The export lists these files.
6. **Age is only the person's word.** Until one is saved, the server relies on what the browser sends. A running test can be continued without a saved age; a new one cannot start.
7. **The filter is simple. Reduced.** It removes the full sign-in and profile names, a name line at the top of a CV, contact details, ID numbers and lines with a known label, such as "Religion:". These can still reach the AI: single names in chats and answers (on purpose; `/privacy` says so), nicknames, other spellings, other people's names, facts without a label ("I have diabetes"), labels without a colon or dash, and the second line of an address. A few site names, such as linkedin.com, stay on purpose. The assistant's earlier replies are not filtered. `npm run check:private` does not test names.
8. **Employers can still reach the assistant** through the CV headline or a message.
9. **An out-of-date page loses the last unsaved change** when it reloads. The notice says so.
10. **Other open tabs keep their assistant chat** until they close, also after signing out or deleting data.
11. **Cleaning saved chats is best effort.** Gap 7 applies, names under 3 letters stay, and a reply can repeat CV details.
12. **"Delete CV data" does not erase saved chats.** They stay until the learner turns saving off, deletes their data, or the time limit passes.
13. **Nobody can switch off basic facts. Reduced.** Switching off saved chats removes the account ID from old and new rows, but rows are still added. For someone who switched off before 24 Dec 2026, their next AI request clears the older rows.
14. **Erasing from BigQuery takes time:** at the earliest the day after the copy, then recoverable for up to 14 days (7 with normal tools, 7 through Google support). If the daily job stops, erasing waits, and text can stay in Neon for more than 60 days.
15. **The notice does not know our main switch.** With `AI_LOG_TEXT` off nothing is saved, but the pages still say chats are saved.
16. **Erasing from the real BigQuery is not tested,** only with a fake one. Copying works live (23 Dec 2026). The daily job's own start at 20:00 UTC has not been seen.
17. **The choice to keep a file has no date for older files.** Since 25 Dec 2026 the date and version are saved with the profile.
18. **An old file can stay after a new CV is read** without the box ticked. "Delete file" on the profile removes it.

### 4. Rule for sensitive details in CVs

Sensitive details: health, disability, religion, ethnic origin, political views, union membership, sex life or sexual orientation, genetic or biometric data. We also take care with criminal records, ID numbers, date of birth and photos.

1. We do not ask for them or need them.
2. We never use them for a score, a gap or a recommendation.
3. We ask people to leave them out, on the privacy page and next to the CV box.
4. A team member who sees them does not copy or share them.
5. If asked, we remove them and help add a clean CV.
6. We do not build a feature that looks for them without a new risk assessment.

**What the filter misses** goes to the AI provider, and can end up in work history, skills, quoted lines, the assistant's summary or a saved chat. The stored file is never filtered. The filter does not store or use what it finds.

**For the lawyer:** does the filter fit rule 6? The warning is next to the consent box, not part of the consent. Is that enough?

### 5. Questioning a score

**How a score is made:** 40% skill match and 60% baseline test. For written answers, AI says which points of a fixed list are covered, and our code checks this and adds them up. Window changes and pastes do not change it.

1. The learner writes on the contact page, chooses "Learner question", and gives the role, the test date and what looks wrong.
2. The project owner checks that the message comes from the account's email address.
3. A person who did not write the test looks at the questions, answers, rubric and counts, and judges written answers on quality.
4. They keep the score, correct it or offer a new test.
5. We reply within one month with the decision and the reason.
6. If the learner disagrees, a second person looks. We also say they can complain to a data protection authority.
7. We write down the date, decision and reason.

**Missing:** a button in the app, a tool to change a score (today a careful manual change in the database), a named reviewer, and a lawyer's answer on whether the score is an automated decision with a serious effect.

### 6. Cookies and browser storage

From our code and installed packages, checked again on 25 Dec 2026. Not yet compared with a live browser.

#### Cookies

| Name | Set by | Purpose | How long |
|---|---|---|---|
| `__Secure-neon-auth.session_token` | Neon Auth | Keeps the person signed in | Not confirmed: Neon's server sets it, not the package |
| `__Secure-neon-auth.local.session_data` | Neon Auth, in our app | Signed copy of the session details, to ask Neon less often | 5 minutes, or less if the session ends sooner. Then renewed. We keep the default |
| `__Secure-neon-auth.session_challenge` | Neon Auth | Completes the Google sign-in | Not confirmed: Neon's server sets it |
| `__Secure-obhash-cv-consent` | Our server, before a profile is saved | Proof of CV consent: version, time and signature. Not readable by the page, sent only to `/api` | Up to 24 hours. Removed at the first profile save, "Delete CV data" or "Delete my CV and data", not by signing out |
| `__Secure-obhash-cv-keep` | Our server, when a CV file is uploaded | Proof of the choice to keep the file: version, time and signature. Not readable by the page, sent only to `/api` | Up to 24 hours. Removed at the next profile save with that file, "Delete CV data" or "Delete my CV and data" |
| Starting with `KP_` | BotID | Its server code reads them. Its scripts load only when someone sends the contact form, never on other pages or in local development. Whether the basic check sets them is not confirmed | Not confirmed |
| None expected | Vercel Web Analytics | Vercel says it uses no third-party cookies and a hash of the request | Session dropped after 24 hours, says Vercel |

Google sets its own cookies on its sign-in pages.

#### Browser storage

| Key | Where | What it holds | Cleared by |
|---|---|---|---|
| `obhash-learner` | localStorage | Copy of the profile, CV details, skills, results, older samples not yet moved to the account, settings, account ID and a version mark | Signing out, closing the account or deleting data. The key stays, with empty values |
| `better-auth.message` | localStorage | Tells other tabs about a session change. Signing out writes it, without details. If the session token changes while a page is open, the package writes the session and user details here, until the next message | Signing out replaces it. "Delete my CV and data" and closing the account clear it |
| `obhash-assistant` | sessionStorage | The last 40 assistant messages | A new chat, signing out, the end of the session, closing the account or deleting data |
| `obhash-onboarding-2` | sessionStorage | Unfinished sign-up answers, with CV details | Finishing onboarding, signing out, the end of the session, closing the account or deleting data |
| `obhash-cv-draft` | sessionStorage | Unsaved CV builder changes, without contact details | Signing out, the end of the session, closing the account or deleting data |
| `obhash-tab-owner` | sessionStorage | Which account the data in this tab belongs to | Signing out, the end of the session, or replaced when another account signs in |
| `obhash-test-integrity-` and the session id | sessionStorage | Window and paste counts | Submitting the test, deleting data, closing the account, or closing the tab |
| `obhash-test-flags-` and the session id | sessionStorage | Numbers of the questions flagged for review | Submitting the test, deleting data, closing the account, or closing the tab |
| Service worker `/sw.js`, with a push subscription | Browser | Shows study reminders. It caches nothing | Turning reminders off, signing out or deleting data ends the subscription. The worker stays |

Our code and these packages use no IndexedDB. The scripts that Vercel serves for visit statistics and the bot check are not in the packages, so only a live browser can show what they store.

localStorage stays until cleared. sessionStorage normally ends with the tab. `obhash-webcam` and `obhash-webcam-ok` are no longer written; an old tab can hold them, always `0`.

**Still to decide:** whether analytics and the bot check need consent (G20). The rest looks necessary for the service.

### 7. Privacy request steps

**Contact:** the project owner; no backup yet. Requests arrive as contact messages and the email alert is not on yet, so check at least once a week.

1. **Log it:** the date, what the person wants, and the due date one month later.
2. **Check who it is:** prefer the account's email address. Ask for more only if there is real doubt, and not for an ID document by default.
3. **Do it:** see the table.
4. **Reply within one month.** If we refuse, say why and that they can complain to a data protection authority. A hard case can take two more months, if we say so in the first month.
5. **Close it:** set `handledAt` on the message and note the result.

| Request | What to do |
|---|---|
| Copy of data | Point to "Export my data" in Settings. Add by hand sign-in sessions and messages from another email address. For chats in BigQuery, take the request numbers and `textTable` from the person's `AiRequestLog` rows and look them up there (not tried yet). If the list of files could not be made, ask them to try later |
| Correction | In the app: profile, skills and CV details. We correct the rest by hand |
| Deletion | Ask them to use "Delete my CV and data" and reload OBHASH on other devices. Then remove the sign-in account (steps not tested) and contact messages by hand, and check that nothing came back. The daily job erases chats from BigQuery |
| Withdraw CV consent | "Delete CV data" on the profile page, or by hand if it is not shown |
| Object or limit | Stop that use, or explain why not. Closing the account stops most use. **Saved chats:** the switch in Settings. **Basic facts:** the same switch removes the account ID, but rows are still added (known gap 13) |
| Question a score | Record 5 |

Backups may hold deleted data for a time: up to 14 days in BigQuery, not confirmed elsewhere (G16).

### 8. Review of the fields we collect

| Field | Needed? | Why, or what to do |
|---|---|---|
| Name, email | Yes | Shown in the app; sign-in and matching requests |
| Photo from Google | Optional | The header of the public pages shows it. The app works without it. Decide whether to keep it |
| Status, education, weekly hours | Yes | Planning and advice |
| Language | No | Always "en". Consider dropping it |
| Target role, skill order, skills | Yes | Basis of the gaps |
| CV headline, jobs, education, skills | Mostly | Advice. The assistant no longer gets the list of employers |
| CV location | No | Not read since 23 Dec 2026. Older values stay until removed |
| CV certifications and languages | Doubtful | Shown on the profile only. Consider dropping both |
| Original CV file | Optional | Only for downloading again. Files from before the separate choice are still stored |
| Name, religion, date of birth, address, parents' names and ID numbers in CV text | No | Removed before AI where we find them (known gap 7) |
| Test answers | Yes | Needed for the score and for questioning it |
| Old test sessions | No, after a while | They repeat the answers. Delete some time after submission |
| Window and paste counts | Yes | Counts only |
| Webcam value | No | No longer saved. Older results still hold it |
| Consent, age and closing dates | Yes | Proof of what the person chose |
| Contact form fields | Yes | Needed to answer |
| Saved assistant chats | Useful | They show bad answers. Learners can switch them off |
| Basic facts about AI requests | Yes. Account ID doubtful | The ID lets us export and erase chats. Consider dropping it once the chat has expired |
| Visit statistics | Useful | Wait for the lawyer's answer |

### 9. Legitimate-interest check for AI request logging

**Draft of 23 Dec 2026. A lawyer must confirm it before we rely on it.** Saving starts without asking, so we have to show that our reason is fair.

| Question | Saved assistant chats | Basic facts about AI requests |
|---|---|---|
| **Purpose** | Find wrong or unhelpful answers | See failures, speed and use |
| **Why needed** | Counts do not show that an answer was wrong | Without them we would not notice faults |
| **With less?** | Perhaps a smaller sample, or asking first. Not tried. The owner decided on 23 Dec 2026 to keep saving on by default | Perhaps without the account ID, but then we could not find a person's rows |
| **What learners expect** | Many would not expect it, and some are 16 or 17. Chats can hold worries or private details. We have to tell them | Low impact, but the ID links rows to an account |
| **Safeguards** | A notice at all times. A switch that stops saving and erases chats. The filter. No account ID in BigQuery. 60 days. No CV-reading text. Closed accounts are not copied | No words. In the export while linked. The ID goes with the switch or "Delete my CV and data" |
| **Weak points** | Known gaps 11, 12, 14 and 15 | Known gap 13. The 12-month limit is not automatic |
| **Result (draft)** | Fair only with the notice, the switch and the short limit. Never for scores, adverts or AI training | Fair. Still build the automatic limit |

**Ask the lawyer:** may we save chats by default at ages 16 and 17? What about sensitive details in a chat, which legitimate interest alone does not cover? Are the notice and the privacy page clear enough?

## Sources

[GDPR full text](https://eur-lex.europa.eu/eli/reg/2016/679/oj). Check it again before a public claim. The full plan with test results is in git history: `git show b305d6f:obhash/docs/gdpr-plan.md`.
