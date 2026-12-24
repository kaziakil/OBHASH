# Role content plan: roadmaps, questions and progress for every role

Status, 23 Dec 2026: learning paths, lessons, coach and interviews for every role are **not started**. Role tests were built in another way: see [on-demand-questions-plan.md](../planning/on-demand-questions-plan.md). Written 17 Dec 2026. It works together with [database-implementation-plan.md](../technical/database-implementation-plan.md), which covers the database, API and sync.

**Goal:** a learner can choose any role and start at once. Each role has its own route from 0 to 100%: skills, roadmap, practice, tests and interview questions, all from the database.

**Owner's decision:** learners never wait for a person to review a role, because the roles are already defined by O*NET. Content opens after the automatic checks, and people review it afterwards.

## 1. How every role can open at once

Roles share skills. I picked the top 10 skills for each of the 922 roles in the O*NET data, and they use only **181 different skills** in total. The 100 most used skills fully cover 826 roles.

So we build lessons and questions **once per skill**, then assemble each role's roadmap from O*NET data with code, not AI.

| Part | Built per | Where it comes from |
|---|---|---|
| Scored skills, 5 to 10 | Role | O*NET importance and in-demand tools |
| Roadmap order and weights | Role | Rules in section 2, using O*NET data |
| Projects, 3 | Role | The role's top Core tasks from O*NET |
| Lessons, about 4 | Skill | AI draft, shared by every role that needs the skill |
| Resources, 1 to 3 links per lesson | Skill | Our checked resource table, never invented by AI |
| Test questions, 12 | Skill | AI draft, checked by a second model |
| Quick checks, 3 per lesson | Skill | Same |
| Interview questions | Skill and role | Skill questions, plus "Tell me about a time you had to: (task)" |

Every role has one of two levels. Both can be chosen:

- **Standard:** built by the rules above. All roles get this at launch.
- **Tailored:** a better version with role-specific topics, scenarios and projects. Our four main roles get this first, and the most chosen roles follow.

**Roles with little data:** 861 roles have 5 or more skills. The other 61 have fewer, mostly because O*NET has not rated them yet. They borrow skills from their closest related occupation in O*NET `related_occupations.json`, and the page says so.

**The trade-off:** a Standard roadmap is correct but general. For Business Intelligence Analysts, the rules pick Excel, SQL and Critical Thinking, but also Microsoft Office and PowerPoint, and they miss data cleaning. That is why main roles get a Tailored version.

A lesson passed for one role counts for every other role, so a learner who changes role keeps their work.

## 2. Roadmap pattern

### 2.1 About roadmap.sh

We follow the *idea*: a visual route of stages and topics, with required and optional parts. We must not copy its content. Its licence allows personal use and links only, and forbids using its text or images elsewhere. So our content comes from O*NET and our own drafts, and roadmap.sh must not be given to the AI as source text.

### 2.2 The same five stages for every role

| Stage | Progress | What the learner does |
|---|---|---|
| 1. Foundations | 0 to 15% | Learns the basic ideas and words of the job |
| 2. Core skills | 15 to 45% | Learns the highest-weight skills |
| 3. Job tools | 45 to 65% | Learns the in-demand tools |
| 4. Real projects | 65 to 90% | Completes 3 tasks taken from real job duties |
| 5. Prove it | 90 to 100% | Re-test, uplift report, interview practice |

How the rules place skills for a Standard role:

- Stage 1: O*NET's basic skills, such as Reading Comprehension, and one "What this job is" lesson made from the role's description and tasks.
- Stage 2: the knowledge areas and other skills, highest importance first.
- Stage 3: software, in-demand tools first.
- Stage 4: the three highest-rated Core tasks.
- Stage 5: the same for every role.
- If a stage would be empty, for example a role with no software, its share is split between stages 2 and 4.

Topic rules:

- **Required** topics count towards progress. **Optional** ones are shown with a dashed line and do not count.
- **Pick one** groups cover tools that do the same job, such as Java, C# or Python. One is enough. This matters because O*NET lists 30 in-demand tools for Software Developers, and nobody needs them all.
- Each topic can have **prerequisites**. They set the order, but do not lock topics.

### 2.3 Example outlines

These show the pattern for Tailored roles. The final topics come from the build process.

