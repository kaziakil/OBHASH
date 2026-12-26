# Docs index

Every markdown file in the project (`obhash/`), except the installed skills in `.claude/`. Update it when you add, rename or remove a `.md`. Updated 26 Dec 2026.

| Folder | What is in it |
|---|---|
| [planning/](planning/) | What to do next, feature plans and tests |
| [product/](product/) | What the app does |
| [technical/](technical/) | Database, sign-in, logging and diagrams |
| [content/](content/) | Learning content and test questions |
| [compliance/](compliance/) | Accessibility, privacy and other standards |
| [business/](business/) | Market, competition entry and scores |

## planning/

| File | Purpose | Status |
|---|---|---|
| [todo.md](planning/todo.md) | All open tasks, with links to the details | Active, start here |
| [qa-test-plan.md](planning/qa-test-plan.md) | Manual browser tests and their results | Active |
| [ai-content-check.md](planning/ai-content-check.md) | First read of the questions, lessons and self-harm filter by AI, and what a person should check | Done 25 Dec 2026, no person has checked it |
| [static-features/](planning/static-features/init.md) | 14 plans, one for each feature, with the build order | 1 to 11 live, 2 of them switched off. 12 is ignored for now, 13 is built and switched off, 14 (admin panel) is built, not released |

## product/

| File | Purpose | Status |
|---|---|---|
| [requirements.md](product/requirements.md) | What the app must do, with the status of each feature | Current |
| [user-flow.md](product/user-flow.md) | The path through the app today, screen by screen | Active |
| [feature-flows.md](product/feature-flows.md) | Planned: admin area and learner changes | Admin learners, messages and log built, not released (plan 14). The rest not built |
| [ai-context-prompt.md](product/ai-context-prompt.md) | Description of the app to give to an AI assistant before asking for code | Active |

## technical/

| File | Purpose | Status |
|---|---|---|
| [database-schema.md](technical/database-schema.md) | The tables, how to protect the live database, where the O*NET role data comes from, and Google sign-in | Active |
| [diagrams.md](technical/diagrams.md) | Diagrams of how the app works today, with the main tables | Current |
| [ai-logging-plan.md](technical/ai-logging-plan.md) | Logging AI requests to Neon and BigQuery | Live, erasing not tested on the real BigQuery |
| [input-rules.md](technical/input-rules.md) | What every API route accepts, with the limits | Active, change it with a route |
| [testing.md](technical/testing.md) | The automated tests: what they cover and how to run them | Active |

## content/

| File | Purpose | Status |
|---|---|---|
| [question-writing.md](content/question-writing.md) | How questions are written ahead of time and checked | Active, 308 roles written and loaded |
| [question-prompt.md](content/question-prompt.md) | The prompt for writing questions | Active |
| [role-content-plan.md](content/role-content-plan.md) | The larger roadmap design: five stages, projects and a progress number | Not built. The simpler learning path is live |

## compliance/

| File | Purpose | Status |
|---|---|---|
| [init.md](compliance/init.md) | Tracker: status and next step of every standard | Active, start here |
| [owner-steps.md](compliance/owner-steps.md) | What the owner has to do in the account settings, step by step | Open |
| [s1-wcag-2.1.md](compliance/s1-wcag-2.1.md) | S1: WCAG 2.1 AA. Accessibility: what is done, what is left, and status of each item | Code done, final checks open |
| [s2-gdpr.md](compliance/s2-gdpr.md) | S2: GDPR. Privacy: decisions, what is left, status of each item, and the records | Active, no legal review |
| [s3-responsible-ai.md](compliance/s3-responsible-ai.md) | S3: page that explains where we use AI | Live, update it when a model or the scoring changes |
| [s4-security-page.md](compliance/s4-security-page.md) | S4: how people report a security problem | Live, 3 steps open |
| [s5-owasp-asvs.md](compliance/s5-owasp-asvs.md) | S5: security self-check | All 70 requirements have a result, 1 fails. No person has checked them |
| [s6-wcag-2.2.md](compliance/s6-wcag-2.2.md) | S6: the 6 extra accessibility checks | Done, self-tested |
| [s7-accessibility-report.md](compliance/s7-accessibility-report.md) | S7: self-assessed accessibility report | Live, proof still missing |
| [s8-eu-ai-act.md](compliance/s8-eu-ai-act.md) | S8: questions for a lawyer | To check |
| [s9-soc-2.md](compliance/s9-soc-2.md) | S9: our own security controls, policies and records | Period running until 22 Jun 2027 |
| [screen-reader-test.md](compliance/screen-reader-test.md) | Steps for testing with a screen reader | Marked done by the owner, no results written down |
| [evidence/](compliance/evidence/) | Records made by `npm run evidence:soc2`, for S9 | Never edit them |

## business/

| File | Purpose | Status |
|---|---|---|
| [planner.md](business/planner.md) | Competition tracker: AI Builders Congress 2026, LearnSphere AI / SkillBridge brief and judging criteria | Active |
| [pitch.md](business/pitch.md) | The 3-minute pitch, demo checklist and answers to 10 hard questions | Active, fill in the [brackets] |
| [win-analysis.md](business/win-analysis.md) | 10 reasons we can win, 10 risks and what to do about them | Written 26 Dec 2026 |
| [usp.md](business/usp.md) | USP, comparison with other products, and which claims are true today | Active, researched 22 Dec 2026 |
| [competitors.md](business/competitors.md) | Competitor and data source research | Active, 3 sources unverified |
| [business-model.md](business/business-model.md) | Revenue streams, pricing assumptions, adoption and KPIs | Active, unvalidated assumptions |
| [pre-judgment-score.md](business/pre-judgment-score.md) | Pre-Judgment Score (375/425) with the answers given | Snapshot, 13 Dec 2026 |
| [submission-score.md](business/submission-score.md) | Submission Score (208/215) with the answers given | Snapshot, 13 Dec 2026 |

## Outside docs/

| File | Purpose | Status |
|---|---|---|
| [../README.md](../README.md) | Short public introduction to OBHASH | Active |
| [../store/README.md](../store/README.md) | How screens get their data | Active |
| [../AGENTS.md](../AGENTS.md) | Rules for AI coding agents, written by `next dev` | Generated, don't edit by hand |
