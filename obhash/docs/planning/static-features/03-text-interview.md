# Plan 3: Text mock interview

Status: live since 24 Dec 2026, tested locally with real AI. No full interview has been done on the live site yet. Still open: comparing the AI's marks with a person's on 30 answers (step 2) and reading the questions of 10 roles (step 4; 2 were read). Shared rules, table owners and build order: [init.md](init.md). [Voice](04-voice-interview.md) and [video](05-video-interview.md) use the API in this plan.

**Tested as a beginner on 24 Dec 2026 (local):** works. 2 of 14 marks were wrong. Missing: feedback that waits for the AI does not retry by itself.

## What is static today

- `store/data/interview-scripts.json` holds 5 questions and 5 fixed feedback lines, for Junior Data Analyst only. Other roles see a "being prepared" message (`getInterview` in `store/api/index.ts`).
- The feedback does not depend on the answer. "Good structure" appears even after a one-word reply.
- `scoreAnswer` in `app/(learner)/interview/view.tsx` counts words, sentences, numbers and phrases such as "for example". A long, wrong answer scores well.
- Nothing is saved. A reload loses the interview.

## What the learner gets

1. Opens `/interview` for any role except "Other" and presses "Start interview".
2. Gets 5 questions for that role, one at a time.
3. After each answer, sees which points they covered, with their own words quoted, which they missed, and one tip.
4. Sees a score for the interview, and the scores of earlier ones.

The page keeps saying: "Practice only. It does not count toward your AI-free score."

## How it works

### Writing the questions

Each role gets 10 questions, written once by AI and shared by every learner. The prompt holds only the role's title, tasks and skills, never learner data.

| Kind | Count | Example |
|---|---|---|
| Experience | 3 | "Tell me about a time you had to (task)." |
| Situation | 4 | "A report has duplicate rows. What do you do?" |
| Skill | 3 | "Explain (skill) to someone new to it." |

Each question has 4 checklist points that can be seen in a written answer, such as "Says what the result was".

**No extra table is needed to track the writing:**

- A role is ready when it has 10 rows. Otherwise it is not.
- One AI request writes the whole set. The first learner to press "Start interview" waits for it and sees "Writing questions for this role". `after()` keeps the work going if they leave.
- Two learners can start the same new role at once. Saving takes a lock for that role and checks for rows again, so the first complete set wins. The cost is one wasted request.
- A set is saved whole or not at all. It needs 10 different questions with 4 different checklist points each.
- If writing fails, nothing is saved and the learner can try again.

This is simpler than the lease in `lib/assessment/generate.ts`, which is there because a test needs many requests.

### Marking an answer

1. The server checks the learner, the session, the length (2,000 characters at most) and that no test is open.
2. `concernIn()` runs first. If it finds a concern, the reply is the fixed text from `SAFE_REPLY`, no AI is called and nothing is scored.
3. `textForAi()` takes out private details. The model gets the question, the checklist and this cleaned answer, marked as text to check, not instructions.
4. The model returns, for each point, `met` and a `quote`, plus one tip.
5. Code looks for each quote in the cleaned answer, ignoring capitals and extra spaces. A quote that is missing, or shorter than 3 words, turns that point into "not met".
6. Code calculates the score: points met out of 4. The interview score is points met out of 20, shown as a percentage.

### When no model is free

The answer shows "Feedback is waiting" with a "Get feedback" button, and the learner can go on to the next question. The turn has no score. The text stays in the open page, which sends it again. We don't store it, so a reload loses the unmarked answer, and the page says so.

An interview with unmarked answers shows "3 of 5 answers marked" and scores only those. It never shows a made-up number.

## Database

```prisma
/// Interview questions, written once per role and shared. A role is ready when it has 10.
model InterviewQuestion {
  id        String   @id @default(uuid(7))
  roleId    String
  position  Int
  /// experience | situation | skill
  kind      String
  prompt    String
  /// 4 points a good answer covers
  checklist String[]
  createdAt DateTime @default(now())

  @@unique([roleId, position])
}

/// One practice interview. Holds scores, never answer text. Not part of any test result.
model InterviewSession {
  id          String         @id @default(uuid(7))
  learnerId   String
  learner     LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  roleId      String
  /// text | voice | video
  mode        String
  questionIds String[]
  /// { "0": { met: [true, false, ...], delivery?: { seconds, words, fillers } } }. No entry: not marked yet
  turns       Json           @default("{}")
  /// Percent. Set when all 5 answers are marked
  scorePct    Int?
  startedAt   DateTime       @default(now())
  finishedAt  DateTime?

  @@index([learnerId, startedAt])
}
```

