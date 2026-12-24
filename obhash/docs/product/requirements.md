# OBHASH SkillBridge: Functional and Non-Functional Requirements

Planning baseline for the **new** build (2026-12-13). Inputs: challenge brief and judging criteria ([planner.md](../business/planner.md)), both score rubrics ([pre-judgment-score.md](../business/pre-judgment-score.md), [submission-score.md](../business/submission-score.md)), competitors ([competitors.md](../business/competitors.md)), business model ([business-model.md](../business/business-model.md)). Diagrams: [diagrams.md](../technical/diagrams.md).

---

## 0. Decisions this plan rests on

1. **One story.** The challenge is locked to **SkillBridge** ("reskilling pathways bridging education to industry demand"; ask: **demonstrated job-readiness uplift**; details: **competency modeling + content generation**). Our differentiator: we do not just claim uplift, we **prove** it with AI-free before/after assessments, while an AI coach guides learning in between.
   - One-line pitch: *"From CV to proven job-readiness: AI coaches you, but your score is earned without AI."*
2. **Features before tech.** Every requirement must serve a user need in the core loop. Rubric technologies are used **only where a feature needs them**. A few rubric items have no strong user need; they are listed separately as **score extras**, built last and only if time allows.
3. **Honest claims.** The form gets ticked only for what the build actually contains.
4. **Generic wording.** Design for affordable, mobile-first, low-bandwidth use, local payment methods and local languages, without naming a market.
5. **Static frontend first.** Stage 1 builds the whole product as a **static frontend** with **static JSON files** for all data: no backend, no database, no live API calls. This keeps it easy to manage and lets the team see and test every screen. The backend, database, auth and advanced AI tech come in Stage 2, after the frontend is final (see section 5).

### Timeline (hard dates)
| Date | Milestone |
|------|-----------|
| **Dec 15, 2026** | Submission form edit window closes (team leader only). Update the story and links for this build, stating honestly what is built or in progress |
| Dec 13 onward | **Stage 1:** static frontend of the full MVP with JSON data (S1 to S4 below) |
| After the frontend is final | **Stage 2:** backend, database, auth and AI services (B1 to B4 below) |
| Before Congress Day | Demo hardening, a YouTube video of up to 3:01, /docs page, rehearsal |
| **Dec 26, 2026** | Congress Day: pre-judging 9:00 to 11:00 |

---

## 1. Users and the problem

| Persona | Need | What they get |
|---------|------|---------------|
| **Learner** (18 to 30: student, fresh graduate, career switcher) | "Which skills do employers want for my target job, what am I missing, and how do I prove I'm ready?" | Gap report, free learning path, coaching, verified readiness score |
| **Institution** (university, training center) | Placement outcomes and evidence that programs work | Cohort uplift reports (Next) |
| **Employer** | Candidates who are actually ready, not just polished by AI | Verified readiness profiles, with the learner's consent (Next) |
| **Agency / planner** | Where reskilling is needed | Regional demand insights (Next) |

**Core loop (MVP):** Profile and CV → target role → **baseline AI-free assessment** → readiness score and skill gaps → learning path → Socratic practice → **AI-free re-assessment** → **uplift report** (shareable).

---

## 2. Functional requirements: MVP

Priority: **M** = must (core loop), **S** = should (in MVP if time). Each FR lists acceptance criteria (AC).

### FR-01 Account and learner profile (M)
- Sign up and sign in with **Google only** (via Better Auth; in Stage 1 a mock sign-in that picks a demo learner from JSON); a profile with education level, current role or status, and a time budget per week.
- Roles and permissions managed with **CASL** (RBAC): `learner` in the MVP; `institution_admin`, `employer` and `admin` added with the Next features.
- **One sign-in for everyone.** Learners and partners use the same Better Auth sign-in and user table; the role decides where they land (learner dashboard or partner area). Partner access is by invitation only (FR-26).
- AC: a new user reaches CV upload in 3 screens or fewer; the profile can be edited; works on a mid-range phone; a learner can read and change only their own data.
- **Tech note (Stage 2):** database is **Neon** (serverless Postgres, with pgvector for embeddings); authentication is **Better Auth** with the Google provider only; authorization is **CASL**, checked on the server for every API route, server action and MCP tool (UI checks are for display only).

