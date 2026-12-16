# OBHASH SkillBridge

From CV to proven job-readiness. AI coaches the learner, but the score is earned without AI.

A learner uploads a CV and picks a target role. OBHASH shows the skill gaps, runs an AI-free baseline test, builds a learning path from free resources with a Socratic coach, then runs a second AI-free test and reports the verified uplift, which the learner can share by link.

## Try it

- `/` landing page
- `/sign-in` one click loads a sample learner, no account needed
- `/docs` pitch deck and technical docs
- `/verify/nadia-jda-1` a sample verified result
- `/pricing`, `/contact`, `/privacy`, `/terms`

## Run locally

Needs Node.js 20 or later.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000.

| Command | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

## Environment

See [.env.example](.env.example).

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | In production | Site URL for canonical links, Open Graph tags, `robots.txt` and `sitemap.xml` |

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui on Base UI, Motion and GSAP, TanStack Query, Zustand.

## Project layout

```
app/                  routes
  (learner)/          signed-in learner pages (dashboard, assessment, path, coach, uplift…)
  docs/               /docs pitch deck and technical docs
components/
  landing/v4/         landing, pricing, contact, verify and shared footer
  docs/               docs page shell and sections
  app/                learner app UI
store/
  data/               static JSON (roles, skills, assessments, path, uplift…)
  api/                async functions, the only code that reads store/data
  queries/            TanStack Query hooks used by screens
  client/             Zustand store for the learner's own progress
lib/                  scoring rules, SEO helper
docs/                 requirements, business model, plans
```

## Stage 1 and Stage 2

**Stage 1 (this build)** is a static frontend. All data is JSON in `store/data`, scoring runs as plain functions, and AI features (CV extraction, coach, interview) are scripted and labelled Demo in the app.

**Stage 2** adds Neon Postgres with pgvector, Better Auth (Google sign-in), CASL roles and real model calls. Only the function bodies in `store/api` change; screens keep the same hooks.

## Team

Team PastForward: Kazi Akil Ahmed, Mahmudun Nabi Kajal, Md. Mehedi Hasan Nayeem, Zafar Muhammed Akram, Rafia Anjum, Ibrahim Abrar Billah.
