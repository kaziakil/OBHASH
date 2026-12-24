# AI logging plan

Basic facts about every AI request go to Neon. Question and answer text goes to BigQuery once a day.

**Status, 23 Dec 2026:** approved by the owner and live, with chat text being saved. Saving and copying work on the real BigQuery. Still open: erasing on the real BigQuery, and the first automatic daily run.

**Approved, no need to ask again:** building the code in this plan, creating the service account with the access listed under "Google access", and connecting it to the OBHASH project on Vercel.

**Working alone, 23 Dec 2026:** the owner asked for all remaining work and checks to be finished without questions. If something needs the owner, skip it, finish the rest and list it in the final report.

**Always the owner's own steps:** push, deploy, live database migrations, secrets in Vercel, changing `AI_LOG_TEXT`, and billing. Ask first about any access or data use that is not in this plan.

## To-do

**Google and Vercel setup**

- [x] Create the BigQuery dataset `obhash_ai`
- [x] Load two made-up rows and read them back (`load_test`, expires 21 Feb 2027)
- [x] Create the service account and let it run BigQuery jobs
- [x] Connect it to the live OBHASH site on Vercel. The first real sign-in worked on 23 Dec 2026, after turning on the IAM Service Account Credentials API
- [x] Give it access to `obhash_ai` only
- [x] Rebuild a table with fewer rows and a set expiry date, which erasing depends on
- [x] Add the settings to `.env` and Vercel. All nine names are in Vercel; their values were not checked

**Code**

- [x] Database tables and logger, tested on a local database
- [x] Logging in the assistant, CV reading and question writing
- [x] Daily copy to BigQuery (tested with a fake BigQuery, then on the live site)
- [x] Settings switch, assistant notice, export, deletion, privacy page
- [x] Run all the checks below and fix what fails
- [x] A different AI model reviews the finished code and repeats the main checks
- [x] Try the whole flow in the owner's Chrome, on a local copy with a test database, a made-up user and a fake AI
- [x] Update the GDPR and QA documents

**Owner**

- [x] Deploy, run the live migration and save the first live chat
- [ ] Finish the open steps under "Going live, by the owner"

## Decisions

| Question | Decision |
|---|---|
| Save CV text or what the AI read from it? | No, only basic facts |
| Save assistant chats? | Yes, on by default. Learners can switch it off in Settings |
| Keep text for | 60 days (free BigQuery limit) |
| Keep basic facts for | 12 months as policy, no automatic deletion yet |
| Copy to BigQuery | Once a day, only when rows are waiting |
| Google billing? | No |

On by default is not consent under GDPR. Our draft legal basis is "legitimate interest", so we need a clear notice first, an easy way to say no, and a short written check. A lawyer should confirm it.

## How it works

```mermaid
flowchart LR
    API[OBHASH API] <--> AI[AI model]
    API -->|every request| LOG[(Neon: basic facts)]
    API -->|allowed text, cleaned| WAIT[(Neon: waiting text)]
    WAIT -->|once a day| BQ[(BigQuery: text)]
    LOG -.->|same request ID| BQ
```

| Feature | Basic facts | Text |
|---|---|---|
| Assistant | Yes | Newest message and the reply, unless switched off |
| CV reading | Yes, one row per model tried | Never |
| Question writing | Yes, no user | Yes. It includes answer keys |
| Question check | Yes, no user | Never |

Never save the assistant's system prompt, learner summary or older messages: they hold CV details. Before saving, remove emails, phones, links and the sign-in name. Since the third privacy round (built 23 Dec 2026, not live yet), ID numbers and labelled private lines go too, and most of this is already removed before the AI gets the text. This is best effort, and a reply can still repeat CV details.

## Neon tables

One migration that only adds things. `AiRequest` already exists for the rate limit, so don't reuse that name.

