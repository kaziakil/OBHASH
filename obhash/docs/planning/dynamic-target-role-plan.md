# Plan: dynamic target role

Status: **done and live, checked on the live site on 23 Dec 2026.** Written 17 Dec 2026 against branch `develop`. This is step 1 of [todo.md](todo.md).

**Goal:** a learner can find and choose any of 922 roles, and every screen shows the skills that role really needs.

**Done when:** a nurse can find and choose a nursing role, sees the skills it needs, and is never given the Data Analyst test.

**Not in this step:** new questions (step 2), server marking and the face check (step 3), and learning paths or interviews for other roles.

## 1. What happens today

| Area | Today | Problem |
|---|---|---|
| Role list | 3 roles in `store/data/roles.json` | A nurse has nothing to choose |
| Role skills | `store/data/role-skills.json`, with "% of job posts" | The percentages are made up |
| Test and learning path | `getAssessment` and `getPath` return the Data Analyst content for every role | The score means nothing for other roles |
| Text interview | Only Data Analyst has one | Other roles see "Loading the interview…" forever |
| Voice interview | Always asks the Data Analyst questions | Wrong questions for other roles |
| Pivots and assistant | Role ids are written in the code | New roles never appear |

The new data is ready. I checked `data/onet-roles.json`:

- It has 922 roles with unique ids and titles, and 46,279 other job titles.
- Each role has 5 to 8 skills (918 have 8) and 4 to 10 daily tasks.
- Every skill id exists in `data/onet-skills.json`, so no links will break.
- The 3 current roles keep their ids, so saved target roles still work.

## 2. Decisions

The owner approved 1 and 2 on 17 Dec 2026. The rest follow from the code.

| # | Decision | Why |
|---|---|---|
| 1 | **Skill importance comes from list order:** first 3 are core, next 3 important, the rest useful | The new data has an order but no importance. For most roles the first 3 come from the role's top tasks. This is our own rule, so screens must not call it employer demand |
| 2 | **Learners can change the order of a role's skills** | They know what they want to work on first. Their order sets which gaps come first, but not the score (section 6) |
| 3 | Search runs on the server | Sending all job titles to the browser is 1.2 MB (255 KB compressed). A search returns at most 20 roles |
| 4 | Other titles and tasks are lists on the `Role` row | We only read them with their role. This is simpler than the separate tables in the database plan |
| 5 | No step to clear old browser results | Owner's decision: they belong to the static version |
| 6 | The API says whether a role has a test (`hasTest`) | Every screen uses one answer, and step 2 changes it in one place |

## 3. Database

Add to `prisma/schema.prisma`. Only the seed writes to these tables.

```prisma
model Role {
  id          String      @id
  title       String
  description String
  onetId      String      @unique
  onetTitle   String
  otherTitles String[]
  tasks       String[]
  onetVersion String
  skills      RoleSkill[]
}

model RoleSkill {
  roleId     String
  skillId    String
  /// The name to show for this role, e.g. "Python" where the skill is "Python (pandas)"
  label      String
  position   Int
  /// core | important | useful, set from position
  importance String
  role       Role   @relation(fields: [roleId], references: [id], onDelete: Cascade)
  skill      Skill  @relation(fields: [skillId], references: [id])

  @@id([roleId, skillId])
  @@index([skillId])
}
```

`Skill` also needs `roles RoleSkill[]`. `LearnerProfile` needs `skillOrder Json?`, which holds the learner's own order for each role: `{ "role id": ["skill id", ...] }`. `LearnerProfile.targetRoleId` stays without a foreign key, so reloading roles never touches learner data.

**Seed:** add `scripts/seed-roles.mjs`, with the same safety check as `seed-skills.mjs` (`--confirm-production` for any database that is not local).

- Run skills first, then roles. `db:seed` runs both.
- Save everything in one transaction, and make it safe to run again.
- Replace a role's skill rows on each run, so a removed skill does not stay behind.
- Never delete a role. Print the counts: 922 roles and 7,368 role skills.

## 4. API

Public data, no sign-in, same style as `/api/skills`.

| Route | Returns |
|---|---|
| `GET /api/roles?q=nurse` | Up to 20 roles: `id`, `title`, `description`, `matchedTitle`, `hasTest`. With no `q`, the 5 main roles |
| `GET /api/roles/[id]` | One role with its skills, tasks and `hasTest`, or 404 |
| `POST /api/roles/near` | The 3 closest roles for a list of skill ids. Nothing is saved |

**Search order:** exact title, title starts with the text, a word in the title starts with it, then the same three checks on other titles. Show the other title that matched, such as "Registered Nurses · also called Staff Nurse".

Order matters. "Nurse" matches the other titles of 34 roles, including a farm manager role (from "nursery"), so title matches must come first.

**Closest roles:** rank by the share of the role's skills the learner has, weighted by importance. Leave out roles with no shared skill.

## 5. Screens

| Screen | Change |
|---|---|
| `/roles` | Searchable dropdown like `SkillSearch`, plus the current target and the 5 main roles as cards |
| `/roles/[id]` | Description, skills with "have" or "missing", buttons to reorder them (section 6), and daily tasks. Remove job posts, percentages and weeks |
| Onboarding | Replace the radio list with the same dropdown |
| Profile | Show importance instead of "% of jobs" |
| Pivots | Use `/api/roles/near`. With no skills yet, link to `/cv` |
| Readiness | Remove job-post wording, use the new importance, and follow the learner's own order |
| Learning path, coach, interviews | Show "being prepared" for roles without content |
| Assistant | See below |

