# Pitch and judge questions

For the team presenting at Congress Day, 26 Dec 2026. The strengths and risks behind it are in [win-analysis.md](win-analysis.md). Say only what is true on the day: fill in or remove everything in [brackets].

## The 3-minute pitch

**1. Problem (25 seconds).** *Screen: landing page*

> A graduate applies for a data job. The CV looks great, because AI helped write it. The employer can't tell what this person can do alone. Often the graduate doesn't know either.

**2. Idea (20 seconds).**

> OBHASH takes a learner from a CV to a tested skill level for one job. Our AI teaches them. During the test, our server switches it off.

**3. Demo (95 seconds).** *Use the prepared account*

| Show | Say |
|---|---|
| `/readiness` | "This learner wants to be a junior data analyst. They took a test without our AI. Here is the score, and here are the gaps, with a reason for each one." |
| `/path`, then `/coach` | "These lessons cover the biggest gaps. In practice, the coach asks a question first. Then it gives a hint. It explains only after the learner has tried." |
| `/assessment` or `/reassess`, with a test open | "Now a test is open. The assistant is gone, and the server refuses it on every page and every device." |
| `/uplift` | "This is the second test, with different questions. Before: [score]. After: [score]. These are the skills that moved." |

**4. Proof (15 seconds).** Choose the one that is true:

> [Number] people have taken both tests so far. Their average moved from [score] to [score]. That is a small group, and a pilot with an institution is our next step.

> The scores you saw come from a demo account. A first group of real learners is our next step.

**5. Business (15 seconds).**

> The core is free for learners. Our plan is that universities and training centres pay, per learner per term, to see how much their students improved. We have not tested that price yet.

**6. Close (10 seconds).**

> Learners can practise here for 922 jobs, and over 600 of those have a learning path. We want one class to take both tests, and we will publish the result.

## Before going on stage

- [ ] Test the live link, <https://obhash.mahmudunnabikajal.com/>, on the venue's internet, signed out and signed in
- [ ] Prepare the demo account: baseline taken, lessons written, re-test done. Use a second account for the open test, because each test can be taken once
- [ ] Record the demo as a backup video
- [ ] Don't start a new role on stage. AI needs 6 to 8 minutes to write its test
- [ ] Don't rely on a live AI reply. The free model allows 5 requests a minute for the whole app
- [ ] Practise with a timer, and choose who answers which questions

## 10 hard questions

**1. What stops someone using ChatGPT on their phone during the test?**
Nothing fully stops it today. We lock our own AI, and we count tab switches and pastes. For a result that an employer relies on, the test should be supervised, for example in a university lab.

**2. Do you have proof that learners improve?**
[Number of people and scores.] It's a small group, so we don't call it a study. *If there is no group yet:* No, not yet. The app measures it, and a pilot with one class comes next.

**3. Other teams here also do skill gaps and career paths. Why you?**
We test the learner twice with our AI off, and we show the difference for each skill. The gap report is only the start.

**4. Does AI decide the score?**
No. For written answers, AI finds which points of a fixed list are covered and quotes the answer. Our code checks the quote and counts the points. Multiple choice needs no AI.

**5. How accurate is the AI's marking?**
It is careful, and it misses points. On our made-up sample answers it found 56 of 71 points and gave 1 wrongly. We still have to compare it with a person's marks, so sharing results with employers is switched off.

**6. Where are the RAG and MCP servers from your submission?**
They were planned, and they aren't built. We used the time on the tests, scoring and learning path. The next step for the coach is answers with sources.

**7. Who wrote the lessons and questions? Are they correct?**
AI wrote most of them. For test questions, AI also answers them without seeing our key, to find mistakes. No person has checked them all. AI lessons carry a label, and learners can report a problem.

**8. Who pays, and has anyone paid?**
Nobody has paid yet. We plan to start with universities and training centres, because they can use a before and after score for a whole class. The class dashboard isn't built yet.

**9. Can this grow to thousands of learners?**
The lessons and questions can: each is written once and shared. The free AI limit can't, so a larger pilot needs a paid model. When AI is busy, the coach falls back to prepared steps.

**10. What happens to people's CVs and data?**
We ask for consent before reading a CV. The file is kept only if the learner ticks a separate box, and they can download or delete their data. We remove contact details we find before AI gets the text. Our AI providers may still train on what we send, and changing that is our most urgent privacy task.

## Don't say

| Avoid | Say |
|---|---|
| "Verified skills" | "Tested without OBHASH's AI" |
| "Cheating is impossible" | "We lock our own AI and count tab switches and pastes" |
| "The only one that does this" | "We haven't seen this combination in the products we checked" |
| "Learning paths for 922 jobs" | "922 jobs, over 600 with a learning path" |
| "GDPR compliant" or "SOC 2 certified" | "Working towards GDPR" |