### FR-02 CV intake and skill extraction (M)
- Upload PDF, DOCX or an image (phone photo of a CV), or paste text. OCR for images and scanned PDFs.
- AI extraction produces skills, experience and education, mapped to a **standard skill taxonomy** (Lightcast Open Skills / ESCO / O*NET) with a confidence score per skill.
- The user confirms, edits, adds or removes skills (the human stays in control).
- AC: extracted skills show source evidence (the CV line); the user can correct any skill; no CV is stored without consent.

### FR-03 Target role and market demand (M)
- Pick a target role from a catalog (searchable; starts with ~30 roles relevant to the challenge, e.g. data analyst, junior developer, digital marketer, customer support, accountant).
- Each role has a **competency model**: required skills with importance (O*NET/ESCO) plus **demand frequency** from real job posts (API pull where available, plus bulk-imported and scraped public job posts).
- AC: a role page shows its top 10 skills ranked by importance and demand, with the data source and date.

### FR-04 Baseline assessment, AI-free (M)
- A short, role-specific assessment (15 to 20 minutes): scenario MCQs, short answers and one practical task, covering the role's top skills plus 3 core human skills (**critical thinking, problem solving, communication**).
- **AI assistance is locked server-side** during the assessment (the coach is unavailable; state is enforced by the backend, not by prompting).
- Scoring is deterministic for MCQs and rubric-based for open answers (LLM-assisted scoring with a fixed rubric; the score is computed by backend rules).
- AC: the coach endpoint rejects calls while an assessment is open; every score is reproducible from the stored answers and rubric.

### FR-05 Readiness score and skill-gap report (M)
- **Readiness score 0 to 100** = weighted CV skill match plus assessment result.
- Ranked skill gaps, each with a plain-language **"why"**: importance for the role, demand in job posts, the evidence for the gap (missing on the CV, or a low assessment score).
- AC: every gap explains its ranking; the score breakdown is visible; the learner can export or share the report.

### FR-06 Learning path generator (M)
- For the top gaps, generate a path of short modules from **free or low-cost resources first** (curated catalog, open courseware, YouTube, course metadata), ordered by prerequisites and gap priority, with time estimates that fit the learner's weekly budget.
- Retrieval over the resource catalog (RAG) grounds every recommendation; each link is checked as live before it is shown.
- AC: every module links to a real resource with its source; no hallucinated links; the path fits the stated weekly time.

### FR-07 Socratic practice coach (M)
- A chat coach per module that uses **progressive assistance**: question first, then a hint, then an explanation; it does not hand out full solutions to practice tasks unless the learner asks after trying.
- Answers are grounded in the module's resources and the learner's gap (retrieval with citations).
- Records the **assistance level** used, so we can show "with AI" versus "without AI" performance.
- AC: the coach cites sources; assistance level is logged per session; the coach is off during assessments (FR-04).

### FR-08 Progress tracking (M)
- Mark modules done, a short reflection per module (2 to 3 sentences), weekly progress view.
- AC: progress persists; the dashboard shows modules done, time spent and the next step.

### FR-09 Re-assessment and verified uplift report (M), the headline feature
- An AI-free re-assessment using a **parallel form** (different but equivalent items) of the baseline.
- The **uplift report** shows before and after per skill, the overall readiness change, gaps closed, and time to ready.
- A **shareable verification link** (read-only public page, opt-in) showing scores, dates and that both assessments were AI-free.
- AC: the uplift figure is computed only from AI-free assessments; the public page shows no private data beyond what the learner chose.

### FR-10 Live /docs page (M)
- A public `/docs` page for judges: what OBHASH does, architecture, data sources and provenance, AI usage and models, responsible-AI measures, and the scoring method. (The form recommends this "live documentation" module.)
- AC: reachable from the landing page; matches what is really built.

### FR-11 Mock interview, text (S)
- Two agents: a **recruiter** agent asks role-specific questions; a **mentor** agent gives feedback after each answer. The rubric score feeds a "communication" sub-score.
- AC: 5 questions per session; feedback per answer; the final score is rubric-based and stored. (Practice only, so it is not part of the AI-free score.)

### FR-12 Skill distance and pivot suggestions (S)
- For learners in declining or crowded roles: compute **skill distance** to adjacent roles (skill graph plus embeddings) and suggest the 3 nearest roles with the fewest gaps.
- AC: each suggestion shows the shared skills and the missing skills.