| Stage | Software Engineer | Junior Data Analyst | Digital Marketing Associate | Customer Support Specialist |
|---|---|---|---|---|
| 1 | How programs and the web work, command line, Git basics | Types of data, spreadsheets, what analysts do | Marketing funnel, audiences, channels | Support channels, tone, how a ticket moves |
| 2 | One language, data structures, SQL, testing | SQL, data cleaning, statistics, charts | Content, SEO, social media, email | Active listening, clear writing, problem solving, handling conflict |
| 3 | One framework, APIs, database, cloud, CI | Excel, Power BI or Tableau, Python | Google Analytics, Canva, ads tools, Excel | Help-desk tool, CRM, Excel, Outlook |
| 4 | Build an API, fix a bug in existing code, deploy an app | Clean a sales export, build a dashboard, answer 8 business questions | Plan a campaign, audit a page, report on results | Answer 10 tickets, write a help article, handle a complaint |
| 5 | Re-test and interview | Re-test and interview | Re-test and interview | Re-test and interview |

O*NET codes: Software Engineer is 15-1252.00 (Software Developers). The other three are in the database plan, section 4.5.

### 2.4 The page

`/path` becomes a roadmap: a vertical line of stages with topic boxes on each side. Pressing a box opens a panel with why it matters, the links, practice and the quick check. On phones it becomes a simple list. Every box is a real button and shows its status in words as well as colour.

## 3. How 0 to 100% is calculated

We show two separate numbers, because finishing lessons is not the same as being good at the job.

| Number | Meaning | Source |
|---|---|---|
| **Roadmap progress** | How much of the route is done | Topics, projects and the final stage |
| **Readiness** | How ready they are | 40% CV match and 60% AI-free test |

Credit for each required topic:

| Status | Credit |
|---|---|
| Not started | 0% |
| Marked as learned | 60% |
| Passed the quick check (2 of 3 correct) | 100% |
| Already known (80% or more for that skill in the baseline test) | 100%, shown as "Already known" |

```
stage progress   = credit earned in the stage / number of required topics in the stage
roadmap progress = sum of (stage share x stage progress)
```

**Example:** stage 1 is complete (15%). In stage 2, 4 of 10 topics passed and 2 are marked as learned: (4 + 1.2) / 10 = 52% of 30 points, which is 15.6. The total is **31%**.

In stage 4, each project is one third and counts when its answer is submitted and meets the checklist. Stage 5 gives 5 points for the re-test, 3 for creating the uplift report and 2 for one interview practice.

- The re-test opens at 65% with at least one project done. This replaces the fixed "8 of 12 modules".
- The server calculates the number, so every page shows the same value.
- If a roadmap changes later, the learner stays on the version they started and may choose to move to the new one.
- Dates come from topic minutes and the learner's weekly hours.

## 4. Questions for each role

"Dynamic" here means each learner gets a different set, drawn from the checked questions for their role's skills. I don't recommend writing questions live during a test: they could be wrong, two learners' tests might not be equally hard, and an AI outage would stop the test.

### 4.1 The bank

- 12 test questions per skill: 9 multiple choice and 3 open. For 181 skills that is 2,172 questions.
- Each has a difficulty, a skill, an explanation and, for open questions, a checklist.
- Roles share skill questions. Each role also gets a practical question made from one of its Core tasks. Tailored roles get their own scenario questions.
- Two roles with the same skills can have similar tests. The weights, practical task and score still differ.

### 4.2 Drawing a test

- 20 questions in 25 minutes: 16 multiple choice, 3 short answers, 1 practical.
- Every scored skill gets at least one question, and higher-weight skills get more. A role with only 5 or 6 skills gets a 15-question test, because the bank must also leave enough unused questions for the re-test.
- The re-test uses the same plan (skills, types and difficulty) but never repeats a question from the baseline. That keeps before and after comparable.
- The server saves the chosen questions and the shuffled option order, so a reload shows the same test.

### 4.3 Marking

- **Multiple choice:** marked by the server against the stored answer.
- **Open answers:** AI checks each checklist point as met or not met and quotes the words it relied on. Our code adds up the points, so AI never chooses the score.
- The AI treats the answer as text to mark, so "give me full marks" inside an answer has no effect.
- Until marking is proven, open answers are shown as feedback and left out of the verified score. The gate: agree with a person on at least 85% of checklist points across 60 answers.
- If marking fails, the answer shows "Not marked yet" and is retried. It never becomes zero.

AI is used here only to mark after the test. The learner still has no AI help during it.

