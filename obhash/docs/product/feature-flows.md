# Feature flows: learner and admin

How each OBHASH feature works, step by step, for the learner who uses it and the admin who looks after it.

Written 17 Dec 2026. It describes the app **after** the work in [database-implementation-plan.md](../technical/database-implementation-plan.md) and [role-content-plan.md](../content/role-content-plan.md). Until then, [user-flow.md](user-flow.md) describes the current version. The labels were updated on 24 Dec 2026.

**Status labels**

| Label | Meaning |
|---|---|
| Live | Works today. Profile, skills, tests, results and learning progress are saved to the account |
| Built | The code is released, but the feature is switched off |
| Demo | The page exists, with sample data or scripted replies |
| Planned | Not built yet |

**All admin flows are Planned.** There is no admin area in the app today.

## Contents

1. [The two roles](#1-the-two-roles)
2. [The whole journey](#2-the-whole-journey)
3. [Getting started](#3-getting-started): sign-in, onboarding, CV and skills, target role
4. [Know your level](#4-know-your-level): baseline test, readiness report
5. [Learn and practise](#5-learn-and-practise): roadmap, lessons, coach, projects, interviews
6. [Prove it](#6-prove-it): re-test, uplift report, public page
7. [Support features](#7-support-features): assistant, dashboard, other roles, portfolio, CV builder, jobs, reminders, plans, agent access
8. [Account and privacy](#8-account-and-privacy)
9. [Admin-only features](#9-admin-only-features)
10. [What the admin area needs](#10-what-the-admin-area-needs)

## 1. The two roles

| | Learner | Admin |
|---|---|---|
| Who | Anyone who signs in with Google | A person the owner has chosen |
| Goal | Get from 0 to 100% for one role, and prove it | Keep content correct and help learners |
| Starts at | `/chat` | `/admin` |
| Sees | Only their own data | Content, totals and basic account details |

**An admin can never:**

- read a learner's CV, test answers, project answers, coach chats or reflections
- change a score, pass a lesson for someone, or edit an uplift report
- sign in as a learner
- make a learner's report public

This protects the word "verified". If an admin could edit a score, the report would prove nothing.

**Becoming an admin:** the owner sets the first admin in Neon Auth. After that, an admin can give another signed-in user the role. Nobody can give it to themselves. The server checks the role on every admin page and request, and shows "Page not found" to everyone else.

## 2. The whole journey

```mermaid
flowchart LR
  subgraph L[Learner]
    A[Sign in] --> B[CV and profile] --> C[Choose role] --> D[Baseline test]
    D --> E[Readiness and gaps] --> F[Roadmap 0 to 90%] --> G[Re-test] --> H[Uplift report 100%]
  end
  subgraph M[Admin]
    R[Roles and skills] --> C
    Q[Questions] --> D
    S[Lessons and links] --> F
    P[Reported problems] --> Q
  end
  F -. reports a problem .-> P
  D -. reports a question .-> P
```

Admins work on content in the background. **A learner never waits for an admin.**

## 3. Getting started

### 3.1 Sign in (Live)

**Learner**
1. Opens the site and presses "Check my readiness, free".
2. Presses "Continue with Google" and chooses an account.
3. A new learner goes to onboarding. A returning learner goes to `/chat` with their progress loaded.

**If something goes wrong:** if the sign-in check fails, the page offers "Try again". Saved work is not removed.

**Admin**
1. Signs in the same way. "Admin" then appears in the menu.
2. In `/admin/users`, sees name, email, join date, last visit, and target role.
3. Can block an account that is being misused. A reason is required. The person is signed out and sees how to contact us.

### 3.2 Onboarding (Live)

**Learner**
1. **CV (optional):** uploads a PDF, Word or text file, or skips this step.
2. **About you:** the name comes from Google, and education and status come from the CV. The learner corrects them, or fills them in by hand if there is no CV.
3. **Target role and time:** searches for any role, then chooses 2, 5, 8 or 12 hours a week.
4. Lands on `/chat`.

Before step 1, people confirm that they are 16 or older. The server refuses profile saving, new tests, the assistant and CV reading without this.

A reload keeps the answers already given.

**Admin**
1. `/admin` shows how many people start and finish each step, as totals.
2. If many stop at one step, that step needs work. Individual answers are not shown.

### 3.3 CV and skills (Live)

**Learner**
1. Opens `/cv` and uploads a file or pastes text. A note asks them to leave out private details, such as health or religion.
2. Ticks the consent box, which says that an AI company reads the text, and presses "Read my CV". The consent is dated then. The server checks its own record of the consent before it reads anything. We take out the full name, contact details, ID numbers and labelled private lines, such as religion or date of birth, where we can find them. If the page is out of date, it loads the saved copy and the learner tries again. If our text changed since the page was opened, it asks them to reload.
   - For a file, a second box, "Also keep my file, so I can download it again.", is optional and not ticked. The file is stored only if they tick it and reading works.
3. AI finds skills and shows the CV line behind each one.
4. Keeps, removes or adds skills. Nothing counts until they confirm.
5. Skills we don't test are saved as "other skills", which help the assistant but not the score.

The learner can replace or delete the CV at any time. The old file is deleted once a new file is saved. If they read a new CV without ticking the box, the old file stays. If the consent text changes in a way that needs a new answer, or an old consent has no date, one screen asks again: agree, or delete the CV data.

**Admin**
1. In `/admin/skills`, sees the skill names learners add most often that we don't test. Only names used by at least 5 people are listed, so nobody can be recognised.
2. Links a name to an existing skill, for example "MS Excel" to "Microsoft Excel", or puts it on the list of skills to build.
3. Can see how often CV reading fails, but never the CV.

### 3.4 Target role (Live for all 922 roles. 628 of them have a learning path)

**Learner**
1. Opens `/roles` and searches by any job title, for example "digital marketing specialist".
2. Opens a role to see its skills, in-demand tools, real job tasks and the O*NET credit.
3. Presses "Set as my target role". The roadmap is ready at once.
4. Can change role later. Passed lessons that the new role also needs still count.

**Admin**
1. In `/admin/roles`, sees each role's status (`SOON`, `STANDARD`, `TAILORED`), number of learners and missing skills.
2. Edits the short summary, ESCO link, weeks to ready, and which skills count and in what order.
3. Presses "Preview as learner", then "Publish". This creates a new roadmap version. Current learners stay on theirs unless they choose to move.
4. Can hide a role from search. Learners already on it keep it.

O*NET's own values are read-only. They change only through an O*NET update (section 9.3).

## 4. Know your level

### 4.1 Baseline test (Live, with its own questions for each role)

**Learner**
1. Opens `/assessment/check` and reads what is recorded: window changes and pastes. The webcam check is hidden until it works.
2. Presses "I understand, start the test". AI help is now off everywhere.
3. Answers 18 questions in 20 minutes. AI writes them the first time someone chooses the role, and the learner can start once the first few are ready. They can skip, flag and go back. A reload keeps the answers and the same end time. When 5 minutes are left they can add 5 more, as often as they need (WCAG 2.2.1); this is not shown on the result.
4. Submits, or the test submits itself when time runs out.
5. Sees the result. Written answers are checked by AI first, mostly in under a minute.
6. Planned: "Report this question" on the results page.

There is one baseline per role.

**Admin**
1. In `/admin/questions`, filters by skill, type, status or "most reported".
2. Opens a question to see its answer, explanation, how many people got it right, and reports.
3. Approves, edits or removes it. An edit makes a new version, so old results still show what was really asked.
4. If the answer was **wrong**, presses "Remove and correct scores". The page first shows how many results will change.
5. Checks AI marking using practice samples that staff wrote, never real learners' answers.

### 4.2 Readiness report (Live)

**Learner**
1. Opens `/readiness` and sees a score out of 100: 40% CV match and 60% test.
2. Sees skill gaps in order, each with the reason.
3. Presses "Start my roadmap".

**Admin**
1. Sees the average score and most common gaps for a role, shown only when at least 10 learners have a score.
2. Cannot change scores or weights for one person. Scoring rules live in code, so every change is reviewed and gets a version number.

## 5. Learn and practise

### 5.1 Roadmap (Live as a simple list for 628 of 922 roles. The version below is Planned)

**Learner**
1. Opens `/path` and sees five stages: Foundations, Core skills, Job tools, Real projects, Prove it.
2. Skills they already know, from the baseline, are filled in and marked "Already known".
3. Opens the box marked "Next".
4. Sees the percentage rise as they work, with a finish date based on their weekly hours.

Optional topics have a dashed line and don't count. In "Pick one" groups, one is enough.

**Admin**
1. Opens a role in `/admin/roles` and presses "Edit roadmap".
2. Moves topics, marks them required or optional, sets "Pick one" groups and what comes first.
3. The page stops mistakes before publishing: loops, empty stages, or shares that don't add up to 100.
4. Presses "Publish", which changes the role to `TAILORED`.

### 5.2 Lessons and quick checks (Live in a simpler form. The version below is Planned)

**Today:** a lesson is done when its 2 or 3 questions are all answered right, with as many tries as needed. Learners can write a reflection and report a lesson. There are no admin screens.

**Learner**
1. Reads why the lesson matters and a short text, then opens a linked free resource.
2. Presses "Mark as learned" and gets 60% of the credit.
3. Answers 3 quick questions. Getting 2 right gives full credit.
4. If they fail, they see explanations and can try again. Work is not lost.
5. Can write a short reflection, or report a broken link.

**Admin**
1. In `/admin/skills`, opens a skill to see its lessons, links and questions together.
2. Edits text, changes links, and presses "Mark as reviewed". The "Checked automatically" note then goes away for learners.
3. In `/admin/links`, sees links that failed the weekly check and chooses a replacement. One change fixes every role that uses the lesson.

### 5.3 Coach (Live since 24 Dec 2026: AI replies, with prepared steps when AI is busy)

**Learner**
1. Opens the coach from a practice task, or chooses a task on the coach page.
2. The coach asks a question first and reacts to the answer. A hint is always open; the explanation opens after one try.
3. The page shows how much help was used. This never lowers a score.

The coach is off during any test.

**Admin**
1. Edits the question, hint and explanation for a practice topic.
2. Sees which topics need the full explanation most often, which suggests the lesson isn't clear.
3. Cannot read conversations.

### 5.4 Projects (Planned)

**Learner**
1. In stage 4, opens one of three tasks based on real job duties.
2. Reads the brief and checklist, does the work and submits an answer.
3. Sees which checklist points are met and improves the rest.
4. A finished project counts for the roadmap and can be added to the portfolio.

**Admin**
1. Edits the brief and checklist in the roadmap editor.
2. Sees how many people finish each project and which points they miss most.
3. Cannot read submissions or mark them by hand.

### 5.5 Mock interviews (Text, voice and video: AI questions and feedback for every role except "Other". Live)

**Learner**
1. Chooses text, voice or video.
2. Answers 5 questions for their role and gets feedback after each.
3. For video, can watch and download the recording. It stays in the browser tab. Typing works without a camera.
4. Sees a summary. It never counts towards the AI-free score.

**Admin**
1. Reviews interview questions in `/admin/questions`, like any other question.
2. Cannot see or hear answers.

## 6. Prove it

### 6.1 Re-test (Live, with different questions from the baseline)

**Learner**
1. Today it opens after the baseline. Planned: it unlocks at 65% of the roadmap with one project done.
2. Takes a test with the same skills and difficulty, but no repeated questions and no AI.
3. Goes to the uplift report.

Today a learner can repeat the re-test with the same questions, and the new score replaces the old one.

**Admin**
1. Sees a warning if a skill has too few questions left for a fair re-test, and adds it to the build list.
2. Cannot unlock the test early or give an extra attempt. If a fault broke a test, presses "Cancel this attempt". A reason is required, it is logged, and the learner can then start again.

### 6.2 Uplift report (Live, sharing switched off)

**Learner**
1. Opens `/uplift` and sees before and after scores for each skill, gaps closed and time taken.
2. Turns on "Make my verification page public" if they want to share it.
3. Copies the link or saves the report as a PDF.
4. Can turn sharing off at any time, and the link stops working at once.

**Admin**
1. Sees how many reports exist and how many are public.
2. Cannot edit a report. If a removed question changes a score, the report shows "Corrected on (date)".

### 6.3 Public verification page (Built, switched off until the AI's marks are compared with a person's)

**Anyone with the link, such as an employer**
1. Opens `/verify/[id]` without signing in, or enters an ID at `/verify`.
2. Sees first name and initial, role, scores, dates and integrity summary.
3. Never sees the CV, email or answers. If sharing is off, sees "Verification not found".

**Admin**
1. Can look up an ID to confirm it is real when someone asks. Private reports show only "exists, not public".
2. Can take a public page down if it breaks the rules. The learner is told why.

## 7. Support features

### 7.1 Assistant (Live)

**Learner**
1. Asks a question on `/chat`, or in the side chat on other pages.
2. The assistant can suggest an action, such as adding a skill or changing role. Nothing happens until the learner presses "Approve".
3. It is hidden and blocked during tests. The server checks for an open test itself, so a faked page name does not help.
4. A line above the text box says whether chats are saved. They are by default, for up to 60 days, to improve OBHASH. A link goes to the switch in `/settings`.

If a message clearly says that the learner may hurt themselves or is being hurt, the assistant gives a fixed reply with a helpline directory. No AI sees that message, and it is not saved. (Live since 24 Dec 2026.)

We save only the newest message and the reply. We take out the sign-in name, emails, phone numbers and links where we can find them. Live since 23 Dec 2026: see [ai-logging-plan.md](../technical/ai-logging-plan.md).

**Admin**
1. Sees number of messages, errors and slow replies. The admin area does not show the messages. People with access to our database or Google Cloud can read saved chats to improve OBHASH, and the privacy page says so.
2. Can turn the assistant off during a fault. Learners see a short notice, and everything else keeps working.

### 7.2 Dashboard (Live)

**Learner:** opens `/dashboard` to see the next step, roadmap percentage, study time and recent reflections.

**Admin:** has a separate overview at `/admin` (section 9.1).

### 7.3 Roles close to your skills (Live for all roles)

**Learner**
1. Opens `/pivots` and sees nearby roles, with the skills they have and still need.
2. Sets one as the target. Shared lessons carry over.

**Admin:** nothing to manage. It uses skill data and O*NET's related occupations.

### 7.4 Portfolio (Live)

**Learner**
1. Adds a finished project, which is marked "Verified", or their own work, which is not.
2. Edits or removes items.

**Admin:** no access. Portfolios are private.

### 7.5 CV builder (Live)

**Learner**
1. Opens `/cv-builder`, which fills in from their profile, skills and portfolio.
2. Asks for a better summary and accepts or rejects it.
3. Downloads the CV. It never claims a skill they haven't confirmed or proved.

**Admin:** no access to CVs. Sees only how many are made.

### 7.6 Job matches (Built, switched off until a job source agrees in writing)

**Learner, once there is a real job source**
1. Opens `/jobs` and sees jobs ranked by skill match, with missing skills listed.
2. Opens the original advert to apply.

**Admin, once there is a real job source**
1. Sees when jobs were last updated and any import errors.
2. Removes expired or suspicious adverts.

### 7.7 Reminders (Live, but no real one sent yet)

**Learner**
1. Chooses up to 3 days and a time in `/reminders`, never at night, and allows notifications in the browser.
2. Turns them off with one switch, or opens that page from a button in the notification.
3. Signing out stops them in that browser. An iPhone or iPad needs OBHASH on the Home Screen first.

**Admin**
1. Sees how many were sent or failed in the Vercel logs (`[reminders]`). The message text is in `lib/reminders/server.ts`.
2. Cannot send one to people who turned reminders off.

### 7.8 Plans (Demo: no real money)

**Learner**
1. Opens `/plans` to see what is free and what costs money.
2. Until payments are real, every feature is open and the page says so.

**Admin, once payments are real:** finds an order by its number, sees its status and gives refunds in the payment provider's own site. OBHASH never shows card details.

### 7.9 Agent access (Demo: not connected)

**Learner**
1. Turns it on in `/agent-access` and gets a private key for their own AI tool.
2. That tool can read results only. It never gets the CV, answers or chats.
3. Can remove access at any time.

**Admin:** sees how many keys are active, and can cancel one that is being misused.

## 8. Account and privacy

### 8.1 Profile and settings (Live)

**Learner**
1. Updates their name, education, status and weekly hours in `/profile`.
2. Removes wrong details read from the CV in `/profile`: headline, location, jobs, education, skills, certificates and languages.
3. Chooses what to share in `/settings`.
4. Can turn off "Save my assistant chats to improve OBHASH" in `/settings`. We stop saving at once and erase the saved chats, which can take a day or more. Basic facts about AI requests, without any words, are still saved, but the account ID is taken out of the old ones and not added to new ones.
5. Downloads their data as a file, with their test answers in words, a list of stored CV files, basic facts about AI requests linked to their account, and chats we have not copied to Google BigQuery yet. It leaves out sign-in session records and the chats already in BigQuery. They can ask us for those.

**Admin:** cannot edit a profile. Tells the learner how to do it themselves.

### 8.2 Close my account and delete my data (Live, full account deletion Planned)

**Learner**
1. **Close:** presses "Close my account" in `/settings` and confirms. They are signed out and we stop using their data, but we still store it. Saved chats that still wait in our database are not copied to BigQuery. Signing in again shows a page where they can reopen the account, download their data or delete it.
2. **Delete:** presses "Delete my CV and data" and confirms. Profile, skills, scores, progress and the CV file are deleted, and it cannot be undone. Saved assistant chats are erased too, which can take a day or more. Basic facts about AI requests stay, without the account ID. The sign-in name, email and photo, and contact messages, stay until someone removes them by hand.
3. **Delete the CV only:** presses "Delete CV data" in `/profile`. This also withdraws consent. Confirmed skills stay, without the CV lines behind them. Saved assistant chats stay too.
4. If a file cannot be deleted, the learner sees an error and can try again.
5. If OBHASH is still open on another device, that page cannot save the deleted data back. It loads the saved copy, and a notice says that the last change was not saved.

**Admin**
1. If someone asks by email, first points them to the button.
2. If they cannot sign in, checks that they own the email address, then deletes the account. This needs a reason and a typed confirmation, and is logged without personal details.

### 8.3 Report a problem (Planned)

**Learner**
1. Presses "Report" on a question, lesson or link, and chooses a reason.
2. Gets a thank-you message, and a note later if their score changed.

**Admin**
1. Opens `/admin/reports`, with the most reported first. The learner's name is not shown.
2. Fixes, removes or dismisses the item. A question with 2 reports is already hidden, so it can do no more harm.

## 9. Admin-only features

### 9.1 Overview: `/admin`

1. Opens the page and sees what needs attention: reports, broken links, skills waiting for review, and failed AI calls.
2. Sees totals: learners, tests taken, average uplift and most chosen roles.
3. Presses an item to go straight to it.

### 9.2 Review queue: `/admin/skills`

The main weekly job.

1. Skills are listed by how many learners use them, with unreviewed first.
2. Opens the top one, and checks its lessons and 5 random questions.
3. Fixes mistakes and presses "Mark as reviewed".

With 181 skills, reviewing 10 a week takes about 18 weeks. Learners are not held up by it.

### 9.3 Content builds and O*NET updates

AI builds take too long for a web page, so a developer runs them as scripts.

1. The admin adds skills or roles to the build list in `/admin/skills`.
2. A developer runs the build script.
3. The admin sees progress and any failures. New content appears in the review queue.
4. For a new O*NET version, the developer runs the update on a local database first. The admin checks the list of changes before it goes live.

### 9.4 Admin log: `/admin/log`

Every admin change is recorded: who, what, when and why. Nobody can edit or delete entries, and it never contains CVs or answers.

## 10. What the admin area needs

None of this is in the database plan's phases yet.

**Pages:** `/admin`, `/admin/roles`, `/admin/skills`, `/admin/questions`, `/admin/links`, `/admin/reports`, `/admin/users`, `/admin/log`

**Tables**

| Table | Purpose |
|---|---|
| `ContentReport` | Problems reported by learners, one per person and item |
| `AdminLog` | Record of admin changes |
| `BuildRequest` | Skills and roles waiting to be built |
| `QuestionVersion` | What was really asked, when a question is edited |

**Other changes**

- A `requireAdmin()` check used by every `/admin` page and `/api/admin` route.
- A way to cancel a broken attempt. The planned rule of one attempt per role must ignore cancelled ones.
- A "blocked" state, checked on every signed-in request.
- The public privacy page must say what admins can and cannot see.

**Build order**

| Step | Build | When |
|---|---|---|
| 1 | Admin check, log, reports and questions | With phase 6. Needed before release, because unreviewed questions go live |
| 2 | Skills review, links and overview | With phase 7 |
| 3 | Users: list, block and delete | Before release |
| 4 | Roles and roadmap editor | Phase 9, for Tailored roles |

**Known gaps in deletion:** a tab opened before the release can save old data back until it is reloaded, and a CV file that was uploaded but never saved stays until the learner deletes their data. Google keeps erased chats recoverable for up to 14 days. These and the other gaps are listed in "Known gaps" in [s2-gdpr.md](../compliance/s2-gdpr.md).
