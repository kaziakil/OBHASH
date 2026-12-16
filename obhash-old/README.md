# OBHASH v2.0.0 — AI-Powered Human Capability Development Platform

**Core Philosophy:** Human Capability First. AI as a Catalyst.  
**Product Promise:** Become more capable with AI. Become more independent without it.  
**Initial Market:** Bangladesh (English & বাংলা) — built for global scalability.

---

## 1. Overview

OBHASH helps individuals develop, practice, measure, and demonstrate human capabilities through personalized development pathways, practical assessments, independence-first challenges, and responsible AI assistance.

Rather than letting AI replace human effort, OBHASH separates **independent performance** from **AI-assisted work**, allowing learners to use AI as a catalyst while proving what they can do on their own.

### Five Integrated Applications (11 Niches · 24 Micro-Niches)

1. **Career Readiness** — University job-readiness, technical & bank/management trainee interview preparation, and placement readiness.
2. **Personal Development** — Spoken English, workplace writing, teamwork, ownership, feedback, and post-graduation resilience.
3. **Critical Thinking** — BCS & IELTS reasoning, structured argumentation, evidence evaluation, and AI/media literacy.
4. **Lifelong Learning** — Study skills, exam/admission/thesis planning, corporate upskilling, and career reskilling.
5. **Creative Development** — Creative problem-solving, ideation, prototyping, reflection, and iteration.

### Six Shared OBHASH Core Engines (`src/core/`)

| Engine | Module | Responsibility |
|---|---|---|
| **Human Capability Engine** | `src/core/capability` | Unified capability taxonomy and competency definitions |
| **AI Intelligence Engine** | `src/core/ai` | Provider-agnostic Gemini/OpenAI integration with simulated local fallback |
| **Assessment Engine** | `src/core/assessment` | Baseline diagnostics, rubrics, and contextual feedback |
| **Personalization Engine** | `src/core/personalization` | Onboarding-driven milestone and pathway recommendations |
| **Learning & Growth Engine** | `src/core/learning` | Practical activities, retention checks, and growth tracking |
| **Evidence & Analytics Engine** | `src/core/evidence` | Provenance-aware evidence (`independent` vs `ai-assisted`) and Independence Profile |

---

## 2. Key Capabilities

- **Independence-First Activity Flow:** Learners complete and submit an independent attempt first before unlocking optional AI assistance, keeping independent and AI-assisted evidence strictly separate.
- **Guest Profiles & Local-First Persistence:** Works out of the box with per-profile cookie isolation (`src/core/guest-store.ts`, `src/core/persistence.ts`), profile switching, recovery codes, optional PIN protection, and JSON export—while keeping the Supabase adapter path ready.
- **Bilingual Experience (English & বাংলা):** Full English and Bangla UI, prompt packs, and rubric feedback using `Sora`, `Inter`, and `Hind Siliguri`.
- **Application Shell & Focus Mode:** Persistent desktop sidebar, mobile bottom tab bar, `Cmd/Ctrl+K` command palette, distraction-free activity focus mode, and installable PWA manifest (`src/app/manifest.ts`).
- **Accessible Motion & Theme System:** Dark and light themes with WCAG AA contrast tokens, `framer-motion` transitions, and full support for `prefers-reduced-motion` plus a "Reduce effects" setting.

---

## 3. Technology Stack

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Framework** | Next.js (App Router) | 16.4.6 | Full-stack React framework with SSR and Turbopack |
| **Language** | TypeScript | 5.9.3 (`^5`) | End-to-end static typing |
| **UI & Motion** | React, React DOM, Framer Motion | 19.3.0 / 15.0.3 | Server & client components with accessible motion primitives |
| **Styling** | Tailwind CSS | 4.3.3 | Utility-first styling with CSS design tokens (`@tailwindcss/turbopack`) |
| **Validation** | Zod | 4.6.7 | Schema validation for environment, requests, and AI outputs |
| **AI SDK** | `@google/genai` | 3.6.1 | Gemini integration (plus OpenAI-compatible & local simulated modes) |
| **Database & Auth** | Supabase (`@supabase/ssr`, `@supabase/supabase-js`) | 0.12.7 / 2.119.2 | PostgreSQL with RLS and SSR auth (optional in local demo mode) |
| **Testing** | Node Test Runner & Playwright | `1.66.0` | Unit/contract tests and end-to-end browser verification |

---

## 4. Quick Start

### 4.1 Install Dependencies

```bash
git clone git@github.com:kaziakil/OBHASH.git
cd OBHASH
npm install
```

### 4.2 Run Locally (Local Demo Mode — No External Keys Required)

OBHASH runs locally without Supabase or external AI API keys:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 4.3 Optional Environment Configuration

To connect Supabase or live AI providers, copy `.env.example` to `.env.local` and configure your keys:

```bash
cp .env.example .env.local
```

Key variables in `.env.example`:
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `AI_PROVIDER` (`gemini` | `openai`), `AI_MODEL_NAME`, `GEMINI_API_KEY`, `OPENAI_API_KEY`

### 4.4 Database Migrations (`supabase/migrations/`)

When connecting a Supabase project, apply the migrations in order:
- `20261120000000_initial_schema.sql` through `20261120060000_phase7_portfolio_independence.sql` (v1 foundation)
- `20261215000000_v2_core_and_apps.sql` (OBHASH v2.0.0 core engines & five-application schema)

---

## 5. Development & Verification Scripts

| Command | Action |
|---|---|
| `npm run dev` | Starts local Next.js development server on port 3000 |
| `npm run build` | Builds optimized production bundle |
| `npm run start` | Starts production server |
| `npm run lint` | Runs ESLint |
| `npm run typecheck` | Runs TypeScript (`tsc --noEmit`) |
| `npm test` | Runs unit and contract tests in `tests/**/*.test.ts` |
| `npm run test:e2e` | Runs Playwright end-to-end tests |

---

## 6. Key Routes

### Marketing & Public (`src/app/(marketing)`)
- `/` — Public landing page, capability ledger preview, and interactive five-studio selector
- `/docs`, `/architecture`, `/security` — Platform documentation, architecture, and security pages
- `/p/[publicSlug]` — Public portfolio showcase

### Application Shell (`src/app/(app)`)
- `/today` — Returning-user Today screen (continue activity, next milestone, recent evidence)
- `/apps` and `/apps/[appSlug]` — Five application studios and 24 micro-niche workflows
- `/progress` — Unified My Progress workspace (Pathways, Portfolio, Independence tabs)
- `/journey`, `/portfolio`, `/growth/independence` — Direct routes aliased/integrated with My Progress
- `/assessment`, `/challenges`, `/coach`, `/capabilities`, `/dashboard`, `/pilot`, `/settings`

### Onboarding, Auth & Workspaces
- `/onboarding` — 3-step goal, level, and personalized plan onboarding
- `/login`, `/signup`, `/forgot-password`, `/reset-password` — Authentication routes
- `/workspace/[attemptId]`, `/my-work` — Challenge execution, evaluation, and reflection workspaces
- `/api/health`, `/api/ai/test` — Health and AI connectivity endpoints

---

## 7. Documentation Index

- [Live Demonstration Guide](docs/DEMO_GUIDE.md)
- [Testing & Verification](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Reference](docs/DATABASE.md)
- [Environment Configuration](docs/ENVIRONMENT.md)
- [Local Setup Guide](docs/SETUP.md)
