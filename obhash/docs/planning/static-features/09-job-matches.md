# Plan 9: Job matches

Status: the code is live since 24 Dec 2026, but **switched off** until a source agrees in writing. `/jobs` shows "not found". On 26 Dec 2026 it ran locally with real adverts from three sources: Himalayas, Jobicy and Remotive. Shared rules and tables: [init.md](init.md).

**In short:** a daily job saves the adverts of the approved sources, our own code finds the skills in them, and each learner sees them ranked.

## How to switch it on

1. Get the source's written yes, and record it and its rules in this file.
2. Run its adapter against the real source once and check the result. Done for all three on 26 Dec 2026.
3. Check `skillsInText()` by hand on 50 real adverts (step 2 below).
4. Set `JOB_SOURCE` on Vercel to the approved names with commas between them, such as `himalayas,jobicy`, and redeploy. `lib/jobs/open.ts` lists the names it accepts.
5. Update `/docs` and `/responsible-ai` ("Job matches: fixed rules put these in order"), and [user-flow.md](../../product/user-flow.md).

The switch opens the menu link, the page, the assistant's link and the import together, so the week of watching the import first needs a preview deployment with its own database.
To switch it off, empty `JOB_SOURCE` and redeploy. Saved adverts are then hidden but stay in the table: delete them with `DELETE FROM "Job"` if the source asks.

## What the learner gets

1. Opens `/jobs` and sees real, recent adverts: jobs that share 2 or more skills with the target role first, then the best match.
2. Sees the skills they have and the skills still missing for each one.
3. Filters by location, or shows only jobs close to their target role.
4. Presses "View the advert" and applies on the source's site. The source is named on every job.
5. Sees "No matching jobs right now" when there are none. Never a sample.

## How it works

### Which source

| Source | Good | Problem |
|---|---|---|
| [Remotive](https://remotive.com/remote-jobs/api) | Remote jobs, no key in the public API, clear rules | Fetch at most 4 times a day. Must link back and name it. Jobs are 24 hours late. Must not be passed on to other job sites. Showing jobs to collect sign-ups breaks its terms, and `/jobs` needs sign-in |
| [Himalayas](https://himalayas.app/api) | No key. Allows showing its jobs on your own site or app without asking. We read the newest 600 that are open worldwide | Must link to the job there, keep the apply link unchanged and remove expired jobs. Must not be passed on to other job boards or into JobPosting data. A few companies post many of the adverts. Sign-in pages are not mentioned |
| [Jobicy](https://github.com/Jobicy/remote-jobs-api) | No key. Allows use in your own product without asking. Many companies | Must name it and keep its link. At most one import an hour. Holds 7 days. Most jobs are for one country or region. Sign-in pages are not mentioned |
| [Arbeitnow](https://www.arbeitnow.com/blog/job-board-api) | No key, updated every hour | Jobs in Europe. For commercial use it asks you to contact them and propose a monthly fee |
| [Adzuna](https://developer.adzuna.com/docs/terms_of_service) | Large, general jobs | Needs a key and a visible credit. Showing adverts behind a login needs a paid licence |

**Recommended:** ask Remotive first, because remote jobs suit learners anywhere. Write to them, explain that the page needs sign-in, and wait for a yes. Many remote jobs are for experienced people, so check a sample for entry-level jobs before building.

### Import, once a day

1. A Vercel cron calls the import route with `CRON_SECRET`, checked by `fromCron()` in `lib/cron.ts`.
2. The source's adapter fetches the list and turns each advert into one common shape. One small file per source.
3. The code checks each advert with zod and skips a bad one without stopping the rest.
4. HTML becomes plain text. We never save or show the source's HTML. Links must be `https` and on the source's own domain.
5. The code finds the skills (below), then saves by source and source ID, so a repeated run adds nothing twice.
6. An advert that ends within 7 days is left out. An advert missing from the source for 3 good runs, or older than 45 days, is deleted. A failed or empty fetch deletes nothing.

The full description is used to find skills and is not saved. That keeps the table small and the reading on the source's site.

### Finding skills, without AI

`matchSkill()` in `lib/skills/match.ts` matches **whole names only**. Given a full advert it finds nothing. `closestSkills()` accepts long text but guesses from shared words, which is too loose here.

So add `skillsInText()` to the same file:

- Split the text into words, then look up every run of 1 to 5 words in the existing skill index.
- Keep the longest match, so "Microsoft Power BI" is not counted twice.
- Skip names that are also ordinary words or single letters, such as "Go", "R" and "C", unless they appear in a list of tools. A source's own tags are not used: Remotive tagged a payments job with "go", "R" and "REST".
- Start with the `tested`, `software` and `knowledge` skill kinds. Broad ones, such as "Speaking", match nearly every advert.
- Do not show a job with fewer than 3 skills found. A match of 1 out of 1 says nothing.

### Ranking

- Match = skills the learner has / skills found in the advert. `useMySkills()` decides what counts as having a skill.
- Jobs that share 2 or more skills with the target role come first, best match first. The other jobs follow in the same order.
- On equal matches: more skills shared with the target role first, then the newest.
- A place in the location filter shows every job that names it, and the worldwide ones.
- The page says "3 of 5 skills we found in the advert", because the advert may ask for more.

### "Ask about this job"

Remove the box. "Why this match" already gives the same facts, and a real chat would use the few free AI requests the assistant needs.

## API

| Route | Who | Does |
|---|---|---|
| `GET /api/jobs/import-jobs` | Cron only | Runs the import. Returns counts: added, updated, removed, skipped |
| `GET /api/job-matches` | Signed-in learner | Returns up to 200 current jobs with their skills. The browser ranks them, so no learner data is sent |

`app/api/jobs/` already holds the background jobs, so the learner route has another name.

## Limits and risks

| Risk | What we do |
|---|---|
| The source changes its terms or blocks us | Take its name out of `JOB_SOURCE`: the next good import deletes its jobs. With no name left the page hides itself |
| Wrong skills found | Say "skills we found in the advert", link to the advert, and test before opening |
| Few jobs for many of the 922 roles | Say so on the page. Add a second source only after the first works |
| Suspicious adverts | Use sources that check their adverts, and link only to the source's domain. We do not check employers ourselves |
| The import breaks without anyone noticing | Log the counts, as the reminders job does. Hide jobs not seen for 7 days |

## Still open

- [ ] **1. Get permission.** Write to the source (Remotive first). Record the answer and its rules in this file. Stop here without a yes
- [ ] **2. Test the skill finder** on 50 real adverts. At least 9 of 10 skills found must be right. `npm run check:advert-skills` covers only short made-up lines
- [ ] **3. Switch on the import,** and watch it for a week with the page hidden
- [ ] **4. Open the page.** The switch puts `/jobs` back in the menu and the assistant
- [ ] **5. Update the docs:** `/docs`, [user-flow.md](../../product/user-flow.md), the QA plan and [todo.md](../todo.md)
