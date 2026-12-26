# Input rules

Every place where the API takes input: what is allowed, the limits, and the file that checks it. Written for OWASP ASVS V2.1.1, from the code on 25 Dec 2026. Change this table when a route changes.

**For all routes**

- The server checks everything again. Checks in the browser are only a help for the person.
- [proxy.ts](../../proxy.ts) refuses calls from other websites (403).
- Who the person is comes from the session, never from the request. Learner data is always looked up by that person.
- "Body" is the largest JSON text we accept, in characters. Without another number it is 20,000, from `readJson` in [lib/request.ts](../../lib/request.ts). Longer or broken JSON is refused.
- "A minute" limits count per account and per server, so they slow abuse down but are not exact.
- "Role id" is cut or refused above 120 characters, then looked up in our role list.
- "Whole number" means no decimals.

| Address (under `/api`) | What is allowed | Limits | Checked in |
|---|---|---|---|
| `GET /roles?q=` | Search text | Cut at 80 characters | [route](../../app/api/roles/route.ts) |
| `GET /roles/[id]` | Role id | Cut at 120 | [route](../../app/api/roles/[id]/route.ts) |
| `POST /roles/near` | `skillIds`, `exclude` (a role id) | Body 80,000. 500 ids of 120 characters | [route](../../app/api/roles/near/route.ts) |
| `POST /contact` | JSON only. Name, email, topic from a list of 5, message. The hidden field `website` must be empty | Body 20,000. Name 1–100, email 200 and a real email shape, message 1–4,000, `website` 500. 5 an hour for each email, 100 an hour in total. Bot check | [route](../../app/api/contact/route.ts), [schema](../../lib/contact/schema.ts) |
| `/auth/[...path]` | Sign-in with Google only. Other sign-ins, sign-up and password addresses get 404 | Neon Auth checks the rest | [route](../../app/api/auth/[...path]/route.ts) |
| `PUT /profile` | Name, status (4 choices), education, hours, language, target role, consent, age, CV details, CV file, skill order, skills, version | Body 300,000. Name 1–120, education 120, hours 0–80, language 10, target role 80, version 80. The CV rows are in the next line | [route](../../app/api/profile/route.ts), [schema](../../lib/profile/schema.ts) |
| `PUT /profile`, the lists | CV details, skill order, confirmed skills | Headline 300. 60 jobs (summary 2,000), 40 schools, 400 skill names of 200, 100 certificates of 300, 60 languages of 100. Order: 300 roles with 30 skills. 300 confirmed skills, no doubles, quote 1,000. The file path must have our shape | [schema](../../lib/profile/schema.ts) |
| `POST /cv` | CV text, `consent` must be true, age | Body 150,000. Text 40–20,000. 5 a minute. Without a sign-in cookie: 30 a minute for each network address | [route](../../app/api/cv/route.ts), [signed-out limit](../../lib/cv/signed-out-limit.ts) |
| `POST /cv/file` (**file upload**) | PDF, Word (.docx) or plain text, decided by the first bytes and not by the name. A zip that is not Word is refused. Headers: consent `yes`, wording version, age | 4,500,000 bytes, not empty. 20 files for each account. 10 a minute, and the same limit without a sign-in cookie. We choose the stored name | [route](../../app/api/cv/file/route.ts), [storage](../../lib/cv/storage.ts) |
| `GET`, `DELETE /cv/file?p=&unsaved=` | `p`: a path in our own shape that belongs to the person. `unsaved`: only if it is there | Folder 8–64 characters, ends in pdf, docx or txt | [route](../../app/api/cv/file/route.ts), [owner check](../../lib/cv/file-owner.ts) |
| `PUT /cv/consent` | Headers only: age, wording version (one we know), profile version (must equal the saved one) | – | [route](../../app/api/cv/consent/route.ts) |
| `POST /cv/summary` | Tone (2 choices), work sample ids, places of jobs and schools, education level yes or no | Body 2,000. 10 ids of 1–80, 60 jobs, 40 schools, no doubles. 4 a minute | [route](../../app/api/cv/summary/route.ts) |
| `POST /assistant` | Page address, facts about the learner, chat. Roles `user` and `assistant` only. Header: age | Body 64,000. The last 12 messages, 40 parts each, text 2,000. Each fact has its own limit. 20 messages a minute | [route](../../app/api/assistant/route.ts), [history](../../lib/assistant/history.ts) |
| `GET /coach?lesson=` | Lesson id | 1–64 characters | [route](../../app/api/coach/route.ts) |
| `POST /coach` | Lesson id, kind of request (3 choices), chat that ends with the learner | Body 40,000. 8 messages of 1–2,000. 10 a minute, 20 AI replies a day | [route](../../app/api/coach/route.ts), [level](../../lib/coach/level.ts) |
| `GET /assessment/[roleId]`, `POST …/prepare` | Role id | 10 a minute (for `GET`, more calls are answered but start no AI work) | [route](../../app/api/assessment/[roleId]/route.ts), [prepare](../../app/api/assessment/[roleId]/prepare/route.ts) |
| `POST /assessment/[roleId]/continue` | Role id, with our own server's signature | – | [route](../../app/api/assessment/[roleId]/continue/route.ts) |
| `POST /assessment/[roleId]/session` | Role id, form `A` or `B` | – | [route](../../app/api/assessment/[roleId]/session/route.ts) |
| `/assessment/session/[id]` and everything under it | Session id: 36 characters, 0–9, a–f and `-`, and the learner's own | – | [session](../../lib/assessment/session.ts) (`ownSession`) |
| `GET …/session/[id]/question/[n]` | Question number, only one the learner has reached | 1–3 digits | [route](../../app/api/assessment/session/[id]/question/[n]/route.ts) |
| `PUT …/session/[id]/answer` | Question number, and text, a choice or nothing. A choice must be one of the options | Body 100,000. Number 0–999, text 20,000 | [route](../../app/api/assessment/session/[id]/answer/route.ts), [session](../../lib/assessment/session.ts) |
| `POST …/session/[id]/submit` | Counts of window changes and pastes | Whole numbers from 0. Above 9,999 they are cut to 9,999 | [route](../../app/api/assessment/session/[id]/submit/route.ts) |
| `POST …/session/[id]/report` | Question number | 0–999. One report for each learner and question | [route](../../app/api/assessment/session/[id]/report/route.ts) |
| `POST /interview` | Role id, mode (text, voice or video) | Body 1,000. 6 a minute | [route](../../app/api/interview/route.ts), [session](../../lib/interview/session.ts) |
| `GET /interview/[id]` | Interview id (UUID), the learner's own | – | [session](../../lib/interview/session.ts) |
| `DELETE /interview/[id]/answer` | Interview id (UUID), the learner's own | – | [route](../../app/api/interview/[id]/answer/route.ts), [session](../../lib/interview/session.ts) |
| `POST /interview/[id]/answer` | Interview id, question number, answer, speaking facts | Body 10,000. Number 0–4, answer 1–2,000, seconds 0–3,600, words and filler words 0–2,000. 10 a minute | [route](../../app/api/interview/[id]/answer/route.ts), [session](../../lib/interview/session.ts) |
| `GET /path/[roleId]` | Role id: letters, digits, `_` and `-` | 1–120 | [route](../../app/api/path/[roleId]/route.ts) |
| `POST /path/check` | Lesson id (UUID), answers | 1–5 answers, each 0–3 | [route](../../app/api/path/check/route.ts) |
| `PUT /path/progress` | Lesson id (UUID), done or not, reflection. At least one of the two | Reflection 1,000 | [route](../../app/api/path/progress/route.ts) |
| `POST /path/time` | Lesson id (UUID), seconds | 1–60 | [route](../../app/api/path/time/route.ts) |
| `POST /path/report` | Lesson id (UUID) | One report for each learner and lesson | [route](../../app/api/path/report/route.ts) |
| `POST /portfolio`, `PUT /portfolio/[id]` | Title, summary, skills, date, link. `POST` takes JSON only. `PUT` also takes the version the learner saw | Title 1–100, summary 1,000, 8 skills in total (ids 120, names 80), a date from 1950 to today, link 500, `https://` only and without sign-in details. 50 samples | [schema](../../lib/portfolio/schema.ts) |
| `DELETE /portfolio/[id]` | The version the learner saw, or nothing | Date and time | [schema](../../lib/portfolio/schema.ts) |
| `POST /portfolio/import` | JSON only. Samples from an older version | Body 1,000,000. 1–50 samples, id 100. Longer text is cut: title 100, summary 5,000, 30 skills of 80. A wrong date becomes today | [schema](../../lib/portfolio/schema.ts) |
| `PUT /reminders` | Days, time (4 choices), time zone, browser address and keys | 1–3 different days, a real time zone up to 60, address 1,000 and only at known push services, keys of a fixed shape | [schedule](../../lib/reminders/schedule.ts), [server](../../lib/reminders/server.ts) |
| `PUT /reminders/test` | Browser address, which must be the learner's own | 1,000. 5 a minute | [route](../../app/api/reminders/test/route.ts) |
| `GET /uplift/[roleId]` | Role id | 1–120 | [route](../../app/api/uplift/[roleId]/route.ts) |
| `PUT`, `DELETE /uplift/[roleId]/share` | Role id. For `PUT`, how the name is shown (`initial` or `none`) | Body 1,000. `PUT` 20 a minute | [route](../../app/api/uplift/[roleId]/share/route.ts) |
| `GET /jobs/*` (5 daily jobs) | Only the secret in the `authorization` header | At least 16 characters | [cron](../../lib/cron.ts) |
| `PUT /admin/session` (admin sign-in) | `email` (lower case, up to 200), `password` (1 to 128). JSON only | Body 2,000. 10 tries a minute per address | [route](../../app/api/admin/session/route.ts) |
| `DELETE /admin/session` | Nothing | None | [route](../../app/api/admin/session/route.ts) |
| `GET /admin/me`, `GET /admin/overview` | Nothing except the admin session | 120 a minute per admin | [access](../../lib/admin/access.ts) |
| `GET /admin/learners` | `q` (search text), `state` (`all`, `active`, `closed`, `blocked`; anything else is `all`), `page` (from 1; anything else is 1) | `q` cut at 80 characters. 25 a page | [route](../../app/api/admin/learners/route.ts) |
| `GET /admin/learners/[id]` | Learner id | Must be a UUID, else 404 | [route](../../app/api/admin/learners/[id]/route.ts) |
| `DELETE /admin/learners/[id]` | `reason` | Body 2,000. Reason 3 to 300 characters, trimmed | [route](../../app/api/admin/learners/[id]/route.ts), [schema](../../lib/admin/shared.ts) |
| `PUT /admin/learners/[id]/block` | `blocked` (true or false), `reason` | Body 2,000. Reason 3 to 300 characters, trimmed | [route](../../app/api/admin/learners/[id]/block/route.ts), [schema](../../lib/admin/shared.ts) |
| `GET /admin/messages`, `GET /admin/log` | `page` (from 1) | 25 a page for messages, 50 for the log | [messages](../../lib/admin/messages.ts), [log](../../lib/admin/log.ts) |
| `PUT /admin/messages/[id]` | `handled` (true or false) | Body 2,000 | [route](../../app/api/admin/messages/[id]/route.ts) |

These take no input except the session: `/skills`, `/job-matches`, `/account/*`, `/assessment/open`, `/assessment/results`, and the reads without an id or a query.

## Input without a full check

None of these lets a person reach someone else's data.

- **Test submit:** the two counts are cut at 9,999, but nothing checks that they are true. They come from the browser, so they are a hint and not proof.
- **Portfolio id:** the length and shape are not checked. It is only compared with the learner's own samples, so a wrong id gives 404.
- **Assistant:** extra fields in a message or a part pass through, inside the 64,000 limit. Assistant messages come from the browser and could be made up.
- **Sign-in:** we do not check the body. Neon Auth does.
- **Size:** several routes read the whole body before they measure it. The hosting limit is then the only stop before that.
- **Public reads:** `/roles`, `/roles/near` and `/skills` have no limit on the number of calls.
