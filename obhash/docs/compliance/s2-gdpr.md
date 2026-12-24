# S2: GDPR

GDPR is not finished. Of the 20 items, 1 is done, 16 are partly done and 3 are open. Updated 23 Dec 2026. This is a working file, not legal advice.

This file has four parts: decisions and what is left, the status of each item (G1 to G20), the records (data we hold, breach plan, risks, privacy requests), and sources.

**What we can say:** "Working towards GDPR". Never "GDPR compliant", and no percentage. This stays until no item is Missing or To check and a lawyer has reviewed the result.

## Built

| Round | What it added | Live? |
|---|---|---|
| First, 22 Dec 2026 | Close and reopen an account, reliable CV deletion, full export, consent record, age check, privacy page and terms, first drafts of the records | Yes |
| Second, 23 Dec 2026 | Server checks for age, sign-in and out-of-date pages. New consent text. Name and employers kept from the AI where we find them | Yes |
| AI request logging, 23 Dec 2026 | Basic facts about each AI request, and saved chats with a switch to turn them off. See [ai-logging-plan.md](../technical/ai-logging-plan.md) | Yes |
| Third, 23 Dec 2026 | Private details removed before AI gets a text, consent checked on the server, a separate choice to keep the CV file, no webcam value | **Not yet** |
| Study reminders, 23 Dec 2026 | Two new tables, covered by the privacy page, export and deletion | **Not yet** |

To repeat the test of the private-details filter, run `npm run check:private`.

## Decisions

| Question | Decision |
|---|---|
| Do we offer OBHASH in the EU? | Not for now. We follow GDPR as our own standard |
| Minimum age | 16 |
| How long we keep data | 24 months for inactive accounts, 12 months for contact messages and for basic facts about AI requests, 60 days for saved chats. Only the 60 days is automatic |
| Automatic deletion of old data | Not built for now, because deleted data cannot be brought back. The privacy page must not say it happens automatically |
| Who answers privacy requests | The project owner, within one month. A backup person is still needed |
| Saving assistant chats | On by default, with a switch to turn it off. A lawyer has to check this, above all for ages 16 and 17 |
| Legal basis for each use of data | First draft in record 1. A lawyer has to check it |

## Deleting an account

1. **Close: built.** The person closes the account in Settings. We stop using the data but keep it, and they can sign in again to reopen it. "Delete my CV and data" still works on a closed account.
2. **Hard delete: not built.** After a grace period, such as 30 days, delete that person's rows, CV files, sign-in account and contact messages. First check that Neon Auth lets us delete a user. Don't mention 30 days to users until this runs.

Until step 2 exists, a request to erase everything is done by hand, normally within one month.

## Still to do

- [ ] **First, the biggest risk:** choose AI models whose providers agree not to train on our data. On 23 Dec 2026 all three of our models failed this test. Other models will probably cost money (G13).
- [ ] Accept data agreements with Neon, Vercel, Google Cloud and each AI provider, and check the safeguards for data in Singapore (G13, G14).
- [ ] Test study reminders (F3.4 to F3.8 in the QA plan), then put them and the third round live.
- [ ] Finish the manual tests with a real account, and test erasing chats from the real BigQuery. The steps are in [qa-test-plan.md](../planning/qa-test-plan.md) (G2, G3, G6, G7, G8).
- [ ] Get a legal review of the privacy page, legal basis, consent text, ages 16 and 17, risk assessment, analytics and AI request logging. Ask about an EU representative before we offer OBHASH in the EU (G1 to G5, G9, G18 to G20).
- [ ] Name a backup for privacy requests, a score reviewer and the breach roles. Add an email alert for contact messages (G9, G10, G17).
- [ ] Score written answers on quality, not length (G9).
- [ ] Build the hard delete and the time limits, once the owner agrees to delete data (G8, G11).
- [ ] Finish the review of the fields we collect and the export, and fill in the facts marked "Not confirmed" (G6, G12, G15).
- [ ] Delete old test sessions and the webcam value in older results (G12).
- [ ] Record the choice to keep a CV file, with a date (G2, G12).
- [ ] Do an access review, a backup test and a security test (G16).
- [ ] Compare the cookie list with a live browser (G20).
- [ ] Add the registered name and address (G5, G15).

## Status of each item

**Status:** ✅ Done · 🟡 Partly · ❌ Missing · 🔍 To check (nobody has tested it yet)

**Who:** Build = work in the code · Team = a decision, contract or process · Expert = a lawyer or an outside tester

A row is Done only when nothing is left to build, decide or review. The table describes the code that is live since 24 Dec 2026, including the third round.

