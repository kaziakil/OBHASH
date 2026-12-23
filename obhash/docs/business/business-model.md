# OBHASH SkillBridge: Business Model

Decision record for the **Business Model (+ Global Readiness)** criterion (20 points). Features referenced (FR-xx) are defined in [requirements.md](../product/requirements.md); competitor context in [competitors.md](competitors.md).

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
- **Local payment methods:** mobile wallets and local bank payments, not only international cards. Checkout is a demo for now, and real payments are not planned yet (decided 23 Dec 2026).
- **Pay-as-you-go:** one-off passes for people who avoid subscriptions.
- **Mobile-first and low-bandwidth:** text-first, light pages, works on mid-range phones and unstable connections (NFR-01).
- **Local-language support:** not planned (decided 23 Dec 2026).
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

## 6. Learner prices and why (proposal)

Proposed by the team, not final. These are benchmarks, not a survey of our users; test them with a small group before they go live. Prices are in local currency; the Plans screen shows the actual figures.

| Plan | Proposed price | Reason |
|---|---|---|
| Free | 0 | The core loop (gap analysis, baseline, learning path, limited coach) stays free, so cost never blocks the first readiness score |
| Readiness pass | One-off, about 1.7× the Plus monthly price | Priced just above locally resold certificate passes, a reference point learners already know for "a one-off proof of skill" |
| Plus | Monthly, plus a yearly option at about 7× monthly ("about two months free") | Matches the monthly and yearly price points of a popular local streaming service, so the amount feels familiar |

**Market basis**
- **Low incomes.** Entry-level tech salaries are modest, and a 2025 study found many freelancers earn under USD 209 a month. At that income even the Plus monthly price is a stretch, so Plus stays at the lowest familiar price point.
- **Very price-sensitive buyers.** Software subscriptions are widely resold far below official prices (for example, about one-sixth of the official price for a popular AI chat subscription).
- **Mobile wallets first.** Mobile wallets with tens of millions of users dominate everyday payments, so the mobile wallet is the default payment method at checkout.

**Still open**
- **Fees.** The order summary's fee and total are placeholders until the UddoktaPay fee rate is known.
- **Pass vs Plus.** The one-off pass costs more than one month of Plus, and Plus also includes re-assessments, so a learner could buy one month of Plus instead of the pass. Decide whether the pass should cost less than a month of Plus, or whether Plus should leave out the verified uplift report (the comparison table currently shows "—" for Plus on that row).
- **Sources.** Check each benchmark against its source before it appears in the pitch.
- **During judging,** the demo account has Plus, yearly, through a 100% coupon (see [requirements.md](../product/requirements.md), FR-17 note), so prices are shown but nothing is locked.

## 7. Partner screens: institutions and employers (Next)

The learner screens are free. The partner screens (the "Next (v1) · Institutions and employers" row in the design) are for the people who pay.

**Why they exist**
- **They earn the money.** Learners use OBHASH for free; revenue comes from institutions and employers (section 2). Without partner screens there is no one to charge.
- **They score Business Model points.** Business Model is 20 of the 100 judging points; a set of free learner screens alone is hard to defend as a business.
- **They give the verified uplift its value.** An AI-free score matters only if someone else trusts it: institutions use it to prove their courses work, and employers use it to hire people who are actually ready.

**Who uses each page**

| Page | User | What they get | Why they pay |
|---|---|---|---|
| Cohorts (FR-13) | University or training centre staff | Combined before-and-after scores for a whole batch | Proof the programme works, for funders, accreditation and marketing |
| Demand insights (FR-15) | Institutions, government and reskilling agencies | Skills job posts ask for, with a 5-year trend | Plan which courses to run |
| Verified candidates (FR-14) | Employers and recruiters | Opted-in learners with AI-free scores and work samples | Fewer bad hires than screening AI-polished CVs |
| API and exports (FR-18) | The institution's IT team | Results flowing into their own learning platform and reports | No manual copying |
| Admin console (FR-25) | The OBHASH team (`admin` role) | Manage roles, resources, test questions and users | Internal; keeps test forms A and B equal in difficulty |

**Why they come after the MVP**
- **The challenge asks for "demonstrated job-readiness uplift".** The learner journey alone proves it.
- **Partner pages need real learner data.** Cohorts and candidates are empty until real learners have scores.
- **They need Stage 2 backend work:** extra roles (institution admin, employer, admin), consent per employer, and privacy rules such as hiding groups smaller than 10.

**For Congress Day:** show one or two partner screens in the pitch to show who pays, and keep the live demo on the learner journey.

## 8. Go-to-market
1. **Learners** through the free gap analysis and a shareable readiness score.
2. **Pilot with 1 to 2 institutions:** run a cohort of learners through baseline and re-assessment and publish the uplift.
3. **Employers** for hard-to-fill entry roles, using pilot results as evidence.
4. **Agencies** once the demand data is credible at scale.

## 9. KPIs to show judges
| KPI | Why |
|-----|-----|
| Average readiness uplift (after minus before, AI-free) | Direct proof of the challenge's ask |
| Gaps closed per learner (%) | Impact |
| Time to ready (days) | Efficiency |
| Learners reaching the re-assessment (%) | Engagement and product quality |
| Free-to-paid conversion; institution pilots signed | Business viability |
| Cost to serve per learner | Sustainability |

## 10. Cross-border readiness
Currency, payment methods and job-data sources are configurable (NFR-12), and the skill backbone uses international taxonomies (NFR-13), so the same product localizes to new regions. A team member based abroad supports cross-border pilots.

## 11. Open questions
- Validate willingness to pay with 5 to 10 learners and 1 to 2 institutions.
- Confirm data terms (job-post APIs, Lightcast) allow commercial use.
- Set free-tier limits (roles, coach messages, re-assessments).
