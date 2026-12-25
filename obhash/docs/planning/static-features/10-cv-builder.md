# Plan 10: CV builder

Status: live since 24 Dec 2026 and mostly tested on the live site ([full live test](../qa-test-plan.md#full-live-test-in-chrome-24-dec-2026)). Projects come from [plan 11](11-portfolio.md). Shared rules and tables: [init.md](init.md).

- The summary and contact details are not saved to the account. The learner copies or prints the CV.
- Scores are shown as "OBHASH test: 80", never as "verified".
- 10 rewrites a day for each learner. The limit counts today's `cv_summary` rows in `AiRequestLog`. Rows of learners who switched off saved chats have no account ID, so `perMinute()` limits them too. It counts per server, so it is not exact.

## What the learner gets

1. A CV with their own jobs, education, skills and projects.
2. A better summary written by AI from their saved facts, shown next to the old one. They press "Use this" or "Keep mine".
3. A CV that never claims a skill, number or job they do not have.
4. The same PDF through print.

## How it works

### Content

- **Experience, education, certifications and languages** come from `cvProfile`. The learner can untick entries. Without a CV, the section is hidden and a link leads to `/cv`.
- **Projects** come from the learner's own `PortfolioItem` rows. Nothing is ticked on their behalf beyond their own items.
- **Skills** show the score only when one exists: "SQL (OBHASH test: 80)". The word "verified" goes, because we cannot check who took a test or what help they had.
- Contact details are typed by the learner for this CV only. We keep them out of the database and never send them to AI.

### Rewriting the summary

1. The browser sends the wanted tone and the ids of the ticked projects. It does not send facts, so nobody can slip in false ones.
2. The server builds the fact list from the database: role title, job titles with years, degrees, saved skills, tested skills with scores, and the titles and summaries of the ticked projects. School and company names stay out, because the summary does not need them.
3. The fact list goes through `textForAi(text, names)`. Project summaries are also checked with `concernIn()`.
4. One AI call asks for 2 to 3 sentences, 60 words at most, using only the facts. The facts are marked as data, not instructions.
5. Code checks the reply before the learner sees it:

| Check | Rejected when |
|---|---|
| Skills | It names a skill from our list that is not in the facts, matched by name and alias |
| Numbers | It has a number, in digits or words, that is not in the facts |
| Claims | It uses words such as "expert", "certified" or "verified" that the facts do not support |
| Shape | It is empty, over 80 words, or has a link, a list or a placeholder such as `[name]` |

6. A rejected reply gets one more try. After that, or when no model is free, the learner gets the code-built sentence with the note "Written without AI".
7. The page shows old and new side by side. Nothing changes until the learner chooses.

The checks catch invented skills and numbers. They cannot catch every wrong claim, so the page asks the learner to read the text before using it.

## API

| Route | Does | Rules |
|---|---|---|
| `POST /api/cv/summary` | Returns `{ summary, byAi }` | `requireLearner()`, saved profile, 409 while a test is open, 10 AI rewrites a day, then the sentence without AI |

Input: `{ tone: "plain" \| "confident", projectIds: string[] }`, with 10 ids at most. Ids that are not the learner's are ignored.

## Limits and risks

| Risk | What we do |
|---|---|
| AI invents a skill or result | Facts come from the server, code checks the reply, and the learner decides |
| The free models are busy | Wait a few seconds with `pickModel()`, then use the sentence without AI |
| A skill has a common word as its name | The check may reject a good reply. That is the safe side: the learner still gets the other sentence |
| CV consent was withdrawn | `cvProfile` is empty then, so those facts are gone too |
| Saved CV facts are used for a new purpose | The consent text in `lib/cv/consent.ts` says we use the CV to fill the profile and find skills, not to write a summary. Show a short note at the button that saved CV facts go to an AI company, or change the consent text and its version |
| Print looks different in each browser | Test Chrome, Firefox and Safari. "ATS-friendly" is not tested with a real applicant system, so do not promise more |

## Still open

- [x] Try the summary on 20 made-up profiles, and write down how many replies were rejected and why. 25 Dec 2026, first try only: 17 passed and 3 were refused for a skill that is not in the facts. One of the 17 was wrong: it called a care assistant a "Registered Nurse", the job they want. Code refuses that now. Small additions can still pass, such as "monitor inventory" for the skill Monitoring, so the learner has to read it
- [ ] Make a real PDF and print in Chrome, Firefox and Safari, also for a CV with jobs and degrees
- [ ] Edits are lost after a refresh or leaving the page