| # | What we need | Article | Status | What is left | Who |
|---|---|---|---|---|---|
| G1 | A legal basis for each use of data | 6 | 🟡 Partly | A first draft is in the records and the privacy page. Assistant chats are saved by default, on the ground of legitimate interest and not consent. A lawyer has to check this and the rest | Expert |
| G2 | Clear consent where we rely on it, and an easy way to withdraw it | 7 | 🟡 Partly | The text now says that an AI company reads the CV and may keep it or train on it. We save the date when "Read my CV" is pressed, and ask again if the text changes. "Delete CV data" withdraws consent. An out-of-date page cannot record consent: it loads the saved copy first. The server now checks its own record before it reads or stores a CV. During sign-up the real date is kept in a signed cookie until the first save. The page sends the wording version it showed. Keeping the file is a separate box that is not ticked. Still open: that box is not recorded with a date, and someone who never finishes sign-up has no lasting record. Then get the text checked | Build, Expert |
| G3 | Rules for minors | 8 | 🟡 Partly | The minimum age is 16. The server now refuses profile saving, new tests, the assistant, CV reading and CV upload until the person says they are 16 or older. It is still only their own word. A lawyer has to check the rules for ages 16 and 17 | Expert |
| G4 | Special care for sensitive data | 9 | 🟡 Partly | A first rule is in the records. The privacy page and the CV screen ask people to leave these details out. A filter now removes labelled lines, such as religion, blood group or date of birth, before an AI company gets the text. It misses details without a label, so some can still reach an AI company (G13). Get the rule and the filter checked | Expert |
| G5 | A complete privacy notice | 13, 14 | 🟡 Partly | The page has the legal basis, rights, time limits, transfers, who is responsible and how to complain. It now says openly that AI companies may keep or train on what we send. It also covers saved assistant chats, basic facts about AI requests, what we remove before AI gets a text, the separate choice to keep a CV file, and the consent cookie. Add the registered name and address, name the AI companies, and get a legal review | Team, Expert |
| G6 | People can get a copy of all their data | 15, 20 | 🟡 Partly | The export has the saved profile, skills, results, test sessions, sign-in details and contact messages. It now also has the questions and answers in words for finished tests, and a list of every stored CV file. If the file storage cannot be reached, it says so instead of the list. It has the basic facts about AI requests and the chats not yet copied to BigQuery. Since 24 Dec 2026 it also has lesson progress, coach use, mock interviews, work samples and uplift reports. It leaves out sign-in session records and the chats already in BigQuery, which we look up by hand | Build |
| G7 | People can correct their data | 16 | ✅ Done | Profile and skills can be edited. Every kind of detail read from the CV can be removed on the profile page: headline, location, jobs, education, skills, certificates and languages. Reading a corrected CV replaces them. We correct anything else by hand when asked on the contact page | Build |
| G8 | People can delete everything | 17 | 🟡 Partly | Accounts can be closed, and CV deletion reports failures. The server now refuses an out-of-date page that tries to save deleted data back. This does not cover tabs opened before the release until they are reloaded, or a browser with an unsaved change from before it. A CV uploaded but never saved can stay in storage until the person deletes their data. Deleting data, or switching off saved chats, also erases them from BigQuery. That takes a day or more, and Google keeps erased data recoverable for up to 14 days. "Delete CV data" does not erase saved chats. The sign-in account and contact messages still need deleting by hand. The hard delete is not built, because the owner asked for no data deletion for now | Build |
| G9 | Safeguards for automated scoring | 22 | 🟡 Partly | A first process for questioning a score is in the records and on the privacy page. Name a reviewer, and ask a lawyer whether a score has a serious effect. Written answers are marked by AI against a fixed list since 24 Dec 2026. Compare its marks with a person's before employers can see scores | Build, Team, Expert |
| G10 | A working contact for privacy requests, answered within one month | 12 | 🟡 Partly | The project owner is the contact, and the steps are in the records. Name a backup and add an email alert, because nothing tells us when a message arrives | Build, Team |
| G11 | Data is not kept longer than needed | 5 | 🟡 Partly | The limits are set: 24 months for inactive accounts, 12 months for contact messages and 12 months for basic facts about AI requests. None of these is automatic yet: on 23 Dec 2026 the owner decided not to build deletion of old data for now. Saved assistant chats are deleted after 60 days. The real BigQuery table has that expiry date, but none has expired yet | Build |
| G12 | Collect only what we need | 5, 25 | 🟡 Partly | We have reviewed every field and acted on part of it. Full names of two or more words, contact details, ID numbers and labelled private lines are taken out of CV text and assistant messages where we find them. Location is no longer read, and the assistant no longer gets the name or the list of employers. An employer can still be in the CV headline. Saved chats hold only the newest message and reply, with the same details removed. All of this is best effort, so some can stay in. A CV file is kept only if the learner asks. The webcam value is no longer saved. Switching off saved chats also takes the account ID out of the basic facts about AI requests, but the facts stay. Still to do: delete old test sessions and the webcam value in older results, and decide on the Google photo and the language field | Build, Team |
| G13 | Contracts with companies that handle our data | 28 | ❌ Missing | We tested this on 23 Dec 2026 with made-up text. Vercel AI Gateway refused all three of our AI models when we asked for no training on our data: "No providers that disallow prompt training available". So Vercel has no agreement that they do not train on it. The setting for no storage needs a paid Vercel plan. Neither setting is on. The owner has to choose other models, probably paid ones. Then turn the settings on, and accept data processing agreements with Neon, Vercel, Google Cloud and each AI provider. Google Cloud will store saved chats, in a personal project for now | Team, Build |
| G14 | Safeguards for data leaving the EU | 44 to 49 | 🔍 To check | Our database is in Singapore, and so are the saved chats in Google BigQuery. Put standard contractual clauses in place where they are needed | Team, Expert |
| G15 | A record of how we process data | 30 | 🟡 Partly | The first record is written. Add the registered name and address, who has access, and the facts marked "Not confirmed", then get it checked | Team, Expert |
| G16 | Suitable security | 32 | 🟡 Partly | Sign-in, private CV storage, security headers and basic rate limits are in place. `/api/cv` and `/api/assistant` now need sign-in, an open account and a confirmed age, and their AI errors are logged without CV or chat text. The server checks its own record of consent before it reads or stores a CV, and the consent cookie is signed and cannot be read by the page. The app signs in to Google Cloud without a stored key, and this works live. Add an access review, including who can read saved chats, a backup test and a security test | Build, Team |
| G17 | A plan for data breaches | 33, 34 | 🟡 Partly | The first plan is written, with roles and the 72-hour rule. Name the people, find out which regulator applies, and practise it once | Team |
| G18 | A risk assessment (DPIA) | 35 | 🟡 Partly | A first assessment is written, and now covers saved chats. A draft legitimate-interest check is in the records too. Work through its open actions and get it checked by a lawyer | Build, Team, Expert |
| G19 | An EU representative or data protection officer | 27, 37 | 🔍 To check | We do not offer OBHASH in the EU for now. Ask a lawyer whether we need either before that changes | Expert |
| G20 | Cookies and analytics follow the rules | ePrivacy | 🟡 Partly | Cookies and browser storage are listed in the records and on the privacy page, with the new consent cookie. Compare the list with a live browser, and confirm whether analytics and the bot check need consent | Build, Expert |

