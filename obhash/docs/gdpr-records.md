# GDPR records

The records behind our GDPR work: what data we hold, what we do if it leaks, the risks, and how we answer people. Written from the code on 22 Dec 2026 and updated on 23 Dec 2026.

**Everything here is a first draft. No lawyer has reviewed it.** It describes the code of 23 Dec 2026, including AI request logging and study reminders. All of it went live that day except study reminders and the third privacy round, which are not live yet. The third round covers private details, the consent proof, the separate choice to keep a CV file, the webcam value and the account ID in AI records. It is described in the plan. Learners' chats are now saved by default. The status of each item is in [compliance-checklist.md](compliance-checklist.md), and the decisions are in [gdpr-plan.md](gdpr-plan.md).

"Not confirmed" means that the code does not show it and nobody has checked it.

## 1. Data processing record

**Who is responsible:** Team PastForward, who run OBHASH. The contact is the project owner, through the contact page. The registered name and address still have to be added.

**Whose data:** learners aged 16 and over, and anyone who uses the contact form or visits the site.

### Data on our servers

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
| Window changes and pastes during a test (`TestResult.integrity`) | Keep scores fair | Our legitimate interest in fair tests | Neon Postgres | The learner, database admins | Same as the result. Results from before the third round also hold an unused webcam value |
| Contact messages: name, email, topic, message, dates (`ContactMessage`) | Answer people | Our legitimate interest in answering them | Neon Postgres | Database admins. The sender gets a copy in the export if their confirmed sign-in email matches | 12 months, planned |
| CV text sent for reading | Find skills and work history | Consent | Passes through our server and Vercel AI Gateway to an AI provider. Private details that our filter finds are removed first, in the browser and again on the server. We do not save the text, and error logs hold only the type and status of the error | AI provider | Provider's time limit not confirmed. It may keep the text |
| Assistant messages and a summary of the learner, sent to the AI | Answer in the assistant | Needed to provide the service. Consent for the CV part | Same route. The same filter runs on the learner's messages and the CV part of the summary first. What we save is in the row on saved chats. Error logs hold only the type and status of the error | AI provider | Provider's time limit not confirmed. It may keep the messages |
| Assistant messages that clearly mention self-harm or abuse. These can be health data | Give a fixed reply with helplines | To confirm with a lawyer | Checked in memory on our server. Not sent to an AI provider, not saved | Nobody | Not kept. Messages the word check misses are handled like other chats |
| Saved assistant chats: the learner's newest message and the reply, never the summary or older messages (`AiRequestText`, then BigQuery). On by default, only with a saved profile | Find wrong or unhelpful answers and improve OBHASH | Our legitimate interest, checked in section 9. Not consent | Neon Postgres until the daily copy, then Google BigQuery. Both in Singapore. BigQuery holds a request number, not the account ID | The learner through the export, while the text is still in Neon. Database admins and Google Cloud project admins | 60 days after the copy to BigQuery. Text that is never copied is deleted from Neon after 60 days. Both need the daily job or BigQuery's own time limit to work. To object: the switch in Settings, which also erases saved chats |
| Basic facts about each AI request: account ID (only with a saved profile, and not while saving chats is off), feature, AI model, amount of text as a count, duration, result, error type, date (`AiRequestLog`). Never the words | See what fails, what is slow and how much AI we use | Our legitimate interest, checked in section 9 | Neon Postgres, Singapore | The learner through the export, database admins | 12 months, policy only: nothing is deleted automatically. "Delete my CV and data", or switching off saved chats, removes the account ID and keeps the rest. To object to the rest: the contact page |
| Date the learner switched off saved chats (`aiTextOptOutAt`) | Respect the choice | Our legitimate interest in respecting the choice | Neon Postgres | The learner through the export, database admins | Cleared when switched on again. Deleted with the profile |
| Study reminders: days, time, time zone, next date (`Reminder`), and for each browser its push address and keys (`PushDevice`). Only if turned on | Send the reminders the learner asked for | Needed to provide the service | Neon Postgres. Each reminder goes, encrypted, through the push service of the browser's maker (Google, Apple, Mozilla or Microsoft) | The learner through the export (without the keys), database admins | Deleted when turned off or with the profile. A browser that is gone is removed at the next send |
| IP address, for limits on frequent requests | Protect the service | Our legitimate interest in security | Memory of the server that handles the request | Nobody looks at it in normal use | Lost when that server stops |
| Hosting logs | Run and fix the site | Our legitimate interest in security | Vercel | Vercel project admins | Not confirmed |
| Page visits. Vercel lists the page, referrer, rough location, browser and device | Improve the site | Our legitimate interest, unless the lawyer says consent is needed | Vercel Web Analytics | Vercel project admins | Vercel says it discards the visitor session after 24 hours. Statistics: not confirmed |

