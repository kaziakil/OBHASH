# AI logging plan

Basic facts about every AI request go to Neon. Question and answer text goes to BigQuery once a day.

**Status:** live since 23 Dec 2026, with chat text being saved. Copying to the real BigQuery works.

**Still open:**

- [ ] Test erasing on the real BigQuery (F4.6 and F4.7 in the [QA plan](../planning/qa-test-plan.md))
- [ ] Check that the daily job starts by itself at 20:00 UTC. So far we started it by hand

**Always the owner's own steps:** push, deploy, live database migrations, secrets in Vercel, changing `AI_LOG_TEXT`, and billing. Ask first about any access or data use that is not in this plan.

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

Never save the assistant's system prompt, learner summary or older messages: they hold CV details. Before saving, remove emails, phones, links and the sign-in name. Since the third privacy round (live since 24 Dec 2026), ID numbers and labelled private lines go too, and most of this is already removed before the AI gets the text. This is best effort, and a reply can still repeat CV details.

## Neon tables

`AiRequest` exists for the rate limit, so don't reuse that name.

- **`AiRequestLog`:** `id` (uuid, the request ID), `authUserId?`, `feature` (`assistant`, `cv`, `cv_summary`, `coach`, `interview`, `test_marking`, `question_writing`, `question_check`, `lesson_writing`, `interview_writing`, `role_search`), `requestedModel`, `usedModel?`, `inputTokens?`, `outputTokens?`, `durationMs`, `status` (`ok`, `error`, `aborted`, `unusable`), `finishReason?`, `errorType?`, `statusCode?`, `environment`, `textTable?`, `createdAt`. Index `createdAt`, alone and with `feature` and `authUserId`.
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
| `AI_LOG_TEXT` | `on` |
| `BIGQUERY_DATASET`, `BIGQUERY_LOCATION`, `GCP_PROJECT_ID`, `GCP_PROJECT_NUMBER` | Same as local |
| `GCP_SERVICE_ACCOUNT_EMAIL`, `GCP_WORKLOAD_IDENTITY_POOL_ID`, `GCP_WORKLOAD_IDENTITY_POOL_PROVIDER_ID` | From the Google setup |
| `CRON_SECRET` | **Secret**, 16 characters or more |

No Google key file: Vercel signs in with a short-lived token (OIDC).

## Rules

**Google access:** the service account gets BigQuery Job User on the project and Data Editor on `obhash_ai` only. Only the live OBHASH site on Vercel can use it.

**Code rules**

- Log with `after()`. A logging failure must never slow or break an AI feature.
- One log row per AI call. In the assistant, log once when the reply stream ends, fails or is stopped, and save the text the learner was sent.
- The server checks `aiTextOptOutAt` itself. Save no chat text if it can't, if the account is closed or has no saved profile, or unless `AI_LOG_TEXT` is `on`.
- Never print input, output or raw errors.

**Privacy rules**

- Always show in the assistant: "We save chats for up to 60 days to improve OBHASH. You can turn this off in Settings." If it is off, say so.
- Switching off stops saving at once and erases saved chats. "Delete my CV and data" does the same and removes the user ID from the basic facts.
- "Download my data" includes the basic facts and waiting text, and says how to ask for text in BigQuery.
- The privacy page says what we save, why, for how long, that Google stores it, and how to stop it.

**To stop saving chat text:** set `AI_LOG_TEXT=off` and deploy.

## Known limits

- The job needs the IAM Service Account Credentials API turned on in Google Cloud. Without it, it fails with error 403.
- Copying to or erasing from BigQuery can take a day or more. If the job stops running, text waits in Neon past 60 days, because the job also does that cleaning.
- If a learner leaves during a reply on the live site, the full reply may still be saved, including text they never saw. If Vercel stops a call at its time limit, that call may have no log row. Question writing has no time limit on its AI calls: one took 131 seconds on a local copy, and Vercel stops a run after 60.
- After text is erased or expires, BigQuery keeps it recoverable for 7 days ([time travel](https://docs.cloud.google.com/bigquery/docs/time-travel), can be shortened to 2) and then 7 more through Google support (fixed).
- The dataset is in a personal Google project. Move it to a company account later.
- AI companies may still keep and train on what we send (G13).

Sources: [BigQuery sandbox](https://docs.cloud.google.com/bigquery/docs/sandbox), [loading and job IDs](https://docs.cloud.google.com/bigquery/docs/loading-data-cloud-storage-json), [Vercel to Google Cloud](https://vercel.com/docs/oidc/gcp), [Vercel cron](https://vercel.com/docs/cron-jobs/manage-cron-jobs)
