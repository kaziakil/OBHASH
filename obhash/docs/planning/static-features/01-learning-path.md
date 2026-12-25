# Plan 1: Learning path

Status: live since 24 Dec 2026 and tested on the live site ([full live test](../qa-test-plan.md#full-live-test-in-chrome-24-dec-2026)). AI writes the lessons when a learner first needs them. Code chooses which lessons each learner gets.

- Junior Data Analyst has 24 lessons for its 8 skills in `data/lessons/junior-data-analyst.json`, loaded with `npm run db:seed:lessons`. Claude wrote them.
- The free model writes the lessons for other roles. Some had factual mistakes or were weak (L14 in the live test).
- **No person has reviewed any lesson**, so every lesson shows "Written by AI, not reviewed yet".
- Each lesson ends with a quick check of 2 or 3 questions.
- There are 10 links live. 84 links for 69 skills are ready in `data/lessons/shared-links.json`, loaded with `scripts/seed-links.mjs`.

Shared rules and tables: [init.md](init.md). The larger design is [role-content-plan.md](../../content/role-content-plan.md).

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
- **Work skills without an industry**, such as first aid and cranes.
- **Knowledge areas:** Medicine and Dentistry, Therapy and Counseling, Law and Government, Public Safety and Security, Building and Construction, Mechanical, and Chemistry.

What that means, counted from the role and skill files on 24 Dec 2026:

| | Count |
|---|---|
| Different skills used by the 922 roles | 1,651 |
| Held back | 746 |
| AI may write | 905 |
| Roles with 3 or more allowed skills, which **get a path** | 628 |
| Roles with every skill allowed | 296 |

All 8 skills are allowed for each of the 5 main roles. A Registered Nurse has only 3 of 8, and an Electrician 2 of 8, so an electrician gets no path yet. A role with fewer than 3 allowed skills shows its skill list and why there are no lessons.

This is a first rule, not a safety review.

### Links

Lessons are complete without links. Links come later, from a list a person makes: the Microsoft Learn catalog, MDN, freeCodeCamp, Khan Academy and official tool documentation, OpenStax and BCcampus (`opentextbc.ca`). Read each site's terms first, and store only the title and address. A link belongs to a skill.

### Unlocking the re-assessment

- The learner finishes **60% of the path's lessons**, rounded up. A full path has 15 lessons, so that is 9.
- It cannot unlock while lessons are still being written. Skills that failed are left out of the count.
- The server checks this in `openSession()`, next to the baseline check.
- A role without a path needs only the baseline.
- A learner with an open or finished re-assessment is never locked out by new lessons.

### Checking links

- A weekly job opens each link. Two failures in a row hide it. One success shows it again.
- It opens only `https` addresses on the trusted site list, with a short time limit.
- The page then says "Links are checked every week", with the date.

## API

| Route | Does |
|---|---|
| `GET /api/path/[roleId]` | The learner's path with progress, skills still being written, gaps without lessons, `needed` and `unlocked`. Starts missing lessons. 404 when the role has no path |
| `PUT /api/path/progress` | `{ lessonId, done?, reflection? }`. Reflection up to 1,000 characters |
| `POST /api/path/report` | `{ lessonId }`. After reports from 3 learners the lesson is hidden until a person looks at it |
| `GET /api/jobs/links` | Weekly link check, protected by `fromCron()` |

## Limits and risks

| Risk | What we do |
|---|---|
| A lesson is wrong. Format checks cannot see that | The label, the report button, and a person reading the most used lessons first |
| The free models are busy: 5 requests a minute for the whole app | Lessons are shared and saved. Each learner can start at most 10 new skills a day |
| AI is down | Saved lessons still work. New ones show "We'll try again soon" |
| A very specific skill gives a vague lesson | Hold back the kinds that do badly |
| The held-back rule misses a risky skill | A person reads the allowed list (still open) |
| A hidden lesson changes the path | Finished lessons stay counted |
| "Done" is the learner's own word when a lesson has no quick check | It never changes a score |

**Still not checked:** how good the lessons of the free model are across many roles. The ones tried so far had mistakes.

## Still open

- [ ] A person reads the 24 Junior Data Analyst lessons and their quick checks, and notes mistakes
- [ ] A person reads the list of allowed skills
- [ ] A person or a better AI checks the lessons of other roles. The free model (Nemotron) can't: on 25 Dec 2026 it read the 24 Junior Data Analyst lessons, and nearly all its complaints were wrong. With thinking on, 14 of 16 replies were empty
- [ ] "Inspect a table before you change it" calls a negative quantity impossible, and later says that it may be a return. Correct it when the lessons are next changed (a changed lesson needs a new id)
- [ ] Someone reviews reported lessons. Until then, a hidden lesson stays hidden
- [x] Use the re-test results for the path and the next step
- [x] Add links for more skills (47 added on 25 Dec 2026)
- [ ] A person reads the 47 new links. The weakest: transportation, food production, service orientation, teaching methods, communications and media
- [ ] Load the links after the release. Still without one: operations monitoring, engineering, AutoCAD, design, Photoshop and others

In the code, but not tried:

- [x] Two learners with the same role and different baselines see different paths (25 Dec 2026: `npm run check:path-db`, on a database in memory)
- [x] Two learners who need the same new skill at once cause one set of lessons, not two (25 Dec 2026: `npm run check:path-db`, on a database in memory)
- [ ] A Digital Marketing Associate can go from baseline to path to re-assessment
- [ ] A lesson marked done on a phone shows as done on a computer (saving it to the account is tested in `npm run check:path-db`; two real devices are not)
- [ ] Starting a re-assessment through the API before 60% returns 403
- [ ] No lesson exists for a held-back skill in the live database
- [x] With the AI model busy, saved lessons still open (25 Dec 2026: `npm run check:path-db`, on a database in memory)
- [x] A lesson reported by 3 learners is hidden (25 Dec 2026: `npm run check:path-db`, on a database in memory)
- [x] A broken link disappears after two failed checks (25 Dec 2026: `npm run check:path-db`, on a database in memory)
- [ ] The assistant can mark a new lesson done, when it has no quick check