**We can say "GDPR compliant" when** no row is Missing or To check, and a lawyer has reviewed the result.

## Records

**Everything here is a first draft. No lawyer has reviewed it.** It describes the code that is live since 24 Dec 2026, including study reminders and the third round. "Not confirmed" means that the code does not show it and nobody has checked it.

### 1. Data processing record

**Who is responsible:** Team PastForward, who run OBHASH. The contact is the project owner, through the contact page. The registered name and address still have to be added.

**Whose data:** learners aged 16 and over, and anyone who uses the contact form or visits the site.

#### Data on our servers

| Data | Purpose | Legal basis (draft) | Where | Who can access it | Time limit |
|---|---|---|---|---|---|
| Sign-in account: name, email, photo, date created | Sign-in | Needed to provide the service | Neon Auth, in our database project in Singapore | The learner, database admins | 24 months unused, planned |
| Sign-in sessions. The sign-in package has fields for IP address and browser type | Keep people signed in | Needed to provide the service | Neon Auth | Database admins | Not confirmed |
| Profile: name, status, education, weekly hours, language, target role, skill order (`LearnerProfile`) | Gap report and learning path | Needed to provide the service | Neon Postgres, Singapore | The learner, database admins | 24 months unused, planned |
| What we read from the CV: headline, jobs, education, skills, certifications, languages (`cvProfile`). Older profiles can still have a location, until the learner removes it | Fill in the profile, find skills, personalise the assistant | Consent | Neon Postgres | The learner, database admins | Until deleted, or 24 months unused, planned |
| Original CV file, with its name, size, type and upload date. Only if the learner ticks "Also keep my file". Before the third round, every uploaded file that we could read was kept | Let the learner download it again | Consent, as a separate choice | Private Vercel Blob store. Region not confirmed | The learner, Vercel project admins | Until replaced or deleted, or 24 months unused, planned |
| Confirmed skills and the evidence for each (`LearnerSkill`). Evidence can be a line from the CV | Gap report and readiness score | Needed to provide the service. Consent for lines from the CV | Neon Postgres | The learner, database admins | 24 months unused, planned |
| Consent record: yes or no, date given, wording version, date withdrawn. Dated when "Read my CV" is pressed. During sign-up the date and version wait in a signed cookie for up to 24 hours, and the first profile save copies them. Without that proof, the consent gets the date of the save and no wording version, so the person is asked again. The withdrawal is also dated when only CV data or a file was left | Show what the person agreed to | Our legitimate interest in keeping proof | Neon Postgres | Database admins, and the learner through the export | Deleted with the profile. How long to keep proof is not decided |
| Age confirmation date | Show that the person said they are 16 or older | Our legitimate interest in keeping proof | Neon Postgres | Same as above | Same as above |
| Account closing date (`deletionRequestedAt`) | Stop using a closed account | Our legitimate interest in respecting the choice | Neon Postgres | Same as above | Cleared when the account is reopened |
| Latest result for each role and test: score, score per skill, answers, date (`TestResult`) | Readiness score | Needed to provide the service | Neon Postgres | The learner, database admins | 24 months unused, planned |
| Test sessions: questions served, answers, start, deadline, submit time (`TestSession`) | Run the test and its clock | Needed to provide the service | Neon Postgres | The learner through the export, database admins | 24 months unused, planned. Every session is kept, not only the latest |
| Test questions the learner reported, with the date (`QuestionReport`) | Have AI check the question again, once for each learner | Our legitimate interest in correct tests | Neon Postgres | The learner through the export, database admins | Until they delete their data |
| Roles the learner was the first to start a test for, with the time (`RoleStart`) | Limit new tests to 3 a day, because each one uses many AI requests | Our legitimate interest in sharing the free AI fairly | Neon Postgres | The learner through the export, database admins | Rows older than a day go when the learner starts the next new role |
| Window changes and pastes during a test (`TestResult.integrity`) | Keep scores fair | Our legitimate interest in fair tests | Neon Postgres | The learner, database admins | Same as the result. Results from before the third round also hold an unused webcam value |
| Contact messages: name, email, topic, message, dates (`ContactMessage`) | Answer people | Our legitimate interest in answering them | Neon Postgres | Database admins. The sender gets a copy in the export if their confirmed sign-in email matches | 12 months, planned |
| CV text sent for reading | Find skills and work history | Consent | Passes through our server and Vercel AI Gateway to an AI provider. Private details that our filter finds are removed first, in the browser and again on the server. We do not save the text, and error logs hold only the type and status of the error | AI provider | Provider's time limit not confirmed. It may keep the text |
| Assistant messages and a summary of the learner, sent to the AI | Answer in the assistant | Needed to provide the service. Consent for the CV part | Same route. The same filter runs on the learner's messages and the CV part of the summary first. What we save is in the row on saved chats. Error logs hold only the type and status of the error | AI provider | Provider's time limit not confirmed. It may keep the messages |
| Assistant messages that clearly mention self-harm or abuse. These can be health data | Give a fixed reply with helplines | To confirm with a lawyer | Checked in memory on our server. Not sent to an AI provider, not saved | Nobody | Not kept. Messages the word check misses are handled like other chats |
| Saved assistant chats: the learner's newest message and the reply, never the summary or older messages (`AiRequestText`, then BigQuery). On by default, only with a saved profile | Find wrong or unhelpful answers and improve OBHASH | Our legitimate interest, checked in section 9. Not consent | Neon Postgres until the daily copy, then Google BigQuery. Both in Singapore. BigQuery holds a request number, not the account ID | The learner through the export, while the text is still in Neon. Database admins and Google Cloud project admins | 60 days after the copy to BigQuery. Text that is never copied is deleted from Neon after 60 days. Both need the daily job or BigQuery's own time limit to work. To object: the switch in Settings, which also erases saved chats |
| Basic facts about each AI request: account ID (only with a saved profile, and not while saving chats is off), feature, AI model, amount of text as a count, duration, result, error type, date (`AiRequestLog`). Never the words | See what fails, what is slow and how much AI we use | Our legitimate interest, checked in section 9 | Neon Postgres, Singapore | The learner through the export, database admins | 12 months, policy only: nothing is deleted automatically. "Delete my CV and data", or switching off saved chats, removes the account ID and keeps the rest. To object to the rest: the contact page |
| Date the learner switched off saved chats (`aiTextOptOutAt`) | Respect the choice | Our legitimate interest in respecting the choice | Neon Postgres | The learner through the export, database admins | Cleared when switched on again. Deleted with the profile |
| Lesson progress: lessons finished and when, when the quick check was passed, how long each lesson was open, what the learner wrote about it, and lessons they reported (`LessonProgress`) | Learning path | Needed to provide the service | Neon Postgres | The learner through the export, database admins | 24 months unused, planned |
| Coach use for each practice task: highest kind of help, number of answers tried, messages on the last day used (`CoachUse`). Never the words | Show how much help was used, and limit messages | Needed to provide the service | Neon Postgres | The learner through the export, database admins | 24 months unused, planned |
| Coach messages: the last few in the chat, with the practice task | Answer in the coach | Needed to provide the service | Vercel AI Gateway to an AI provider, after the same filter. We do not save the words | AI provider | Provider's time limit not confirmed. It may keep the messages |
| Mock interviews: role, mode (text, voice or video), questions, points covered, score, dates, and for spoken answers the seconds, words and filler words (`InterviewSession`). Never the answers or the feedback | Show the result, and limit interviews to 2 in 24 hours | Needed to provide the service | Neon Postgres | The learner through the export, database admins | 24 months unused, planned |
| Text of mock interview answers, with the question | Mark the answer and give feedback | Needed to provide the service | Same route and filter as coach messages. No voice or video is sent. We do not save the text | AI provider | Provider's time limit not confirmed. It may keep the text |
| Text of written test answers, with the question, after a test is submitted | Find which points an answer covers. Our code works out the score | Needed to provide the service | Same route and filter. The answers themselves are in the rows on results and test sessions | AI provider | Provider's time limit not confirmed. It may keep the text |
| Work samples: title, summary, skills, link, date (`PortfolioItem`) | Portfolio and CV builder | Needed to provide the service | Neon Postgres | The learner, database admins | 24 months unused, planned |
| Uplift report: scores, dates, window changes and pastes of both tests, and the skill match on that day (`UpliftReport`). Sharing is switched off, so no public link exists | Show progress between the two tests | Needed to provide the service | Neon Postgres | The learner, database admins | 24 months unused, planned |
| Study reminders: days, time, time zone, next date (`Reminder`), and for each browser its push address and keys (`PushDevice`). Only if turned on | Send the reminders the learner asked for | Needed to provide the service | Neon Postgres. Each reminder goes, encrypted, through the push service of the browser's maker (Google, Apple, Mozilla or Microsoft) | The learner through the export (without the keys), database admins | Deleted when turned off or with the profile. A browser that is gone is removed at the next send |
| IP address, for limits on frequent requests | Protect the service | Our legitimate interest in security | Memory of the server that handles the request | Nobody looks at it in normal use | Lost when that server stops |
| Hosting logs | Run and fix the site | Our legitimate interest in security | Vercel | Vercel project admins | Not confirmed |
| Page visits. Vercel lists the page, referrer, rough location, browser and device | Improve the site | Our legitimate interest, unless the lawyer says consent is needed | Vercel Web Analytics | Vercel project admins | Vercel says it discards the visitor session after 24 hours. Statistics: not confirmed |

