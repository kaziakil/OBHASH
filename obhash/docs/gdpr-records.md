# GDPR records

The records behind our GDPR work: what data we hold, what we do if it leaks, the risks, and how we answer people. Written from the code on 22 Dec 2026.

**Everything here is a first draft. No lawyer has reviewed it.** It describes the code in the working folder on that date, which may not be released yet. The status of each item is in [compliance-checklist.md](compliance-checklist.md), and the decisions are in [gdpr-plan.md](gdpr-plan.md).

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
| What we read from the CV: headline, location, jobs, education, skills, certifications, languages (`cvProfile`) | Fill in the profile, find skills, personalise the assistant | Consent | Neon Postgres | The learner, database admins | Until deleted, or 24 months unused, planned |
| Original CV file, with its name, size, type and upload date | Let the learner download it again | Consent | Private Vercel Blob store. Region not confirmed | The learner, Vercel project admins | Until deleted, or 24 months unused, planned |
| Confirmed skills and the evidence for each (`LearnerSkill`). Evidence can be a line from the CV | Gap report and readiness score | Needed to provide the service. Consent for lines from the CV | Neon Postgres | The learner, database admins | 24 months unused, planned |
| Consent record: yes or no, date given, wording version, date withdrawn | Show what the person agreed to | Our legitimate interest in keeping proof | Neon Postgres | Database admins, and the learner through the export | Deleted with the profile. How long to keep proof is not decided |
| Age confirmation date | Show that the person said they are 16 or older | Our legitimate interest in keeping proof | Neon Postgres | Same as above | Same as above |
| Account closing date (`deletionRequestedAt`) | Stop using a closed account | Our legitimate interest in respecting the choice | Neon Postgres | Same as above | Cleared when the account is reopened |
| Latest result for each role and test: score, score per skill, answers, date (`TestResult`) | Readiness score | Needed to provide the service | Neon Postgres | The learner, database admins | 24 months unused, planned |
| Test sessions: questions served, answers, start, deadline, submit time (`TestSession`) | Run the test and its clock | Needed to provide the service | Neon Postgres | The learner through the export, database admins | 24 months unused, planned. Every session is kept, not only the latest |
| Window changes and pastes during a test (`TestResult.integrity`) | Keep scores fair | Our legitimate interest in fair tests | Neon Postgres | The learner, database admins | Same as the result |
| Contact messages: name, email, topic, message, dates (`ContactMessage`) | Answer people | Our legitimate interest in answering them | Neon Postgres | Database admins. The sender gets a copy in the export if their confirmed sign-in email matches | 12 months, planned |
| CV text sent for reading | Find skills and work history | Consent | Passes through our server and Vercel AI Gateway to an AI provider. We do not save the text | AI provider | Provider's time limit not confirmed |
| Assistant messages and a summary of the learner | Answer in the assistant | Needed to provide the service. Consent for the CV part | Same route. We do not save chats in the database | AI provider. An error log may hold a copy, see section 3 | Provider's and log time limits not confirmed |
| IP address, for limits on frequent requests | Protect the service | Our legitimate interest in security | Memory of the server that handles the request | Nobody looks at it in normal use | Lost when that server stops |
| Hosting logs | Run and fix the site | Our legitimate interest in security | Vercel | Vercel project admins | Not confirmed |
| Page visits. Vercel lists the page, referrer, rough location, browser and device | Improve the site | Our legitimate interest, unless the lawyer says consent is needed | Vercel Web Analytics | Vercel project admins | Vercel says it discards the visitor session after 24 hours. Statistics: not confirmed |

These tables hold no personal data: `Skill`, `Role`, `RoleSkill`, `AssessmentQuestion`, `AssessmentPrep`, `AiRequest`. AI writes the test questions from the role and its skills, with no learner data.

### Data only in the browser

Learning progress, reflections, coach use, time spent, portfolio samples, settings, reminder choices, unfinished sign-up answers and the assistant chat are not saved in our database. Parts of them go to the AI provider when the learner uses the assistant. Mock interview recordings stay in the open tab. A browser's own speech service may send audio to its maker.

### Companies that handle data for us

