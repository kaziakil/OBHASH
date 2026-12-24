# Writing test questions

Questions are written by an AI outside the app, such as Gemini or Claude Code, checked, then loaded into the database.

**Update, 24 Dec 2026:** `npm run db:seed:questions` (also part of `db:seed`) loads these files as form A, the baseline test. AI writes form B, and the whole test for roles without a file (`lib/assessment/generate.ts`). Nobody has to write or load questions by hand. Junior Data Analyst uses its own handwritten test instead of its file.

## From a file to a test

The app uses 18 questions a form, with its own points. A file has 20, so `scripts/question-set.mjs` picks 18 by rule:

- The role's 2 least important skills keep 1 multiple-choice question each: the one closest to normal work (difficulty 2). The other 6 skills keep both.
- The 3 short answers and the practical task all stay. Their checklist becomes the scoring notes (`rubric`).
- Points follow the app: 1 for multiple choice, 2 for a short answer, 4 for the practical task. The points in the files are not used.

`npm run check:question-sets` tests this rule on every file. The load never replaces questions that a learner's test or result points at: it skips those roles and names them.

## Second check by AI

`npm run check:answer-keys` lets AI answer the multiple-choice questions without seeing our key. Where it disagrees, a second model answers too. Answers and disagreements are saved in `data/answer-check/`. A stopped run carries on where it was.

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

For now, 20 questions: test A (the first test). Test B (the re-test) adds 20 more later, and a role needs it before learners can take a re-test. `software-engineer.json` already has both. In each test:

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