These tables hold no personal data: `Skill`, `Role`, `RoleSkill`, `AssessmentQuestion`, `AssessmentPrep`, `AiRequest`, `AiTextBatch`. AI writes the test questions from the role and its skills, with no learner data. The text of those requests, including answer keys, is also saved and copied to BigQuery. `AiTextErase` lists the request numbers of chats to erase, with no names or text.

#### Data only in the browser

Settings and unfinished sign-up answers are not saved in our database. Learning progress, reflections, coach use, time spent and portfolio samples are saved to the account since 24 Dec 2026. Parts of them go to the AI provider when the learner uses the assistant. The choice about saved chats and the study reminders are the only settings kept on the account. The open tab also keeps its own copy of the assistant chat (section 6). Mock interview recordings stay in the open tab. A browser's own speech service may send audio to its maker.

#### Companies that handle data for us

| Company | What it handles | Agreement |
|---|---|---|
| Neon | Database and sign-in, Singapore | Not confirmed (G13) |
| Google | Sign-in. The browser also loads the learner's profile photo from Google | Not confirmed |
| Google Cloud (BigQuery, free version, Singapore) | Saved assistant chats and the text of question writing. It is a personal Google project for now | None recorded, no legal review (G13) |
| Vercel | Hosting, CV files, visit statistics, bot check, AI Gateway | Not confirmed (G13) |
| Providers of the AI models `inference-net/schematron-v2-turbo` (CV), `nvidia/nemotron-3.5-lightning-free` (CV backup and assistant) and `recursive/flint-v1.1` (assistant backup) | CV text or assistant messages | None against training: tested on 23 Dec 2026, see below. We have not checked which companies run each model, or where |
| Browser makers' push services: Google, Apple, Mozilla, Microsoft | Deliver study reminders. The text is encrypted. They see the browser's push address and the time | None recorded (G13) |
| Supabase | Hosts the team photos on `/docs`. With the change of 24 Dec 2026, once it is released, our own server fetches them (`next/image`), so it gets no data about visitors. Before that, it saw their IP address | Not needed for visitor data |

