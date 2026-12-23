# Database plan: Neon, Prisma and O*NET 31.1

Status: **profile saving is built** (17 Dec 2026): tables `LearnerProfile` and `LearnerSkill`, route `/api/profile`, sync in `lib/profile/sync.ts`. It saves name, education, status, hours, language, target role, CV details, CV file link and confirmed skills. **The O*NET skill list is built too:** table `Skill` (2,319 skills: our 22 tested ones, plus software, general skills and 1,919 practical work activities for all industries from O*NET), made by `scripts/onet-skills.mjs`, loaded by `npm run db:seed`, read through `/api/skills`. O*NET roles, tasks and job titles are not loaded. **Contact messages are saved too** (22 Dec 2026): table `ContactMessage`, route `/api/contact`. Everything else here is still a plan. Written 17 Dec 2026 against branch `develop`. Updated the same day with the owner's answers.

Read with [role-content-plan.md](role-content-plan.md), which covers roadmaps, questions and progress for each role.

**Goal:** role data comes from the O*NET 31.1 database stored in our own Neon Postgres, and each learner's progress is saved to their account, so it follows them to any device.

**Out of scope:** real job listings and payments.

The O*NET numbers below were measured: I downloaded the files, ran the pruning rules and loaded the result into a temporary local Postgres 17. The numbers for our own app come from the current code.

## 1. Decisions made

| # | Decision | What it means |
|---|---|---|
| D1 | Every role a learner can choose needs its own full 0 to 100% route | All O*NET roles open at release, because lessons and questions are built once per skill and shared. People review content afterwards, so learners never wait. See the role content plan |
| D2 | Questions are dynamic for each role | Each test is drawn from the checked questions for that role's skills, and marked on the server |
| D3 | Remove the sample job-post figures | Show O*NET "In demand" and "Hot technology" labels instead |
| D4 | Everything becomes dynamic and static data is removed | Old browser progress is removed, as confirmed by the owner. Learners start fresh after release |
| D5 | Use the Neon `production` branch | Both connection strings are in `.env`. Development needs the protection below |

### Protecting production

Project `round-union-87128648`, branch `production`, database `neondb`, Postgres 18, Singapore. Checked on 17 Dec 2026: it holds only Neon Auth's 9 tables.

`.env` now points at production, so a careless local command would change live data. `prisma migrate dev` may even offer to reset the database.

1. Develop against a local Postgres 18 in Docker. Its address goes in `.env.local`, which Next.js and our Prisma config read before `.env`.
2. Create migrations locally with `prisma migrate dev`. Production only ever gets `prisma migrate deploy`.
3. `db:migrate` and `db:reset` scripts stop if the host is not `localhost`. The seed needs `--confirm-production` for any other host.
4. Never touch the `neon_auth` schema.
5. Before each production migration, create a Neon backup branch. The free plan only keeps 6 hours of history.

## 2. Where the brief and reality differ

| The brief says | What I found | What we do |
|---|---|---|
| Use `alternate_titles.json` | It returns 404 in 31.1. The file is now `job_titles.json` | Use `job_titles.json` |
| Use `essential_skills.json` | Skills are split in two. `transferable_skills.json` holds 25 more, such as Service Orientation | Use both files |
| Keep `IM >= 3.5` or hot or in demand | Software rows have **no** importance score | Keep the rule, but software needs a different weight (section 6) |
| Weight the CV match by `importanceIM` | Data cleaning, dashboards, SEO and others have no O*NET skill with the same meaning | Keep our 22 tested skills and link them to O*NET through a mapping file |
| Seed with `upsert` | About 78,000 rows, each a separate network call | Bulk `INSERT ... ON CONFLICT DO UPDATE` in batches: same result, far fewer calls |
| Use the Neon adapter | It cannot connect to an ordinary local Postgres without an extra proxy | Use `@prisma/adapter-pg`, which works with both |
| Install Prisma | `prisma@latest` is an 8.0 release candidate, while `@prisma/client@latest` is 7.10.1 | Pin every Prisma package to 7.10.1 |
| One database variable | Prisma migrations need a direct connection | Add `DATABASE_URL_UNPOOLED` |

## 3. Problems in the current code this plan must fix

