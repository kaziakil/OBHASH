# Plan 9: Job matches

Status: the code is live since 24 Dec 2026, but **switched off** until a source agrees in writing: `/jobs` shows "not found". Tested only locally, with made-up adverts. Shared rules and build order: [init.md](init.md).

**Tested on 24 Dec 2026 (local):** properly off.

**In short:** hide `/jobs` now. Bring it back when one job source has agreed in writing. A daily job then saves its adverts, our own code finds the skills in them, and each learner sees them ranked.

## How to switch it on

1. Get the source's written yes, and record it and its rules in this file.
2. Run its adapter against the real source once and check the result. `lib/jobs/sources/remotive.ts` was written from Remotive's public page and has never called Remotive.
3. Check `skillsInText()` by hand on 50 real adverts (step 3 below).
4. Set `JOB_SOURCE=remotive` on Vercel and redeploy. `lib/jobs/open.ts` lists the names it accepts.
5. Update `/docs` and `/responsible-ai` ("Job matches: fixed rules put these in order"), and [feature-flows.md](../../product/feature-flows.md).

The switch opens the menu link, the page, the assistant's link and the import together, so the week of watching the import first needs a preview deployment with its own database.
To switch it off, empty `JOB_SOURCE` and redeploy. Saved adverts are then hidden but stay in the table: delete them with `DELETE FROM "Job"` if the source asks.

## What was static

- `store/data/jobs.json` holds made-up jobs at made-up companies. `getJobs()` in `store/api/index.ts` returns them to everyone.
- "Posted 2 days ago" is fixed text, so it never gets older.
- `app/(learner)/jobs/view.tsx` ranks the jobs in the browser by the share of skills the learner has. This part is real.
- There is no link to an advert, so a learner cannot apply.
- "Ask about this job" is scripted. It looks for words such as "apply" or "why" and fills in a sentence.
- `/docs` counts these jobs as "sample job posts" (`components/docs/docs-sections.tsx`).

## What the learner gets

1. Opens `/jobs` and sees real, recent adverts, best match first.
2. Sees the skills they have and the skills still missing for each one.
3. Filters by location, or shows only jobs close to their target role.
4. Presses "View the advert" and applies on the source's site. The source is named on every job.
5. Sees "No matching jobs right now" when there are none. Never a sample.

## How it works

### Which source