These tables hold no personal data: `Skill`, `Role`, `RoleSkill`, `AssessmentQuestion`, `AssessmentPrep`, `AiRequest`, `AiTextBatch`. AI writes the test questions from the role and its skills, with no learner data. The text of those requests, including answer keys, is also saved and copied to BigQuery. `AiTextErase` lists the request numbers of chats to erase, with no names or text.

### Data only in the browser

Learning progress, reflections, coach use, time spent, portfolio samples, settings and unfinished sign-up answers are not saved in our database. Parts of them go to the AI provider when the learner uses the assistant. The choice about saved chats and the study reminders are the only settings kept on the account. The open tab also keeps its own copy of the assistant chat (section 6). Mock interview recordings stay in the open tab. A browser's own speech service may send audio to its maker.

### Companies that handle data for us

| Company | What it handles | Agreement |
|---|---|---|
| Neon | Database and sign-in, Singapore | Not confirmed (G13) |
| Google | Sign-in | Not confirmed |
| Google Cloud (BigQuery, free version, Singapore) | Saved assistant chats and the text of question writing. It is a personal Google project for now | None recorded, no legal review (G13) |
| Vercel | Hosting, CV files, visit statistics, bot check, AI Gateway | Not confirmed (G13) |
| Providers of the AI models `inference-net/schematron-v2-turbo` (CV), `nvidia/nemotron-3.5-lightning-free` (CV backup and assistant) and `recursive/flint-v1.1` (assistant backup) | CV text or assistant messages | None against training: tested on 23 Dec 2026, see below. We have not checked which companies run each model, or where |
| Browser makers' push services: Google, Apple, Mozilla, Microsoft (once reminders are live) | Deliver study reminders. The text is encrypted. They see the browser's push address and the time | None recorded (G13) |
| Supabase | Hosts the team photos on `/docs`, so it sees the IP address of visitors to that page | Not confirmed |

**AI training test, 23 Dec 2026:** we sent made-up text to all three models through Vercel AI Gateway, with the setting `disallowPromptTraining` on. The gateway refused each one: "No providers that disallow prompt training available". So Vercel has no agreement that these providers do not train on what we send. We must assume that they may. The setting for no storage, `zeroDataRetention`, needs a paid Vercel plan, and our account is on Hobby. Both settings are off, because CV reading and the assistant would stop working with these models. The way forward is to choose other models, probably paid ones. That is the owner's decision.

**Transfers:** the database is in Singapore, and other services may use other countries. No safeguards are recorded yet (G14).

**Who has access today:** no list exists. Write down who has Neon, Vercel and Google Cloud access, then remove anyone who does not need it (G16).

## 2. Breach plan

A breach is any loss, leak, change or lockout of personal data. Examples are a leaked database password, a CV shown to the wrong person, or deleted results that we cannot restore.

| Role | Job |
|---|---|
| Project owner | Leads, decides who must be told, and contacts the regulator |
| Developer on call | Stops the breach, saves evidence, finds out who is affected |
| Message writer | Writes to the people affected and answers their questions |
| Backup for the project owner | Leads when the project owner is away |

One person can have more than one role. Except for the project owner, nobody has been named yet.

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

## 3. First risk assessment

We probably need a DPIA because we score people, some of them aged 16 or 17, and track what they do in a test. This is a first version.

**Why the processing is needed:** the score has to show what a person can do without help. Without test answers there is no score, and without some checks a score is easier to fake. We count events only. We do not record the screen, the webcam or the pasted text.