| Company | What it handles | Agreement |
|---|---|---|
| Neon | Database and sign-in, Singapore | Not confirmed (G13) |
| Google | Sign-in | Not confirmed |
| Vercel | Hosting, CV files, visit statistics, bot check, AI Gateway | Not confirmed (G13) |
| Providers of the AI models `inference-net/schematron-v2-turbo` (CV), `nvidia/nemotron-3.5-lightning-free` (CV backup and assistant) and `recursive/flint-v1.1` (assistant backup) | CV text or assistant messages | Not confirmed. We have not checked which companies run each model, or where |
| Supabase | Hosts the team photos on `/docs`, so it sees the IP address of visitors to that page | Not confirmed |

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
| First day | Find out what data, how many people, and what could happen to them. Ask Neon, Vercel or the AI provider for facts if it started there |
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
| **Young people.** Learners aged 16 and 17 may not understand scoring or consent. Children under 16 may use the app | High | One question about age before onboarding, and once for existing learners. Plain language | The server records the age answer but does not enforce it. The answer is not checked. Ask the lawyer about ages 16 and 17 |
| **Unfair scores.** A score could hurt someone's confidence or chances of a job | High | AI does not score. Employers cannot see scores. A person can look at a score on request | Written answers are scored by number of words, not quality. Fix this before anyone else can see scores. Then check scores for bias |
| **Tracking of window changes and pastes.** A normal event, such as a notification or assistive software, can count as leaving | Medium | People are told before both tests. The counts never fail anyone automatically and are shown next to the score. Only counts are kept | The browser sends the counts, so they can be wrong or faked. Do not treat them as proof |
| **CVs.** They hold a lot of detail, sometimes sensitive | High | Consent first. Private file storage, open only to the owner. Emails, phone numbers and links are removed from the text by pattern before AI reads it. CV data can be deleted | See the known gaps below. Follow the rule in section 4 |
| **AI providers.** They may keep the data or train on it | High | The assistant does not add the learner's name. Contact details are removed from CV text | The code does not ask the gateway to exclude providers that train on data or keep it. Vercel says it does not filter for this by default. Turn on both settings, or confirm that they are on for the team, and get agreements |
| **Data kept too long** | Medium | People can delete most data themselves | No automatic deletion. The sign-in account and contact messages need deleting by hand |
| **A leak or wrong access** | High | Sign-in on profile, test and file routes. The user comes from the session, not the request. Security headers | Access review, backup test and security test |

### Known gaps

These were found in the code on 22 Dec 2026.

1. **Deleted data can come back from an open page.** If OBHASH is still open on another device when the data is deleted, a change made on that page can save the old data again. Opening OBHASH later in another browser no longer does this: that browser now clears its old copy.
2. **Withdrawn CV details can come back.** A page left open on another device since before the withdrawal can save the old CV details again when something changes there.
3. **`/api/cv` has no sign-in check.** It has limits on size and frequency, and it needs a consent value in the request. It does not save the text. `/api/assistant` has no sign-in check either, so neither route can refuse a closed account.
4. **Consent is recorded late.** We save the date when the profile is saved, not when the box is ticked. Someone who has a CV read and then leaves onboarding has no consent record.
5. **A CV file can stay in storage without the app showing it.** This happens if the upload works but reading fails, or if someone leaves onboarding early. "Delete CV data" appears only when CV details are saved. "Delete my CV and data" does remove the file.
6. **Age is recorded but not enforced by the server.** Only the pages ask.
7. **Other tabs keep their assistant chat.** Signing out, closing the account or deleting data now clears the chat in that tab and the reminder choices. A second open tab keeps its own chat until it closes.
8. **Error logs may hold chat text.** The assistant route logs the whole error object. For some failed AI requests, that object can include the messages that were sent. This was read from the code and not seen in a real log.

**Result:** risks are still high for CVs, AI providers, young people and scoring. Before we offer public results or employer access, fix the scoring rule, settle the AI provider terms, and have a lawyer review this assessment.

## 4. Rule for sensitive details in CVs

Sensitive details are health, disability, religion, ethnic origin, political views, union membership, sex life or sexual orientation, and genetic or biometric data. We also take care with criminal records, ID numbers, date of birth and photos.

1. We do not ask for sensitive details and do not need them.
2. We never use them for a score, a skill gap or a recommendation.
3. We ask people on the privacy page to remove them before they add a CV.
4. A team member who sees them does not copy or share them.
5. If someone asks us to remove them, we do it, and we help them add a clean CV.
6. We do not build a feature that looks for them without a new risk assessment.

**What the app does not enforce:** nothing finds or removes sensitive details. The filter removes only email addresses, phone numbers and links that match its patterns. A sensitive detail in a CV is sent to the AI provider, stays in the stored file, and can end up in saved work history, skills or quoted lines. It can also be in the job summary sent to the assistant. The consent text does not mention sensitive details, so a lawyer must say whether that consent is enough. The CV screen does not show a warning yet.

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
| Names starting with `KP_` | BotID | The BotID server code reads cookies with this prefix. Whether the basic check sets them, and when, is not confirmed | Not confirmed |
| None expected | Vercel Web Analytics | Vercel says it uses no third-party cookies and identifies visitors by a hash of the request | Vercel says the session is discarded after 24 hours |