| Source | Good | Problem |
|---|---|---|
| [Remotive](https://remotive.com/remote-jobs/api) | Remote jobs, no key in the public API, clear rules | Fetch at most 4 times a day. Must link back and name it. Jobs are 24 hours late. Must not be passed on to other job sites. Showing jobs to collect sign-ups breaks its terms, and `/jobs` needs sign-in |
| [Arbeitnow](https://www.arbeitnow.com/blog/job-board-api) | No key, updated every hour | Jobs in Europe. For commercial use it asks you to contact them and propose a monthly fee |
| [Adzuna](https://developer.adzuna.com/docs/terms_of_service) | Large, general jobs | Needs a key and a visible credit. Which countries it covers, its limits and its full terms are unverified |

**Recommended:** ask Remotive first, because remote jobs suit learners anywhere. Write to them, explain that the page needs sign-in, and wait for a yes. Many remote jobs are for experienced people, so check a sample for entry-level jobs before building.

### Import, once a day

1. A Vercel cron calls the import route with `CRON_SECRET`, checked by `fromCron()` in `lib/cron.ts`.
2. The source's adapter fetches the list and turns each advert into one common shape. One small file per source.
3. The code checks each advert with zod and skips a bad one without stopping the rest.
4. HTML becomes plain text. We never save or show the source's HTML. Links must be `https` and on the source's own domain.
5. The code finds the skills (below), then saves by source and source ID, so a repeated run adds nothing twice.
6. An advert missing from the source for 3 good runs, or older than 45 days, is deleted. A failed or empty fetch deletes nothing.

The full description is used to find skills and is not saved. That keeps the table small and the reading on the source's site.

### Finding skills, without AI

`matchSkill()` in `lib/skills/match.ts` matches **whole names only**. Given a full advert it finds nothing. `closestSkills()` accepts long text but guesses from shared words, which is too loose here.

So add `skillsInText()` to the same file:

- Split the text into words, then look up every run of 1 to 5 words in the existing skill index.
- Keep the longest match, so "Microsoft Power BI" is not counted twice.
- Skip names that are also ordinary words or single letters, such as "Go", "R" and "C", unless they appear in the advert's tags or in a list of tools.
- Start with the `tested`, `software` and `knowledge` skill kinds. Broad ones, such as "Speaking", match nearly every advert.
- Do not show a job with fewer than 3 skills found. A match of 1 out of 1 says nothing.

### Ranking

- Match = skills the learner has / skills found in the advert, as today. `useMySkills()` keeps deciding what counts as having a skill.
- On equal matches: more skills shared with the target role first, then the newest.
- The page says "3 of 5 skills we found in the advert", because the advert may ask for more.

### "Ask about this job"

Remove the box. "Why this match" already gives the same facts, and a real chat would use the few free AI requests the assistant needs.

## Database

```prisma
/// A job advert from an outside source. Written only by the import job. Holds no learner data.
model Job {
  id          String   @id @default(uuid(7))
  /// Adapter name, such as "remotive"
  source      String
  /// The advert's ID at the source
  sourceId    String
  title       String
  company     String
  location    String
  /// The advert on the source's site
  url         String
  /// Skill ids found by our code. Not a foreign key, like LearnerSkill.skillId
  skillIds    String[]
  postedAt    DateTime
  lastSeenAt  DateTime
  /// Good runs in a row that did not include it. Deleted at 3
  missedRuns  Int      @default(0)
  createdAt   DateTime @default(now())

  @@unique([source, sourceId])
  @@index([postedAt])
}
```

## API

| Route | Who | Does |
|---|---|---|
| `GET /api/jobs/import-jobs` | Cron only | Runs the import. Returns counts: added, updated, removed, skipped |
| `GET /api/job-matches` | Signed-in learner | Returns up to 200 current jobs with their skills. The browser ranks them, so no learner data is sent |

`app/api/jobs/` already holds the background jobs, so the learner route has another name.

## Files to change

| File | Change |
|---|---|
| `components/app/learner-shell.tsx` | Take "Job matches" out of the menu, then put it back |
| `lib/assistant/tools.ts`, `app/api/assistant/route.ts` | Same for the assistant's page list and page guide |
| `app/(learner)/jobs/page.tsx` | Return "not found" while there is no source |
| `components/docs/docs-sections.tsx` | Remove the sample job count and the `jobs.json` import |
| `prisma/schema.prisma` | Add `Job` |
| `lib/jobs/import.ts`, `lib/jobs/sources/<name>.ts` | New: the import and one adapter |
| `lib/skills/match.ts` | Add `skillsInText()` |
| `app/api/jobs/import-jobs/route.ts`, `app/api/job-matches/route.ts` | New routes |
| `vercel.json` | One daily cron |
| `store/api/index.ts`, `store/types.ts` | `getJobs()` calls the API. `Job` gets `url`, `source` and a real date |
| `app/(learner)/jobs/view.tsx` | Advert link, source name, real dates, empty state. Remove the chat box and `DemoBadge` |
| `store/data/jobs.json` | Delete |

## Build steps

- [x] **1. Hide it.** Remove `/jobs` from the menu, the assistant and `/docs`, close the page and delete `jobs.json`. This can ship today
- [ ] **2. Get permission.** Write to the source. Save the answer and its rules in this file. Stop here without a yes
- [ ] **3. Test the skill finder.** `skillsInText()` is added, with a script of short made-up lines (`npm run check:advert-skills`). Still to do: run it on 50 real adverts. Check by hand that at least 9 of 10 skills found are right
- [ ] **4. Import.** Built: table, adapter, route and cron, all off. The page stays hidden. Watch it for a week
- [ ] **5. Open the page.** The page is built. The switch puts `/jobs` back in the menu and the assistant
- [ ] **6. Update the docs:** `/docs`, [feature-flows.md](../../product/feature-flows.md), the QA plan and [todo.md](../todo.md)

## Limits and risks

| Risk | What we do |
|---|---|
| The source changes its terms or blocks us | One switch per source. When it is off, its jobs are deleted and the page hides itself |
| Wrong skills found | Say "skills we found in the advert", link to the advert, and test before opening |
| Few jobs for many of the 922 roles | Say so on the page. Add a second source only after the first works |
| Suspicious adverts | Use sources that check their adverts, and link only to the source's domain. We do not check employers ourselves |
| The import breaks without anyone noticing | Log the counts, as the reminders job does. Hide jobs not seen for 7 days |

## Decisions for the owner

1. **Hide `/jobs` until a real source exists?** Recommended: yes. The docs already say this.
2. **Which source first?** Recommended: Remotive, if it agrees in writing.
3. **Should the page need sign-in?** Recommended: yes, since matching needs the learner's skills. If the source refuses, show a public list without matching, or choose another source.
4. **Remove "Ask about this job"?** Recommended: yes.

## Done when

- [x] No made-up job or company appears anywhere in the app or on `/docs`
- [ ] The source's written permission is recorded here
- [x] Every job names its source and opens the original advert
- [x] Running the import twice adds nothing new, and a failed fetch deletes nothing
- [x] The import route answers 401 without the secret
- [x] An advert with HTML or a script in its title shows as plain text
- [x] A learner with 3 of an advert's 5 found skills sees 60% and the 2 missing skills
- [x] A job removed at the source is gone from `/jobs` after 3 daily runs