| Risk | Level now | What protects people today | Open actions |
|---|---|---|---|
| **Young people.** Learners aged 16 and 17 may not understand scoring or consent. Children under 16 may use the app | High | One question about age before onboarding, and once for existing learners. The server refuses profile saving, new tests, the assistant, CV reading and upload without it. Plain language | The answer is only the person's own word. Ask the lawyer about ages 16 and 17 |
| **Unfair scores.** A score could hurt someone's confidence or chances of a job | High | AI does not score. Employers cannot see scores. A person can look at a score on request | Written answers are scored by number of words, not quality. Fix this before anyone else can see scores. Then check scores for bias |
| **Tracking of window changes and pastes.** A normal event, such as a notification or assistive software, can count as leaving | Medium | People are told before both tests. The counts never fail anyone automatically and are shown next to the score. Only counts are kept | The browser sends the counts, so they can be wrong or faked. Do not treat them as proof |
| **CVs.** They hold a lot of detail, sometimes sensitive | High | Consent first, with text that names the AI risk, and the server checks its own record of it. Keeping the file is a separate choice. A warning to leave out sensitive details. Private file storage, open only to the owner. The full name, emails, phone and ID numbers, links and labelled private lines, such as religion or date of birth, are removed where we find them before AI reads the text. CV data can be deleted | See the known gaps below. Follow the rule in section 4 |
| **AI providers.** They may keep the data or train on it | High | The assistant does not add the learner's name or list of employers. Full names, contact details, ID numbers and labelled private lines are removed from CV text, assistant messages and the CV summary where we find them. The consent text and the privacy page say openly that the companies may keep the data or train on it | Tested on 23 Dec 2026: none of our three models has a provider that agrees not to train. Choose other models, turn on both settings and get agreements. This is the most urgent open action |
| **Saved assistant chats.** People may write private things, and names or CV details can stay in | High | A notice in the assistant, a switch in Settings, and a 60-day limit. Only the newest message and reply are saved. The names, emails, phone and ID numbers, links and labelled private lines are removed where we find them. BigQuery gets no account ID | Get section 9 checked by a lawyer, above all for ages 16 and 17 and sensitive details. Test erasing on the real BigQuery. Move the data to a company account. Name who may read chats |
| **Data kept too long** | Medium | People can delete most data themselves. Saved chats expire in BigQuery | No other automatic deletion, so basic facts about AI requests stay past 12 months. The sign-in account and contact messages need deleting by hand |
| **A leak or wrong access** | High | Sign-in on profile, test, file, CV reading and assistant routes. AI errors are logged without CV or chat text. The user comes from the session, not the request. Security headers | Access review, backup test and security test |

### Known gaps

These were found on 22 and 23 Dec 2026. Gaps 11 to 16 are about AI request logging, and 17 to 19 came with the third round. "Closed" and "reduced" in this list mean in the code of the third round, which is not live yet. The numbers stay the same, because other parts of this file use them.

1. **Tabs opened before the release are not checked.** They do not send the version mark that the server compares, and the server accepts a request without one. So they can overwrite newer data, or save deleted data back, until they are reloaded. One case is left after a reload: if a browser holds an unsaved change from before the release and the whole profile was deleted elsewhere, it can save its copy back once.
2. **Consent during sign-up is held in a cookie. Reduced.** The real date and wording version are now kept in a signed cookie, and the first profile save copies them. Someone who has a CV read and then leaves still has no lasting record: the cookie ends after 24 hours. If they finish sign-up later than that, or in another browser, the consent gets the date of the save and no version, and they are asked again.
3. **CV reading and upload trusted the browser about consent. Closed.** `/api/cv` and the upload now look up our own record: the saved profile, or the signed cookie when there is no profile yet. Without it they refuse.
4. **A future change of the consent text. Closed.** The page sends the version it showed, and that version is recorded. The server refuses a version it does not know and asks the person to reload. A tab from before the third round sends no version, and is recorded with the first one, "2026-12-23", which is the text it showed.
5. **A CV file can stay in storage.** Since the third round this is only possible for files the learner asked us to keep, and for older ones. It happens if a file is uploaded but never saved to the profile, for example when someone leaves onboarding, or if deleting a replaced file fails. It stays until the person uses "Delete CV data" or "Delete my CV and data". The first button shows only when CV details, a consent or a file are saved. The export lists these files.
6. **Age is only the person's own word.** Until an age is saved, the server relies on what the browser sends. A test that is already running can be continued without a saved age. Only starting a new one is refused.
7. **The filter for names and private details is simple. Reduced.** It looks for the full sign-in name and the full profile name. It handles capitals, dots, hyphens, and letters that can be stored in two ways. In a CV, a line of up to three words among the first four that holds part of the name goes too. It also removes ID numbers and lines with a known label, such as "Religion:" or "Date of birth:". These can still reach the AI: single names in chats, nicknames, other spellings, other people's names, facts without a label ("I have diabetes"), a label without a colon or dash after it, and the second line of an address. A few known site names without a path, such as linkedin.com, stay on purpose. Only the learner's own messages and the CV part of the summary are filtered, not the assistant's earlier replies. `npm run check:private` tests the patterns, but not names.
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

**Result:** risks are still high for CVs, saved chats, AI providers, young people and scoring. Before we offer public results or employer access, fix the scoring rule, settle the AI provider terms, and have a lawyer review this assessment.

## 4. Rule for sensitive details in CVs

Sensitive details are health, disability, religion, ethnic origin, political views, union membership, sex life or sexual orientation, and genetic or biometric data. We also take care with criminal records, ID numbers, date of birth and photos.