1. **The answer key reaches the browser.** `getAssessment` returns `answerIndex`, and `components/docs/docs-sections.tsx` (a client component) imports `assessments.json`, so the public `/docs` page ships it too.
2. **Scores can be faked.** The browser calculates its own score. Saving that as it stands would make "verified" meaningless, so the server must mark the test.
3. **All three roles get the data analyst test and path.** A marketing learner is tested on SQL, and that counts for 60% of their score. The new roadmaps and questions use each role's own skills.
4. **Every learner shares the sample verify link.** `/uplift` always links to `/verify/nadia-jda-1`.
5. **Most learning links are placeholders.** 8 of 12 open only a site's home page.
6. **Signing out clears the browser store.** If sync simply copied the store to the server, signing out would erase the saved account data.
7. **A returning learner on a new device would be sent to onboarding.** `LearnerShell` redirects when the local store is empty, so it must wait for the server's answer.

## 4. O*NET data: download, clean, seed

### 4.1 Source files

Base URL: `https://www.onetcenter.org/dl_files/database/db_31_1_json/`. Each file is an object whose records are in `row`.

| File | Rows | Used for |
|---|---|---|
| `occupation_data.json` | 1,016 | Role title and description |
| `job_zones.json` | 923 | Preparation level, 1 to 5 |
| `job_titles.json` | 54,295 | Role search by other job titles |
| `software_skills.json` | 31,821 | Tools, hot and in-demand flags |
| `essential_skills.json` | 18,200 | 10 basic skills, importance and level |
| `transferable_skills.json` | 45,500 | 25 cross-job skills, importance and level |
| `knowledge.json` | 60,060 | 33 knowledge areas, importance and level |
| `task_statements.json` | 18,838 | What people in the role do |
| `task_ratings.csv` | 39 MB | Task importance, for ranking. Use CSV: the JSON is 97 MB |
| `related_occupations.json` | 18,460 | Skills for the 61 roles with little data, and nearby roles on `/pivots` |

The O*NET server is slow. Two larger JSON files timed out at 100 seconds, so the script needs long timeouts, retries and a completeness check.

### 4.2 Scripts

```
prisma/
  schema.prisma
  seed.ts                     loads data/onet into Postgres
  migrations/
scripts/onet/
  download.ts                 fetches raw files into .onet-raw/ (gitignored)
  prune.ts                    cleans them into data/onet/*.json
  role-map.json               our role ids -> O*NET codes
  skill-map.json              our 22 skill ids -> O*NET ids
data/onet/
  roles.json, skills.json, role-skills.json, role-tasks.json, role-titles.json
  manifest.json               version, source URLs, checksums, row counts, date
```

`data/onet/` is committed (about 4 MB of data as CSV, somewhat more as JSON), so anyone can seed without downloading. The raw files are not committed.

### 4.3 Cleaning rules

1. Turn the `IM` (importance, 1 to 5) and `LV` (level, 0 to 7) rows into one row per role and skill.
2. Keep a skill or knowledge row when `IM >= 3.5` and O*NET has not marked it `recommend_suppress = Y`.
3. If `LV` is suppressed, keep the row and store the level as null. This affects 6 rows.
4. Keep software when `hot_technology` or `in_demand` is `Y`. Importance and level stay null: never invent them.
5. Drop occupations with nothing left after rules 2 to 4. This removes 94.
6. Keep the 10 best tasks per role: Core tasks first, then by importance.
7. Trim job titles and remove duplicates within a role, ignoring case. The same title in several roles is valid: "Data Analyst" belongs to 8.
8. Make stable ids: `onet-2-a-1-a` for skills and `sw-microsoft-excel` for software. Map `C++` to `cpp` and `C#` to `csharp` so neither collides with `C`. No collisions were found with this rule.
9. Stop with an error if a count moves more than 10% from the last manifest, or if a role in `role-map.json` is missing.

### 4.4 Measured result

| Table | Rows | Size with indexes |
|---|---|---|
| Role | 922 | 0.4 MB |
| Skill | 388 | 0.1 MB |
| RoleSkill | 21,038 | 2.9 MB |
| RoleTask | 9,166 | 2.0 MB |
| RoleAlternateTitle | 46,282 | 7.9 MB |
| **Total** | **77,796** | **about 13 MB** |

