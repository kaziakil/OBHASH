# Plan 10: CV builder

Status: live since 24 Dec 2026, tested locally. Still open: step 5's 20 made-up profiles, and a real print in Chrome, Firefox and Safari. Written 24 Dec 2026. Shared rules, tables and build order: [init.md](init.md). Needs [plan 11](11-portfolio.md) first.

**Tested as a beginner on 24 Dec 2026 (local):** works. Missing: edits are not saved, and AI writes only the summary.

## What is static today

Everything is in `app/(learner)/cv-builder/view.tsx`.

- "Rewrite summary" does not use AI. Code joins the role, up to 3 skills and two counts into a fixed sentence. The page labels it "Demo, scripted".
- Projects come from the 3 sample items in `store/data/portfolio.json`, all ticked by default. So **every learner's CV contains work they did not do**, and the rewrite can say "2 verified practice projects".
- Items the learner added themselves never appear, because the page reads only `usePortfolio()` and not `addedPortfolio`.
- Jobs, degrees, certifications and languages from the learner's CV are missing, although we saved them in `cvProfile`. Education shows only the profile's education field.
- The name, summary and choices are lost when the page is closed.
- The page says that skills "you confirmed or scored 60 or more on appear as verified". In the code, only a score of 60 or more counts (`components/next-v1/use-my-skills.ts`).

These parts are already real: the live preview, the two templates, the skill list with scores, and the PDF through the browser's print window.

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

6. A rejected reply gets one more try. After that, or when no model is free, the learner gets today's code-built sentence with the note "Written without AI".
7. The page shows old and new side by side. Nothing changes until the learner chooses.

The checks catch invented skills and numbers. They cannot catch every wrong claim, so the page asks the learner to read the text before using it.

## Database

None. The summary is not saved to the account: the learner copies it or prints it. See decision 2.

For the daily limit, count today's `cv_summary` rows of this learner in `AiRequestLog`. Rows of learners who switched off saved chats have no account ID, so also use `perMinute()` from `lib/request.ts`. That limit counts per server only, so it is not exact.

## API

| Route | Does | Rules |
|---|---|---|
| `POST /api/cv/summary` | Returns `{ summary, byAi }` | `requireLearner()`, saved profile, 409 while a test is open, 10 AI rewrites a day, then the sentence without AI |

Input: `{ tone: "plain" \| "confident", projectIds: string[] }`, with 10 ids at most. Ids that are not the learner's are ignored.

## Files to change

| File | Change |
|---|---|
| `app/(learner)/cv-builder/view.tsx` | New sections, side-by-side choice, loading and error states, correct intro text |
| `lib/cv/summary.ts` | New, server only: fact list, prompt and AI call |
| `lib/cv/summary-check.ts` | New: the checks above and the sentence without AI. No server code, so a script can test it |
| `app/api/cv/summary/route.ts` | New route |
| `lib/ai/request-log.ts` | Add `cv_summary`, basic facts only |
| `store/api/index.ts`, `store/queries/index.ts` | Add `rewriteSummary()` |
| `scripts/check-cv-summary.mjs`, `package.json` | New `npm run check:cv-summary` with good and bad replies |
| `app/privacy/page.tsx`, `/responsible-ai` | Say that saved CV facts go to AI for this feature |
| `components/docs/docs-sections.tsx` | Change the status of the CV builder |

## Build steps

- [x] **1. Remove the samples** together with step 1 of [plan 11](11-portfolio.md). Read the learner's `addedPortfolio` until plan 11 moves it to the account. Stop counting "verified practice projects"
- [x] **2. Correct the wording:** the intro, and "verified" to "OBHASH test"
- [x] **3. Add real sections** from `cvProfile`, with tick boxes and contact fields. Check the print result in both templates
- [x] **4. Write the checks and their script** before any AI is used
- [ ] **5. Add the route** and try it on 20 made-up profiles. Write down how many replies were rejected and why. *Route built. Only 9 AI calls made so far, for one made-up profile: 2 replies passed, 6 were refused (2 empty, 2 for a claim, 2 for a skill) and 1 timed out. After the first 4 calls, code began to change "Proficient in" to "Skilled in", and replies got more room*
- [x] **6. Add the side-by-side choice** and remove the `DemoBadge`

Steps 1 to 3 need no AI and fix the worst problems.

## Limits and risks

| Risk | What we do |
|---|---|
| AI invents a skill or result | Facts come from the server, code checks the reply, and the learner decides |
| The free models are busy | Wait a few seconds with `pickModel()`, then use the sentence without AI |
| A skill has a common word as its name | The check may reject a good reply. That is the safe side: the learner still gets the other sentence |
| CV consent was withdrawn | `cvProfile` is empty then, so those facts are gone too |
| Saved CV facts are used for a new purpose | The consent text in `lib/cv/consent.ts` says we use the CV to fill the profile and find skills, not to write a summary. Before step 5, show a short note at the button that saved CV facts go to an AI company, or change the consent text and its version |
| Print looks different in each browser | Test Chrome, Firefox and Safari. "ATS-friendly" is not tested with a real applicant system, so do not promise more |

## Decisions for the owner

1. **The word "verified" on CVs:** *Recommended: say "OBHASH test: 80" until AI marks written answers.*
2. **Save CV drafts to the account?** *Recommended: not now. It is more private data to protect, and print already gives a copy.*
3. **Contact details:** typed for each CV and not saved? *Recommended: yes.*
4. **Rewrites a day:** *Recommended: 10 for each learner, because the whole app shares about 10 free AI requests a minute.*

## Done when

- [x] A new learner's CV has no projects until they add one, and their own items appear
- [ ] A learner with a read CV sees their jobs and degrees in the preview and the PDF (preview and print styles checked, no PDF made)
- [x] `npm run check:cv-summary` rejects a made-up skill, a made-up number and the word "expert"
- [x] The summary changes only after "Use this"
- [x] With both models busy, the learner still gets a summary with "Written without AI"
- [x] The text sent to AI holds no name, email, phone number, school or company from the profile fields
- [x] The rewrite is refused while a test is open
- [x] No demo label is left on the page
