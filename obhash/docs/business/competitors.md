# SkillBridge: Competitor and Data Source Comparison

Researched 2026-12-12 by visiting the organizers' reference sites in Chrome. Compared against our requirements in [requirements.md](../product/requirements.md) (FR-01 to FR-21).

**Evidence key:** *Observed* = read on the site's page. *Brief* = taken only from the organizer's one-line description in [planner.md](planner.md). *Not verified* = the site was blocked or returned no text, so nothing below is confirmed.

---

## 1. Visit log

| Site | Result |
|------|--------|
| guild.com (Guild Education) | Read (redirects from guildeducation.com) |
| eightfold.ai | Read homepage. The `/products/talent-intelligence/` URL returned 404 |
| skyhive.io | Redirects to cornerstoneondemand.com. Read the Cornerstone page that cites SkyHive |
| degreed.com | Read homepage |
| Pymetrics (harver.com) | **Blocked** by the browser, not read |
| onetonline.org | Read |
| lightcast.io Open Skills | Read (redirects to the Skills Taxonomy page) |
| gharchive.org | Read |
| coursera.org/business/skills | Loaded but returned no text, not read |
| developer.adzuna.com | **Blocked** by the browser, not read |

---

## 2. Competitors

### Guild (Education benefits and workforce pathways) — Observed
- **Pitch:** Helps employers attract, retain and grow talent through education and skilling. Three products: Grow (education benefit), Academy (cohort-based capability building), Navigator (pathways into hard-to-fill roles).
- **Claimed outcomes (their numbers):** learners 2x less likely to leave; 2x more likely to get internal mobility; 80% enrolled in high-demand role pathways; 90K+ learners changed roles within 12 months.
- **Model:** B2B, employer-paid. Also covers coaching, analytics, payments.
- **Where they are strong:** proven outcome metrics, employer relationships, funding and payments built in.
- **Gap for us to exploit:** it is a marketplace and benefits layer, with no visible per-learner AI skill-gap analysis or AI mock interviews on the page. Employer-centric, not learner-first.

### Eightfold AI (Talent intelligence) — Observed
- **Pitch:** "AI native talent intelligence platform." Talent agents for acquisition and management, plus products: AI Interviewer, AI Interview Companion, AI Candidate Concierge, AI Recruiting Teammate, Talent Marketplace, Workforce Exchange, Resource Management.
- **Model:** Enterprise (Fortune 500), integrates with HCM/ATS systems.
- **Where they are strong:** full AI interviewer, deep enterprise integrations, broad talent suite.
- **Gap for us:** built for enterprises and recruiters, not for an individual learner or a reskilling path. No learner-facing learning-path generation visible on the pages read.

### SkyHive (now part of Cornerstone) — Observed
- **Finding:** skyhive.io redirects to Cornerstone, whose page describes "SkyHive's real-time labor market data" and "the world's largest knowledge graph" as the foundation for skills intelligence and a talent marketplace.
- **Takeaway:** SkyHive's labor-market data approach was absorbed into a larger HR platform, so the standalone product the brief lists is no longer independent.
- **Gap for us:** that data sits behind an enterprise HR platform. We can focus on a learner-facing result using open data.

### Degreed (Learning and upskilling platform) — Observed
- **Pitch:** Enterprise learning, coaching and skills intelligence. Offerings for Enterprise, Individuals and AI Agents; a coach interface ("Hey coach...").
- **Where they are strong:** aggregates learning from any source, AI coaching, skills intelligence.
- **Gap for us:** the homepage text gives no detail on job-readiness measurement. We make verified before/after readiness uplift the headline (FR-09).

### Pymetrics — Not verified (site blocked)
- **Brief says:** gamified neuroscience assessments matching people to careers by cognitive traits.
- **Gap for us (provisional):** trait-based matching, not skill-gap or learning-path based. Confirm manually before relying on this.

---

## 3. Data sources

| Source | What we confirmed | How we would use it | Watch out |
|--------|-------------------|---------------------|-----------|
| O*NET OnLine | Observed: occupation search by keyword or O*NET-SOC code; data on work activities, knowledge, abilities, skills, and crosswalks (SOC, ESCO, etc.); a Resource Center with downloadable data files and web services | Role competency models and skill benchmarks (FR-03) | License agreements apply; US-centric occupations |
| Lightcast Open Skills | Observed: skills taxonomy of 34,000+ skills (the brief says 32,000+), built from job postings and profiles; each skill has related skills, trend, top titles; API access is by **request** | Standard skill IDs and relatedness for the skill graph (FR-02, FR-12) | The page says "Request API Access", so check whether the free open-skills list suffices for us |
| GH Archive | Observed: hourly JSON archives of the public GitHub timeline since 2011, downloadable over HTTP | Tech-skill trends for developer roles (FR-03, later FR-15) | Raw, large event data. Needs processing to extract skills |
| Coursera Partner API | Not verified (page returned no text) | Course metadata for learning paths (FR-06) | Likely requires partner access. Verify |
| Adzuna Search API | Not verified (site blocked) | Live job ads for demand frequency (FR-03, later FR-15) | Verify rate limits and country coverage |