The final tables have a few more columns, so expect a little more. That leaves more than 180 MB of our 200 MB cap for learners. At an assumed 20 KB each, 5,000 learners would use about 100 MB.

### 4.5 First roles

| Our role | O*NET code | O*NET title | Skills and knowledge at IM 3.5+ | Tools kept | Job titles |
|---|---|---|---|---|---|
| `junior-data-analyst` | 15-2051.01 | Business Intelligence Analysts | 11 | 100 | 27 |
| `digital-marketing-associate` | 13-1161.00 | Market Research Analysts and Marketing Specialists | 10 | 51 | 34 |
| `customer-support-specialist` | 43-4051.00 | Customer Service Representatives | 6 | 26 | 62 |
| `software-engineer` (new) | 15-1252.00 | Software Developers | 9 | 153 | 94 |

A single role can have over 100 tools, so showing or scoring all of them would bury the learner. Screens show in-demand tools first, with the rest behind "Show all".

These roles use the ids shown. Other roles use ids like `onet-11-2021-00`.

### 4.6 Seeding

- One transaction per table, in this order: roles, skills, role skills, tasks, titles. Batches of 1,000.
- The seed never writes to learner tables.
- Hand-written fields (summary, weeks to ready, `stageOrder`, our skill mapping) come from our own files, so an O*NET refresh cannot overwrite them.
- If a later O*NET release drops a role, set `retiredAt` instead of deleting it, because a learner may have progress on it.
- The seed prints the target host and needs `--confirm-production` before writing to the production branch.

### 4.7 Licence

O*NET data is CC BY 4.0. We may use and change it, but must credit it, link the licence and say we changed it. No credit in the required form exists in the app today. Add this to the footer of role pages and to `/docs`:

> This page includes information from the O*NET 31.1 Database by the U.S. Department of Labor, Employment and Training Administration (USDOL/ETA). Used under the CC BY 4.0 license. O*NET® is a trademark of USDOL/ETA. OBHASH has modified all or some of this information. USDOL/ETA has not approved, endorsed, or tested these modifications.

## 5. Schema

This replaces the role and learner parts of [database-schema.md](database-schema.md). Update that file in phase 1.