**AI training test, 23 Dec 2026:** we sent made-up text to all three models through Vercel AI Gateway, with the setting `disallowPromptTraining` on. The gateway refused each one: "No providers that disallow prompt training available". So Vercel has no agreement that these providers do not train on what we send. We must assume that they may. The setting for no storage, `zeroDataRetention`, needs a paid Vercel plan, and our account is on Hobby. Both settings are off, because CV reading and the assistant would stop working with these models. The way forward is to choose other models, probably paid ones. That is the owner's decision.

**Transfers:** the database is in Singapore, and other services may use other countries. No safeguards are recorded yet (G14).

**Who has access today:** no list exists. Write down who has Neon, Vercel and Google Cloud access, then remove anyone who does not need it (G16).

### 2. Breach plan

A breach is any loss, leak, change or lockout of personal data. Examples are a leaked database password, a CV shown to the wrong person, or deleted results that we cannot restore.

| Role | Job |
|---|---|
| Project owner | Leads, decides who must be told, and contacts the regulator |
| Developer on call | Stops the breach, saves evidence, finds out who is affected |
| Message writer | Writes to the people affected and answers their questions |
| Backup for the project owner | Leads when the project owner is away |

One person can have more than one role. Except for the project owner, nobody has been named yet.

**Security reports can start this plan.** They arrive through the contact form with the topic "Report a security problem" (see [s4-security-page.md](s4-security-page.md)). The project owner has to look for them every working day, because there is no alert. If a report shows that personal data was lost, leaked, changed or locked, start the steps below and write down the time.

| When | What to do |
|---|---|
| Straight away | Write down the time we found out. The 72 hours start when we become aware of the breach |
| First hours | Stop the leak: change passwords and keys, close the route, end sessions. Save the logs before they expire. Do not delete evidence |
| First day | Find out what data, how many people, and what could happen to them. Ask Neon, Vercel, Google or the AI provider for facts if it started there |
| Within 72 hours | Tell the data protection authority, unless a risk to people is unlikely. If facts are missing, send what we have and add the rest later. If we are late, say why |
| Without undue delay | Tell the people affected if the risk to them is high |
| Within 2 weeks | Write what went wrong and what we changed |

**What the regulator needs:** what happened, the kinds and rough numbers of people and records, a contact, the likely effects, and what we have done.

**When people must be told:** when a high risk to them is likely, for example if CVs or test answers with names become public. Say in plain words what happened, what it could mean, what we did, what they can do, and who to contact. GDPR allows exceptions, for example if the data cannot be read by the person who got it. The project owner decides and writes down why.

**Keep a record of every breach,** also when we do not tell the regulator: the facts, the effects, what we did and the reason for the decision.

**Open:** which regulator applies to us, who fills the other roles, how alerts reach us, and one practice run.

### 3. First risk assessment

We probably need a DPIA because we score people, some of them aged 16 or 17, and track what they do in a test. This is a first version.

**Why the processing is needed:** the score has to show what a person can do without help. Without test answers there is no score, and without some checks a score is easier to fake. We count events only. We do not record the screen, the webcam or the pasted text.

| Risk | Level now | What protects people today | Open actions |
|---|---|---|---|
| **Young people.** Learners aged 16 and 17 may not understand scoring or consent. Children under 16 may use the app | High | One question about age before onboarding, and once for existing learners. The server refuses profile saving, new tests, the assistant, CV reading and upload without it. Plain language | The answer is only the person's own word. Ask the lawyer about ages 16 and 17 |
| **Unfair scores.** A score could hurt someone's confidence or chances of a job | High | AI only says which points of a fixed list a written answer covers. Our code checks this and sets the score. Employers cannot see scores. A person can look at a score on request | The AI misses some points in short answers. Compare its marks with a person's before anyone else can see scores. Then check scores for bias |
| **Tracking of window changes and pastes.** A normal event, such as a notification or assistive software, can count as leaving | Medium | People are told before both tests. The counts never fail anyone automatically and are shown next to the score. Only counts are kept | The browser sends the counts, so they can be wrong or faked. Do not treat them as proof |
| **CVs.** They hold a lot of detail, sometimes sensitive | High | Consent first, with text that names the AI risk, and the server checks its own record of it. Keeping the file is a separate choice. A warning to leave out sensitive details. Private file storage, open only to the owner. The full name, emails, phone and ID numbers, links and labelled private lines, such as religion or date of birth, are removed where we find them before AI reads the text. CV data can be deleted | See the known gaps below. Follow the rule in section 4 |
| **AI providers.** They may keep the data or train on it | High | The assistant does not add the learner's name or list of employers. Full names, contact details, ID numbers and labelled private lines are removed from CV text, assistant messages and the CV summary where we find them. The consent text and the privacy page say openly that the companies may keep the data or train on it | Tested on 23 Dec 2026: none of our three models has a provider that agrees not to train. Choose other models, turn on both settings and get agreements. This is the most urgent open action |
| **Saved assistant chats.** People may write private things, and names or CV details can stay in | High | A notice in the assistant, a switch in Settings, and a 60-day limit. Only the newest message and reply are saved. The names, emails, phone and ID numbers, links and labelled private lines are removed where we find them. BigQuery gets no account ID | Get section 9 checked by a lawyer, above all for ages 16 and 17 and sensitive details. Test erasing on the real BigQuery. Move the data to a company account. Name who may read chats |
| **Data kept too long** | Medium | People can delete most data themselves. Saved chats expire in BigQuery | No other automatic deletion, so basic facts about AI requests stay past 12 months. The sign-in account and contact messages need deleting by hand |
| **A leak or wrong access** | High | Sign-in on profile, test, file, CV reading and assistant routes. AI errors are logged without CV or chat text. The user comes from the session, not the request. Security headers | Access review, backup test and security test |