---

## 4. Feature comparison

Legend: ✔ visible on pages read, ◐ partial or unclear, ✘ not visible, ? not verified.

| Capability | Guild | Eightfold | Cornerstone/SkyHive | Degreed | Pymetrics | **OBHASH SkillBridge** |
|------------|:---:|:---:|:---:|:---:|:---:|:---:|
| CV to skill gap for one learner (FR-02, FR-05) | ✘ | ◐ | ◐ | ◐ | ✘ | ✔ MVP |
| Explains why each gap matters (FR-05) | ✘ | ? | ? | ? | ✘ | ✔ MVP |
| Live labor-market demand (FR-03) | ◐ | ◐ | ✔ | ◐ | ✘ | ✔ MVP (job posts + O*NET) |
| Open, standard skill taxonomy (FR-02) | ✘ | ◐ | ◐ | ◐ | ✘ | ✔ MVP (ESCO/O*NET/Lightcast) |
| Learning path from free resources (FR-06) | ◐ (paid programs) | ✘ | ◐ | ✔ | ✘ | ✔ MVP |
| AI coach that guides instead of answering (FR-07) | ✘ | ✘ | ✘ | ◐ (AI coach) | ✘ | ✔ MVP |
| **AI-free, verified assessment (FR-04, FR-09)** | ✘ | ✘ | ✘ | ✘ | ◐ (trait tests) | ✔ MVP, our core differentiator |
| **Per-learner before/after uplift (FR-09)** | ◐ (aggregate stats) | ✘ | ✘ | ◐ | ✘ | ✔ MVP, the challenge's ask |
| Mock interview for the candidate (FR-11) | ✘ | ◐ (AI Interviewer, for recruiters) | ✘ | ✘ | ✘ | ✔ MVP should |
| Skill distance and pivot roles (FR-12) | ◐ (Navigator pathways) | ◐ | ◐ | ✘ | ◐ | ✔ MVP should |
| Institution outcomes dashboard (FR-13) | ✔ | ◐ | ✔ | ✔ | ✘ | Next |
| Employer access to ready candidates (FR-14) | ◐ | ✔ | ✔ | ✘ | ✔ | Next |
| Regional demand forecast (FR-15) | ✘ | ◐ | ◐ | ✘ | ✘ | Next |
| Learner-first, free to start | ✘ (employer-paid) | ✘ (enterprise) | ✘ (enterprise) | ◐ | ✘ | ✔ |
| **Pricing (public)** | Not shown ("Let's talk") | Not shown (enterprise sales) | Not shown (enterprise) | Not shown ("Talk to Us") | ? | Free core; Plus or readiness pass; institution seats; employer credits (proposed, [business-model.md](business-model.md)) |
| **Who pays** | Employer | Enterprise | Enterprise | Enterprise (individual offering exists) | ? | Institutions and employers mainly; learners optionally |

"◐ / ✘" cells mean we did not see it on the homepage text. These tools may offer more behind a login or demo. Treat the table as a positioning draft, not a verdict.

---

## 5. Gaps we can claim

```mermaid
flowchart LR
    A[Readiness is claimed, not proven per learner] --> G1[AI-free before/after uplift, verified]
    B[AI tools give answers, so scores can be inflated] --> G2[Coach guides; assessments are AI-locked by the backend]
    C[Incumbents sell to enterprises] --> G3[Learner-first, free core; institutions pay]
    D[Labor data locked in enterprise suites] --> G4[Open taxonomies + job-post data]
    E[Gap analysis is a black box] --> G5[Every gap and score explained]
```

1. **Verified uplift per learner.** Guild publishes aggregate outcomes; nobody we reviewed shows a before/after score for each learner that was earned without AI. This is the exact ask of the challenge.
2. **Trustworthy scores in the AI era.** Because the backend locks AI during assessments, employers and institutions can trust the result. Competitors' assessments either target recruiters (Eightfold) or measure traits (Pymetrics).
3. **Guidance, not answers.** The coach asks, hints, then explains, and logs how much help was used, so learning effort is visible.
4. **Learner-first and open.** Free core on open taxonomies, where competitors are enterprise products.
5. **Explainable.** Every gap shows importance, demand and evidence, which serves both technical and ethics scoring.

## 6. Risks and where competitors are ahead
- **Distribution and trust:** Guild and Eightfold have employer relationships and proven scale. We cannot claim outcome numbers like theirs.
- **Data access:** Lightcast API is request-based, and Coursera and Adzuna are unverified. Have a fallback (O*NET data files, GH Archive, public course catalogs).
- **Assessment credibility:** our differentiator depends on good item banks and fair rubric scoring. Plan two parallel forms per role and a bias check (NFR-08, NFR-09).
- **Business model:** see [business-model.md](business-model.md): free core, paid by institutions and employers. Unvalidated, so test willingness to pay.

## 7. Next steps
- Manually check Pymetrics, Adzuna and Coursera pages, which I could not read.
- Confirm Lightcast open-skills access terms and O*NET license.
- Verify competitor pricing directly (requests or demos), since none was public on the pages read.