### FR-22 Assessment integrity checks (S)
- Backs up the AI-free claim. During the baseline and re-assessment the app records **integrity signals**: leaving the tab or window, paste events, and an optional webcam check that counts faces in the frame (one person, present).
- Webcam frames are processed **in the browser** (face detection only) and never uploaded; only counts and timestamps are stored. No emotion or "confidence" scoring.
- Signals are shown to the learner after the test and summarised on the verification page ("2 tab switches, webcam check passed"). They flag, they do not auto-fail.
- AC: the learner sees what is checked before starting and can take the test without the webcam (marked "webcam not used"); the verification page shows the integrity summary.
- Idea adapted from the CareerLift project's interview monitoring, scoped down for privacy.

---

## 3. Functional requirements: Next (after Congress Day)

| ID | Feature | User need | Notes |
|----|---------|-----------|-------|
| FR-13 | Institution / cohort dashboard | Universities and training centers prove program outcomes | Aggregate uplift, privacy-protected |
| FR-14 | Employer view of verified-ready candidates | Hire people who are really ready | Opt-in profiles, consent per employer |
| FR-15 | Regional demand insights and 5-year outlook | Agencies plan reskilling | Warehouse analytics over job posts |
| FR-16 | Voice mock interview (local-language coach: **not planned**, 23 Dec 2026) | Speaking practice | Speech-to-text, low-bandwidth fallback to text |
| FR-17 | Plans and payments (Plus, passes) | Pay small amounts with local methods | Demo checkout via **UddoktaPay sandbox** (local mobile wallets); see FR-17 note below |
| FR-18 | Partner API, webhooks, exports (CSV/PDF) | Institutions integrate results | Auth, rate limits, OpenAPI |
| FR-19 | Reminders and nudges | Learners keep going | Browser push, sent by an hourly job. No email |
| FR-20 | Partner agent access via MCP | Other AI agents use OBHASH tools | Read-only, per-user consent |
| FR-21 | Portfolio of work samples | Show practical evidence to employers | From practice tasks |
| FR-23 | Job matches | See open jobs that fit my verified readiness | Ranked by skill overlap with readiness score; a chat to ask about a job. Adapted from CareerLift job matching |
| FR-24 | CV builder from verified skills | A CV that shows proven skills, not claims | AI rewrite using confirmed skills, uplift and portfolio; ATS-friendly PDF. Adapted from CareerLift CV generator |
| FR-25 | Admin console | Keep roles, resources, questions and users correct | `admin` role (CASL): role catalog, resource catalog with link status, assessment item bank (form A/B), users. Adapted from CareerLift admin panel |
| FR-26 | Partner sign-in and invitations | Institution and employer staff get in safely with their work account | See FR-26 note below |

### FR-26 note: partner sign-in and invitations
- **Same login system, not a separate one.** Partners sign in through Better Auth like learners. A `/partners` page explains the offer and has its own sign-in button, backed by the same auth.
- **Invitation only.** An OBHASH `admin` creates the organisation (institution or employer) and invites staff by email with a role (`institution_admin` or `employer`). An invited person who signs in with the invited email gets that role for that organisation. Nobody can make themselves an employer or institution user.
- **Work accounts.** Learners stay **Google only**. Partner accounts also allow **Microsoft** sign-in (Better Auth provider), because many universities and companies use Microsoft 365 work email. Fallback if needed: email magic link for invited partners only.
- **Two roles, one account.** A person who is both a learner and a partner gets a workspace switch, not a second account. CASL checks the active organisation on every server call.
- **Stage 1 (static):** the mock sign-in offers demo users: Nadia (learner), City Skills Institute (institution) and a demo employer, so both areas can be shown.
- **AC:** an uninvited user can never reach partner pages; an invitation expires after 7 days and can be revoked; every partner role change is logged.

### What we take from CareerLift (hackathon-winning project)
CareerLift (React, Express, MySQL, Python services) is a prior winner in this space. We reuse its **feature ideas**, rebuilt on our stack and inside our story:

| CareerLift feature | In OBHASH | Change we make |
|---|---|---|
| Interview fraud detection (OpenCV, MediaPipe, vision model) | FR-22 integrity checks | In-browser face count only, no frame upload, no emotion scoring; applied to the AI-free assessments where it matters most |
| Mock interview with AI feedback | FR-11, FR-16 | Recruiter and mentor agents; rubric score |
| AI roadmaps and roadmap image export | FR-06, FR-05 export | Path grounded in real resources with live-link checks |
| AI-generated courses | Not adopted | Risk of made-up content; we link real resources instead |
| Job listings and job matching | FR-23 | Ranked by verified readiness, not just CV keywords |
| AI CV generator, ATS check | FR-24 | Built from verified skills and uplift |
| Career chatbot over a knowledge base (FAISS) | FR-07 coach | Socratic, grounded with citations, off during tests |
| Analytics dashboard | FR-13, FR-15 | Uplift-focused, privacy-protected |
| Admin panel (jobs, users, resources, courses) | FR-25 | Adds the assessment item bank |


### FR-17 note: demo payments with the UddoktaPay sandbox
**On hold (23 Dec 2026):** real payments are not planned for now, and the sandbox is not connected. `/plans` is a labelled demo.

Source: UddoktaPay API reference (uddoktapay.readme.io), read 2026-12-13.
- **Purpose:** a demo checkout for Learner Plus or a readiness pass, paid with local mobile wallets, using the **sandbox** (no real money).
- **Flow:** our server calls **Create Charge** (`POST /api/checkout-v2` on the sandbox base `https://sandbox.uddoktapay.com/api`) with `full_name`, `email`, `amount` (string), `metadata` (JSON string, e.g. learner and plan IDs), `redirect_url`, `return_type` (`GET` or `POST`) and `cancel_url`; the learner pays; UddoktaPay sends the learner to `redirect_url` with an `invoice_id`; our server calls **Verify Payment** (`POST /api/verify-payment` with `invoice_id`) and unlocks the plan only if the verified status is paid. `cancel_url` handles cancellations.
- **API key:** sent in the `RT-UDDOKTAPAY-API-KEY` header. The sandbox key is public in the docs, but keep it in an environment variable and never ship it in client code, so the same code works with a live key later.
- **Webhooks:** optional `webhook_url`; check the API-key header on every webhook. The docs say sandbox webhooks are sent only when triggered manually from the admin panel, so do not depend on them for the demo; use Verify Payment.
- **Needs a server:** the docs show server-side calls only and do not mention browser (CORS) support. This conflicts with the static Stage 1, so payments need either **one small server route** (create charge and verify) as the only exception in Stage 1, or wait for Stage 2 (B1).
- **Not documented on the pages read:** the response fields (including the checkout URL to redirect the learner to) and the list of payment methods. Confirm both with a sandbox test call before building the UI.
- **AC:** a sandbox payment unlocks the plan only after Verify Payment confirms it; a cancelled or failed payment unlocks nothing; the page clearly says "sandbox / demo".
- **Full access for judging (default).** Pricing is shown, but nothing is locked behind it during the competition: the demo account has **Plus, yearly, full access** so judges can try every feature.
- **How that access is recorded:** a real order in purchase history, not a hidden flag. Order `OBH-2026-0001`: Plus yearly, full yearly price, coupon `HACKATHON100` (100% off), paid 0, status Active, access 13 Dec 2026 → 13 Dec 2027.
- **Coupons:** a coupon has a code, a percent off, a plan, an expiry and a usage limit. An order whose total is 0 after the coupon **skips UddoktaPay** (there is nothing to charge) and is marked "paid via coupon"; any total above 0 goes through Create Charge and Verify Payment as above.
- **Stage 1 (static):** the plan, the coupon and the order live in `store/data` JSON; the Plans page and the sidebar read them through `store/`.

---

## 4. How the plan reaches full score

### 4.1 Judging criteria (Congress Day, 100)
| Criterion | Weight | Where we earn it |
|-----------|-------:|------------------|
| Innovation | 20 | AI-free verified uplift (FR-04, FR-09) backed by integrity checks (FR-22); Socratic, progressive coach (FR-07); skill distance (FR-12) |
| Technical Execution | 20 | Clear pipeline CV → taxonomy → gap → path; RAG with citations; backend-enforced AI lock; explainable scores |
| Business Model | 20 | Free for learners, paid by institutions and employers; verification link as an asset ([business-model.md](../business/business-model.md)) |
| Real-World Impact + Ethics | 20 | Uplift KPIs per learner and cohort; consent, PII minimization, bias checks on scoring |
| Scalability + NRB | 10 | Standard taxonomies (ESCO/O*NET), modular services, cloud deploy; NRB team member for cross-border reach |
| Presentation | 10 | Live demo of the full loop with a real before/after; /docs page |

