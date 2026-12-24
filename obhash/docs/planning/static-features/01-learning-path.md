# Plan 1: Learning path

Status: live since 24 Dec 2026. Junior Data Analyst has 24 lessons for 8 skills, loaded from `data/lessons/junior-data-analyst.json` by `npm run db:seed`. **No person has reviewed them.** For other roles the free model writes the lessons. Its two trial skills had factual mistakes, so every lesson shows "Written by AI, not reviewed yet". Resource links stay hidden until the weekly link check has run. Add more links with `scripts/review-lessons.mjs link`.

**Tested as a beginner on 24 Dec 2026 (local):** works. Fixed: links stayed hidden until Sunday, the path did not say when the re-test opens. Missing: "Mark done" checks nothing, and no person or second AI has checked the lessons of other roles.

**Junior Data Analyst has a starter set** (24 Dec 2026): 24 lessons for its 8 skills in `data/lessons/junior-data-analyst.json`, loaded by `npm run db:seed` or `npm run db:seed:lessons`, so the free model never writes these skills. Claude wrote them. SQL, spreadsheet formulas and sums were run again. The pandas code was only compared with the pandas documentation. No person has reviewed them, so they keep the label. Ten official links come with them, chosen by AI and opened once. The other roles still depend on the free model.

Different from the plan: work skills without an industry are held back too (first aid and cranes are among them), so AI may write 905 skills, 628 roles get a path and 296 have every skill allowed. The daily limit is two newly tested roles for each learner.

 Shared rules, build order and table owners: [init.md](init.md). The full design is [role-content-plan.md](../../content/role-content-plan.md); this is a smaller first version.

## What is static today

- `getPath()` in `store/api/index.ts` returns `store/data/path.json`: 12 fixed modules for Junior Data Analyst. Every other role gets "being prepared".
- The page says "Built from your top gaps", but every learner sees the same modules, whatever their score.
- Of the 9 outside links, 7 open only a site's home page. The page still says "Each link is checked before it is shown". Nothing checks them.
- The numbers 8 and 12 are written into the code: `path/view.tsx` (`UNLOCK_AT`), `lib/use-readiness.ts`, and the chat, dashboard and re-assessment pages.
- Finished modules, minutes and reflections stay in one browser (`store/client/learner-store.ts`).
- "Load demo progress" marks all 12 modules done for anyone who presses it.
- The unlock rule only disables a button on `/path`. Opening `/reassess` directly skips it, and the server does not check it.

