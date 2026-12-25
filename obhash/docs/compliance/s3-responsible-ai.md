# S3: Responsible AI page

**Status:** 🟡 Live since 24 Dec 2026 at `/responsible-ai`. The coach lock was tried in a real test the same day. Updated 24 Dec 2026.

**Why it helps us:** our main promise is a score earned without AI, so we should explain where AI is used and where it is not.

**What we can say:** a "How we use AI" link. We make no claim of outside review, certification or compliance: we checked this page ourselves.

## Checklist

| Done | What the page must say | Checked against | Who |
|---|---|---|---|
| ☑ | Where we use AI: CV reading, the assistant, lessons and their quick checks, the coach, interviews, CV summaries, test questions and checking written test answers | Every file that calls `generateText` or `streamText`. Written answers: `lib/assessment/mark.ts` | Build |
| ☑ | Where we don't: the assistant, the coach, mock interviews and AI summaries are locked during tests that count | `hasOpenTest` in `lib/assessment/session.ts`. The coach could still be opened in another tab, so it now asks the server too (`/api/assessment/open`) | Build |
| ☑ | How a score is worked out, and that AI checks written answers against a fixed list while code sets the score | `lib/scoring.ts`, `lib/assessment/written.ts` | Build |
| ☑ | What the AI gets wrong, and that people should check its answers | The page also says that no person reads every AI question first, and that we have not tested for unfair treatment | Build |
| ☑ | What we send to AI companies, and that they may keep it or train on it | `lib/ai/clean-text.ts`, `contextText` in `app/api/assistant/route.ts`, and the test of 23 Dec 2026 in [S2](s2-gdpr.md) | Build |
| ☑ | How to question a score, and who looks at it | The project owner is responsible, as in [S2](s2-gdpr.md), record 5. A separate reviewer and a backup are still not named | Team |
| ☑ | How to report a bad AI answer | "Report a bad answer" in the assistant leads to the steps, then to the contact page | Build, Team |
| ☑ | What the assistant does when someone may be in danger | `lib/ai/safety.ts` and `app/api/assistant/route.ts` | Build |

**Then:**

- [x] Link the page from the assistant, the privacy page and the terms.
- [x] Link it from the footer and the sitemap.
- [x] Deploy it. The live page opens, checked on 24 Dec 2026.
- [x] Check every sentence against the code before it goes live. Self-review, 23 Dec 2026. Nobody outside the team has reviewed it.
- [ ] Update it when a model or the scoring changes. This never ends: check the page again at each change.

**Finished when** the page is live and every sentence is true.

**Coach lock:** tried with a real running test on the live site on 24 Dec 2026. Coach, assistant and CV rewrite were locked.

## Sources

- [How OBHASH handles personal data and AI records](s2-gdpr.md)