- **`AiRequestLog`:** `id` (uuid, the request ID), `authUserId?`, `feature` (`assistant`, `cv`, `question_writing`), `requestedModel`, `usedModel?`, `inputTokens?`, `outputTokens?`, `durationMs`, `status` (`ok`, `error`, `aborted`, `unusable`), `finishReason?`, `errorType?`, `statusCode?`, `environment`, `textTable?`, `createdAt`. Index `createdAt`, alone and with `feature` and `authUserId`.
  Since the third privacy round, switching off saved chats empties `authUserId` in the learner's rows, and new rows are saved without it.
- **`AiRequestText`** (waiting text): `requestId`, `input`, `output`, `batchId?`, `createdAt`.
- **`AiTextBatch`** (one per copy): `id`, `tableName`, `status`, `leaseUntil`, `rows`, `createdAt`, `finishedAt`.
- **`AiTextErase`** (to erase from BigQuery): `requestId`, `tableName`, `requestedAt`, `doneAt`.
- **`LearnerProfile.aiTextOptOutAt?`:** empty means chats are saved.

## BigQuery

Dataset `obhash_ai` in Singapore. One table per copy day, `ai_request_text_YYYYMMDD`: `request_id`, `feature`, `model`, `input`, `output`, `requested_at`, `copied_at`, `environment`. No user ID. The free version blocks streaming and `DELETE`, so we load in batches and erase by replacing a day's table.

**Daily job**, `app/api/jobs/ai-logs/route.ts`, started by Vercel at 20:00 UTC. The free plan allows one run a day. Vercel may skip it or run it twice.

1. Refuse the call without the right `CRON_SECRET`, or if the secret is missing.
2. Stop at once if nothing is waiting to be copied or erased. Otherwise take a lease, finish any open batch, then mark up to 5,000 rows as a new one.
3. Load them as one job, with a job ID made from the batch ID, so nothing is added twice. If the result is unknown, ask BigQuery about that job. If it failed for good, use a new batch ID.
4. Only after BigQuery confirms the row count, save `textTable` and clear the waiting rows.
5. Leave out closed accounts, and delete text that has waited in Neon for more than 60 days, such as rows BigQuery refused. The basic facts stay.
6. Erase what `AiTextErase` lists by rebuilding the table without those rows (`CREATE OR REPLACE TABLE ... AS SELECT`). Set the table's old expiry date again.

## Env

Names are in `.env.example`. The local values we have are in `.env`.

| Name | Vercel value |
|---|---|
| `AI_LOG_TEXT` | `off` at first, `on` at the end |
| `BIGQUERY_DATASET`, `BIGQUERY_LOCATION`, `GCP_PROJECT_ID`, `GCP_PROJECT_NUMBER` | Same as local |
| `GCP_SERVICE_ACCOUNT_EMAIL`, `GCP_WORKLOAD_IDENTITY_POOL_ID`, `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID` | From the Google setup |
| `CRON_SECRET` | **Secret.** The owner creates a new one, 16 characters or more |

No Google key file: Vercel signs in with a short-lived token (OIDC).

## Steps and agents

Agents in the same step work at the same time and never edit the same file.

| Step | Agent | Work and files |
|---|---|---|
| 0 | Google setup | Dataset, service account, Vercel connection |
| 1 | Database and logger | `prisma/`, `lib/ai/request-log.ts`, `lib/ai/clean-text.ts` |
| 2 | AI routes | `app/api/assistant/route.ts`, `app/api/cv/route.ts`, `lib/assessment/generate.ts` |
| 2 | BigQuery copy | `lib/bigquery/`, the job route, `vercel.json`, `package.json` |
| 2 | Privacy | Settings view, `components/app/assistant.tsx`, `app/api/account/ai-text/route.ts`, `lib/profile/{export,server}.ts`, `app/privacy/page.tsx` |
| 3 | Tester | Runs the checks below. Uses a different AI model from the one that wrote the code |
| 3 | Main agent | Tries the flow in the owner's Chrome, after the Tester's problems are fixed |
| 4 | Docs | GDPR records, checklist, feature flows, QA plan |

**Google access:** the service account gets BigQuery Job User on the project and Data Editor on `obhash_ai` only. Only the live OBHASH site on Vercel can use it. If the connection or replacing a table fails without billing, stop the BigQuery part and ask the owner.

**Code rules**

