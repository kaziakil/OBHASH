# OBHASH v2.0.0 — Deployment, Migration & Rollback Guide

## 1. Environment Configuration
Copy `.env.example` to `.env.local` (for local development) or configure in Vercel Project Settings -> Environment Variables:
- **Public:** `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Server-Only Secrets:** `SUPABASE_SERVICE_ROLE_KEY`, `AI_PROVIDER`, `AI_MODEL_NAME`, `AI_TIMEOUT_MS`, `GEMINI_API_KEY`, `OPENAI_API_KEY`, `DOCS_ADMIN_PASSCODE`, `DOCS_SUPERADMIN_PASSCODE`

## 2. Database Migrations & Backup Procedure
1. **Pre-Migration Backup:** Run `pg_dump` or trigger a Supabase Dashboard Point-in-Time / Manual Snapshot before applying migrations.
2. **Apply Migrations:** Apply all migrations in `supabase/migrations/` in chronological order (`20261120000000` through `20261215000000_v2_core_and_apps.sql`).
3. **Rollback:** `20261215000000_v2_core_and_apps.sql` is additive and non-destructive. To roll back code to the pre-v2 baseline, checkout tag `v1-audit-checkpoint`.

## 3. Vercel Compatibility & Build Verification
- Framework: Next.js `16.4.6` (App Router + `src/proxy.ts`).
- Build command: `npm run build`
- Verification gate before release:
  1. `npm run typecheck`
  2. `npm run lint`
  3. `npm test`
  4. `npm run build`
  5. `npm run test:e2e`
  6. `GET /api/health` returns `"healthy"` with Supabase and AI configured.

## 4. Known MVP Limitations (Disclosed)
- When Supabase credentials are absent, `src/core/*` uses in-memory `Map` stores (`demo-session-user`) for local evaluation. Production deployment **must** set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- Initial MVP rubrics (`rubricStatus: "mvp-unvalidated"`) require empirical calibration with Bangladesh pilot learners post-launch.
- Live AI evaluation falls back transparently to `deterministic-fallback` (`mode: "simulated"`) when AI keys are absent or invalid.
