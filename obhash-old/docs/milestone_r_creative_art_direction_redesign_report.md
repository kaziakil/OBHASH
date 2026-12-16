# OBHASH v2.0.0 — Milestone R: Creative Art Direction & Complete Product Redesign Report

**Date:** December 15, 2026  
**Branch:** `feat/obhash-v2-mvp`  
**Checkpoint:** `v2-milestone-q-verified` (all earlier checkpoints preserved)  
**Local Development URL:** `http://localhost:3000`

---

## 1. Executive Summary
Milestone R reimagined OBHASH's visual identity from the ground up around the **"Atelier Meridian"** editorial art direction—replacing generic SaaS card grids and rounded-letter placeholders with a bespoke geometric Compass & Horizon Aperture brand mark, `Newsreader` editorial serif + `Plus Jakarta Sans` + `Noto Sans Bengali` + `JetBrains Mono` typography, Warm Alabaster (`#F7F4EE`) + Prussian Cobalt (`#1B3B6F`) + Burnished Copper (`#B8532A`) color system, split-pane studio discovery, asymmetric workspaces, and a real duplicate-evidence bug fix.

## 2. Initial Design Audit
- Pre-Milestone-R interfaces still relied on uniform single-column card stacks on `/apps`, a plain `"O"` letter-in-a-box mark, sans-serif-only headings, and a client-side optimistic evidence prepend in `AppWorkspaceClient.tsx` that used `attemptId` (`att-...`) while the server saved `ev-...`, causing duplicate entries on page refresh.

## 3. Creative Concept, Brand Identity & Design System
- **Bespoke Brand Mark (`src/components/shared/BrandMark.tsx`):** `ObhashMark` — an open horizon aperture with an upward-pointing burnished copper meridian nib symbolizing human agency and independent direction.
- **Color System (`src/app/globals.css`):**
  - Canvas: Warm Alabaster (`#F7F4EE` light / `#111110` dark)
  - Ink: Deep Obsidian (`#141413` light / `#F4F1EA` dark)
  - Primary: Prussian Cobalt (`#1B3B6F` light / `#7DA2E3` dark)
  - Accent: Burnished Copper (`#B8532A`)
  - Provenance: Deep Sage-Pine (`#1B5E3A`) for `Independent`, Warm Ochre (`#9A5B13`) for `AI-Assisted` / `Simulated`.
- **Typography (`src/app/layout.tsx`):** `Newsreader` (`font-editorial`), `Plus_Jakarta_Sans` (`font-sans`), `Noto_Sans_Bengali`, and `JetBrains_Mono` (`font-mono`).

## 4. Pages Redesigned & Five Application Differences
- **Homepage (`V2LandingClient.tsx`):** Editorial hero with Live Sample Capability Ledger + interactive **Five-Studio Showcase** + 7-Stage Capability Cycle.
- **Applications Directory (`AppsDirectoryClient.tsx`):** Split-pane **Studio Explorer** (left 5 studios, right active niches & micro-niches) + `"Show All 24 Focus Areas"` toggle.
- **Onboarding (`src/app/onboarding/page.tsx`):** Split-screen Prussian Cobalt welcome panel + 3-step selector.
- **Dashboard (`V2DashboardClient.tsx`):** Asymmetric 2-column Human Capability Workspace (8-col active focus & 5-studio strip + 4-col Independence & Evidence Rail).
- **Five Application Studios (`AppWorkspaceClient.tsx` + `AppVisuals.tsx`):** Distinct `AppEmblem` marks, studio titles, and contextual color palettes across Career Readiness, Personal Development, Critical Thinking, Lifelong Learning, and Creative Development.
- **My Journey (`/journey`), My Portfolio (`/portfolio`), My Growth (`/growth/independence`):** Editorial typography, clean hierarchy, and human-friendly labels.

## 5. Duplicate Evidence Investigation & Fix
- **Root Cause Found:** `evaluateAssessmentAttempt` (`src/core/assessment/index.ts`) persisted an evidence record with ID `ev-...`, while `AppWorkspaceClient.tsx` optimistically prepended `{ id: res.data.attemptId, ... }` (`att-...`). Reloading the page fetched `ev-...` alongside or instead of `att-...`, and `/portfolio` deduplicated only by `ev.id`.
- **Resolution:** `evaluateAssessmentAttempt` now returns `evidenceId: savedEvidence.id`, `AppWorkspaceClient.tsx` deduplicates by `id` and `sourceId`, and `src/app/portfolio/page.tsx` deduplicates by `sourceType:sourceId`.

## 6. Visual Evidence (Artifact Directory)
- **Before:** `r_before_coach.png`, `r_before_assessment.png`, `r_before_career_mobile.png`, plus `q_after_*.png` / `ux_after_*.png`.
- **After (Desktop `1440x900`):** `r_after_home.png`, `r_after_apps.png`, `r_after_onboarding.png`, `r_after_dashboard.png`, `r_after_career.png`, `r_after_personal.png`, `r_after_critical.png`, `r_after_lifelong.png`, `r_after_creative.png`, `r_after_assessment.png`, `r_after_journey.png`, `r_after_portfolio.png`, `r_after_growth.png`, `r_after_coach.png`.
- **After (Mobile `375x812`):** `r_after_home_mobile.png`, `r_after_dashboard_mobile.png`, `r_after_career_mobile.png`.

## 7. Automated Test Results (Observed)
- `npm run typecheck`: **PASS** (exit 0)
- `npm run lint`: **PASS** (0 errors, 0 warnings)
- `npm test`: **PASS** (8/8 unit tests)
- `npm run build`: **PASS** (47/47 routes compiled)
- `npm run test:e2e`: **PASS** (17/17 Playwright E2E tests)

## 8. Deferred Animation & Remaining Limitations
- **Deferred:** Coordinated page/component motion choreography (ready for the dedicated animation milestone; `prefers-reduced-motion` already respected).
- **Simulated / Disconnected:** External Supabase Auth/DB and Gemini/OpenAI APIs remain disconnected in Local Demo Mode.