#### Known gaps

These were found on 22 and 23 Dec 2026. Gaps 11 to 16 are about AI request logging, and 17 to 19 came with the third round. "Closed" and "reduced" in this list mean in the code of the third round, which is live since 24 Dec 2026. The numbers stay the same, because other parts of this file use them.

1. **Tabs opened before the release are not checked.** They do not send the version mark that the server compares, and the server accepts a request without one. So they can overwrite newer data, or save deleted data back, until they are reloaded. One case is left after a reload: if a browser holds an unsaved change from before the release and the whole profile was deleted elsewhere, it can save its copy back once.
2. **Consent during sign-up is held in a cookie. Reduced.** The real date and wording version are now kept in a signed cookie, and the first profile save copies them. Someone who has a CV read and then leaves still has no lasting record: the cookie ends after 24 hours. If they finish sign-up later than that, or in another browser, the consent gets the date of the save and no version, and they are asked again.
3. **CV reading and upload trusted the browser about consent. Closed.** `/api/cv` and the upload now look up our own record: the saved profile, or the signed cookie when there is no profile yet. Without it they refuse.
4. **A future change of the consent text. Closed.** The page sends the version it showed, and that version is recorded. The server refuses a version it does not know and asks the person to reload. A tab from before the third round sends no version, and is recorded with the first one, "2026-12-23", which is the text it showed.
5. **A CV file can stay in storage.** Since the third round this is only possible for files the learner asked us to keep, and for older ones. It happens if a file is uploaded but never saved to the profile, for example when someone leaves onboarding, or if deleting a replaced file fails. It stays until the person uses "Delete CV data" or "Delete my CV and data". The first button shows only when CV details, a consent or a file are saved. The export lists these files.
6. **Age is only the person's own word.** Until an age is saved, the server relies on what the browser sends. A test that is already running can be continued without a saved age. Only starting a new one is refused.
7. **The filter for names and private details is simple. Reduced.** It looks for the full sign-in name and the full profile name. It handles capitals, dots, hyphens, and letters that can be stored in two ways. In a CV, a line of up to three words among the first four that holds part of the name goes too. It also removes ID numbers and lines with a known label, such as "Religion:" or "Date of birth:". These can still reach the AI: single names in chats and answers, also when the learner's whole name is one word (on purpose, because one word can be an ordinary word; `/privacy` says so), nicknames, other spellings, other people's names, facts without a label ("I have diabetes"), a label without a colon or dash after it, and the second line of an address. A few known site names without a path, such as linkedin.com, stay on purpose. Only the learner's own messages and the CV part of the summary are filtered, not the assistant's earlier replies. `npm run check:private` tests the patterns, but not names.
8. **Employers can still reach the assistant.** We do not send the list of employers, but one can be named in the CV headline or in a message.
9. **An out-of-date page loses the last change.** When it loads the saved copy, a change that was not saved yet is dropped. The notice on the page says so.
10. **Other tabs keep their assistant chat.** Signing out, closing the account or deleting data clears the chat in that tab. A second open tab keeps its own chat until it closes.
11. **Cleaning saved chats is best effort.** Nicknames, other spellings, names under 3 letters, other people's names and private details can stay in. A reply can repeat CV details, such as a job title.
12. **"Delete CV data" does not erase saved chats.** A chat that repeats a CV detail stays until the learner turns saving off, deletes their data, or the time limit passes.
13. **Nobody can switch off basic facts. Reduced.** Switching off saved chats now removes the account ID from the person's existing rows, and new rows are saved without it. The rows themselves stay, and new requests still add rows. For someone who switched off before the third round, their next AI request clears the ID from the older rows.
14. **Erasing from BigQuery takes time.** The daily job does it, at the earliest after the day of the copy. Erased or expired data then stays recoverable for up to 14 days: 7 by Google's normal tools and 7 more through Google support. If the job stops, erasing waits, and text can stay in Neon for more than 60 days.
15. **The notice does not know our main switch.** While `AI_LOG_TEXT` is off, no chat text is saved, but the assistant, Settings and the privacy page still say that chats are saved.
16. **Erasing from the real BigQuery is not tested.** Signing in to Google and copying work on the live site, tested on 23 Dec 2026. Erasing has only been tested with a fake BigQuery. The daily job's own start at 20:00 UTC has not been seen yet: we started it by hand.

17. **The choice to keep a file is not recorded.** The server checks the consent to read the CV, but for the extra box it relies on what the page sends. We save no date or wording version for it. The stored file and its upload date are the only sign of the choice.
18. **An old file can stay after a new CV is read.** If a learner reads a new CV without ticking the box, the file they kept before stays stored and is still shown on the profile, where "Delete file" removes it.

**Closed on 23 Dec 2026, and live since that day:** an out-of-date page can no longer save old data or record consent after a deletion or a consent change, `/api/cv` and `/api/assistant` need sign-in and an open account, the server enforces the age answer, and AI error logs no longer hold CV or chat text.

**Result:** risks are still high for CVs, saved chats, AI providers, young people and scoring. Before we offer public results or employer access, compare the AI's marks with a person's, settle the AI provider terms, and have a lawyer review this assessment.

