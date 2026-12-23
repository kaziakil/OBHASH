# GDPR plan

How OBHASH will handle personal data to the GDPR standard: what is decided, what we build for the MVP, and what waits. Updated 23 Dec 2026.

**The MVP work was approved and built on 22 Dec 2026.** A second round of fixes followed on 23 Dec 2026. AI request logging was built the same day. All three went live on 23 Dec 2026. See "Second round" and "AI request logging". A third round, on private details, consent and collecting less, was built the same day but is not live yet. See "Third round". Study reminders were built on the same day but are not live yet: they add two tables, and the privacy page, export and deletion already cover them. The "Before" column describes the app before the MVP work. The G numbers point to the GDPR table in [compliance-checklist.md](compliance-checklist.md), which holds the current status of each item. This is a working plan, not legal advice.

## Why we do this

We do not offer OBHASH in the EU for now. We follow GDPR as our own standard, because learners trust us with their CVs and scores, and investors will ask how we protect them.

## Where we stand

| | Done | Started | Missing, not started or to check |
|---|---|---|---|
| Before the MVP work | 1 of 20 | 7 of 20 | 12 of 20 |
| Now, 23 Dec 2026 | 1 of 20 | 16 of 20 | 3 of 20 |

17 of 20 items are done or started, and 1 of those is fully done. The totals did not change in the second round, the third round or with AI request logging: each started item still has something left.

- **Done:** G7
- **Started:** G1, G2, G3, G4, G5, G6, G8, G9, G10, G11, G12, G15, G16, G17, G18, G20
- **Missing:** G13. We tested it on 23 Dec 2026, and our AI models have no agreement against training on our data
- **To check:** G14, G19

We expected six items to be done. Five of them are only started, because we found gaps while writing the documents:

| Item | Why it is not done |
|---|---|
| G2 Consent | The server now checks its own record, but the choice to keep a file is not recorded with a date, and nobody has checked the text |
| G3 Minimum age | The server now enforces the answer, but it is only the person's own word, and a lawyer has to check the rules |
| G6 Copy of data | The export leaves out sign-in session records and saved chats that are already in Google BigQuery |
| G12 Only what we need | Location is no longer read, the webcam value is no longer saved, and names, employers and labelled private details are mostly kept from the AI. Old test sessions and a few choices are left |
| G15 Record of data | The record is a draft with open facts, and no lawyer has checked it |

**What we could tell investors before this work:** "We have a GDPR plan covering all 20 items on our checklist. One is done and seven are started."

**What we can tell them:** "17 of the 20 GDPR items on our checklist are done or in progress: one is done and 16 are started. Our biggest open problem is that the AI models we use have no agreement against training on our data, so we have to choose others. Supplier agreements, legal review and automatic deletion come next."

Do not turn these counts into a percentage or say "GDPR compliant". There is no official measure, and an investor's lawyer may ask for proof.

## Decisions

| # | Question | Decision | Covers |
|---|---|---|---|
| 1 | Do we offer OBHASH in the EU? | Not for now. We look at an EU representative and data protection officer again if that changes | G19 |
| 2 | Minimum age | 16 | G3 |
| 3 | How long we keep data | 24 months for inactive accounts, 12 months for contact messages and 12 months for basic facts about AI requests. This is our policy, but nothing is deleted automatically yet. Saved assistant chats: 60 days, which BigQuery applies itself | G11 |
| 4 | Who answers privacy requests | The project owner. **Open:** a second person as backup | G10 |
| 5 | Legal basis for each use of data | First draft below. A lawyer checks it later | G1 |
| 6 | Must we ask before saving assistant chats? | No. Decided on 23 Dec 2026: they stay saved by default, with a switch to turn it off. A lawyer still has to check this, above all for ages 16 and 17 | G1 |
| 7 | Do we build automatic deletion of old data now? | Not yet. Decided on 23 Dec 2026, because deleted data cannot be brought back. The limits in decision 3 stay our policy | G8, G11, G12 |

**About decision 4:** people may ask us what data we hold about them, or ask us to correct or delete it. GDPR gives us one month to answer. So one person has to read the contact messages, and a second person has to cover when they are away.

### Legal basis, first draft

