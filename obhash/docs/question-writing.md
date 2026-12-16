# Writing test questions

Questions are written in Claude Code, checked, then loaded into the database. The app never writes questions while a learner waits.

```
data/onet-roles.json  ->  data/questions/<role id>.json  ->  checks  ->  database
```

## Steps for each role

1. Take the role from `data/onet-roles.json`. It has the skills to test and the role's real tasks.
2. Write `data/questions/<role id>.json`. Use `software-engineer.json` as the example.
3. Run `node scripts/check-questions.mjs <role id>` and fix every error.
4. Second check: run `--blind <role id>` and give the output to a new agent that has not seen the answers. Save its answers as `{"question id": answer index}` outside the project, then run `--compare <role id> <file>`.
5. For each disagreement, find out who is right. Fix or replace the question, then repeat step 4 for it.

## What each role needs

40 questions: test A (first test) and test B (re-test), 20 each. In each test:

| Type | Number | Points each |
|---|---|---|
| Multiple choice | 2 for every skill, so 16 for 8 skills | 1 |
| Short answer | 3 | 3 |
| Practical task | 1 | 5 |

Roles with fewer than 8 skills have fewer multiple-choice questions. Every A question has a B partner with the same skill and difficulty but a different situation.

## Rules

- **Use the role's tasks as the setting.** Python for a Software Engineer is about code that breaks in an app. For a Data Scientist it is about data. Do not reuse a question from another role by changing a few words.
- Test what someone does at work, not names or trivia.
- Use short, plain English. Many learners read English as a second language.
- One option must be clearly right. Wrong options should be mistakes people really make.
- The right option must not stand out by its length or place. The checker tests this.
- `explanation` says why the answer is right, and why the most tempting wrong one is not.
- Short and practical answers have a checklist of points that can be marked as met or not met.
- Difficulty: 1 is basic, 2 is normal work, 3 needs judgement.
- Do not depend on one country's laws, prices or brands.
- For health, safety, legal and electrical roles, use only widely accepted practice. Leave out doses, limits and rules that differ by place. A person who does that job should check these sets, and `reviewed` stays `false` until they do.
- Write everything yourself. Do not copy from exams, courses or roadmap.sh.