```prisma
generator client {
  provider = "prisma-client"
  output   = "../lib/generated/prisma"
}
datasource db {
  provider = "postgresql"
}

enum RoleStatus {
  SOON
  STANDARD
  TAILORED
}
enum SkillKind {
  TESTED
  ESSENTIAL
  TRANSFERABLE
  KNOWLEDGE
  SOFTWARE
}
enum ImportanceSource {
  ONET
  CURATED
}
enum AttemptKind {
  BASELINE
  REASSESSMENT
}

// ---------- Catalog: written only by the seed ----------
model Role {
  id           String     @id
  onetsocCode  String     @unique
  title        String
  onetTitle    String
  summary      String
  jobZone      Int?
  status       RoleStatus @default(SOON)
  weeksMin     Int?
  weeksMax     Int?
  escoUri      String?
  escoLabel    String?
  onetVersion  String
  retiredAt    DateTime?
  titles       RoleAlternateTitle[]
  skills       RoleSkill[]
  tasks        RoleTask[]
  @@index([status, title])
}
model RoleAlternateTitle {
  roleId    String
  titleKey  String // lower case, for search and duplicates
  title     String
  role      Role   @relation(fields: [roleId], references: [id])
  @@id([roleId, titleKey])
  @@index([titleKey])
}
model Skill {
  id            String    @id
  name          String
  kind          SkillKind
  onetElementId String?
  escoUri       String?
  escoLabel     String?
  roles         RoleSkill[]
  @@index([kind])
}
model RoleSkill {
  roleId           String
  skillId          String
  importanceIM     Float?            // 1 to 5, null for software
  targetLevelLV    Float?            // 0 to 7
  isHotTech        Boolean           @default(false)
  isInDemand       Boolean           @default(false)
  isScored         Boolean           @default(false) // counts in CV match
  scoreImportance  Float?            // set when isScored
  importanceSource ImportanceSource?
  stageOrder       Int?              // from the role's roadmap
  role  Role  @relation(fields: [roleId], references: [id])
  skill Skill @relation(fields: [skillId], references: [id])
  @@id([roleId, skillId])
  @@index([skillId])
}
model RoleTask {
  roleId     String
  onetTaskId Int
  text       String
  isCore     Boolean
  importance Float?
  sortOrder  Int
  role       Role @relation(fields: [roleId], references: [id])
  @@id([roleId, onetTaskId])
}

// ---------- Learner data ----------
model LearnerProfile {
  id            String   @id @default(uuid())
  authUserId    String   @unique // Neon Auth user id
  name          String
  status        String
  education     String
  weeklyHours   Int
  language      String   @default("en")
  onboardedAt   DateTime?
  cvConsentAt   DateTime?
  targetRoleId  String?
  cvProfile     Json?
  cvFile        Json?
  settings      Json
  portfolio     Json     @default("[]")
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt
  skills        LearnerSkill[]
  attempts      AssessmentAttempt[]
  progress      LearningProgress[]
  roadmaps      LearnerRoadmap[]
  reports       UpliftReport[]
}
model LearnerSkill {
  learnerId  String
  skillId    String
  confidence String
  evidence   String
  learner    LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  @@id([learnerId, skillId])
}
model AssessmentAttempt {
  id          String      @id @default(uuid())
  learnerId   String
  roleId      String
  kind        AttemptKind
  form        String
  startedAt   DateTime    @default(now())
  expiresAt   DateTime
  submittedAt DateTime?
  answers     Json?
  scorePct    Int?
  bySkill     Json?
  integrity   Json?
  questions   Json        // chosen question ids and option order
  openScore   Json?       // checklist results for open answers
  learner     LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  @@unique([learnerId, roleId, kind])
}
model LearningProgress {
  learnerId   String
  itemId      String    // a lesson id, or a project topic id
  status      String    // learned | passed | known
  minutes     Int       @default(0)
  reflection  String?
  submission  String?   // practice and project answers
  coachLevel  String?
  updatedAt   DateTime  @updatedAt
  learner     LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  @@id([learnerId, itemId])
}
// The roadmap version a learner started for each role
model LearnerRoadmap {
  learnerId String
  roleId    String
  roadmapId String
  startedAt DateTime @default(now())
  learner   LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  @@id([learnerId, roleId])
}
model UpliftReport {
  id           String    @id @default(uuid())
  publicId     String    @unique // random, 128 bits or more
  learnerId    String
  roleId       String
  displayName  String
  before       Json      // frozen scores
  after        Json
  integrity    Json
  scoreVersion Int
  isPublic     Boolean   @default(false)
  createdAt    DateTime  @default(now())
  learner      LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  @@unique([learnerId, roleId])
}
```

Roadmap, resource and question tables are in the role content plan, section 9.

Design notes:

- `LearnerSkill.skillId` and the learner `roleId` fields are checked in the API, not by foreign key, so catalog refreshes stay independent of learner rows.
- There is no foreign key to Neon Auth's own tables. Neon manages those, and Prisma should not migrate them.
- CV details, settings and portfolio are JSON because we always read them whole.
- `minutesSpent` is the sum of `LearningProgress.minutes`, so it is not stored twice.
- Report scores are frozen, so a later O*NET refresh cannot change a shared result. The one exception is removing a question proved wrong.

## 6. Scoring

The formula stays the same: `readiness = 0.4 x CV match + 0.6 x test`. The CV match weights change here. Test marking and roadmap progress are in the role content plan, sections 3 and 4.

```
weight = scoreImportance x (1.25 if in demand, else 1.10 if hot, else 1)
CV match = weight of skills the learner has / weight of all scored skills
```

`scoreImportance` is the O*NET `IM` value when the mapped skill has one. Otherwise we set it by hand from today's labels: core 4.5, important 3.75, useful 3.0. Those rows are stored as `CURATED`, so we never present our own number as an O*NET one. The 1.25 and 1.10 boosts are also our choice.

**Worked example,** Junior Data Analyst:

