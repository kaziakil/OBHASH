# S8: EU AI Act

**Status:** 🔍 To check. A lawyer has to decide what applies. Updated 25 Dec 2026.

**Why it helps us:** the Act has rules for AI used in education and hiring. AI writes our test questions, coaches learners and checks written test answers against a fixed list (our code sets the score). Like GDPR, it matters if we offer OBHASH in the EU.

**What we can say once it is finished:** nothing, until a lawyer confirms it

**Dates:** the date for most high-risk rules, including education and hiring, has moved from 2 August 2026 to 2 December 2027. Sources disagree on whether some transparency rules already apply, so ask the lawyer about those first.

## Checklist

| Done | Step | Who |
|---|---|---|
| ☑ | List every place we use AI. See "Where we use AI" below. `/responsible-ai` has the same places | Build |
| ☑ | Check that people are told about AI in each of those places. Checked in the code on 25 Dec 2026, not yet on the screen | Build |
| ☑ | Write down how scoring works. See "How scoring works" below | Build |
| ☐ | Ask the lawyer whether the Act applies while we don't offer OBHASH in the EU | Expert |
| ☐ | Ask whether test questions, scores or results shown to employers make us high-risk | Expert |
| ☐ | Ask which transparency rules apply today | Expert |
| ☐ | Make sure a person can review a score. Name the reviewer (G9 in [s2-gdpr.md](s2-gdpr.md)) | Team |
| ☐ | Decide what the team must know about AI, and write it down | Team |
| ☐ | If we are high-risk, plan the extra work with the lawyer before 2 December 2027 | Team, Expert |

**Finished when** a lawyer has answered the three questions in writing and we have done what they ask.

## Where we use AI

Found by searching the code for every call to a model, on 25 Dec 2026.

| Place | Code | Where people are told |
|---|---|---|
| CV reading | `app/api/cv` | Next to "I agree", before reading |
| Assistant | `app/api/assistant` | Under the message box |
| Lessons and practice tasks | `lib/path/write.ts` | A label on each lesson, until a person has reviewed it |
| Quick checks in lessons | `lib/path/quiz-write.ts` | Above the questions (added 25 Dec 2026) |
| Coach | `lib/coach/reply.ts` | Beside the chat (made clearer 25 Dec 2026) |
| Mock interviews: questions and feedback | `lib/interview/questions.ts`, `mark.ts` | On the start screen, for text, voice and video (questions added 25 Dec 2026) |
| CV summaries | `lib/cv/summary.ts` | Above the button and beside the result |
| Test questions: writing and checking | `lib/assessment/generate.ts`, `check.ts` | Before both tests (added 25 Dec 2026) |
| Written test answers | `lib/assessment/mark.ts` | Before both tests, and under each written question |

Switched on in the code on 26 Dec 2026: the optional webcam check, which counts faces with a small model in the browser (`lib/assessment/face-counter.ts`). It does not identify people or read emotions. People are told before both tests and on `/responsible-ai`. The video interview uses the same model before a recording, to help the learner sit in view (`lib/interview/use-face-hint.ts`). People are told on its start screen, next to the camera button and on `/responsible-ai`.

Built but switched off: finding roles by meaning (`lib/roles/meaning.ts`). Before it is switched on, add it to `/responsible-ai` and tell people on the screen.

## How scoring works

From `lib/scoring.ts` and `lib/assessment`. This is scoring version 3.

1. **Skill match, 0 to 100.** The share of the role's skills that are on the learner's skill list. A core skill counts 3, an important one 2, a useful one 1.
2. **Multiple choice.** Code compares the answer with the saved right one: all points or none.
3. **Written answers.** AI says which points of a fixed list the answer covers, and quotes the words. Code checks that the quote is in the answer. Each point on the list is worth the same, so 2 of 4 gives half. An empty answer gets nothing.
4. **Test result.** Points earned divided by points possible, as a percent. Each skill also gets its own percent.
5. **Readiness.** 40% skill match and 60% test result, rounded.
6. **Gaps.** A skill under 70% is a gap. Without a test score, a skill on the list counts as 60% and any other as 0%. The biggest gaps in the most important skills come first, unless the learner sets another order.

- **Left out of the score:** an answer that says someone is in danger, one that AI gave no usable reply for after several tries, and a question that was taken out before scoring. They add nothing to the points earned or the points possible.
- **No points:** an answer that asks for something harmful.
- **No half-marked score:** the test waits until every written answer is checked.
- **Never part of the score:** tab switches, pastes, mock interviews and quick checks.

## Sources

- [EU AI Act dates after the 2026 change (Jones Walker)](https://www.joneswalker.com/en/insights/blogs/ai-law-blog/yes-august-2-still-matters-the-eu-approved-a-high-risk-ai-delay-but-most-trans.html)
