# Docs index

Every markdown file in the project (`obhash/`), except the installed skills in `.claude/`. Update it when you add, rename or remove a `.md`. Updated 24 Dec 2026.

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
| [todo.md](planning/todo.md) | What is done, what is left and what comes next | Active, start here |
| [dynamic-target-role-plan.md](planning/dynamic-target-role-plan.md) | Letting learners choose any O*NET role | Done, live |
| [recall-plan.md](planning/recall-plan.md) | Measuring and improving role search | Active, live since 24 Dec 2026 |
| [on-demand-questions-plan.md](planning/on-demand-questions-plan.md) | AI writes test questions when a role is chosen | Partly built |
| [qa-test-plan.md](planning/qa-test-plan.md) | Manual browser tests and their results | Active |
| [static-features/](planning/static-features/init.md) | 13 plans, one for each static feature, with the build order | 1 to 11 live, 2 of them switched off. 12 and 13 are ignored for now |
| [implementation-plan.md](planning/implementation-plan.md) | Stage 1 plan for the static screens | Done, kept as history |

## product/

| File | Purpose | Status |
|---|---|---|
| [requirements.md](product/requirements.md) | Functional and non-functional requirements, score alignment and build order | Active, planning baseline |
| [user-flow.md](product/user-flow.md) | The path through the app today, screen by screen | Active |
| [feature-flows.md](product/feature-flows.md) | Each feature for the learner and a future admin, with what is live, demo or planned | Active |
| [ai-context-prompt.md](product/ai-context-prompt.md) | Description of the app to give to an AI assistant before asking for code | Active |

## technical/

| File | Purpose | Status |
|---|---|---|
| [database-schema.md](technical/database-schema.md) | The tables in the database today, and what is still in the browser | Active |
| [diagrams.md](technical/diagrams.md) | Mermaid diagrams for the requirements. They show the full design, not only what is built | Design |
| [database-implementation-plan.md](technical/database-implementation-plan.md) | The original database plan with O*NET | Partly built, in a simpler form |
| [neon-auth-google-plan.md](technical/neon-auth-google-plan.md) | Google sign-in with Neon Auth | Done, some launch checks open |
| [ai-logging-plan.md](technical/ai-logging-plan.md) | Logging AI requests to Neon and BigQuery | Live, erasing not tested on the real BigQuery |

## content/

| File | Purpose | Status |
|---|---|---|
| [question-writing.md](content/question-writing.md) | How questions are written ahead of time and checked | Active, 308 roles written, not loaded |
| [question-prompt.md](content/question-prompt.md) | The prompt for writing questions | Active |
| [role-content-plan.md](content/role-content-plan.md) | Learning paths, lessons and interviews for every role | Plan, not started |

## compliance/

| File | Purpose | Status |
|---|---|---|
| [init.md](compliance/init.md) | Tracker: status and next step of every standard | Active, start here |
| [s1-wcag-2.1.md](compliance/s1-wcag-2.1.md) | S1: WCAG 2.1 AA. Accessibility: what is done, what is left, and status of each item | Code done, final checks open |
| [s2-gdpr.md](compliance/s2-gdpr.md) | S2: GDPR. Privacy: decisions, what is left, status of each item, and the records | Active, no legal review |
| [s3-responsible-ai.md](compliance/s3-responsible-ai.md) | S3: page that explains where we use AI | Live, one check open |
| [s4-security-page.md](compliance/s4-security-page.md) | S4: how people report a security problem | Live, 3 steps open |
| [s5-owasp-asvs.md](compliance/s5-owasp-asvs.md) | S5: security self-check | Not started |
| [s6-wcag-2.2.md](compliance/s6-wcag-2.2.md) | S6: the 6 extra accessibility checks | Done, self-tested |
| [s7-accessibility-report.md](compliance/s7-accessibility-report.md) | S7: self-assessed accessibility report | Live, proof still missing |
| [s8-eu-ai-act.md](compliance/s8-eu-ai-act.md) | S8: questions for a lawyer | To check |
| [s9-soc-2.md](compliance/s9-soc-2.md) | S9: our own security controls, policies and records | Period running until 22 Jun 2027 |

## business/

| File | Purpose | Status |
|---|---|---|
| [planner.md](business/planner.md) | Competition tracker: AI Builders Congress 2026, LearnSphere AI / SkillBridge brief, judging criteria and self-score table | Active |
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