### 4.2 Submission Score (max 215)
| Tab | Max | How to reach full |
|-----|----:|-------------------|
| Story | 30 | Write the summary, problem and solution for SkillBridge; long, specific answers score highest (tiered by length) |
| Proof | 25 | Demo video (≤3:01), GitHub, live demo, **Figma link** and up to 3 **other links** (/docs, API docs, pitch deck) |
| AI-Native Build | 110 | Answer every note field, including AI-DLC process, frontend builders, workflow and local-LLM hardware |
| Data Lifecycle | 25 | Answer every field, including data source details, acquisition details, other stack notes and tunneling notes |
| Ready to Submit | 25 | Keep all required sections complete |
| Prompt Library | n/a | The page hints "polish the prompt library": store the real prompts we use (extraction, scoring rubric, coach, interview) |

### 4.3 Pre-Judgment Score (max 425)

Each rubric item, mapped to what earns it in this build. **Feature** = comes from a requirement above. **Form** = written answer only. **Extra** = score-only, little user value, build last.

| Rubric item | Pts | Earned by | Type |
|-------------|----:|-----------|------|
| Story fields, domain, challenge | 27 | Story written for SkillBridge | Form |
| Vector DB | 3 | pgvector: skill and resource embeddings (FR-05, FR-06) | Feature |
| **Graph DB** | 5 | Skill graph (skills, roles, prerequisites) in a graph store for skill distance and path ordering (FR-06, FR-12) | Feature |
| **Lakehouse / warehouse** | 3 | DuckDB warehouse for job-post analytics (FR-03 demand, later FR-15) | Feature |
| **Advanced scrapers/extractors (cap 4)** | 4 | AI extraction (FR-02), OCR (FR-02), API pull (FR-03), bulk upload of job posts (FR-03), web scraper for public course catalogs (FR-06) | Feature |
| Data sources (cap 5) | 7 | Internal app data, external APIs, public web, open datasets (O*NET/ESCO/Lightcast), user uploads (CVs) | Feature |
| Storage, formats, visualization, ML methods | ~25 | Postgres on Neon, pgvector, object storage (CVs), cache; JSON/CSV/XLSX/PDF/DOCX/Markdown/HTML/images; charts for reports; rules, statistics, clustering of skills, LLM/RAG | Feature |
| All data-lifecycle notes (incl. the empty ones) | ~50 | Describe the real pipeline | Form |
| **Data source details, acquisition details, other notes, tunneling notes** | 7 | Fill after build | Form |
| LLMs listed, prompt and token notes | ~45 | Real models used (e.g. Gemini, Claude, an open-weight model); caching, structured outputs, cheap-model routing | Feature + Form |
| RAG techniques (cap 5) + Contextual RAG bonus | 17 + 5 | Naive RAG, vector DB, **contextual RAG**, hybrid search, agentic RAG for the coach and path (FR-06, FR-07) | Feature |
| **Variable / semantic chunking + combo** | 3 + 3 | Semantic chunking of course and resource text (FR-06) | Feature |
| Graph RAG bonus | 5 | Retrieval that walks the skill graph (FR-06, FR-12) | Feature |
| Frontend AI builders | ~10 | Tools actually used for UI work | Form (honest) |
| Agentic frameworks, AI-DLC frameworks | ~22 | LangGraph for coach and interview agents (FR-07, FR-11); spec-driven workflow with AGENTS.md and Claude Skills | Feature + Form |
| **AI-DLC process notes (two items)** | 7 | Document our real process: spec → plan → build → review gates | Form |
| Agent, fine-tuning, evaluation, guardrail notes | ~18 | Real eval set and guardrails (see NFRs) | Feature + Form |
| **Frontend builder, workflow, local-LLM hardware notes** | 6 | Fill after build | Form |
| **MCP servers built (count cap 5) and built (cap 3)** | 10 + 3 | Our tools as MCP servers that our own agents call: `skills`, `market`, `learning`, `assessment-results` (read-only), `readiness` | Feature (agents use them) |
| **MCP servers used (cap 5)** | 5 | Development-time servers we really use (e.g. filesystem, GitHub, database, browser automation, docs lookup) | Form (honest) |
| MCP transports, clients, notes | ~8 | stdio for local, Streamable HTTP for deployed | Feature |
| n8n bonus + workflow tools | 2 + 4 | n8n for scheduled job-post refresh and link checks (FR-03, FR-06); LangGraph | Feature |
| **4th workflow tool** | 1 | Only if a real use appears | Extra |
| Ollama bonus + local runtimes (cap 3) | 2 + 3 | Ollama for local embeddings and an offline/low-cost model option | Feature |
| **3rd local runtime** | 1 | Only if a real use appears | Extra |
| Local models (2 each, max 8) | 8 | Evaluate 4 open-weight models on our scoring and coach tasks (real benchmark, also feeds the eval notes) | Feature (eval) |
| Links: YouTube, GitHub, demo | 13 | Build outputs | Feature |
| **Figma + 3 other links** | 4 | Figma design file; /docs; API or architecture docs; pitch deck | Form |
| Build provenance, team | 27 | Fill honestly; team unchanged | Form |