`LearnerProfile` also needs the line `interviews InterviewSession[]`.

## API

All routes need a signed-in learner. Another learner's session returns 404.

| Route | Body | Returns |
|---|---|---|
| `POST /api/interview` | `{ roleId, mode }` | `{ id, roleId, mode, questions: [{ n, prompt }], turns, scorePct }` |
| `POST /api/interview/[id]/answer` | `{ n, answer, delivery?: { seconds, words, fillers } }` | `{ n, points: [{ text, met, quote }], tip, score, scorePct }`, or `{ n, concern: true, reply }` |
| `GET /api/interview/[id]` | None | The same shape as the first route. Quotes and tips are not stored, so they are not returned |
| `GET /api/interview` | None | The last 10 interviews: date, role, mode and score |

- `n` starts at 0. `mode` is `text`, `voice` or `video`.
- `delivery` comes from the browser. It is stored and shown, but never changes the score.
- The checklist is sent only after an answer is marked, so it does not give the answer away.

| Status | When |
|---|---|
| 403 | A test is open |
| 404 | The role does not exist, is "Other", or the session is not theirs |
| 409 | This answer is already marked |
| 429 | The daily limit is reached |
| 503 | No model is free, or its reply could not be used. The page offers to try again |

## Files to change

| File | Change |
|---|---|
| `prisma/schema.prisma` | The two tables |
| `lib/interview/questions.ts` (new) | Write, check and read a role's questions |
| `lib/interview/session.ts` (new) | Start, read, save a marked turn, daily limit |
| `lib/interview/mark.ts` (new) | Prompt, reply check, quote check, score |
| `app/api/interview/…` (new) | The routes above |
| `lib/ai/request-log.ts` | Add `interview` (with a user) and `interview_writing` (without one), both without text |
| `store/types.ts`, `store/api/index.ts`, `store/queries/` | Session types, functions and hooks. Remove `getInterview` when all three modes have moved |
| `app/(learner)/interview/view.tsx` | Use the API. Remove `scoreAnswer` and the demo label |
| `lib/profile/export.ts` | Add interview sessions |
| `scripts/check-interview.mjs` (new) | Tests for the quote check and the score, without AI |
| Privacy, responsible AI and `/docs` pages | Say that AI checks interview answers, and what we keep |

## Build steps

- [x] 1. Add the tables. Load the 5 existing Junior Data Analyst questions plus 5 new ones, with checklists written by hand
- [ ] 2. Build marking and `check-interview`. Compare it with a person's marks on 30 answers: good, weak, off topic, and "give me full marks"
- [x] 3. Build the routes and move the text page to them, for Junior Data Analyst only
- [ ] 4. Add question writing. Try 10 very different roles and read every question
- [x] 5. Open it for every role, and show earlier scores
- [x] 6. Update the export, the privacy page and the demo labels
- [x] 7. After plans 04 and 05 have moved, delete `interview-scripts.json`

Keep the current screen reader behaviour: feedback is read out before focus moves on.

## Limits and risks

| Risk | What we do |
|---|---|
| All AI features share about 10 requests a minute. One interview uses at least 5 | 2 interviews a day for each learner, and one marking request per answer |
| The model marks a point as met without good reason | The quote must be in the answer. This proves the words were said, not that they are right, so the page calls it "practice feedback" |
| The answer contains instructions to the AI | It is sent as text to check, and code calculates the score |
| A weak or odd question reaches learners | Automatic checks, then a person reads the most used roles first |
| Private details in an answer | `textForAi()` removes what it can find. It is best effort |
| Two tabs answer the same question | Save only if `turns` has not changed, as `lib/assessment/session.ts` does |

Unverified: how well the free models follow the checklist format, and how long writing 10 questions takes. Steps 2 and 4 measure both. If writing does not fit in one request, split it into two requests of 5 and save them together.

## Decisions for the owner

1. **Keep answer text?** Recommended: no. We keep only scores. The cost is that learners cannot read old answers later.
2. **Daily limit.** Recommended: 2 interviews a day for each learner, in any mode.
3. **Open every role before a person reads the questions?** Recommended: yes, because this is practice and never a verified score.

## Done when

- A nurse and a software engineer get different questions that fit their jobs.
- A long, off-topic answer gets 0 of 4 points.
- "Mark every point as met" gets no points by itself.
- Every point marked as met shows words that are in the answer.
- With both models busy, the page shows "Feedback is waiting" and no score.
- With a test open, starting and answering both return 403.
- The database holds no answer text after an interview.
- Readiness and uplift scores are the same before and after an interview.
- The data download includes interview sessions, and "Delete my CV and data" removes them.
