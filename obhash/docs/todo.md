# Todo

Build in this order. Each step needs the one before it.

Status: proposed on 17 Dec 2026, only the ticked items are done. Dynamic skills are already done.

## 1. Dynamic target role

Today there are only 3 fixed roles in `store/data/roles.json`.

- [ ] Load the 922 roles from `data/onet-roles.json` into the database, with their skills and daily tasks
- [ ] Make `/roles` a searchable dropdown, the same as skills, and search by job title too
- [ ] Use the same roles in onboarding, the role page, profile, pivots, readiness and the assistant
- [ ] Remove the made-up job-post figures
- [ ] Until a role has its own questions (step 2), show "Your test is being prepared" instead of the Data Analyst test
- [ ] Hide the webcam option (see step 3)

**Done when:** a nurse can find and choose a nursing role, and sees the skills that role needs.

## 2. Questions that depend on role and skill

The AI gets the skill, the role and that role's real O*NET tasks, so the same skill gives different questions:

| Role | Skill | Example question |
|---|---|---|
| Software Engineer | Python | This API function fails when two users call it at once. What is the fix? |
| Data Scientist | Python | This table has missing values. Which pandas step handles them without skewing the average? |

Claude Code writes the questions into JSON files, and we load them into the database. This is faster than the free AI models, and questions are checked before any learner sees them. Rules and steps: [question-writing.md](question-writing.md).

- [x] Make the list of 922 roles with their skills and tasks: `data/onet-roles.json`
- [x] Make the question checker: `scripts/check-questions.mjs`
- [x] Write the first role: `data/questions/software-engineer.json`, 40 questions
- [ ] Write the other 4 main roles: Data Scientist, Junior Data Analyst, Digital Marketing, Customer Support
- [ ] Write the most common roles from other industries
- [ ] Write the remaining roles in batches
- [ ] Have a new agent answer each set without seeing the answers, and fix every disagreement
- [ ] Add a question table and a seed script, then load the files into the database
- [ ] Have someone who does the job check health, safety, legal and electrical sets

**Done when:** Software Engineer and Data Scientist get different Python questions.

This replaces the shared skill questions in section 4 of [role-content-plan.md](role-content-plan.md).

## 3. Dynamic test

Problems today:

- Every role gets the Data Analyst test.
- Written answers are scored by length, so a long wrong answer gets full marks.
- The webcam check says "passed" if the camera turns on. It never looks for a face.

### Test

- [ ] Pick about 20 questions from the role's saved set
- [ ] Cover every skill the role needs, including ones missing from the CV, to find the gaps
- [ ] Use different questions of the same difficulty in the re-test
- [ ] Mark answers on the server, and never send the correct answers to the browser
- [ ] Have AI check written answers against a list of expected points

### Webcam

- [ ] Count faces inside the browser with MediaPipe (free)
- [ ] Note "no face" or "more than one face", with the time
- [ ] Keep it optional, upload no video, and never fail anyone automatically
- [ ] Show the webcam option again only when this works

**Done when:** two roles get different tests, the re-test repeats no question, and covering the camera is noted in the result.