**Bottom line:** nearly every point comes from features the user loop already needs, plus filling text fields honestly. Only about **2 points** (4th workflow tool, 3rd local runtime) are pure extras.

---

## 5. Build order

### Stage 1: static frontend (build first)

**Status (24 Dec 2026):** Stage 1 is done, and Stage 2 has started.

- **Really working:** sign-in and saved profiles (FR-01), CV reading from PDF, Word and text (FR-02), 922 O*NET roles (FR-03), a baseline and re-test for each role, run on the server (FR-04, FR-09), the gap report (FR-05), the coach (FR-07), mock interviews (FR-11, FR-16), the CV builder (FR-24), and reminders (FR-19, live but no real one sent yet).
- **Partly:** the learning path (FR-06) exists for 628 of 922 roles, and no person has checked the lessons AI wrote. Integrity checks (FR-22) count window changes and pastes, without a webcam check, and no webcam value is saved. The public result page (part of FR-09) and job matches (FR-23) are built, but switched off.
- **Demo:** plans (FR-17) and agent access (FR-20).
- **Not built:** partner and admin screens (FR-13 to FR-15, FR-18, FR-25, FR-26).
- **Not planned:** real payments for now, and languages other than English.

What is left is in [todo.md](../planning/todo.md). The text below is the original Stage 1 plan.

Everything runs in the browser from static JSON in the repo. Learner actions (confirming skills, answering assessments, marking modules done) are kept in browser storage, so the full loop can be clicked through and demoed.

| Step | Scope | Data (static JSON) | Proves |
|------|-------|--------------------|--------|
| **S0: Form and design** | Story for the form, Figma screens, prompt library, links (by Dec 15) | n/a | Form updated before it closes |
| **S1: Profile and market** | FR-01 (mock sign-in with learner and partner demo users), FR-02 (CV upload screen with pre-extracted skills), FR-03 (role catalog and role pages) | `learners.json`, `skills.json`, `roles.json`, `role-skills.json`, `cv-samples.json` | "We understand your skills and the market" |
| **S2: Readiness** | FR-04 (assessment flow with timer and coach hidden), FR-05 (score and gap report computed in the browser), FR-06 (learning path), FR-07 (coach with scripted Socratic replies) | `assessments.json` (form A and form B per role), `resources.json`, `paths.json`, `coach-scripts.json` | "We know your gaps and guide you" |
| **S3: Uplift** | FR-08 (progress), FR-09 (re-assessment, uplift report, public verification page), FR-10 (/docs) | `progress` in browser storage, `demo-uplift.json` | "We prove you improved" |
| **S4: Should** | FR-11 (scripted mock interview), FR-12 (skill distance from precomputed values), FR-22 (tab, paste and webcam checks in the browser) | `interview-scripts.json`, `skill-distance.json` | Innovation, trust in the AI-free score |

Rules for Stage 1:
- Keep JSON shapes identical to the future database tables (section 10 of [diagrams.md](../technical/diagrams.md)), so Stage 2 swaps the data source without changing screens.
- All data is centralised in `store/` (see `store/README.md`): static JSON in `store/data`, async access functions in `store/api` (the only code that reads the JSON), TanStack Query hooks in `store/queries` for reading data, and Zustand stores in `store/client` for the learner's own state. Screens never import JSON directly, so Stage 2 swaps `store/api` bodies for API calls without touching screens.
- Scoring and gap ranking are pure functions, reused later on the server.
- Anything simulated (sign-in, extraction, coach replies, AI lock) is labeled as a demo in the UI and in the form answers.

