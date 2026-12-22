# GDPR plan

How OBHASH will handle personal data to the GDPR standard: what is decided, what we build for the MVP, and what waits. Updated 22 Dec 2026.

**The MVP work was approved and built on 22 Dec 2026.** It is not committed or deployed yet. The "Before" column describes the app before that work. The G numbers point to the GDPR table in [compliance-checklist.md](compliance-checklist.md), which holds the current status of each item. This is a working plan, not legal advice.

## Why we do this

We do not offer OBHASH in the EU for now. We follow GDPR as our own standard, because learners trust us with their CVs and scores, and investors will ask how we protect them.

## Where we stand

| | Done | Started | Not started or to check |
|---|---|---|---|
| Before the MVP work | 1 of 20 | 7 of 20 | 12 of 20 |
| Now, 22 Dec 2026 | 1 of 20 | 16 of 20 | 3 of 20 |

17 of 20 items (85%) are done or started, and 1 (5%) is fully done.

- **Done:** G7
- **Started:** G1, G2, G3, G4, G5, G6, G8, G9, G10, G11, G12, G15, G16, G17, G18, G20
- **To check:** G13, G14, G19

We expected six items to be done. Five of them are only started, because we found gaps while writing the documents:

| Item | Why it is not done |
|---|---|
| G2 Consent | A page left open on another device can save old CV details back after consent is withdrawn |
| G3 Minimum age | The server records the answer but does not enforce it, and a lawyer has to check the rules |
| G6 Copy of data | The export leaves out sign-in session records and uploaded CV files that were never saved |
| G12 Only what we need | The name is no longer sent to the assistant's AI model, but the field review found more to remove |
| G15 Record of data | The record is a draft with open facts, and no lawyer has checked it |

**What we could tell investors before this work:** "We have a GDPR plan covering all 20 items on our checklist. One is done and seven are started."

**What we can tell them once this work is released:** "17 of the 20 GDPR items on our checklist are done or in progress: one is done and 16 are started. Fixing the known gaps, legal review and automatic deletion come next."

Do not say "80% GDPR compliant". There is no such measure, and an investor's lawyer may ask for proof.

## Decisions

| # | Question | Decision | Covers |
|---|---|---|---|
| 1 | Do we offer OBHASH in the EU? | Not for now. We look at an EU representative and data protection officer again if that changes | G19 |
| 2 | Minimum age | 16 | G3 |
| 3 | How long we keep data | 24 months for inactive accounts and 12 months for contact messages. This is our policy, but nothing is deleted automatically yet | G11 |
| 4 | Who answers privacy requests | The project owner. **Open:** a second person as backup | G10 |
| 5 | Legal basis for each use of data | First draft below. A lawyer checks it later | G1 |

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
| Page visit statistics | Improving the site | Our legitimate interest, unless the lawyer says consent is needed |

## MVP: code

All seven tasks are built. The gaps that remain are listed under "Known gaps" in [gdpr-records.md](gdpr-records.md).

| # | Task | Before | Done when | Status | Covers |
|---|---|---|---|---|---|
| 1 | Close the account | Settings can delete the profile, CV, skills, answers and scores, but there is no way to close an account | Step 1 under "How account deletion will work" is in place | Built | G8 |
| 2 | Make CV deletion reliable | If deleting a file fails, the app only logs it and reports success. A CV uploaded in onboarding and never saved to a profile can stay in storage | Every file in the person's CV folder is deleted, plus any older file saved outside it. If that fails, the person is told and can try again | Built | G8 |
| 3 | Export everything | The download covers only data held in the browser | It also has the saved profile, skills, results, test sessions, sign-in details and contact messages. The CV file can be downloaded too | Built, with small parts left out | G6 |
| 4 | Record consent | We save only yes or no | We save the date and the wording version. "Delete CV data" on the profile page also withdraws consent, which it did not do before | Built. An old open page can undo it | G2 |
| 5 | Send less to AI models | The assistant sends the learner's name with every message | The name is no longer sent. We review the other fields we keep | Built, and reviewed in the records | G12 |
| 6 | Age check | None. Onboarding asks for the CV first | People confirm they are 16 or older before they add a CV. Existing learners are asked once | Built. Not enforced by the server | G3 |
| 7 | Update the privacy page and terms | No legal basis, rights, time limits or minimum age | They are added, and the text matches what the app really does | Written, not reviewed by a lawyer | G3, G5 |

**Database:** tasks 1, 4 and 6 needed five new columns. They were added to the production database on 22 Dec 2026 and confirmed. No existing data was changed.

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
3. Sign in with Google and try closing, reopening, exporting and deleting with a test account.
4. Commit and deploy when you are happy.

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
| 1 | Hard delete (step 2 above). Also stop another signed-in browser from saving deleted data back | G8 |
| 2 | A daily job that applies the 24 and 12 month limits and warns people first. Until it runs, the privacy page must not say that old data is deleted automatically | G11 |
| 3 | An email alert when a contact message arrives, without the message text. It needs an email service | G10 |
| 4 | Data agreements with Neon, Vercel and each AI model provider, with confirmation that none of them train on our data. Ask the AI Gateway to skip providers that do | G13 |
| 5 | Safeguards for data leaving the EU. Our database is in Singapore | G14 |
| 6 | An access review, a backup test and a security test. Decide how deleted data leaves the backups | G16 |
| 7 | Legal review of the privacy page, legal basis, risk assessment and analytics | G1, G5, G9, G18, G20 |

Keep the footer badge as "Working towards GDPR" until no checklist item is Missing or To check and a lawyer has reviewed the result.