| Skill | Mapped to | Importance | Boost | Weight |
|---|---|---|---|---|
| SQL | Structured query language SQL | 4.5 curated | 1.25 | 5.63 |
| Excel | Microsoft Excel | 4.5 curated | 1.25 | 5.63 |
| Power BI or Tableau | Microsoft Power BI, Tableau | 3.75 curated | 1.25 | 4.69 |
| Python (pandas) | Python | 3.75 curated | 1.25 | 4.69 |
| Data cleaning | none | 4.5 curated | 1 | 4.50 |
| Data visualization | none | 4.5 curated | 1 | 4.50 |
| Business communication | Speaking | 3.88 O*NET | 1 | 3.88 |
| Critical thinking | Critical Thinking | 3.88 O*NET | 1 | 3.88 |
| Statistics | Mathematics (knowledge) | 3.82 O*NET | 1 | 3.82 |
| Dashboards | none | 3.0 curated | 1 | 3.00 |

The sample learner has SQL, Excel, data visualization and statistics, so their CV match goes from 48 to 44. That is about 1.5 points less on readiness.

`rankGaps` uses the same weights in place of `demandFreq`. Its reason text changes from "in 86% of job posts" to "In demand" or "Importance 3.9 of 5". Add `SCORE_VERSION = 2` to `lib/scoring.ts`.

Add small unit tests for scoring with `node --test` through `tsx`, so no test framework is needed.

## 7. API

All routes return JSON, check input with zod, and return `{ error }` with a correct status code. The learner is always taken from `auth.getSession()` on the server, never from the request body.

| Route | Method | Sign-in | Purpose |
|---|---|---|---|
| `/api/roles?q=&status=&cursor=` | GET | No | Role list and title search, 24 per page |
| `/api/roles/[id]` | GET | No | Role, skills, top tasks, some job titles |
| `/api/skills` | GET | No | The skills learners can add |
| `/api/learner` | GET | Yes | Everything needed to fill the store |
| `/api/learner` | PATCH | Yes | Profile, settings, target role, CV profile, portfolio |
| `/api/learner` | DELETE | Yes | Delete all learner data and the CV file |
| `/api/roles/[id]/roadmap` | GET | No | Stages, topics and links for an open role |
| `/api/questions/[id]/report` | POST | Yes | Report a wrong question. Only one the learner was given |
| `/api/lessons/[id]/check` | POST | Yes | Mark a quick check on the server |
| `/api/learner/skills` | PUT | Yes | Replace the confirmed skills |
| `/api/learner/progress` | PUT | Yes | Save one topic's progress, and return the new percentage |
| `/api/assessments` | POST | Yes | Start a test: returns questions **without** answers, and a deadline |
| `/api/assessments/[id]/submit` | POST | Yes | Mark on the server and save. Open answers are marked after the reply |
| `/api/uplift` | POST | Yes | Create the report from two saved attempts |
| `/api/uplift/[id]` | PATCH | Yes | Turn public sharing on or off |
| `/api/verify/[id]` | GET | No | Public report. 404 if it is private |

Rules:

- **Caching:** put role queries in a helper with `'use cache'` and `cacheLife('days')`. Next.js does not allow `'use cache'` directly in a route handler. Call `connection()` first in these handlers so the build does not need a database. Learner routes send `cache-control: private, no-store`.
- **Tests:** one attempt of each kind per role. Starting again returns the open attempt with its original deadline. Late submits are accepted for 30 seconds. Submitting twice returns the first result.
- **Limits of "verified":** tab switches, pastes and webcam status are reported by the browser and can be faked. The page should say "reported by the browser".
- **Public report:** shows first name and initial, role, scores, dates and integrity summary. Never email, CV or answers.
- **Not yours:** return 404, not 403, for another learner's record.

## 8. Sync between the browser and Neon

Neon becomes the source of truth. Zustand keeps the screen fast and holds a local copy.

**On sign-in:**

1. `SessionSync` calls `GET /api/learner`.
2. Account data found: it replaces the local store.
3. No account data: this is a new learner, so start onboarding.
4. Local data from the old version or from a different user id: discard it. Never upload it.
5. Set `serverReady`. Only then may `LearnerShell` or `/onboarding` redirect.

**On each change:** the store action updates the screen, then calls its own API mutation. If it fails, keep the change, retry, and show "Not saved yet". Do not subscribe to the whole store and upload it.

**On sign-out:** clear the local store only. Send nothing to the server.