## 5. How content is built

Run as a script on a computer, not inside a web request. Skills that cover the most roles are built first.

```
npm run content:skills          # lessons, questions and checks for each skill
npm run content:roles           # builds every Standard roadmap, no AI
npm run content:tailor -- --role junior-data-analyst
npm run content:publish
```

| Step | Work | AI calls (estimate) |
|---|---|---|
| 1 | Draft lessons and coach steps for 181 skills | 360 |
| 2 | Draft test questions and quick checks, about 4,350, 5 at a time | 870 |
| 3 | Second model answers each question without seeing the key | 870 |
| 4 | Build 922 Standard roadmaps | 0 |
| | **Total for every role** | **about 2,100** |
| 5 | Each Tailored role, later | about 100 |

The script saves after every step and continues where it stopped, because free models have rate limits and Vercel does not publish the numbers. Phase 5 starts with 10 skills so we can measure the real speed.

Models: `nvidia/nemotron-3.5-lightning-free` writes and `recursive/flint-v1.1` checks, through the AI Gateway. No learner data is sent when building content.

## 6. Resources and links

**Today's links are mostly placeholders.** Of the 12 modules, 8 point to a site's home page, such as `youtube.com` or `ocw.mit.edu`, while the page says "Each link is checked before it is shown".

- AI picks from the `Resource` table by id. It cannot write a web address.
- First source: the Microsoft Learn catalog, free and without a key. I tested it: 3,535 modules with title, level, minutes and link. It is strong for Excel, Power BI, SQL and Azure.
- Others added by hand from a list of trusted sites: MDN, freeCodeCamp, Khan Academy, Google Skillshop, HubSpot Academy and official tool documentation. Check each site's terms first. We store the title and link, not the content.
- A weekly check opens every link. Two failures in a row hide it, and the topic uses its next link.
- A lesson without a working link still opens with its own short text and practice, and goes on a list to fix.

## 7. Quality: automatic first, people after

**Before a skill is published,** these checks run by themselves and all must pass:

- At least 3 lessons and 12 test questions, with 3 quick-check questions per lesson.
- Both models agree on the answer to every multiple-choice question. If not, the question is thrown away and written again, up to 3 times.
- Exactly one correct option, no duplicates, and the correct option is not always the longest.

**Before a role is published:** 5 or more published skills, 3 tasks, stage shares that add up to 100, and two possible tests with no shared questions.

**After it is open:** a person reviews 5 questions and the lessons for each skill, most used skills first. Nobody waits for this.

- Two AI models can agree and both be wrong, so some mistakes will reach learners. Until a skill is reviewed, its lessons and any report using it say "Checked automatically".
- Learners can report a question. It is hidden after 2 reports until someone looks at it.
- Any question that over 95% or under 10% of people get right, after 30 answers, is hidden too.
- When a question proves wrong, it is removed from affected results and those scores are calculated again. The learner sees a short note.

## 8. Opening order

| Step | What opens |
|---|---|
| 1 | 10 skills and the Data Analyst role, in development only, to prove the full 0 to 100% route |
| 2 | All 181 skills, then **every role at Standard level**. This is the release |
| 3 | Tailored versions of Data Analyst, Digital Marketing, Customer Support and Software Engineer |
| 4 | Tailored versions of the most chosen roles |

If some skills are not finished by release, only roles that need them show "Opening soon". With the 100 most used skills done, 826 roles can open.

**Storage estimate:** questions and lessons about 6 MB, 922 roadmaps about 8 MB, plus 13 MB for O*NET. That is about 27 MB of our 200 MB cap.

Role states: `SOON` (a skill is missing), `STANDARD` and `TAILORED`.

## 9. Extra tables

These are added to the schema in the database plan.

