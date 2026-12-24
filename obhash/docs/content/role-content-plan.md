# Role content plan: the full roadmap

Learning paths, lessons, coach and interviews are live in a simpler form: see [plan 1](../planning/static-features/01-learning-path.md). Role tests are described in [question-writing.md](question-writing.md). **This page holds the larger design that is not built yet:** five stages, projects and a progress number.

**Owner's decision:** learners never wait for a person to review a role. Content opens after the automatic checks, and people review it afterwards.

## The five stages

Every role has the same five stages.

| Stage | Progress | What the learner does | Filled with |
|---|---|---|---|
| 1. Foundations | 0 to 15% | Learns the basic ideas and words of the job | O*NET's basic skills, and one "What this job is" lesson |
| 2. Core skills | 15 to 45% | Learns the highest-weight skills | Knowledge areas and other skills, most important first |
| 3. Job tools | 45 to 65% | Learns the in-demand tools | Software, in-demand tools first |
| 4. Real projects | 65 to 90% | Completes 3 tasks taken from real job duties | The three highest-rated Core tasks |
| 5. Prove it | 90 to 100% | Re-test, uplift report, interview practice | The same for every role |

- If a stage would be empty, its share is split between stages 2 and 4.
- **Required** topics count towards progress. **Optional** ones do not.
- **Pick one** groups cover tools that do the same job, such as Java, C# or Python. One is enough.
- **Prerequisites** set the order, but do not lock topics.
- A lesson passed for one role counts for every other role.

**Standard and Tailored:** a Standard roadmap is built by these rules. It is correct but general. Main roles, then the most chosen ones, get a Tailored version with their own topics and projects:

| Stage | Software Engineer | Junior Data Analyst | Digital Marketing Associate | Customer Support Specialist |
|---|---|---|---|---|
| 1 | How programs and the web work, command line, Git basics | Types of data, spreadsheets, what analysts do | Marketing funnel, audiences, channels | Support channels, tone, how a ticket moves |
| 2 | One language, data structures, SQL, testing | SQL, data cleaning, statistics, charts | Content, SEO, social media, email | Active listening, clear writing, problem solving, handling conflict |
| 3 | One framework, APIs, database, cloud, CI | Excel, Power BI or Tableau, Python | Google Analytics, Canva, ads tools, Excel | Help-desk tool, CRM, Excel, Outlook |
| 4 | Build an API, fix a bug in existing code, deploy an app | Clean a sales export, build a dashboard, answer 8 business questions | Plan a campaign, audit a page, report on results | Answer 10 tickets, write a help article, handle a complaint |

**The page:** a vertical line of stages with topic boxes on each side. Pressing a box opens a panel with why it matters, the links, practice and the quick check. On phones it is a simple list. Every box is a real button and shows its status in words as well as colour.

**roadmap.sh:** we follow the idea only. Its licence forbids using its text or images elsewhere, so never copy it or give it to the AI as source text.

## How 0 to 100% is calculated

Roadmap progress (how much of the route is done) and readiness (40% CV match, 60% AI-free test) are two separate numbers, because finishing lessons is not the same as being good at the job.

| Topic status | Credit |
|---|---|
| Not started | 0% |
| Marked as learned | 60% |
| Passed the quick check (2 of 3 correct) | 100% |
| Already known (80% or more for that skill in the baseline test) | 100%, shown as "Already known" |

```
stage progress   = credit earned in the stage / number of required topics in the stage
roadmap progress = sum of (stage share x stage progress)
```

**Example:** stage 1 is complete (15%). In stage 2, 4 of 10 topics passed and 2 are marked as learned: (4 + 1.2) / 10 = 52% of 30 points, which is 15.6. The total is **31%**.

- In stage 4, each project is one third. It counts when its answer meets the checklist.
- Stage 5 gives 5 points for the re-test, 3 for the uplift report and 2 for one interview practice.
- The re-test opens at 65% with at least one project done.
- The server calculates the number, so every page shows the same value.
- If a roadmap changes, the learner stays on the version they started and may choose to move.

## Quality ideas not built yet

- A second AI checks each lesson before it opens.
- A person reviews the lessons and 5 questions for each skill, most used skills first.
- Hide any question that over 95% or under 10% of people get right, after 30 answers.
- When a question proves wrong, remove it from the results, calculate those scores again and tell the learner.

## Links

- AI never writes a web address. Links come from a list a person makes.
- Best first source: the Microsoft Learn catalog, free and without a key. It had 3,535 modules when tested, strong for Excel, Power BI, SQL and Azure.
- Others: MDN, freeCodeCamp, Khan Academy, Google Skillshop, HubSpot Academy and official tool documentation. Check each site's terms first, and store only the title and link.