Google sets its own cookies on its sign-in pages.

### localStorage (stays until cleared)

| Key | What it holds | Cleared by |
|---|---|---|
| `obhash-learner` | A copy of the profile, CV details, skills, results, progress, portfolio samples and settings | Signing out, closing the account or deleting data |
| `obhash-reminders` | Reminder days, time and channel | Signing out, closing the account or deleting data |
| `better-auth.message` | A short message that tells other tabs about a session change. In the sign-in package; use in our app not confirmed | Nothing in our code |

### sessionStorage (normally until the tab closes)

| Key | What it holds | Cleared by |
|---|---|---|
| `obhash-assistant` | The last 40 assistant messages | Starting a new chat, signing out, closing the account or deleting data |
| `obhash-onboarding-2` | Unfinished sign-up answers, including what we read from the CV | Finishing onboarding. Not by signing out |
| `obhash-test-integrity-` and the session id | Window and paste counts | Submitting the test |
| `obhash-webcam`, `obhash-webcam-ok` | Always `0`. The webcam check is not offered | Nothing in the app |

**Still to decide:** the sign-in cookies and most storage look necessary for the service. A lawyer has to say whether analytics and the bot check need consent (G20).

## 7. Privacy request steps

**Contact:** the project owner. A backup still has to be named. Requests arrive as contact messages in the database. There is no email alert, so someone has to check at least once a week.

1. **Log it.** Write down the date it arrived, what the person wants, and the due date one month later.
2. **Check who it is.** Prefer the email address of the account. Ask for more only if there is a real doubt, and do not ask for an ID document by default.
3. **Do it.** Use the table below.
4. **Reply within one month.** Say what we did. If we refuse, say why and that they can complain to a data protection authority. A hard case can take up to two more months, but we must say so within the first month.
5. **Close it.** Set `handledAt` on the message and note the result.

| Request | What to do |
|---|---|
| Copy of data | Point to "Export my data" in Settings. Add by hand what it leaves out: sign-in session records, messages sent from another email address, and CV files that were never saved to a profile |
| Correction | Profile and skills can be changed in the app. CV details change when a corrected CV is read. We correct the rest by hand |
| Deletion | Ask the person to sign out on other devices and use "Delete my CV and data". Then remove the sign-in account and contact messages by hand. Check that the data did not come back. The steps for deleting a Neon Auth user have not been tested |
| Withdraw CV consent | "Delete CV data" on the profile page. If it is not shown, do it by hand |
| Object or limit | Stop that use if we can, or explain why not. Closing the account stops most use |
| Question a score | Section 5 |

Backups may still hold deleted data for a time. That time is not confirmed (G16).

## 8. Review of the fields we collect

| Field | Needed? | Why, or what to do |
|---|---|---|
| Name | Yes | Shown in the app. No longer added to assistant requests |
| Email | Yes | Sign-in, and matching requests to an account |
| Photo from Google | No | It comes with Google sign-in, and we found no page in the app that shows it. Check whether we can leave it out |
| Status, education, weekly hours | Yes | Used for planning and advice |
| Language | Not yet | Only English works. Keep it only if a second language is coming |
| Target role, skill order, skills | Yes | Basis of the gap report |
| CV headline, jobs, education, skills | Mostly | Used for advice. Check whether the assistant needs employer names and dates |
| CV location | Doubtful | Shown on the profile only. Consider dropping it |
| CV certifications and languages | Doubtful | Shown on the profile only. Consider dropping them |
| Original CV file | Optional | Only for downloading it again. Consider asking separately, because today every uploaded file is kept |
| Name inside the CV text | Only to fill an empty name | Usually Google has already given us the name. Consider removing it before the text goes to the AI provider |
| Test answers | Yes | Needed for the score and for questioning it |
| Old test sessions | No, after a while | They repeat the answers. Delete them some time after submission |
| Window and paste counts | Yes, as counts | Do not collect more detail |
| Webcam value | No | Always "not used". Remove it until the check exists |
| Consent, age and closing dates | Yes | Proof of what the person chose |
| Contact name, email, topic, message | Yes | Needed to answer |
| Visit statistics | Useful, not essential | Wait for the lawyer's answer |

The review is done, but its actions are not. That is why G12 is still Partly.
