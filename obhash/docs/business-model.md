# OBHASH SkillBridge: Business Model

Decision record for the **Business Model (+ Global Readiness)** criterion (20 points). Features referenced (FR-xx) are defined in [requirements.md](requirements.md); competitor context in [competitors.md](competitors.md).

All prices and rates are **proposed assumptions, not validated**. Test them with real users before quoting numbers in the pitch.

---

## 1. Value proposition

**For learners:** know exactly which skills your target job needs, close the gaps with free resources and an AI coach, and **prove** you are ready with an AI-free verified score.

**For institutions and employers:** readiness evidence they can trust, because the score is earned without AI help and measured before and after.

The asset that makes this a business is the **verified uplift**: a before/after readiness result from AI-free assessments (FR-04, FR-09). Competitors sell programs and platforms; none we reviewed sells per-learner, verified readiness.

## 2. Decision: free for learners, paid by those who benefit from verified readiness

| # | Stream | Who pays | What they get | Pricing (proposed) | When |
|---|--------|----------|---------------|--------------------|------|
| 1 | **Free core** | Nobody | CV gap analysis, one target role, baseline assessment, starter learning path, limited coach | Free | MVP |
| 2 | **Learner Plus** | Learner | Unlimited coach and mock interviews, extra roles, re-assessments, shareable verification page | Low monthly micro-price, or a one-off **readiness pass** (one re-assessment + verified report) | Next (FR-17) |
| 3 | **Institution seats** | Universities, training centers | Cohort uplift dashboard and reports to show program outcomes (FR-13) | Per learner per term, volume tiers | Next |
| 4 | **Employer access** | Employers | Search opt-in, verified-ready candidates; role-specific assessments for applicants (FR-14) | Per hire or per assessment credit | Next |
| 5 | **Insights licence** | Agencies, workforce programs | Regional demand and reskilling insights (FR-15) | Annual licence | Later |

**Order of focus:** institutions first (they buy for many learners and need outcome evidence), then employers, then insights. Learner payments stay small and optional.

## 3. Why this model works
- **Matches the ask:** the paid products are built on the same thing the challenge asks for, demonstrated job-readiness uplift.
- **Low cost to serve:** open taxonomies (ESCO, O*NET, Lightcast), linking to existing free courses instead of hosting content, and cheap models for routine steps (NFR-03).
- **Trust is the moat:** the AI lock is enforced by the backend, so a score cannot be inflated by AI help. That makes the verification page worth something to employers.
- **Network effect:** more verified learners attract employers; employer demand attracts institutions and learners.

## 4. Design rules so it works for our actual users

Product requirements, written generically:
- **Affordable by design:** local-currency pricing, micro-prices, a genuinely useful free tier, no card required to start.
- **Local payment methods:** mobile wallets and local bank payments, not only international cards. The demo checkout uses the UddoktaPay sandbox (FR-17).
- **Pay-as-you-go:** one-off passes for people who avoid subscriptions.
- **Mobile-first and low-bandwidth:** text-first, light pages, works on mid-range phones and unstable connections (NFR-01).
- **Local-language support:** UI and coach in the learner's own language (FR-16, Next).
- **Local relevance:** roles and demand data reflect local job posts, with international taxonomies as the backbone.
- **Free learning first:** paths prefer free or low-cost resources (FR-06).

## 5. Revenue flow

```mermaid
flowchart LR
    L([Learner]) -->|free core| OB[OBHASH SkillBridge]
    L -->|Plus or readiness pass| OB
    I([Institution]) -->|seats per term| OB
    E([Employer]) -->|per hire or assessment credit| OB
    G([Agency]) -->|insights licence| OB
    OB -->|verified uplift report| L
    OB -->|cohort outcomes| I
    OB -->|verified-ready candidates, opt-in| E
    OB -->|demand insights| G
```

## 6. Go-to-market
1. **Learners** through the free gap analysis and a shareable readiness score.
2. **Pilot with 1 to 2 institutions:** run a cohort of learners through baseline and re-assessment and publish the uplift.
3. **Employers** for hard-to-fill entry roles, using pilot results as evidence.
4. **Agencies** once the demand data is credible at scale.

## 7. KPIs to show judges
| KPI | Why |
|-----|-----|
| Average readiness uplift (after minus before, AI-free) | Direct proof of the challenge's ask |
| Gaps closed per learner (%) | Impact |
| Time to ready (days) | Efficiency |
| Learners reaching the re-assessment (%) | Engagement and product quality |
| Free-to-paid conversion; institution pilots signed | Business viability |
| Cost to serve per learner | Sustainability |

## 8. Cross-border readiness
Currency, payment methods, language packs and job-data sources are configurable (NFR-12), and the skill backbone uses international taxonomies (NFR-13), so the same product localizes to new regions. A team member based abroad supports cross-border pilots.

## 9. Open questions
- Validate willingness to pay with 5 to 10 learners and 1 to 2 institutions.
- Confirm data terms (job-post APIs, Lightcast) allow commercial use.
- Set free-tier limits (roles, coach messages, re-assessments).