| Data | Why we use it | Legal basis |
|---|---|---|
| Name, email and photo from Google | Sign-in | Needed to provide the service |
| Profile, target role and skills | Gap report and learning path | Needed to provide the service |
| Test answers and scores | Readiness score | Needed to provide the service |
| CV text and file | Finding skills and filling in the profile | Consent, which people can withdraw |
| Tab switches and pastes during tests | Keeping scores fair | Our legitimate interest in fair tests |
| Contact messages | Answering people | Our legitimate interest in answering them |
| Saved assistant chats, on by default with a switch-off | Finding bad answers and improving OBHASH | Our legitimate interest, not consent |
| Basic facts about AI requests | Seeing faults, speed and use | Our legitimate interest |
| Page visit statistics | Improving the site | Our legitimate interest, unless the lawyer says consent is needed |

## MVP: code

All seven tasks are built. The gaps that remain are listed under "Known gaps" in [gdpr-records.md](gdpr-records.md).

| # | Task | Before | Done when | Status | Covers |
|---|---|---|---|---|---|
| 1 | Close the account | Settings can delete the profile, CV, skills, answers and scores, but there is no way to close an account | Step 1 under "How account deletion will work" is in place | Built | G8 |
| 2 | Make CV deletion reliable | If deleting a file fails, the app only logs it and reports success. A CV uploaded in onboarding and never saved to a profile can stay in storage | Every file in the person's CV folder is deleted, plus any older file saved outside it. If that fails, the person is told and can try again | Built | G8 |
| 3 | Export everything | The download covers only data held in the browser | It also has the saved profile, skills, results, test sessions, sign-in details and contact messages. The CV file can be downloaded too | Built. The second round added answers in words and a list of stored CV files. Small parts are left out | G6 |
| 4 | Record consent | We save only yes or no | We save the date and the wording version. "Delete CV data" on the profile page also withdraws consent, which it did not do before | Built. The second round stops an out-of-date page from undoing it | G2 |
| 5 | Send less to AI models | The assistant sends the learner's name with every message | The name is no longer sent. We review the other fields we keep | Built, and reviewed in the records. The second round also removed employers | G12 |
| 6 | Age check | None. Onboarding asks for the CV first | People confirm they are 16 or older before they add a CV. Existing learners are asked once | Built. Enforced by the server since the second round | G3 |
| 7 | Update the privacy page and terms | No legal basis, rights, time limits or minimum age | They are added, and the text matches what the app really does | Written, not reviewed by a lawyer | G3, G5 |

**Database:** tasks 1, 4 and 6 needed five new columns. They were added to the production database on 22 Dec 2026 and confirmed. No existing data was changed.

## Second round, 23 Dec 2026

The owner asked for everything that can be built without deleting data. This code went live on 23 Dec 2026 and needed no database change.

| # | What changed | What is left | Covers |
|---|---|---|---|
| 1 | The server refuses a save from an out-of-date page after data was deleted or CV consent changed. The page then loads the saved copy | Tabs opened before the release are not covered until they are reloaded. The reload drops the last unsaved change, and the notice says so | G2, G8 |
| 2 | The server needs a confirmed age for profile saving, new tests, the assistant, CV reading and CV upload | It is still only the person's own word. A test that is already running can be continued without it | G3 |
| 3 | CV reading and the assistant need sign-in and an open account. AI errors are logged by type and status only | Access review, backup test and security test | G16 |
| 4 | New consent text, dated when "Read my CV" is pressed. People with an undated or older consent are asked again: agree, or delete the CV data. An out-of-date page cannot record consent: it loads the saved copy, and the person tries again | During sign-up there is no saved profile yet, so the date is saved at the end. After a future text change, a tab left open would record the new version while showing the old text | G2 |
| 5 | A warning about sensitive details next to the CV box | Nothing finds or removes them | G4 |
| 6 | The full name is taken out of CV text where we find it. Location is not read any more. The assistant does not get the list of employers | Older saved locations stay until the learner removes them. Only the sign-in name is looked for. An employer can still be in the headline or a message | G12 |
| 7 | A CV file is stored only after reading worked. A replaced file is deleted after the new profile is saved. "Delete CV data" also shows when only a consent or a file is left | A file uploaded but never saved, or a replaced file that could not be deleted, stays until the person deletes their data | G8, G12 |
| 8 | Learners can remove any wrong detail read from the CV: headline, location, jobs, education, skills, certificates and languages | Nothing | G7 |
| 9 | The export has questions and answers in words, and every stored CV file, or a note if the file storage cannot be reached | Session records and saved chats in BigQuery | G6 |