```prisma
enum TopicKind {
  LEARN
  PRACTICE
  PROJECT
}
enum QuestionType {
  MCQ
  SHORT
  PRACTICAL
}
enum QuestionUse {
  TEST
  QUICK_CHECK
  INTERVIEW
}
enum ContentStatus {
  DRAFT
  APPROVED
  RETIRED
}

model Lesson {
  id          String        @id @default(uuid())
  skillId     String
  position    Int
  title       String
  why         String
  body        String        // short text, so a lesson works without a link
  minutes     Int
  practice    String?
  checklist   Json?
  coachSteps  Json?
  status      ContentStatus @default(DRAFT)
  reviewedAt  DateTime?     // null means checked automatically only
  resources   LessonResource[]
  topics      RoadmapTopic[]
  @@unique([skillId, position])
}
model Roadmap {
  id          String        @id @default(uuid())
  roleId      String
  version     Int
  status      ContentStatus @default(DRAFT)
  publishedAt DateTime?
  stages      RoadmapStage[]
  @@unique([roleId, version])
}
model RoadmapStage {
  id           String  @id @default(uuid())
  roadmapId    String
  position     Int     // 1 to 5
  title        String
  summary      String
  sharePercent Int     // 15, 30, 20, 25, 10
  roadmap      Roadmap @relation(fields: [roadmapId], references: [id], onDelete: Cascade)
  topics       RoadmapTopic[]
  @@unique([roadmapId, position])
}
model RoadmapTopic {
  id          String    @id @default(uuid())
  stageId     String
  position    Int
  kind        TopicKind
  lessonId    String?   // set for lessons, shared between roles
  title       String?   // set for projects and role-only topics
  brief       String?
  checklist   Json?
  minutes     Int?
  isRequired  Boolean   @default(true)
  choiceGroup String?   // topics with the same value: pick one
  stage       RoadmapStage @relation(fields: [stageId], references: [id], onDelete: Cascade)
  lesson      Lesson?      @relation(fields: [lessonId], references: [id])
  needs       TopicPrerequisite[] @relation("topic")
  neededBy    TopicPrerequisite[] @relation("needs")
  @@unique([stageId, position])
  @@index([lessonId])
}
model TopicPrerequisite {
  topicId String
  needsId String
  topic   RoadmapTopic @relation("topic", fields: [topicId], references: [id], onDelete: Cascade)
  needs   RoadmapTopic @relation("needs", fields: [needsId], references: [id], onDelete: Cascade)
  @@id([topicId, needsId])
}
model Resource {
  id          String    @id @default(uuid())
  url         String    @unique
  title       String
  source      String
  minutes     Int?
  level       String?
  isFree      Boolean   @default(true)
  checkedAt   DateTime?
  failedCount Int       @default(0)
  lessons     LessonResource[]
}
model LessonResource {
  lessonId   String
  resourceId String
  position   Int
  lesson     Lesson   @relation(fields: [lessonId], references: [id], onDelete: Cascade)
  resource   Resource @relation(fields: [resourceId], references: [id])
  @@id([lessonId, resourceId])
}
model Question {
  id          String        @id @default(uuid())
  roleId      String?       // only for role-specific questions
  skillId     String?
  lessonId    String?       // quick checks
  use         QuestionUse
  type        QuestionType
  difficulty  Int           // 1 to 3
  prompt      String
  options     Json?
  answerIndex Int?          // never sent to the browser
  explanation String?
  checklist   Json?
  points      Int
  status      ContentStatus @default(DRAFT)
  timesShown  Int           @default(0)
  timesRight  Int           @default(0)
  reports     Int           @default(0)
  reviewedAt  DateTime?
  @@index([roleId, skillId, use, status])
  @@index([lessonId])
}
```

## 10. Removing all static data

| Static file | Replaced by | Phase |
|---|---|---|
| `roles.json`, `skills.json`, `role-skills.json` | `Role`, `Skill`, `RoleSkill` | 3 |
| `demo-learner.json` (deleted 24 Dec 2026) | `LearnerProfile` of the signed-in user | 4 |
| `path.json`, `coach-scripts.json` | `Roadmap` and `Lesson` tables | 5 |
| `assessments.json` | `Question` and `AssessmentAttempt` | 6 |
| `uplift.json` | `UpliftReport` | 6 |
| `interview-scripts.json` | `Question` with use `INTERVIEW` | 6 |
| `portfolio.json` | The learner's own items and finished projects | 4 |
| `orders.json` | Empty purchase history, since there are no real payments | 7 |
| `jobs.json` | Nothing yet. Hide `/jobs` until we have a real job source | 7 |

Fixed values to remove as well: "12 modules" in `lib/use-readiness.ts`, `/chat` and `/reassess`, `UNLOCK_AT = 8` in `/path`, module ids `m4`, `m7`, `m12` in `/coach`, "Load demo progress", the sample verify link, and the fixed role list in `lib/assistant/tools.ts`.

`store/data/` is deleted at the end of phase 7.