**If the server cannot be reached:** keep local data and show a retry message. Do not treat it as a new learner.

Add `ownerUserId` to the store and raise its persist version from 5 to 6, which clears the old static progress. "Delete my data" in Settings must call `DELETE /api/learner`, or the data would come back at the next sign-in.

## 9. Build phases

Each phase is one pull request and leaves the app working.

### Phase 1: database and schema
- Install `@prisma/client@7.10.1 @prisma/adapter-pg@7.10.1`, and as dev packages `prisma@7.10.1 tsx dotenv`.
- Add a Docker Postgres 18 for development and the production guards from section 1.
- Add `prisma.config.ts` (reads `DATABASE_URL_UNPOOLED`), `prisma/schema.prisma` and `lib/prisma.ts` (one shared client, `server-only`).
- Change the build script to `prisma generate && next build`. Ignore `lib/generated/` in git and ESLint. `prisma generate` must work without a database URL.
- Update `.env.example` (names only) and `docs/database-schema.md`.
- **Done when:** the migration runs locally, and type check, lint and build pass.

### Phase 2: O*NET data
- Write the download and prune scripts, both mapping files and the seed.
- **Done when:** counts match section 4.4, running the seed twice changes no counts, and a test learner row survives a second seed.

### Phase 3: role pages
- Add the role and skill routes, then switch `getRoles`, `getRole`, `getRoleSkills` and `getSkills` to them.
- `/roles`: popular roles first, then search across all roles by any job title.
- `/roles/[id]`: importance, in-demand tools, top tasks and the O*NET credit.
- Load the assistant's role and skill lists from the database, with every open role as a possible target. With 922 roles, the assistant searches for a role instead of receiving the full list.
- Update types, scoring and every screen that uses `demandFreq` or `jobPostsAnalysed`: roles, role page, profile, pivots and readiness.
- **Done when:** roles come from the database and scoring tests pass. In development, keep the three current roles selectable until phase 5.

### Phase 4: learner data
- Add the learner routes, sync and delete.
- Make `/api/cv/file` check that the signed-in learner owns the file. Today anyone with the path can read it.
- Update the privacy page, because data moves from the browser to a database. **Do this before release.**
- **Done when:** progress made in one browser appears in another, and two accounts never see each other's data.

### Phase 5: lessons and roadmaps
- Build the resource table, the content scripts and the first 10 skills. Measure the real speed and number of AI calls.
- Build the rules that make every Standard roadmap.
- Build the new `/path`, quick checks, coach steps and the percentage calculation.
- **Done when:** a Data Analyst learner can go from 0 to 90%, and roadmaps exist for all 922 roles.

### Phase 6: tests and verified reports
- Draw tests from the bank, mark them on the server, and add uplift, verify and interview questions.
- Replace JSON imports in `docs-sections.tsx` with counts from the database, so no answer key is shipped.
- Replace the fixed verify link and remove the sample report.
- **Done when:** a learner reaches 100%, no answer key is in any browser file or response, and they can share and withdraw their own report.

### Phase 7: all skills, then remove static data
- Build the other skills, most used first, and open every role that has what it needs.
- Delete `store/data/` and all demo features. Hide `/jobs` until there is a real source.
- **Done when:** every role is open, or shows "Opening soon" with a known missing skill, and nothing imports from `store/data`.

### Phase 8: release
1. Create a Neon backup branch of `production`.
2. Add both database variables in Vercel for Production only. Preview deployments need their own database, so they never write to live data.
3. Set the Vercel function region to Singapore (`sin1`), next to the database.
4. Run `prisma migrate deploy`, then load O*NET and the finished content, on `production`.
5. Deploy, then run the Chrome checks on the live site.

### Phase 9: after release
- Build Tailored versions of the four main roles, then the most chosen ones.
- Review skills in order of use, and deal with reported questions.

**Rolling back:** redeploy the previous version. The new tables can stay, since old code ignores them. Progress made after release stays in Neon, but the old version will not show it.

## 10. Checks

### Every phase
```bash
npx tsc --noEmit && npm run lint && npm run build
```