- Log with `after()`. A logging failure must never slow or break an AI feature.
- One log row per AI call. In the assistant, log once when the reply stream ends, fails or is stopped, and save the text the learner was sent.
- The server checks `aiTextOptOutAt` itself. Save no chat text if it can't, if the account is closed or has no saved profile, or unless `AI_LOG_TEXT` is `on`.
- Never print input, output or raw errors. Fix the line in `generate.ts` that prints part of an answer.
- Add `@google-cloud/bigquery`, `google-auth-library` and `@vercel/oidc`.

**Privacy rules**

- Always show in the assistant: "We save chats for up to 60 days to improve OBHASH. You can turn this off in Settings." If it is off, say so.
- Switching off stops saving at once and erases saved chats. "Delete my CV and data" does the same and removes the user ID from the basic facts.
- "Download my data" includes the basic facts and waiting text, and says how to ask for text in BigQuery.
- The privacy page says what we save, why, for how long, that Google stores it, and how to stop it.

## Checks

Made-up data and a local Postgres only, because `.env` points to production. No headless Chrome.

- [x] Migration works on empty and filled databases
- [x] One row per AI call: success, error, stopped, fallback model
- [x] No CV text in any table or console output
- [x] Chat text follows the switch and `AI_LOG_TEXT`, and the notice matches
- [x] AI features work when logging or BigQuery is down
- [x] Job refuses a wrong or missing secret, copies each row once, and keeps rows if a copy fails
- [x] Switching off and deleting erase text in both places
- [x] The export never shows another user's logs
- [x] Type check, lint and build pass
- [x] Settings, assistant and privacy pages look right in the owner's Chrome

The checks above used a fake BigQuery, a fake AI and a made-up sign-in.

**On the live site, 23 Dec 2026,** with the owner's account and made-up text:

- [x] The assistant, CV reading and question writing each add a row to `AiRequestLog`
- [x] No text is saved for CV reading
- [x] The job signs in to Google and copies the text. After two copies BigQuery had 10 rows, the same as Neon
- [x] The table is in Singapore, has no account ID, and expires on 21 Feb 2027
- [x] After a failed copy (Google answered 403), the text stayed in Neon and the next run copied it
- [ ] Erasing from the real BigQuery
- [ ] The job's own start at 20:00 UTC. We started it by hand in Vercel

## Going live, by the owner

1. In Google Cloud, turn on the IAM Service Account Credentials API. Without it, the job fails with error 403. Done.
2. Commit. In Vercel, change `CRON_SECRET` to type Secret and check that `AI_LOG_TEXT` is `off`.
3. Run `npm run db:deploy`, then deploy. Done.
4. Use the assistant once and check for a row in `AiRequestLog`. Done.
5. Check the live privacy page and notice. Then set `AI_LOG_TEXT=on` and deploy again. It is on.
6. The next day, check that the job started by itself, and test erasing (F4.6 and F4.7 in [qa-test-plan.md](../planning/qa-test-plan.md)).

**To undo:** set `AI_LOG_TEXT=off` and deploy.

## Known limits

- Copying to or erasing from BigQuery can take a day or more. If the job stops running, text waits in Neon past 60 days, because the job also does that cleaning.
- If a learner leaves during a reply on the live site, the full reply may still be saved, including text they never saw. If Vercel stops a call at its time limit, that call may have no log row. Question writing has no time limit on its AI calls: one took 131 seconds on a local copy, and Vercel stops a run after 60.
- After text is erased or expires, BigQuery keeps it recoverable for 7 days ([time travel](https://docs.cloud.google.com/bigquery/docs/time-travel), can be shortened to 2) and then 7 more through Google support (fixed).
- The dataset is in a personal Google project. Move it to a company account later.
- AI companies may still keep and train on what we send (G13).

Sources: [BigQuery sandbox](https://docs.cloud.google.com/bigquery/docs/sandbox), [loading and job IDs](https://docs.cloud.google.com/bigquery/docs/loading-data-cloud-storage-json), [Vercel to Google Cloud](https://vercel.com/docs/oidc/gcp), [Vercel cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs)
