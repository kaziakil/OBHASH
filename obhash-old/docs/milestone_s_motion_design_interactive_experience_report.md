# OBHASH v2.0.0 — Milestone S: Motion Design & Interactive Experience System Report

**Branch:** `feat/obhash-v2-mvp`  
**Baseline Checkpoint Tag:** `v2-milestone-r-verified`  
**Verification Server:** `http://localhost:3000` (`GET /api/health` -> `200`)  
**Date:** December 15, 2026

---

## 1. Executive Summary

Milestone S transformed OBHASH v2.0.0 from a visually redesigned (Atelier Meridian) static-feeling web application into an expressive, responsive, and motion-guided interactive product—without introducing external animation library bloat, hydration mismatches, or layout shifts.

Every motion primitive and micro-interaction was built on centralized CSS tokens (`src/app/globals.css`) and lightweight React primitives (`src/components/shared/MotionPrimitives.tsx`), strictly honoring `prefers-reduced-motion: reduce` and preserving all 5 applications, 11 niches, 24 micro-niches, 6 shared OBHASH Core engines, bilingual EN/BN parity, and Local Demo Mode.

---

## 2. Phase 0 — Motion & Interaction Audit

Before modifying components, baseline screenshots (`s_before_*.png`) were captured across Desktop (`1440x900`), Tablet (`768x1024`), and Mobile (`375x812`).

| Category | Findings |
| :--- | :--- |
| **Static Elements Benefiting from Motion** | Hero typography & Capability Ledger entrance; 5-Studio Showcase panel swaps on `/` and `/apps`; Studio 4-tab transitions in `/apps/[appSlug]`; Independence score comparisons in `/growth/independence`; 7-Stage Cycle & Portfolio/Journey scroll reveals. |
| **Interactions Refined** | Added interactive provenance filtering (`All` / `Independent` / `AI-Assisted`) inside the homepage Capability Ledger; added smooth expand/collapse (`CollapsiblePanel`) for niche groups in `/apps`; added a Studio Momentum progress bar above tabs in `/apps/[appSlug]`. |
| **Intentionally Static Elements** | Assessment textareas, rubric criteria lists, Local Demo Mode disclosure banners, and evidence metadata labels remain static to support reading comprehension and zero distraction during writing tasks. |
| **Performance & Accessibility** | Zero third-party animation dependencies added (`0 KB` bundle overhead); GPU-friendly `opacity` and `transform` animations; `useSyncExternalStore` subscription to `prefers-reduced-motion`; zero `setState` in `useEffect` ESLint violations. |

---

## 3. Centralized Motion Design System

### 3.1 CSS Tokens & Keyframes (`src/app/globals.css`)
- **Timing & Easing Tokens:**
  - `--ease-standard: cubic-bezier(0.22, 1, 0.36, 1)`
  - `--ease-decelerate: cubic-bezier(0, 0, 0.2, 1)`
  - `--ease-accelerate: cubic-bezier(0.4, 0, 1, 1)`
  - `--duration-instant: 120ms` (button press feedback)
  - `--duration-micro: 180ms` (dropdowns, hover lift, filter chips)
  - `--duration-standard: 280ms` (tab panel swaps, collapsible panels)
  - `--duration-section: 460ms` (hero & scroll-triggered entrances)
- **Utility Classes:** `.motion-fade-up`, `.motion-panel-swap`, `.motion-dropdown-in`, `.motion-drawer-in`, `.motion-press`, `.motion-card-hover`, `.motion-reveal`, `.motion-collapsible`.

### 3.2 Reusable Motion Primitives (`src/components/shared/MotionPrimitives.tsx`)
- `usePrefersReducedMotion()` — SSR-safe `useSyncExternalStore` hook listening to `(prefers-reduced-motion: reduce)`.
- `RevealOnScroll` — `IntersectionObserver` reveal with immediate bypass under reduced motion.
- `StaggerItem` — Capped staggered entrance (`index * 55ms`, max `330ms`).
- `TabPanelTransition` — Keyed panel swap animation for studio/tab switching.
- `AnimatedProgressBar` — Accessible `role="progressbar"` with smooth width transition.
- `CollapsiblePanel` — Smooth CSS `grid-template-rows` (`0fr` -> `1fr`) expand/collapse.

---

## 4. Surface-by-Surface Enhancements

1. **Global Navigation (`src/components/shared/Header.tsx`, `src/components/shared/DesignSystem.tsx`):**
   - Animated Applications dropdown (`.motion-dropdown-in`) with rotating chevron indicator.
   - Smooth mobile drawer entrance (`.motion-drawer-in`) and tactile `.motion-press` feedback on links and language toggle.
2. **Homepage (`src/components/landing/V2LandingClient.tsx`):**
   - Coordinated `StaggerItem` hero entrance.
   - Interactive Capability Ledger provenance filter (`All`, `Independent`, `AI-Assisted`) with `TabPanelTransition`.
   - Animated 5-Studio Showcase detail panel transitions + `RevealOnScroll` on the 7-Stage Cycle.
3. **Applications Directory (`src/components/apps/AppsDirectoryClient.tsx`):**
   - Smooth `TabPanelTransition` when switching between the 5 Studios.
   - Collapsible niche groups (`CollapsiblePanel`) with rotating chevrons and `.motion-card-hover` micro-niche cards.
4. **Five Application Workspaces (`src/components/apps/AppWorkspaceClient.tsx`):**
   - Studio Momentum `AnimatedProgressBar` tracking assessment/evidence progression.
   - `TabPanelTransition` across `Diagnostic Assessment`, `Gaps & Pathway`, `Practical Challenge`, and `Evidence`.
5. **Dashboard, Journey, Portfolio & Independence (`V2DashboardClient.tsx`, `journey/page.tsx`, `portfolio/page.tsx`, `growth/independence/page.tsx`):**
   - Staggered Studio cards on Dashboard, scroll-triggered reveals on Journey & Portfolio, and truthful `AnimatedProgressBar` comparisons (Independent vs. AI-Assisted `/5` scale) on the Independence Profile.

---

## 5. Verification Results

All automated checks and browser tests ran after the final edit:

| Check | Command | Result |
| :--- | :--- | :--- |
| TypeScript Check | `npm run typecheck` | **Passed** (exit code 0) |
| ESLint | `npm run lint` | **Passed** (0 errors, 0 warnings) |
| Unit Tests | `npm test` | **Passed** (8/8 tests across 2 suites) |
| Production Build | `npm run build` | **Passed** (47/47 routes built cleanly) |
| Playwright E2E Suite | `npm run test:e2e` | **Passed** (18/18 tests, including Milestone S reduced-motion, interactive switching, and 4-viewport responsiveness) |
| Live Dev Server | `GET http://localhost:3000/api/health` | **200 OK** |

Visual verification screenshots (`s_before_*` and `s_after_*`) were captured at `1440x900`, `768x1024`, and `375x812` into the session artifact directory.