### Data (phase 2)
```sql
SELECT count(*) FROM "Role";                                    -- 922
SELECT status, count(*) FROM "Role" GROUP BY 1;                 -- all SOON until phase 5
SELECT count(*) FROM "RoleSkill" WHERE "importanceIM" < 3.5
  AND NOT "isHotTech" AND NOT "isInDemand" AND NOT "isScored";  -- 0
SELECT pg_size_pretty(pg_database_size(current_database()));    -- well under 200 MB
```
`RoleSkill` and `Skill` will be slightly above section 4.4, because our 22 tested skills are added.

### Chrome (phases 3 to 8)
Run with the Claude in Chrome extension against `localhost:3000`. The owner must do the Google sign-in. Check the console and network panel at every step.

| # | Step | Expected |
|---|---|---|
| C1 | Open `/roles` | Popular roles first, no console errors |
| C2 | Search "digital marketing specialist" | Digital Marketing Associate appears |
| C3 | Open `/roles/junior-data-analyst` | SQL and Excel show "In demand", O*NET credit visible |
| C4 | Choose a role outside our main four, such as Accountants | It becomes the target at once, with its own roadmap |
| C5 | Sign in with a new account | Onboarding once, then `/chat`, no redirect loop |
| C6 | Add a skill, then reload | Skill still there, `PUT /api/learner/skills` returns 200 |
| C7 | Clear site data and sign in again | Progress returns, no onboarding |
| C8 | Sign out, then sign in | Progress still there |
| C9 | Sign in as a second account in the same browser | None of the first account's data |
| C10 | Go offline, finish a topic, reconnect | "Not saved yet", then saved |
| C11 | Start the test and read the network response | No `answerIndex` or `rubric` |
| C12 | Reload during the test | Same deadline, not a new timer |
| C13 | Submit, then open `/readiness` | Score matches the saved row |
| C14 | Re-test, share, open the link in a private window | Report shows, without email or answers |
| C15 | Turn sharing off and reload the private window | "Verification not found" |
| C16 | Delete my data, then sign in | Starts from onboarding |
| C17 | Open `/path` for five different roles | Different roadmap for each, every link opens the right lesson |
| C18 | Mark a topic learned, then pass its quick check | Percentage rises both times and matches `/dashboard` |
| C19 | Start tests with two accounts on the same role | Different questions, same number per skill |
| C20 | Compare baseline and re-test questions | None repeated |
| C21 | Go through one role from sign-in to 100% | Every stage can be finished |
| C22 | Repeat C1, C3, C14 and C17 at 390px wide | No sideways scrolling |

### Security
- Call each learner route signed out: 401.
- Call with another learner's attempt or report id: 404.
- Send a made-up `scorePct` with a submit: ignored.
- Search `.next/static` for `answerIndex` and for a known answer: no answer key found.

## 11. Risks

| Risk | What we do |
|---|---|
| Sync erases a learner's data | Sign-out sends nothing, no whole-store upload, checks C7 to C10 |
| A migration hits production by mistake | Local database by default, host checks in scripts, backup branch first |
| AI writes wrong questions or lessons | Two-model check, learner reports, review after opening, and scores corrected when a question is wrong |
| Free AI limits slow down pack building | Scripts continue where they stopped, and the most used skills are built first |
| Neon free plan limits (1 GB storage and 100 compute hours per project each month) | Cache role data. The database sleeps when idle, so the first request after a quiet period is slower |
| Learners notice their score changed | Version the score, keep shared reports frozen |
| Search gets slow on 46,000 titles | Start with prefix search on the index. Add `pg_trgm` only if needed |
| O*NET describes US jobs | Treat it as a skills guide, not as local demand or pay data |

## 12. Sources

- [O*NET 31.1 Database](https://www.onetcenter.org/database.html) and its [licence](https://www.onetcenter.org/license_db.html)
- [Neon: connect from Prisma](https://neon.com/docs/guides/prisma)
- [Neon plans and limits](https://neon.com/docs/introduction/plans)
- [roadmap.sh licence](https://github.com/kamranahmedse/developer-roadmap/blob/master/license)
- [Vercel AI Gateway rate limits](https://vercel.com/docs/ai-gateway/rate-limits)
- [Microsoft Learn catalog API](https://learn.microsoft.com/api/catalog/)
- Next.js route handler and caching guides in `node_modules/next/dist/docs/app/getting-started/`