### 4. Rule for sensitive details in CVs

Sensitive details are health, disability, religion, ethnic origin, political views, union membership, sex life or sexual orientation, and genetic or biometric data. We also take care with criminal records, ID numbers, date of birth and photos.

1. We do not ask for sensitive details and do not need them.
2. We never use them for a score, a skill gap or a recommendation.
3. We ask people to leave them out, on the privacy page and next to the CV box.
4. A team member who sees them does not copy or share them.
5. If someone asks us to remove them, we do it, and we help them add a clean CV.
6. We do not build a feature that looks for them without a new risk assessment.

**What the app does and does not do:** since the third round, a filter removes some sensitive details, but only when they follow a known label, such as "Religion: Islam", "Blood group: O+" or "Date of birth: ...". It also removes ID numbers, the full name and contact details that match its patterns. It does not store what it finds or use it for anything else. A lawyer should confirm that this fits rule 6. Any other sensitive detail in a CV is sent to the AI provider, which may keep it or train on it. The stored file is never filtered. A detail that was missed can stay there, and can end up in saved work history, skills or quoted lines. It can also be in the job summary sent to the assistant, and in a saved chat. The warning is shown next to the consent box but is not part of what people agree to, so a lawyer must say whether that consent is enough.

### 5. Questioning a score

**How the score is made:** readiness is 40% skill match and 60% baseline test. Multiple-choice answers are compared with the right answer. For written answers, AI says which points of a fixed list are covered, and our code checks this and adds up the points. Window changes and pastes do not change the score.

1. The learner writes to us on the contact page. They choose "Learner question" and give the role, the test date and what looks wrong.
2. The project owner reads it and checks that the message comes from the account's email address.
3. A person who did not write the test looks at the questions, the answers, the rubric and the counts. They judge written answers on quality.
4. They decide whether to keep the score, correct it or offer a new test.
5. We reply within one month with the decision and the reason in plain words.
6. If the learner disagrees, a second person looks at it. We also tell them that they can complain to a data protection authority.
7. We write down the date, the decision and the reason.

**What is missing:** there is no button for this in the app and no tool for changing a score. A correction needs a careful manual change in the database. Nobody has been named as reviewer. A lawyer still has to say whether our score counts as an automated decision with a serious effect.

### 6. Cookies and browser storage

Found in our code and in the installed packages. Nobody has compared this list with a live browser yet.

#### Cookies

| Name | Set by | Purpose | How long |
|---|---|---|---|
| `__Secure-neon-auth.session_token` | Neon Auth | Keeps the person signed in | Set by Neon. Not confirmed |
| `__Secure-neon-auth.local.session_data` | Neon Auth, in our app | Signed copy of the session, so that we ask Neon less often. It contains the user's session details | 5 minutes by default, then renewed |
| `__Secure-neon-auth.session_challenge` | Neon Auth | Completes the Google sign-in | Not confirmed |
| `obhash-cv-consent` | Our server, when someone without a saved profile agrees that we may read their CV | Proof of the consent: wording version, time and a signature tied to the account. The page cannot read it (httpOnly), and it is sent only to `/api` | Up to 24 hours. Removed at the first profile save, by "Delete CV data" and by "Delete my CV and data". Not by signing out |
| Names starting with `KP_` | BotID | The BotID server code reads cookies with this prefix. Whether the basic check sets them, and when, is not confirmed | Not confirmed |
| None expected | Vercel Web Analytics | Vercel says it uses no third-party cookies and identifies visitors by a hash of the request | Vercel says the session is discarded after 24 hours |

Google sets its own cookies on its sign-in pages.

#### localStorage (stays until cleared)

| Key | What it holds | Cleared by |
|---|---|---|
| `obhash-learner` | A copy of the profile, CV details, skills, results, progress, portfolio samples and settings. Also a version mark, made from the dates of the profile and the CV consent, so the server can refuse an old copy | Signing out, closing the account or deleting data |
| `better-auth.message` | A short message that tells other tabs about a session change. In the sign-in package; use in our app not confirmed | Nothing in our code |

#### sessionStorage (normally until the tab closes)

| Key | What it holds | Cleared by |
|---|---|---|
| `obhash-assistant` | The last 40 assistant messages | Starting a new chat, signing out, closing the account or deleting data |
| `obhash-onboarding-2` | Unfinished sign-up answers, including what we read from the CV | Finishing onboarding. Not by signing out |
| `obhash-test-integrity-` and the session id | Window and paste counts | Submitting the test |

`obhash-webcam` and `obhash-webcam-ok` are no longer written since the third round. A tab opened before it can hold them, always `0`, until it closes.

**Still to decide:** the sign-in cookies, the consent cookie and most storage look necessary for the service. A lawyer has to say whether analytics and the bot check need consent (G20).

### 7. Privacy request steps

**Contact:** the project owner. A backup still has to be named. Requests arrive as contact messages in the database. There is no email alert, so someone has to check at least once a week.

1. **Log it.** Write down the date it arrived, what the person wants, and the due date one month later.
2. **Check who it is.** Prefer the email address of the account. Ask for more only if there is a real doubt, and do not ask for an ID document by default.
3. **Do it.** Use the table below.
4. **Reply within one month.** Say what we did. If we refuse, say why and that they can complain to a data protection authority. A hard case can take up to two more months, but we must say so within the first month.
5. **Close it.** Set `handledAt` on the message and note the result.

