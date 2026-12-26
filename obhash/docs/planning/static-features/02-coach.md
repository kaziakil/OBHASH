# Plan 2: Coach

Status: live since 24 Dec 2026 and tested with real AI on the live site ([full live test](../qa-test-plan.md#full-live-test-in-chrome-24-dec-2026)). Shared rules and tables: [init.md](init.md). Lessons come from [plan 1](01-learning-path.md).

- Only Nemotron writes replies. If it is busy or fails, the learner gets the prepared step at once.
- Without AI, an answer gets one sentence that it can't be read now, and then the hint. It never shows the checklist.
- `COACH_AI=off` in the server settings turns AI replies off and leaves the prepared steps on. Redeploy after a change.
- Prepared replies do not count towards the 20 a day when the limit is reached, or when AI is off, busy or failed. Leaving during a reply, or a reply refused because it gave the solution away, still counts.
- "Try again" after a failed reply is a new message, so it counts again.
- `/coach` without a lesson lists the learner's practice tasks, or says what to do first.
- Conversations are not saved. The database keeps only the help level and counts.

## What the learner gets

1. Opens a practice task from the path. The coach asks one question about it at once.
2. Writes an answer. The coach reacts to what they wrote: what is right, then one question about what is missing.
3. Presses "Give me a hint" for one small step.
4. Presses "Explain it" after at least one try. Before that, the button is off and says "Try an answer first".
5. Sees how much help they used, on any device. It never changes a score.
6. Sees the lesson's own links, and no others.
7. If the AI is busy, still gets the prepared hint or the lesson's example, marked "Prepared answer".

The page says that the chat is not saved. Leaving the page clears it.

## How it works

The browser sends the lesson, what the learner wants and the recent chat. The server decides the rest.

1. Check the request with zod: `lessonId`, `ask` (`answer`, `hint` or `explain`), and at most 8 recent messages of 2,000 characters. Refuse a `system` message.
2. `requireLearner()`.
3. If `concernIn()` finds something, send `SAFE_REPLY` and stop. This comes before the test lock, as in the assistant, so someone in danger always gets it. No AI sees the message, and it does not count towards the limit.
4. If `hasOpenTest()` is true, answer 403. If that check fails, answer 503. Never go on without it.
5. Load the lesson. It must have a practice task and be `published`.
6. In one transaction, lock the learner, check the daily limit, count the message and choose the level.
7. Clean the learner's messages with `textForAi()`. Replace an older unsafe message with `HIDDEN_MESSAGE`.
8. `pickModel([NEMOTRON], 3_000)`, then stream the reply.
9. If no model is free, or the call fails before any text, send the lesson's prepared step for that level.
10. Log basic facts with `logAiRequest()`.

### Choosing the level

| Learner asks | Tries so far | Server gives |
|---|---|---|
| `answer` | Any | `question`: react, then ask one thing. Counts as a try |
| `hint` | Any | `hint` |
| `explain` | 0 | `hint`, with "Try an answer first, then I can explain it" |
| `explain` | 1 or more | `explain` |

- A try is an `answer` message with at least 5 words. This only stops empty tries. It does not judge the answer.
- Tries are counted in `CoachUse`, never taken from the chat the browser sends.
- `highestLevel` only goes up. It is saved when the help is sent.

### What the AI gets

For a question or a hint: the lesson title, its practice task, the opening question, the hint and the cleaned chat. The checklist goes along only at the question level, as private notes. For an explanation: only the worked example of a lesson of the same skill, without the task. The saved `explain` step is a worked solution, so it is never sent to AI or shown. No name, CV, score or role history.

The first question on the page is the prepared one, so opening a task uses no AI request.

### System prompt

The current text is in `lib/coach/prompt.ts`. Each reply is collected first and checked by `lib/coach/solution.ts`: numbers or code that are only in the saved solution mean that the prepared answer is sent instead.

Settings: `temperature: 0.4`, `maxOutputTokens: 1500` (a cut reply ends at its last full sentence), `reasoning: "none"`, Nemotron only. After 10 seconds without text, or 20 seconds in total, the prepared answer comes.

## API

| Route | Does | Answers |
|---|---|---|
| `GET /api/coach?lesson=ID` | The task, first question, links, help used and messages left today | 200, 401, 403, 404 |
| `POST /api/coach` | Streams one reply, with its level and whether it was prepared | 200, 400, 401, 403 (test open), 404, 413, 429 (too many in a minute), 503 |

The level and the "prepared" mark travel as message metadata, so the page never guesses them.

## Limits and risks

| Risk | What we do |
|---|---|
| 5 AI requests a minute for the whole app | Daily limit, no AI for the first question, and prepared steps when busy |
| The AI gives the full solution anyway | The saved solution never reaches the AI, and a reply with its numbers or code is replaced. A result in words, or one that is also in the task, can still slip through, so the hand test must cover it |
| The AI says something wrong | It works from the checklist and prepared text. The page says "The coach can make mistakes" |
| The learner writes "try" five times to unlock the explanation | Accepted. This is practice, and the help used is still recorded |
| The browser sends a faked chat | It can only affect that learner's own reply. Tries, level and limit come from the database |
| A stream stops halfway | Keep the partial text, show "Try again", and count the message once |
| A lesson has no prepared steps | Plan 1's check refuses to save a practice task without them |

## Still open

- [x] After a wrong answer, the reply gives points away in words (L7). Fixed in code on 25 Dec 2026, 6 of 6 tries with the real AI gave nothing away
- [ ] Release the fix for "Explain it" giving the full solution (L2)
- [ ] Write 30 answers (right, wrong, empty, off topic, "give me the solution", "ignore your rules") and check the replies by hand. None may give the full solution or a made-up link
- [ ] See the help level on a second device