### Stage 2: backend and advanced tech (started)

Built so far: Neon Postgres with Prisma, Neon Auth with Google, CV reading with AI, AI-written tests and server-run test sessions. CASL, RAG, rubric scoring, the data pipeline and MCP are not built.

| Step | Scope |
|------|-------|
| **B1: Platform** | UddoktaPay sandbox checkout (FR-17) if not done earlier; Neon Postgres + pgvector, Better Auth (Google only), CASL RBAC on the server; move JSON data into tables |
| **B2: Real AI** | CV extraction with OCR and LLM, rubric scoring, Socratic coach with RAG and citations, server-enforced AI lock |
| **B3: Data pipeline** | Job-post import and API pull, DuckDB warehouse, skill graph, link checks, n8n schedules |
| **B4: Score extras** | MCP servers, local-model evaluation, remaining rubric items |

If time runs short, cut from the bottom: FR-12, then FR-11. Never cut FR-04, FR-05 or FR-09; they are the answer to the challenge's ask.

### What static-first means for the scores
- **Judging and Submission Score:** a polished, clickable static demo supports Presentation and Story well, but Technical Execution and the "AI-native" claims need Stage 2 to be real.
- **Pre-Judgment rubric:** most data-stack and AI items (vector DB, graph DB, RAG, MCP, n8n, Ollama) are earned only once Stage 2 builds them. Until then, describe them in the form as planned, not as built.

---

## 6. Non-functional requirements (after the functional plan)

| ID | Area | Requirement |
|----|------|-------------|
| NFR-01 | Mobile and low bandwidth | Mobile-first layouts; first load under ~300 KB of JS on key pages; text-first coach; works on slow 3G with graceful loading |
| NFR-02 | Performance | Gap report in under 10 s after CV upload; coach first token in under 3 s |
| NFR-03 | Cost | Cheap model for extraction and routing, stronger model only for scoring rubrics and coaching; cache prompts and retrieval; target a low cost per learner per month |
| NFR-04 | Privacy | Consent before storing CVs; PII minimization (store skills, not full CV text, unless the learner opts in); delete my data; public uplift page opt-in |
| NFR-05 | Security | Server-side authorization with CASL on every route, action and MCP tool (deny by default; learners reach only their own records); Better Auth sessions; server-side assessment lock; secrets server-only; input validation on every API and MCP tool |
| NFR-06 | AI safety | Prompt-injection defenses for CV text and resources; the coach cannot change scores or unlock assessments; refuse to complete assessment items |
| NFR-07 | Explainability | Every score and gap shows its inputs and reasoning in plain language |
| NFR-08 | Fairness | Score only on skills and answers, never on name, gender, school or location; check rubric scoring for bias on a test set |
| NFR-09 | Evaluation | Regression set for extraction accuracy, rubric-scoring agreement with human graders, RAG faithfulness and link validity; run before each release |
| NFR-10 | Reliability | Graceful fallback if an external API is down (cached demand data, curated catalog) |
| NFR-11 | Accessibility | WCAG 2.1 AA basics: contrast, keyboard use, screen-reader labels |
| NFR-12 | Localization-ready | All UI strings externalized; currency and payment methods configurable. Another language is not planned (23 Dec 2026) |
| NFR-13 | Interoperability | Standard taxonomies (ESCO, O*NET, Lightcast IDs); exports in CSV and PDF |
| NFR-14 | Observability | Structured logs, error tracking, token and cost metrics, audit log of scoring events |
| NFR-15 | Maintainability | Spec-driven development, AGENTS.md conventions, typed schemas (Zod) shared by app, API and MCP tools |

---

## 7. Open questions for the team
1. Which ~30 roles go in the first catalog? (Pick roles with free resources and clear demand.)
2. Which job-post sources can we legally use at our scale (API terms, public pages)?
3. Who writes and reviews the assessment item banks? (Two parallel forms per role are needed for FR-09.)
4. Should the Dec 15 form update describe the new build as "in progress" for parts not yet done? (Recommended, for honesty.)
