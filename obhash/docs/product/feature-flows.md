# Planned features: admin area and learner changes

What is still planned, for learners and for a future admin. The admin sign-in, learners, messages and log are built but not released ([plan 14](../planning/static-features/14-admin-panel.md)). The rest is not built. For the app as it works today, see [user-flow.md](user-flow.md). Updated 26 Dec 2026.

## 1. Admin rules

An admin keeps the content correct. Learners never wait for one.

**An admin can never:**

- read a learner's CV, answers, coach chats, reflections or portfolio
- change a score, pass a lesson for someone or edit an uplift report
- sign in as a learner, or make a report public

This protects the word "verified": if an admin could edit a score, the report would prove nothing.

- Only the owner adds admins, with a script (`scripts/admin-user.mjs`). No screen does this yet, and admins cannot add others.
- The server checks the role on every admin request. Everyone else is sent to the admin sign-in page, and their requests get "Sign in first."
- Totals are shown only for groups of 10 or more learners. Skill names typed by learners are shown only when 5 or more people used them.

## 2. Admin pages

| Page | What the admin does |
|---|---|
| `/admin` | Sees what needs attention (reports, broken links, unreviewed skills, failed AI calls) and totals |
| `/admin/reports` | Handles reported questions, lessons and links, most reported first. The learner's name is hidden |
| `/admin/questions` | Approves, edits or removes test and interview questions. An edit makes a new version. Removing a wrong question first shows how many scores will change |
| `/admin/skills` | Reviews lessons and 5 questions for each skill, most used first. Links new skill names to existing ones |
| `/admin/links` | Replaces links that failed the check |
| `/admin/roles` | Edits a role's summary, skills and roadmap, previews it and publishes a new version. O*NET's own values are read-only |
| `/admin/learners` (built, replaces `/admin/users`) | Finds a learner by name or email. Sees name, email, status, target role, dates, skills, test and uplift scores, window changes, pastes, finished lessons, study minutes and interview scores. No CVs, answers or chats. Can block, unblock or delete the learner's data, with a reason. Cancelling a test attempt that a fault broke is not built |
| `/admin/messages` (built) | Reads contact messages, waiting ones first. Marks them answered or waiting again. Replies by email link |
| `/admin/log` | Reads who changed what, when and why. Nobody can edit it, and it holds no CVs or answers. Built |

An admin can also take down a public result page that breaks the rules, and turn the assistant off during a fault.

## 3. What the admin area needs

- **Tables:** `ContentReport`, `BuildRequest` (skills and roles waiting to be built), `QuestionVersion`. Built: `AdminLog` and the admin sign-in tables (`AdminUser`, `AdminAccount`, `AdminSession`, `AdminVerification`)
- **Code:** an admin check on every admin page and route (`adminRoute` in `lib/admin/access.ts`), and a "blocked" state checked on every signed-in request. Built
- **Privacy page:** what admins can and cannot see

**Build order**

1. Admin check, log, reports and questions. This comes first because unreviewed questions are already live. Built so far: the admin check and the log (plan 14). Reports and questions are not built
2. Skill review, links and overview
3. Users. Built (plan 14, not released)
4. Roles and roadmap editor

## 4. Planned for learners

- **Full roadmap:** five stages, projects and a progress number. See [role-content-plan.md](../content/role-content-plan.md)
- **Re-test:** opens at 65% of the roadmap with one project done. Today it opens after the baseline and 60% of the path's lessons, or after the baseline alone when the role has no path
- **Reports:** choose a reason, report a question from the results page too, and get a note if a score changed. Today learners can report a question during the test, and a lesson, without a reason
- **Corrected scores:** a report shows "Corrected on (date)" when a removed question changes it
- **Full account deletion:** see [S2](../compliance/s2-gdpr.md#deleting-an-account)