| Request | What to do |
|---|---|
| Copy of data | Point to "Export my data" in Settings. It lists every stored CV file with a link, or says that the list could not be made. In that case, ask them to try again later. Add by hand what it leaves out: sign-in session records and messages sent from another email address. The file has the basic facts and the chats still waiting in Neon. For chats already in BigQuery, take the request numbers and `textTable` from the person's rows in `AiRequestLog` and look them up there. Nobody has tried this yet. The chat in the open tab is only in the person's own browser |
| Correction | Profile and skills can be changed in the app. Every kind of detail read from the CV can be removed on the profile page, and reading a corrected CV replaces them. We correct the rest by hand |
| Deletion | Ask the person to use "Delete my CV and data". Ask them to reload OBHASH on their other devices. Then remove the sign-in account and contact messages by hand. Check that the data did not come back. Saved chats are erased from Neon at once and from BigQuery by the daily job. The steps for deleting a Neon Auth user have not been tested |
| Withdraw CV consent | "Delete CV data" on the profile page. If it is not shown, do it by hand |
| Object or limit | Stop that use if we can, or explain why not. Closing the account stops most use. **Saved chats:** point to the switch in Settings. **Basic facts:** the same switch removes the account ID from old and new rows. Tell them that new requests still add rows without it (known gap 13) |
| Question a score | Record 5 |

Backups may still hold deleted data for a time. For BigQuery it is up to 14 days. For the others it is not confirmed (G16).

### 8. Review of the fields we collect

| Field | Needed? | Why, or what to do |
|---|---|---|
| Name | Yes | Shown in the app. No longer added to assistant requests |
| Email | Yes | Sign-in, and matching requests to an account |
| Photo from Google | No | It comes with Google sign-in, and we found no page in the app that shows it. Check whether we can leave it out |
| Status, education, weekly hours | Yes | Used for planning and advice |
| Language | No | Only English works and no second language is planned (23 Dec 2026). The choice is hidden, but the field is still saved as "en" |
| Target role, skill order, skills | Yes | Basis of the gap report |
| CV headline, jobs, education, skills | Mostly | Used for advice. The assistant gets the headline, job titles, dates and skills, but no longer the list of employers. A headline can still name one |
| CV location | No | We stopped reading it on 23 Dec 2026. Older values stay until the learner removes them |
| CV certifications and languages | Doubtful | Shown on the profile only. Learners can remove them there. Consider dropping both |
| Original CV file | Optional | Only for downloading it again. Since the third round we ask separately, and the box is not ticked. Files from before are still stored |
| Name inside the CV text | No | The full sign-in and profile names are removed before AI reads the text, where we find them. See known gap 7 |
| Religion, date of birth, address, parents' names, ID numbers and similar in the CV text | No | Removed before AI reads the text, when they follow a known label or look like an ID number. See known gap 7 |
| Test answers | Yes | Needed for the score and for questioning it |
| Old test sessions | No, after a while | They repeat the answers. Delete them some time after submission |
| Window and paste counts | Yes, as counts | Do not collect more detail |
| Webcam value | No | Always "not used". Since the third round it is not sent, saved or shown. Older results still hold it, because the owner asked for no deletion of old data yet |
| Consent, age and closing dates | Yes | Proof of what the person chose |
| Contact name, email, topic, message | Yes | Needed to answer |
| Saved assistant chats | Useful, not essential | They show us bad answers. The app works the same without them, so learners can switch them off |
| Basic facts about AI requests | Yes. The account ID is doubtful | They show errors, speed and use. The ID lets us export and erase a person's chats. It is dropped when they switch off saved chats. Consider dropping it for everyone once the chat has expired |
| Visit statistics | Useful, not essential | Wait for the lawyer's answer |

The review is done, and some of its actions are too: name, location, employers, the CV file and the webcam value. The photo, language, certificates, old test sessions and the webcam value in older results are still open. That is why G12 is still Partly.

### 9. Legitimate-interest check for AI request logging

**Draft of 23 Dec 2026. A lawyer must confirm it before we rely on it.** Neither use is based on consent: saving starts without asking, so we have to show that our reason is fair.

| Question | Saved assistant chats | Basic facts about AI requests |
|---|---|---|
| **Purpose** | Find wrong, unclear or unhelpful answers and make the assistant better | See which requests fail or are slow, and how much AI we use |
| **Why it is needed** | Counts and error types do not show that an answer was wrong. We save only the newest message and the reply | Without them we would not notice faults. No words are saved |
| **Could we do it with less?** | Perhaps: a smaller sample, or asking first. We have not tried either. On 23 Dec 2026 the owner decided to keep saving on by default, with the switch | Perhaps: without the account ID, but then we could not find a person's rows to export or erase them |
| **The learner's interests and expectations** | A chat can hold worries, plans or private details, and some learners are 16 or 17. Many would not expect a chat to be saved, so we have to tell them | Low impact. People expect a service to keep technical records, but the ID links them to an account |
| **Safeguards** | A notice in the assistant at all times. A switch that stops saving at once and erases saved chats. Names, contact details, ID numbers and labelled private lines removed where we find them. No account ID in BigQuery. 60-day limit. No text from CV reading. Closed accounts are not copied | No words from the learner or the AI. In the export, while linked to the account. The account ID is removed by switching off saved chats and by "Delete my CV and data" |
| **Weak points** | Known gaps 11, 12, 14 and 15 | Known gap 13. The 12-month limit is not automatic |
| **Result (draft)** | We think the interest is fair only with the notice, the switch and the short limit. Do not use the chats for scores, adverts or AI training | We think the interest is fair. The switch now removes the link to the person. Still build the automatic limit |

**Ask the lawyer:** may we save chats by default for learners aged 16 and 17, or must we ask first? What about sensitive details in a chat, which legitimate interest alone does not cover? Are the notice and the privacy page clear enough?

## Sources

- [GDPR full text](https://eur-lex.europa.eu/eli/reg/2016/679/oj)

Laws and guidance change. Check these again before making a public claim.

The full plan, with test results and the approved scope, is in git history: `git show b305d6f:obhash/docs/gdpr-plan.md`.
