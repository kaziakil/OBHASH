# Plan: make a role's test when a learner chooses it

Status: **partly built, in a simpler form** (updated 24 Dec 2026). Background writing, progress states, test B, the second AI check, 307 prepared sets and a limit of 3 new roles a day are live. The 20-role pilot is not done. What is left: step 2 of [todo.md](todo.md). Written 17 Dec 2026; the text below is the original plan.

**Problem:** we cannot write and load questions for all 922 roles in advance. Only 308 roles have question files today, so 614 roles show "Your test is being prepared" for a long time.

**Idea:** when a learner chooses a role, start a background job that writes that role's test. Show the learner a progress state. Open the test only after the automatic checks pass.

## 1. What changes from the current plan

| Current rule | New rule | Why |
|---|---|---|
| All questions are written ahead of time, then loaded ([question-writing.md](../content/question-writing.md)) | Questions for a role can also be written when the learner chooses it | Covers all 922 roles without a person writing each one |
| No live generation while a learner waits ([role-content-plan.md](../content/role-content-plan.md) section 4) | Generation runs in the background after the role is chosen. It never runs during a test | The learner waits only for the progress state, never for an AI answer during the test |

**Owner decision needed:** approve that change (section 9).

The rule that stays: **no learner sees a question until it has passed the automatic checks.** Nothing unchecked is ever shown.

## 2. What the learner sees

| State | Shown on the role page and test page |
|---|---|
| `live` | Start the test (as today) |
| `queued`, `generating`, `checking` | "Your test is being prepared" with the step, for example "Writing questions, 2 of 4" |
| `failed` | "We could not prepare this test yet" with a **Try again** button. Never show Data Analyst content |
| No job yet | Start a job when the learner opens the role. The page then shows the states above |

The page checks the status every few seconds while it is open. A learner can leave and come back later.

## 3. Pieces to build

1. **Shared checker in `lib/`.** Move the rules from `scripts/check-questions.mjs` into a module that both the script and the server use, so the same rules apply everywhere.
2. **Job table.** One row per role and test (`A` or `B`): `status`, `step`, `attempts`, `lastError`, `updatedAt`. A unique key on role and test stops two jobs running for one role.
3. **Question status.** Add `status` to the `Question` table: `draft` or `live`. Only `live` questions are ever served to a learner.
4. **Start endpoint.** The role page calls it. It creates the job if none exists. If a `live` set already exists, it does nothing.
5. **Worker.** Each run claims one job with `SELECT ... FOR UPDATE SKIP LOCKED`, runs one step, and saves progress. Runs from a cron every minute, and also starts right after a job is created.
6. **Status endpoint.** Returns the state for the page to poll.

## 4. How one role gets written (steps)

The existing routes have `maxDuration = 30`, so one request cannot write 20 questions. Each step writes a small batch.

| Step | Work | Limit |
|---|---|---|
| 1–4 | Write 5 questions per step, from the role's plan rows in `data/question-prompts/` format (skill, type, difficulty, answer place). The prompt has role data only: title, tasks and skills. **No learner data goes in the prompt.** | One batch per run |
| 5 | Run the shared checker. Save the questions as `draft`. Any error: rewrite only the bad questions, up to 3 rounds | Automatic |
| 6 | Second model answers the multiple-choice questions without seeing the key. Disagreements: rewrite those questions, up to 3 rounds (the rule in [role-content-plan.md](../content/role-content-plan.md)) | Use a different model family from the writer |
| 7 | All checks pass: mark the set `live` and the job `ready` | |

A job that fails after 3 rounds is marked `failed`. Nothing from it goes live.

**Cost guard:** only one job per role and test runs at a time. Each learner has a daily limit on new jobs. The whole system has a daily budget.

## 5. Reuse the files we already have

The 308 roles in `data/questions/` have checked sets. Load them as `live` when the database is seeded. Those roles never create a job.

## 6. Test B (re-test)

