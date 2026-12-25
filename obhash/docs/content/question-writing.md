# Writing test questions

Questions are written by an AI outside the app, such as Gemini or Claude Code, checked, then loaded into the database.

**Update, 24 Dec 2026:** `npm run db:seed:questions` (also part of `db:seed`) loads these files as form A, the baseline test. AI writes form B, and the whole test for roles without a file (`lib/assessment/generate.ts`). Nobody has to write or load questions by hand. Junior Data Analyst uses its own handwritten test instead of its file.

## From a file to a test

The app uses 18 questions a form, with its own points. A file has 20, so `scripts/question-set.mjs` picks 18 by rule:

- The role's 2 least important skills keep 1 multiple-choice question each: the one closest to normal work (difficulty 2). The other 6 skills keep both.
- Each question keeps its difficulty. The re-test is written with the same mix, so both tests are equally hard.
- The 3 short answers and the practical task all stay. Their checklist becomes the scoring notes (`rubric`).
- Points follow the app: 1 for multiple choice, 2 for a short answer, 4 for the practical task. The points in the files are not used.

`npm run check:question-sets` tests this rule on every file. The load never replaces questions that a learner's test or result points at: it skips those roles and names them.

## Second check by AI

`npm run check:answer-keys` lets AI answer the multiple-choice questions without seeing our key. Where it disagrees, a second model answers too. Answers and disagreements are saved in `data/answer-check/`. A stopped run carries on where it was. On 25 Dec 2026 it checked all 4,312 questions the tests use: 2 keys were wrong and are corrected. Claude read the other 25 disagreements and found our key right. No person has read them, and the files' extra questions that no test uses are not checked. The corrections reach learners with the next `npm run db:seed:questions`.

```
data/onet-roles.json  ->  data/question-prompts/<role id>.md  ->  data/questions/<role id>.json  ->  checks  ->  database
```

## Steps for each role

1. Run `node scripts/question-prompts.mjs <role id>`. It fills [question-prompt.md](question-prompt.md) with the role's skills, real tasks and question plan. With no role id, it makes a prompt for every role that has no questions yet.
2. Give the whole prompt to the AI in a new chat, and save its JSON reply as `data/questions/<role id>.json`.
3. Run `node scripts/check-questions.mjs <role id>` and fix every error.
4. Second check: run `--blind <role id>` and give the output to a new agent that has not seen the answers. Save its answers as `{"question id": answer index}` outside the project, then run `--compare <role id> <file>`.
5. For each disagreement, find out who is right. Fix or replace the question, then repeat step 4 for it.

## What each role needs

For now, 20 questions: test A (the first test). Test B (the re-test) is not needed in these files, because AI writes it in the app. `software-engineer.json` already has both. In each test:

| Type | Number | Points each |
|---|---|---|
| Multiple choice | 2 for every skill, so 16 for 8 skills | 1 |
| Short answer | 3 | 3 |
| Practical task | 1 | 5 |

Roles with fewer than 8 skills have fewer multiple-choice questions. When a role has test B, every A question has a B partner with the same skill and difficulty but a different situation.

## Rules

- **Use the role's tasks as the setting.** Python for a Software Engineer is about code that breaks in an app. For a Data Scientist it is about data. Do not reuse a question from another role by changing a few words.
- Test what someone does at work, not names or trivia.
- Use short, plain English. Many learners read English as a second language.
- One option must be clearly right. Wrong options should be mistakes a polite, hard-working beginner really makes, never plainly bad work. If common sense finds the answer, the question tests nothing.
- The right option must not stand out by its length or place. The checker tests this.
- `explanation` says why the answer is right, and why the most tempting wrong one is not.
- Short and practical answers have a checklist of points that can be marked as met or not met.
- Difficulty: 1 is basic, 2 is normal work, 3 needs judgement.
- Do not depend on one country's laws, prices or brands.
- For health, safety, legal and electrical roles, use only widely accepted practice. Leave out doses, limits and rules that differ by place. A person who does that job should check these sets, and `reviewed` stays `false` until they do.
- Write everything yourself. Do not copy from exams, courses or roadmap.sh.

## To check by a person

On 25 Dec 2026 an AI rewrote the answer options of 765 questions, because the length gave the answer away. Read a sample. These ones need someone who knows the job:

| Question | Doubt |
|---|---|
| `onet-17-2171-00-02` | Gas enters a well: on 25 Dec 2026 we changed the answer to "Shut in the well, then circulate heavier mud". Is it right now? |
| `onet-17-2131-00-04` | The question only suggests that Adhesive A gives off fewer VOCs |
| `onet-17-2199-07-15` | Dirty fiber ends are likely, but nothing in the question points to them |
| `onet-17-3024-00-12` | We changed the question, so that an inspection is right and the motor need not stop at once |
| `onet-17-3028-00-14` | Runout only comes close to concentricity |
| `onet-17-3029-01-06` | Insulation also changes the real temperature, not only the reading |
| `onet-19-1022-00-05` | One strain can sometimes show two colony shapes, without contamination |
| `onet-19-1029-01-05` | Leaving the sample out is right only after a technical failure |
| `onet-19-1029-03-15` | A variant that healthy people share is likely harmless, not surely |
| `onet-19-1031-02-10` | The review that is needed depends on the law of the place |
| `onet-19-2032-00-05` and `onet-19-2041-01-04` | Is our answer the only good one? |