Put the dropdown in one component, `components/app/role-search.tsx`. Wait about 200 ms after typing before searching, and handle loading, no result and error states.

**Assistant:** `set_target_role` accepts only 3 ids today. Change it to take a role name. The browser searches for it and shows the exact role on the approval card before anything changes. If no title matches exactly, let the learner pick from the top results. Also update the fixed role list in `app/api/assistant/route.ts`.

## 6. Changing the skill order

On the role page, a learner can move each skill of their target role up or down.

- Use "Move up" and "Move down" buttons on every row. They work with a keyboard, a screen reader and a phone. Dragging can come later.
- Add "Reset to default order", shown only when the order has changed.
- Keep one order per role, so switching role and back does not lose it.
- Save it with the profile: add `skillOrder` to the learner store, `lib/profile/schema.ts`, `server.ts` and `sync.ts`. Make it optional in the schema, and keep the saved order when a request leaves it out, so a page opened before the release cannot erase it.
- If the role's skills change later, ignore ids that are gone and put new skills at the end.

**What the order changes:** the skill list on the role page and profile, and the order of gaps in the readiness report and assistant.

**What it does not change:** the core, important and useful labels, the CV match and the readiness score. These always use the role's default order. Otherwise a learner could raise their score by moving the skills they already have to the top.

## 7. Roles without a test

In this step only `junior-data-analyst` has `hasTest: true`. The existing test covers all 8 of its new skills. Software Engineer has questions in a file, but they are not loaded until step 2.

For every other role:

- `getAssessment`, `getPath` and `getInterview` return `null`, never Data Analyst content.
- `/assessment/check`, `/assessment` and `/reassess` show: **"Your test is being prepared."** Opening the address directly must not start a test.
- The message offers two useful next steps: see the skills for this role, or update your CV.
- `useNextStep` must not send the learner to the test. It points to the role page instead.
- The dashboard, sidebar and assistant must not say "Take the baseline".

**Webcam:** remove the option and its wording from the check page, and record "not used". Also remove the webcam claims on the landing and privacy pages until step 3 is done. Changed on 23 Dec 2026: "not used" is no longer recorded either.

## 8. Remove made-up figures

- Remove `demand`, `jobPostsAnalysed`, `typicalWeeksToReady` and `demandFreq` from `store/types.ts`. TypeScript then lists every place to fix.
- In `lib/scoring.ts`, rank gaps by the learner's own order if they set one. Otherwise use gap size and importance, then list order. Change the reason from "in 86% of job posts" to "Core skill for this role".
- Fix the same claims on the landing page (`panels.tsx`), `/docs`, `/agent-access` and in the assistant's text.
- `/docs` imports `roles.json` and `role-skills.json` directly. Change that before deleting both files.
- Add the O*NET credit to role pages and `/docs`. The licence requires it, and the wording is in section 4.7 of the [database plan](../technical/database-implementation-plan.md).

**Scores will change.** Customer Support, Digital Marketing and Data Analyst go from 10 skills to 8, so a learner's CV match can move without them doing anything. Mention this in the release note.

## 9. Build order

Each step leaves the app working.

- [x] 1. Add the tables, `skillOrder` and migration, write the seed, run both on a local database
- [x] 2. Add the three API routes and the search function
- [x] 3. Add `hasTest` and the "being prepared" screens, and hide the webcam option
- [x] 4. Move `store/api` and the query hooks to the API, and remove the made-up figures
- [x] 5. Build the dropdown and use it on `/roles` and in onboarding
- [x] 6. Update the role page, profile, pivots, readiness and assistant
- [x] 7. Add skill reordering and save it with the profile
- [x] 8. Delete the two JSON files, add the O*NET credit, run the checks below
- [x] 9. Release: make a Neon backup branch, run the migration, seed, then deploy the app

Step 3 comes before step 5 on purpose. Otherwise a nurse could choose a role and get the Data Analyst test.

## 10. Checks

| Check | Expected |
|---|---|
| Run the seed twice | 922 roles and 7,368 role skills both times, learner rows unchanged |
| Search "nurse" | Nursing roles first, no farm role near the top |
| Search "electrician", "accountant", "data analyst", "tailor" | The obvious role is in the first 3 |
| Search "zzzz", or stop the database | A clear message, not an empty box |
| Choose Registered Nurses in onboarding, then reload and sign in on another device | The role is kept, with its 8 skills |
| Open `/assessment`, `/reassess`, `/path` and all interviews as a nurse | "Being prepared", no Data Analyst content |
| Take the test as a Junior Data Analyst | Works as before |
| Ask the assistant "I want to be a nurse" | The card names the exact role, and nothing changes before approval |
| Switch role and back | Progress for the first role is still there |
| Move a skill up, reload, and sign in on another device | The new order is kept, and the score is the same |
| Reorder, switch role and back, then reset | The order is kept for that role, then returns to the default |
| Use the dropdown and the move buttons with only a keyboard, and on a phone | Works |
| Search the code for `jobPostsAnalysed`, `demandFreq`, "job posts" | Only sample job listings remain |
| `npm run lint` and `npm run build` | Both pass |

## 11. Risks

| Risk | What we do |
|---|---|
| Most learners will see "being prepared" until step 2 | Role page and skill gaps are still useful. Write questions for the most chosen roles first |
| `.env` points at the production database | Work with a local address in `.env.local`. The seed and migration commands stop on other hosts |
| Official titles can be unfamiliar | Search other titles and show the one that matched |
| A saved role id no longer exists | Show "Choose your role again", never a blank page |
| The database is down | Show a retry message. Do not fall back to the 3 old roles |
