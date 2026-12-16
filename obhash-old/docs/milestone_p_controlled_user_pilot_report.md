# OBHASH v2.0.0 — Milestone P: Controlled User Pilot, Usability Research & Product Validation Report

**Date:** December 15, 2026  
**Branch:** `feat/obhash-v2-mvp`  
**Checkpoint:** `v2-milestone-o-verified` (all earlier checkpoints preserved)  
**Local Development URL:** `http://localhost:3000` (Pilot Portal: `http://localhost:3000/pilot`)  
**Pilot Execution Status:** **PREPARED & VERIFIED LOCALLY — NOT YET CONDUCTED WITH LIVE PARTICIPANTS**

> **Research Integrity Disclosure:** No live human participants have been recruited or observed in this workspace session. Per Milestone P Section 13 rules, zero participant counts, quotes, or usability metrics have been fabricated. All pilot infrastructure, consent flows, task cards, and session-isolation controls are built and verified for immediate supervised execution.

---

## 1. Product Baseline & Checkpoint
- Baseline verified at `v2-milestone-o-verified` (`typecheck`, `lint`, `8/8` unit tests, `47/47` Next.js routes built, `17/17` Playwright E2E tests passing).
- Local server active at `http://localhost:3000`.

## 2. Pilot Objectives & Methodology
Designed in [PILOT_STUDY_PROTOCOL.md](file:///Users/kazi/Projects/OBHASH/docs/PILOT_STUDY_PROTOCOL.md) to evaluate 6 core questions:
1. Product comprehension (within 30 seconds of viewing `/`).
2. Application and micro-niche discoverability.
3. End-to-end journey completion.
4. Feedback relevance and clarity (in English & Bangla).
5. Understanding of `Independent` vs. `AI-Assisted` capability.
6. Motivation to continue practicing independently.

## 3. Participant Recruitment & Informed Consent Process
- **Target Cohort (Planned):** 10–15 Bangladesh participants across CSE/Engineering graduates, BBA/Bank MT aspirants, BCS/IELTS learners, teachers/office staff, women returning to work, and student entrepreneurs (~50% Bangla-first, ~50% English-first).
- **Consent & Privacy Controls (Implemented at `/pilot`):** Pseudonymous codes only (`P01`–`P15`), explicit voluntary consent checkbox, right to withdraw anytime, zero PII/passwords collected, and **Reset Session for Next Participant** control for supervised 1-on-1 isolation.

## 4. Application Coverage (Prepared)
All 5 applications have dedicated bilingual pilot task cards on `/pilot` deep-linking into representative micro-niches:
- Career Readiness (`technical-interview-prep`)
- Personal Development (`spoken-english-interviews`)
- Critical Thinking (`bcs-preliminary-reasoning`)
- Lifelong Learning (`mid-career-data-ai`)
- Creative Development (`student-entrepreneur-prototypes`)

## 5–10. Participant Results, Bilingual Feedback, Usability, Usefulness, Capability & Independence Observations
- **Status:** **NOT TESTED (Live Human Sessions Pending).**
- Quantitative and qualitative observation sections in [PILOT_STUDY_PROTOCOL.md](file:///Users/kazi/Projects/OBHASH/docs/PILOT_STUDY_PROTOCOL.md) are structured to separate *observed behavior*, *participant-reported feedback*, *researcher interpretation*, and *product-generated metrics* once supervised sessions begin.

## 11. Defect & Feedback Register
- No new product defects discovered during `/pilot` portal verification (`17/17` E2E tests passing).
- Known local-mode limitation documented: `globalThis` memory is shared per server process, so supervised 1-on-1 sessions must use the **Reset Session for Next Participant** button between participants.

## 12. Fixes & Pilot Infrastructure Implemented
- Created `src/app/pilot/page.tsx` and `src/components/pilot/PilotGuideClient.tsx` (bilingual EN/BN participant portal, voluntary consent gate, pseudonymous feedback logging to `localStorage`, and supervised session reset).
- Created `docs/PILOT_STUDY_PROTOCOL.md`.
- Added Playwright E2E coverage for `/pilot` in `e2e/obhash-v2.spec.ts`.

## 13. Limitations & Research Caveats
- Small uncontrolled local pilot (10–15 participants) cannot establish causal learning gains or scientific rubric validity (`mvp-unvalidated`).
- AI feedback in Local Demo Mode uses deterministic simulation and is disclosed upfront to participants.

## 14. Pilot Completion Status
- **Prepared:** Yes (all 5 app tasks, bilingual `/pilot` portal, consent flow, session reset, and observation protocol verified).
- **Conducted with Live Users:** No — ready to begin supervised participant sessions at `http://localhost:3000/pilot`.

## 15. Recommended Product Roadmap
1. Conduct 10–15 supervised 1-on-1 pilot sessions using `http://localhost:3000/pilot` and record findings by participant code.
2. Address top usability and Bangla-naturalness findings from live sessions.
3. Provision `.env.local` (Supabase + Gemini) for multi-user cloud staging with durable per-user isolation and live LLM evaluation.