**How it was tested, 23 Dec 2026, all with made-up data:**

| What | Result |
|---|---|
| Server routes | 45 of 45 passed |
| Browser saving code, against the real routes and a temporary local database | 23 of 23 passed |
| Other browser code | 5 of 5 and 3 of 3 passed |
| Screens, on a simulated page | 8 of 8 passed |
| Type check, lint and a separate production build | No errors |
| Check of the screens in Chrome | Partly done. The CV consent question and the privacy page display properly, also in a narrow window. The new parts of the profile and CV pages are not checked, because the question covers them until the owner answers it. Two styling faults (a missing button border, missing list bullets) were fixed in the code afterwards and not looked at again |
| Real file storage, real AI models, real sign-in and a screen reader | Not tested |

Testing and review found 14 bugs, which are fixed. One of them let an old open page bring withdrawn CV details back.

**What we found about AI providers:** on 23 Dec 2026 we asked Vercel AI Gateway to use only providers that do not train on our data. It refused all three of our models. The setting for no storage needs a paid Vercel plan, and we are on the free Hobby plan. So neither setting is on. **Open decision for the owner:** choose other models, which will probably cost money (G13).

## Third round, 23 Dec 2026

The owner asked for privacy by design, consent and protection of personal details. This code is built and tested locally. **It is not live yet.** It needs no database change and deletes no old data.