Test B starts as its own job, for example after the learner finishes test A. It uses the same plan with different situations, as [question-writing.md](../content/question-writing.md) describes.

## 7. What can go wrong

| Risk | What we do |
|---|---|
| Writing takes several minutes | The page says what step it is on. Target: under 3 minutes end to end. Measure on the first 20 roles |
| Two learners pick the same new role at once | One job per role (unique key). The second learner just sees the same progress |
| A learner picks many roles to run up the cost | Daily limit per learner, and a global daily budget. Over the limit: "Try again tomorrow" |
| AI writes a wrong answer | Blind second check, same as the manual process. Report button already planned ([role-content-plan.md](../content/role-content-plan.md)). Accuracy is only partly tested by machines, so a person still reviews the most used roles afterwards |
| The worker stops halfway | The job keeps its `step`. The next run continues from there. A job stuck for 15 minutes is put back in the queue |
| The provider is down | Job goes back to `queued` with a short wait. After 3 failed attempts it is `failed`. Never fall back to old roles' questions |
| Answer keys reach the browser | Same rule as today: the server marks answers and never sends the key |

## 8. Build order

1. Move the checker into `lib/` and keep `scripts/check-questions.mjs` working on top of it.
2. Add the job table and the `draft`/`live` status. Load the 308 existing sets as `live`.
3. Build the writing step and try it on one role (Software Engineer is already done, so pick a new one).
4. Add the blind check.
5. Add the cron worker, the start endpoint and the status endpoint.
6. Update the role page and test page with the states in section 2.
7. Pilot on 20 roles. Record time, cost, number of rewrites and failures.
8. Turn it on for every role.

Each step can be tested on its own. Steps 3–5 are server work; step 6 is the screen.

## 9. Decisions for the owner

1. Approve writing a role's test when a learner chooses it (changes the rule in section 1).
2. Accept a wait of up to about 3 minutes for a new role, with progress shown.
3. Daily limit per learner, and a global daily budget in money. These need numbers.
4. Which AI models to use: one to write, a different family to check. These go through the AI Gateway that the app already uses.
5. Check the Vercel plan allows the cron and the time per run needed for a step.

## 9a. Using AI Gateway batch processing

Vercel AI Gateway batch is beta. It costs 50% of normal token prices for Anthropic, Google and OpenAI models, but a batch can take up to 24 hours. Limits: up to 1,000 requests per batch, one model per batch, and 4.5 MB per batch. Source: [Vercel batch processing](https://vercel.com/docs/ai-gateway/models-and-providers/batch-processing). SDK: `ai` 7.0.108 or later. The project has `ai` ^7.1.5, so this is met.

| Use | Best method | Why |
|---|---|---|
| The 614 roles with no test yet | **Batch**, overnight | Cheap, and nobody is waiting |
| A learner picks a role that is not ready | **Real-time** calls, 5 questions per step | A batch can take up to 24 hours |
| Blind second check | **Batch**, a different model family | One model per batch, so it runs as its own batch |
| Rewrites after a failed check | **Real-time**, only the bad questions | Each rewrite round would otherwise wait for another batch |

**Why not batch for everything:** a role needs a write batch, a check batch, and rewrite batches. Each batch can wait up to 24 hours, so a role picked by a learner could take days. That fails the goal in section 2.

**Recommended:** batch for the backlog, real-time for the role a learner picks now. The queue in section 3 tracks both: a batch job is polled with its status, then its results are saved as `draft`. The checks in section 4 stay the same either way.

**Still to verify before building:** the batch model IDs for the models we plan to use (for example, whether a `-batch` entry exists for the Claude model we pick), and how batch results are returned.

## 10. Checks

- Every step saves its progress, and a restart continues from there.
- Two learners picking the same role get one job.
- A role with a `draft` set never shows questions to a learner.
- A failed job shows "try again" and no Data Analyst content.
- The prompt contains no learner data (check by reading the prompt builder).
- The pilot's results (time, cost, rewrites, failures) are written here before the full rollout.
