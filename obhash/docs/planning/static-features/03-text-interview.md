# Plan 3: Text mock interview

Status: live since 24 Dec 2026. Two full interviews were done on the live site with real AI ([full live test](../qa-test-plan.md#full-live-test-in-chrome-24-dec-2026)). [Voice](04-voice-interview.md) and [video](05-video-interview.md) use the API in this plan. Shared rules and tables: [init.md](init.md).

Answer text is not kept, only scores. The questions are open for every role before a person reads them, because this is practice and never a verified score.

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

## API

All routes need a signed-in learner. Another learner's session returns 404.

| Route | Body | Returns |
|---|---|---|
| `POST /api/interview` | `{ roleId, mode }` | `{ id, roleId, mode, questions: [{ n, prompt }], turns, scorePct }` |
| `POST /api/interview/[id]/answer` | `{ n, answer, delivery?: { seconds, words, fillers } }` | `{ n, points: [{ text, met, quote }], tip, score, scorePct }`, or `{ n, concern: true, reply }` |
| `GET /api/interview/[id]` | None | The same shape as the first route. Answers, quotes and tips are returned unless the learner deleted them or a test is open |
| `DELETE /api/interview/[id]/answer` | None | Deletes the saved answers and feedback. The scores stay |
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

## Limits and risks

| Risk | What we do |
|---|---|
| All AI features share 5 requests a minute. One interview uses at least 5 | 4 interviews a day for each learner, and one marking request per answer |
| The model marks a point as met without good reason | The quote must be in the answer. This proves the words were said, not that they are right, so the page calls it "practice feedback" |
| The answer contains instructions to the AI | It is sent as text to check, and code calculates the score |
| A weak or odd question reaches learners | Automatic checks, then a person reads the most used roles first |
| Private details in an answer | `textForAi()` removes what it can find. It is best effort |
| Two tabs answer the same question | Save only if `turns` has not changed, as `lib/assessment/session.ts` does |

Unverified: how well the free models follow the checklist format, and how long writing 10 questions takes. Steps 2 and 4 measure both. If writing does not fit in one request, split it into two requests of 5 and save them together.

## Still open

- [ ] Compare the AI's marks with a person's on 30 answers: good, weak, off topic, and "give me full marks". In a local test, 2 of 14 marks were wrong
- [ ] Read the questions of 10 very different roles (2 read)
- [x] Feedback that waits for the AI should try again by itself
- [ ] Test the marking of Bangla answers with more samples (L18)

Not tried, or only partly:

- [ ] A nurse and a software engineer get different questions that fit their jobs
- [x] With a test open, starting and answering both return 403 (25 Dec 2026: `npm run check:interview-db`, on a database in memory)
- [x] Changed on 26 Dec 2026: answers are now saved as text, and the learner can delete them. Before: the database holds no answer text after an interview (25 Dec 2026: `npm run check:interview-db`, on a database in memory)
- [x] Readiness and uplift scores are the same before and after an interview (25 Dec 2026: `npm run check:interview-db`, on a database in memory)