| # | What changed | What is left | Covers |
|---|---|---|---|
| 1 | Emails, links, phone and ID numbers, full names and labelled private lines (religion, date of birth, address, parents' names, blood group and so on) are removed before an AI company gets the text. This covers CV text, in the browser and again on the server, the learner's messages with the chat history, and the CV part of the summary. Saved chats use the same filter | Best effort. Single names in chats, facts without a label, other people's names and addresses over several lines can stay in | G4, G12 |
| 2 | The server checks its own record of the consent before it reads or stores a CV | Nothing | G2 |
| 3 | During sign-up, the consent is kept in a signed cookie for up to 24 hours. The first profile save copies the real date and wording version | Someone who never finishes sign-up has no lasting record. After 24 hours, or in another browser, they are asked again | G2, G20 |
| 4 | The page sends the wording version it showed. An unknown version is refused, with a message to reload | Nothing | G2 |
| 5 | Keeping the original file is a separate, optional box that is not ticked. New wording version "2026-12-23-b". People who agreed to "2026-12-23" are not asked again, because that text covered more | The choice is not recorded with a date. A file kept earlier stays when a new CV is read without the box, until the learner presses "Delete file" on the profile. A lawyer checks the text | G2, G12 |
| 6 | The webcam value is no longer sent, saved or shown | Older results still hold it | G12 |
| 7 | Switching off saved chats also removes the account ID from the existing records of AI requests. New ones are saved without it | The records stay. For people who switched off before this round, the next AI request clears the ID from older records | G12 |

**Test you can repeat:** `npm run check:private` checks 50 example texts and some very long ones. All passed on 23 Dec 2026. It does not test the name filter. The manual steps are C1.4 to C1.7 and F2.23 to F2.28 in [qa-test-plan.md](qa-test-plan.md).

## AI request logging, 23 Dec 2026

The new code saves basic facts about every AI request. It also saves the learner's newest assistant message and the reply, unless they switch this off. The specification and tests are in [ai-logging-plan.md](ai-logging-plan.md). **It is live since 23 Dec 2026**, and chat text is being saved. No lawyer has reviewed this yet. Copying to the real BigQuery works. Erasing from it is not tested.

| What was built | What is left | Covers |
|---|---|---|
| A notice in the assistant, a switch in Settings and new text on the privacy page | A lawyer checks the legitimate-interest draft, above all for ages 16 and 17 | G1, G3, G5 |
| Name, emails, phone numbers and links are removed before saving. The third round added ID numbers and labelled private lines | This is best effort. Private details can stay in | G4, G12 |
| Chats are kept for 60 days in Google BigQuery in Singapore | Basic facts have a 12-month limit on paper only. The 60-day expiry date is set on the real table, but no table has expired yet | G11 |
| Switching off, or "Delete my CV and data", erases saved chats | BigQuery takes a day or more, then keeps erased data recoverable for up to 14 days. "Delete CV data" does not erase chats | G8 |
| The export has the basic facts and the chats not yet copied | Chats in BigQuery are looked up by hand. Nobody can switch off basic facts in the app, but since the third round the switch removes the account ID from them | G6 |
| Google Cloud is a new supplier. We use no Google key file | No agreement or legal review. The data is in a personal Google project | G13, G14 |

## MVP: documents

First drafts of all six are in [gdpr-records.md](gdpr-records.md). No lawyer has reviewed them.

| # | Document | Covers |
|---|---|---|
| 1 | A record of the data we hold: what, why, where, who can see it and for how long | G15 |
| 2 | A breach plan: who does what, including telling the regulator within 72 hours when required | G17 |
| 3 | A first risk assessment (DPIA). We score young people and track tab switches and pastes, so we probably need one | G18 |
| 4 | A rule for sensitive details in CVs, such as health, religion or union membership | G4 |
| 5 | How a learner can question a score and have a person look at it | G9 |
| 6 | A list of our cookies and browser storage | G20 |

## Build session: what was approved

This section is the record of the first round, as it was on 22 Dec 2026.

**Result on 22 Dec 2026:** items 1 to 10 are built or written. The production database has the five new columns.

**Checked in Chrome** at `localhost:3000`, signed in as the owner, with saving blocked so no real data changed: the age screen, the full export, the close and delete dialogs with their error messages, "Delete CV data", the closed-account page, the privacy page and the terms. Keyboard focus moved to the right place on each new screen.

**Fixed after the first build:** a second signed-in browser could save deleted data back when it was opened. It now clears its old copy.

**Not checked:** a real close, reopen and delete with a real sign-in, deleting real files from storage, phone-size screens, and the automated accessibility scan on the new screens.

The project owner approved this scope on 22 Dec 2026, including the change to the production database. Claude built it one task at a time, using separate agents for building, documents and testing. The lists below are the scope as it was approved.

### What will change

| Order | Work | What you will see | Main places in the code |
|---|---|---|---|
| 1 | Five new columns on `LearnerProfile`: close date, consent date, consent wording version, consent withdrawn date, age confirmed date | Nothing | `prisma/schema.prisma` and one new migration |
| 2 | Close and reopen an account | A "Close my account" button in Settings, and a "Your account is closed" page with Reopen, Download, Delete and Sign out | Settings, a new API route, and the checks in the profile, test and CV file routes |
| 3 | Reliable CV deletion | An error message if a file could not be deleted | Profile and CV file routes, profile page |
| 4 | Full export | The download in Settings also holds account data, with a link for the CV file | Settings, a new API route |
| 5 | Consent record | "Delete CV data" also withdraws consent | Profile saving, profile page |
| 6 | No name sent to the assistant's AI model | The assistant may no longer know the learner's name. The greeting in the app stays | Assistant panel and route |
| 7 | Age check | One "I am 16 or older" screen before onboarding. Existing learners see it once | Onboarding, app layout |
| 8 | Privacy page and terms | New text on legal basis, rights, time limits, minimum age and cookies | `/privacy`, `/terms` |
| 9 | The six documents listed above, as first drafts | One new file, `docs/gdpr-records.md` | `docs/` |
| 10 | Update the checklist and this plan | Statuses match what was really built and tested | `docs/` |

### Choices already made, so no questions are needed

- The project owner is named as the contact for privacy requests in the documents, by role and not by name. The privacy page points to the contact page.
- The privacy page says the 24 and 12 month limits are planned and not automatic yet.
- The new screens use the app's current design and follow the same accessibility rules.
- If a task turns out to be blocked or risky, it is skipped, the reason is written down, and the next task starts.

### What will not happen

- No change to the production database except adding the five new empty columns. No existing data is changed or removed.
- No deleting of real user data or real CV files.
- No commit, push or deploy. All changes stay in the working folder for review.
- No hard delete, automatic clean-up, email alerts, new paid services or supplier agreements.
- No claim of being "GDPR compliant" anywhere.

### How it will be checked

- Type check, lint and a production build.
- The database change runs on a temporary local database first. Close, reopen, export, consent and delete are tested there too.
- Production gets the change only if that works, the change only adds empty columns, and no other change is waiting. We check it again afterwards.
- After the build, Claude opens `http://localhost:3000` in the owner's own Chrome, never in headless Chrome, and checks each new screen, by keyboard too. Close, delete and other actions that change data are not run on a real account. If Chrome is signed out, the signed-in screens are checked with a made-up learner instead.

### What you do afterwards

1. Read the summary and review the changes.
2. You do not need to update the production database. The five new columns are already there.
3. Answer the CV consent question on the owner's account, then check the profile and CV pages in Chrome. After that, sign in with Google and try closing, reopening, exporting and deleting with a test account. The steps are F1.5, F1.6 and F2.5 to F2.15 in [qa-test-plan.md](qa-test-plan.md).
4. Done on 23 Dec 2026: everything is deployed. For AI request logging, finish the open steps in F4 of the QA plan, above all erasing (F4.6, F4.7 and F4.9).

## How account deletion will work

For the MVP we built step 1 only. Step 2, the hard delete, is postponed.

| Step | When we build it | What happens |
|---|---|---|
| 1. Close | MVP, built | The person chooses "Close my account" in Settings. We save the date in the new column `deletionRequestedAt`, sign them out and stop using their data. Nothing is deleted. They can sign in again to reopen the account |
| 2. Delete | Later | After a grace period, such as 30 days, we delete that person's rows, CV files and sign-in account. Other people's data and the tables themselves are not touched |

**For step 1**

- **Column name:** `LearnerProfile` already has a `status` column for student, graduate and so on, so this needs a different name.
- **Message to show:** "Your account is closed. We have stopped using your data, but we still store it. Sign in again to reopen your account." Do not mention 30 days until step 2 is running, because nothing would be deleted then.
- **Keep today's delete button:** "Delete my CV and data" really deletes the profile data. Closed accounts should be able to use it too.
- **Block closed accounts on the server:** profile saving, tests and CV uploads must refuse a closed account, not only hide the pages.
- **Browser data:** signing out clears learning progress, portfolio samples and settings, which are kept only in the browser. Warn people before they close the account.

**For step 2**

- **Sign-in account:** check that our Neon Auth setup allows deleting a user.
- **Related data:** skills, test results and test sessions are already set to be deleted with the profile. CV files, the sign-in account and contact messages need their own steps.
- **Simple start:** a named person can check for due accounts each week and delete them by hand. In that case, tell people "within 40 days", not "after 30 days".

G8 stays 🟡 Partly after step 1, because the data is still in our database. Until step 2 exists, someone who asks us to erase everything needs it done by hand, normally within one month.

## Later

| # | Task | Covers |
|---|---|---|
| 1 | Hard delete (step 2 above). It waits because the owner decided against automatic deletion for now (decision 7) | G8 |
| 2 | A daily job that applies the 24 and 12 month limits, also to basic facts about AI requests, and warns people before an account is deleted. It waits for the same reason. Until it runs, the privacy page must not say that old data is deleted automatically | G11 |
| 3 | An email alert when a contact message arrives, without the message text. It needs an email service | G10 |
| 4 | Choose AI models whose providers agree not to train on our data, probably paid ones, and turn on the setting. Then accept data agreements with Neon, Vercel, Google Cloud and each AI provider. **Do this first:** it is the biggest open risk | G13 |
| 5 | Safeguards for data leaving the EU. Our database and the saved chats in BigQuery are in Singapore | G14 |
| 6 | An access review, a backup test and a security test. Decide how deleted data leaves the backups | G16 |
| 7 | Legal review of the privacy page, legal basis, consent text, rules for ages 16 and 17, risk assessment, analytics and the legitimate-interest check for AI request logging | G1, G2, G3, G4, G5, G9, G18, G20 |
| 8 | Score written answers on quality, not length. Name a score reviewer, a backup for privacy requests and the breach roles | G9, G10, G17 |
| 9 | Delete old test sessions and the webcam value in older results, and compare the cookie list with a live browser | G12, G20 |
| 10 | Add the registered name and address | G5, G15 |
| 11 | Record the choice to keep a CV file, with a date | G2, G12 |

Keep the footer badge as "Working towards GDPR" until no checklist item is Missing or To check and a lawyer has reviewed the result.