1. We do not ask for sensitive details and do not need them.
2. We never use them for a score, a skill gap or a recommendation.
3. We ask people to leave them out, on the privacy page and next to the CV box.
4. A team member who sees them does not copy or share them.
5. If someone asks us to remove them, we do it, and we help them add a clean CV.
6. We do not build a feature that looks for them without a new risk assessment.

**What the app does and does not do:** since the third round, a filter removes some sensitive details, but only when they follow a known label, such as "Religion: Islam", "Blood group: O+" or "Date of birth: ...". It also removes ID numbers, the full name and contact details that match its patterns. It does not store what it finds or use it for anything else. A lawyer should confirm that this fits rule 6. Any other sensitive detail in a CV is sent to the AI provider, which may keep it or train on it. The stored file is never filtered. A detail that was missed can stay there, and can end up in saved work history, skills or quoted lines. It can also be in the job summary sent to the assistant, and in a saved chat. The warning is shown next to the consent box but is not part of what people agree to, so a lawyer must say whether that consent is enough.

## 5. Questioning a score

**How the score is made:** readiness is 40% skill match and 60% baseline test. Multiple-choice answers are compared with the right answer. Written answers get points for their number of words, up to a limit. Window changes and pastes do not change the score.

1. The learner writes to us on the contact page. They choose "Learner question" and give the role, the test date and what looks wrong.
2. The project owner reads it and checks that the message comes from the account's email address.
3. A person who did not write the test looks at the questions, the answers, the rubric and the counts. They judge written answers on quality.
4. They decide whether to keep the score, correct it or offer a new test.
5. We reply within one month with the decision and the reason in plain words.
6. If the learner disagrees, a second person looks at it. We also tell them that they can complain to a data protection authority.
7. We write down the date, the decision and the reason.

**What is missing:** there is no button for this in the app and no tool for changing a score. A correction needs a careful manual change in the database. Nobody has been named as reviewer. A lawyer still has to say whether our score counts as an automated decision with a serious effect.

## 6. Cookies and browser storage

Found in our code and in the installed packages. Nobody has compared this list with a live browser yet.

### Cookies

| Name | Set by | Purpose | How long |
|---|---|---|---|
| `__Secure-neon-auth.session_token` | Neon Auth | Keeps the person signed in | Set by Neon. Not confirmed |
| `__Secure-neon-auth.local.session_data` | Neon Auth, in our app | Signed copy of the session, so that we ask Neon less often. It contains the user's session details | 5 minutes by default, then renewed |
| `__Secure-neon-auth.session_challenge` | Neon Auth | Completes the Google sign-in | Not confirmed |
| `obhash-cv-consent` | Our server, when someone without a saved profile agrees that we may read their CV | Proof of the consent: wording version, time and a signature tied to the account. The page cannot read it (httpOnly), and it is sent only to `/api` | Up to 24 hours. Removed at the first profile save, by "Delete CV data" and by "Delete my CV and data". Not by signing out |
| Names starting with `KP_` | BotID | The BotID server code reads cookies with this prefix. Whether the basic check sets them, and when, is not confirmed | Not confirmed |
| None expected | Vercel Web Analytics | Vercel says it uses no third-party cookies and identifies visitors by a hash of the request | Vercel says the session is discarded after 24 hours |

Google sets its own cookies on its sign-in pages.

### localStorage (stays until cleared)

| Key | What it holds | Cleared by |
|---|---|---|
| `obhash-learner` | A copy of the profile, CV details, skills, results, progress, portfolio samples and settings. Also a version mark, made from the dates of the profile and the CV consent, so the server can refuse an old copy | Signing out, closing the account or deleting data |
| `better-auth.message` | A short message that tells other tabs about a session change. In the sign-in package; use in our app not confirmed | Nothing in our code |

### sessionStorage (normally until the tab closes)

| Key | What it holds | Cleared by |
|---|---|---|
| `obhash-assistant` | The last 40 assistant messages | Starting a new chat, signing out, closing the account or deleting data |
| `obhash-onboarding-2` | Unfinished sign-up answers, including what we read from the CV | Finishing onboarding. Not by signing out |
| `obhash-test-integrity-` and the session id | Window and paste counts | Submitting the test |

`obhash-webcam` and `obhash-webcam-ok` are no longer written since the third round. A tab opened before it can hold them, always `0`, until it closes.

**Still to decide:** the sign-in cookies, the consent cookie and most storage look necessary for the service. A lawyer has to say whether analytics and the bot check need consent (G20).

## 7. Privacy request steps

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
| Question a score | Section 5 |

Backups may still hold deleted data for a time. For BigQuery it is up to 14 days. For the others it is not confirmed (G16).

## 8. Review of the fields we collect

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

## 9. Legitimate-interest check for AI request logging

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