**In short:** AI writes the lessons when a learner first needs them. Code chooses which lessons each learner gets. (Owner's decision, 24 Dec 2026.)

## What the learner gets

1. After the baseline, `/path` shows lessons for their own biggest gaps, in order, with weeks based on their weekly hours.
2. If a lesson is not written yet, they see "Writing your lessons, 2 of 5 skills ready". They can start the first one while the rest are written.
3. Each skill has 2 short lessons and 1 practice task. They work without any outside link.
4. "Mark done" and reflections are saved to the account, on any device.
5. An AI lesson says "Written by AI, not reviewed yet" and has a "Report a problem" button.
6. The page says clearly which gaps have no lesson.

## How it works

### Who does what

| Part | Done by | When |
|---|---|---|
| Rank the gaps, choose lessons, plan the weeks | Code | Each time the page opens |
| Write lessons and practice tasks | AI | Once per skill, when first needed |
| Check the format | Code | Before a lesson is saved |
| Links | A person's list, never AI | Added later |

A lesson belongs to a skill, not to a learner or role. The next learner with the same gap gets it at once, with no AI request.

### Building the path

1. Read the role's skills, the saved baseline (`TestResult`, form A) and the learner's own skill order.
2. Rank the gaps with `rankGaps()` from `lib/scoring.ts`, so `/path` and `/readiness` agree.
3. Take the first 5 gaps whose skill is allowed (see "Skills AI must not teach").
4. Start writing for any of them without lessons.
5. Fill the weeks in order, using lesson minutes and `weeklyHours`.
6. List higher gaps that were left out as "Lesson not ready yet".

If every skill scores 70 or more, there are no gaps. Say so, and offer the re-assessment.

### Writing the lessons

This follows `lib/assessment/generate.ts`, which already writes the test questions.

1. Writing starts when the baseline is submitted, and again if the learner opens `/path` and something is missing.
2. One server takes a lease on the skill (`LessonPrep`), so two learners never cause the same work twice.
3. One AI request writes the whole set for one skill: 2 lessons, 1 practice task with a checklist, and the coach's three steps (question, hint, explain).
4. The prompt holds the skill's name and other names for it. It holds no learner data and no role, because the lessons are shared.
5. Code rejects the set if a part is missing, too short or too long, a title repeats, or the text has a web address.
6. A good set is saved whole and shown. After 3 failures in a row the skill rests for 10 minutes, then can be tried again.

A new path needs up to 5 requests, plus retries. Skills with saved lessons need none.

### Skills AI must not teach

A wrong lesson about medicine or electrical work can hurt someone. Code holds these skills back, using the `kind` and `industry` we already store:

- **Work skills** in Healthcare, Healthcare support, Construction, Installation and repair, Production, Transport, Security and safety, Legal, Farming and forestry, and Social services.
- **Knowledge areas:** Medicine and Dentistry, Therapy and Counseling, Law and Government, Public Safety and Security, Building and Construction, Mechanical, and Chemistry.

What that means, counted in `data/onet-roles.json` and `data/onet-skills.json` on 24 Dec 2026:

| | Count |
|---|---|
| Different skills used by the 922 roles | 1,651 |
| Held back | 705 |
| AI may write | 946 |
| Roles with 3 or more allowed skills, which **get a path** | 648 |
| Roles with every skill allowed | 366 |

All 8 skills are allowed for each of the 5 main roles. A Registered Nurse has only 3 of 8, and an Electrician 2 of 8, so an electrician gets no path yet. A role with fewer than 3 allowed skills shows its skill list and why there are no lessons.

This is a first rule, not a safety review. A person should read the list of allowed skills once before every role opens.

### Links

Lessons are complete without links. Links come later, from a list a person makes: the Microsoft Learn catalog, MDN, freeCodeCamp, Khan Academy and official tool documentation. Read each site's terms first, and store only the title and address. A link belongs to a skill.

### Unlocking the re-assessment

- The learner finishes **60% of the path's lessons**, rounded up. A full path has 15 lessons, so that is 9.
- It cannot unlock while lessons are still being written. Skills that failed are left out of the count.
- The server checks this in `openSession()`, next to the baseline check.
- A role without a path needs only the baseline, as today.
- A learner with an open or finished re-assessment is never locked out by new lessons.

### Checking links

- A weekly job opens each link. Two failures in a row hide it. One success shows it again.
- It opens only `https` addresses on the trusted site list, with a short time limit.
- The page then says "Links are checked every week", with the date.

### Differences from role-content-plan.md

| Full design | This version |
|---|---|
| Roadmaps stored for 922 roles, five stages | Path worked out by code, one list of gaps |
| Quick checks with 60% or 100% credit | Done or not done |
| Projects from job tasks | One practice task per skill |
| Opens at 65% with one project | Opens at 60% of lessons |
| Lessons written ahead of time by a script | Written when first needed |
| A second AI checks before publishing | Format checks only, then reports from learners. See Decisions |

That plan also says 181 skills cover every role. This is out of date: today it is 1,651.

The lesson table stays close to that design, so stages and quick checks can be added later.

## Database

```prisma
/// Written by AI once per skill and shared by every learner. Never holds learner data
model Lesson {
  id         String    @id @default(uuid(7))
  skillId    String    // no foreign key, like LearnerSkill
  position   Int
  /// learn | practice
  kind       String
  title      String
  why        String
  body       String
  minutes    Int
  practice   String?
  checklist  String[]
  /// [{ level, text }] for practice lessons: the coach's prepared steps (plan 2)
  coachSteps Json?
  /// published | hidden | retired
  status     String    @default("published")
  /// Empty means no person has reviewed it
  reviewedAt DateTime?
  createdAt  DateTime  @default(now())
  progress   LessonProgress[]

  @@index([skillId, status, position])
}

/// Where lesson writing stands for a skill. Works like AssessmentPrep
model LessonPrep {
  skillId    String    @id
  /// generating | ready | failed
  status     String
  leaseUntil DateTime?
  failures   Int       @default(0)
  updatedAt  DateTime  @updatedAt
}

model LessonProgress {
  learnerId  String
  lessonId   String
  doneAt     DateTime?
  reflection String?
  /// Set when the learner reports a problem. One report for each learner
  reportedAt DateTime?
  updatedAt  DateTime       @updatedAt
  learner    LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  lesson     Lesson         @relation(fields: [lessonId], references: [id])

  @@id([learnerId, lessonId])
}

/// A free page about a skill, added by a person
model Resource {
  id        String    @id @default(uuid(7))
  skillId   String
  url       String
  title     String
  source    String
  minutes   Int?
  checkedAt DateTime?
  /// Failed checks in a row. Hidden from 2
  failures  Int       @default(0)

  @@unique([skillId, url])
}
```

Retire a lesson instead of deleting it, so progress is kept. Add `lessonProgress LessonProgress[]` to `LearnerProfile`.

## API

| Route | Does |
|---|---|
| `GET /api/path/[roleId]` | The learner's path with progress, skills still being written, gaps without lessons, `needed` and `unlocked`. Starts missing lessons. 404 when the role has no path |
| `PUT /api/path/progress` | `{ lessonId, done?, reflection? }`. Reflection up to 1,000 characters |
| `POST /api/path/report` | `{ lessonId }`. After reports from 3 learners the lesson is hidden until a person looks at it |
| `GET /api/jobs/links` | Weekly link check, protected by `fromCron()` |

## Files to change

| File | Change |
|---|---|
| `lib/path/server.ts` (new) | Build the path, unlock rule, save progress |
| `lib/path/write.ts` (new) | Lease, prompt, format check, save. Copies the pattern of `lib/assessment/generate.ts` |
| `lib/path/allowed.ts` (new) | Which skills AI may teach, and which roles are open |
| `lib/assessment/session.ts`, `submitSession()` | Start writing after the baseline is saved |
| `lib/ai/request-log.ts` | Add `lesson_writing`, with no user |
| `scripts/review-lessons.mjs` (new) | List new and reported lessons; mark as reviewed, hidden or retired |
| `store/api/index.ts`, `store/queries/index.ts` | `getPath()` calls the API. Add a progress mutation |
| `store/types.ts` | `PathModule` gets text, practice, links and `done`. Keep `week`, which the dashboard reads |
| `app/(learner)/path/view.tsx` | New data. Remove `UNLOCK_AT` and "Load demo progress", correct the link text |
| `lib/use-readiness.ts`, `chat/view.tsx`, `dashboard/view.tsx`, `reassess/view.tsx` | Use `needed` and `unlocked` instead of 8 and 12 |
| `components/app/roadmap.tsx`, `uplift/view.tsx`, `cv-builder/view.tsx` | Read progress from the path, not the browser store |
| `lib/assessment/session.ts` | Check the unlock rule when a re-assessment starts |
| `app/api/assistant/route.ts`, `components/app/assistant.tsx` | Module ids must match `/^m\d{1,3}$/` today. Allow lesson ids, or every message with a new path is refused |
| `lib/reminders/server.ts` | `messageFor()` uses `hasStaticTest()` to mention a module. Use "this role has a path" |
| `lib/profile/export.ts`, privacy page | Add lesson progress and reflections |
| `vercel.json` | Weekly link check |

## Build steps

- [ ] **1. Now, before anything else:** correct the link text and remove "Load demo progress"
- [ ] **2. Write lessons.** Add the tables, `allowed.ts` and `write.ts`. Write the 8 Junior Data Analyst skills on a test database
- [ ] **3. Judge the quality.** A person reads all 24 lessons and notes mistakes, time taken and failures. **Stop here and improve the prompt if they are not good enough**
- [ ] **4. Open Junior Data Analyst.** Build the path route and page, save progress, and allow the new ids in the assistant in the same release
- [ ] **5. Replace the fixed 8 and 12** everywhere, then add the server unlock check
- [ ] **6. Add reporting** and the review script
- [ ] **7. Open the other 4 main roles**
- [ ] **8. Read the allowed skill list,** then open every role with 3 or more allowed skills
- [ ] **9. Add links** and the weekly check
- [ ] Delete `path.json` after step 4

**Old progress:** the 12 old modules disappear, and the new lessons are different. So old "done" marks are not imported. Learners see one note that the path is new. Results already saved stay as they are.

## Limits and risks

| Risk | What we do |
|---|---|
| A lesson is wrong. Format checks cannot see that | The label, the report button, and a person reading the most used lessons first |
| The free models are busy: 10 requests a minute for the whole app | Lessons are shared and saved. Each learner can start at most 10 new skills a day |
| AI is down | Saved lessons still work. New ones show "We'll try again soon" |
| A very specific skill gives a vague lesson | Look at these in step 8, and hold back kinds that do badly |
| The held-back rule misses a risky skill | A person reads the allowed list before step 8 |
| A hidden lesson changes the path | Finished lessons stay counted |
| "Done" is the learner's own word | It never changes a score |

**Not checked yet:** how good the free models are at lessons, how long one set takes, and whether a full set fits in one reply. Steps 2 and 3 answer this. If it does not fit, use two requests for each skill.

## Decisions for the owner

1. **Show AI lessons before a person reads them?** Recommended: yes, with the label, after step 3 shows good quality. Held-back skills stay closed.
2. **Unlock rule.** Recommended: 60% of lessons, checked on the server. The other choice is no lock, only advice.
3. **A second AI check for each lesson set?** Recommended: decide after step 3. It may catch mistakes, but doubles the requests.
4. **Who reviews reported lessons?** Someone has to. Without a reviewer, a hidden lesson stays hidden.

## Done when

- [ ] Two learners with the same role and different baselines see different paths.
- [ ] A Digital Marketing Associate can go from baseline to path to re-assessment with no "being prepared" page.
- [ ] A lesson marked done on a phone shows as done on a computer.
- [ ] Starting a re-assessment through the API before 60% returns 403.
- [ ] A role nobody chose before gets its lessons without anyone preparing them.
- [ ] Two learners who need the same new skill at once cause one set of lessons, not two.
- [ ] No lesson exists for a held-back skill.
- [ ] With both models busy, saved lessons still open and nothing breaks.
- [ ] A lesson reported by 3 learners is hidden.
- [ ] No link opens only a home page, and a broken test link disappears after two checks.
- [ ] The assistant can mark a new lesson done.
- [ ] The data export includes progress and reflections, and "Delete my CV and data" removes them.
- [ ] Searching the code finds no `UNLOCK_AT`, `loadDemoProgress` or "of 12".
