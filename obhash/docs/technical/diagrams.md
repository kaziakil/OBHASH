# OBHASH SkillBridge: Requirement Diagrams

Visual companion to [requirements.md](../product/requirements.md). FR numbers match that file. Renders in VS Code Markdown preview (with Mermaid support) and on GitHub.

**These diagrams show the full design, not what is built** (23 Dec 2026). The status of each feature is in section 5 of [requirements.md](../product/requirements.md), and the real tables are in [database-schema.md](database-schema.md).

Pitch: *From CV to proven job-readiness: AI coaches you, but your score is earned without AI.*

---

## 1. Feature map (MVP and Next)

```mermaid
mindmap
  root((OBHASH SkillBridge))
    MVP must
      FR-01 Account and profile
      FR-02 CV intake and skill extraction
      FR-03 Target role and market demand
      FR-04 Baseline assessment AI-free
      FR-05 Readiness score and gap report
      FR-06 Learning path generator
      FR-07 Socratic practice coach
      FR-08 Progress tracking
      FR-09 Re-assessment and verified uplift
      FR-10 Live docs page
    MVP should
      FR-11 Text mock interview
      FR-12 Skill distance and pivots
      FR-22 Assessment integrity checks
    Next
      FR-13 Institution dashboard
      FR-14 Employer view
      FR-15 Regional demand insights
      FR-16 Voice
      FR-17 Plans and payments
      FR-18 Partner API and exports
      FR-19 Reminders
      FR-20 Partner MCP access
      FR-21 Work portfolio
      FR-23 Job matches
      FR-24 CV builder
      FR-25 Admin console
      FR-26 Partner sign-in and invitations
```

---

## 2. Core loop: the user journey

```mermaid
flowchart TD
    A([Sign up]) --> B[FR-02 Upload CV or photo]
    B --> C[Confirm extracted skills]
    C --> D[FR-03 Choose target role]
    D --> E[FR-04 Baseline assessment<br/>AI locked]
    E --> F[FR-05 Readiness score + ranked gaps]
    F --> G{Big gap?}
    G -- Yes --> P[FR-12 Suggest nearer roles]
    P --> D
    G -- No --> H[FR-06 Learning path]
    H --> I[FR-07 Practice with Socratic coach]
    I --> J[FR-08 Track progress]
    J --> K{Ready to retest?}
    K -- Not yet --> I
    K -- Yes --> L[FR-09 Re-assessment<br/>AI locked, parallel form]
    L --> M[Uplift report<br/>before vs after]
    M --> N([Share verification link])
```

---

## 3. System context

```mermaid
flowchart LR
    U([Learner]) --> WEB
    I([Institution - Next]) --> WEB
    E([Employer - Next]) --> WEB

    subgraph APP[OBHASH app]
        WEB[Web app<br/>mobile-first]
        AUTH[Better Auth<br/>Google sign-in]
        API[Backend API<br/>CASL RBAC, scoring, locks]
        AG[Agents<br/>coach, interviewer]
        MCP[Our MCP servers<br/>skills, market, learning,<br/>assessment-results, readiness]
    end

    subgraph DATA[Data stores]
        PG[(Neon Postgres + pgvector)]
        GR[(Skill graph)]
        WH[(DuckDB warehouse)]
        OBJ[(Object storage<br/>CVs, opt-in)]
    end

    subgraph EXT[External sources]
        TAX[ESCO / O*NET / Lightcast]
        JOBS[Job post APIs + imports]
        RES[Open courses, YouTube,<br/>course catalogs]
        LLM[LLM APIs + local models]
    end

    WEB --> AUTH
    AUTH --> API
    WEB --> API
    API --> AG
    AG --> MCP
    MCP --> PG
    MCP --> GR
    API --> PG
    API --> OBJ
    WH --> API
    TAX --> PG
    TAX --> GR
    JOBS --> WH
    RES --> PG
    AG --> LLM
    API --> LLM
```

---

## 4. CV to gap report (FR-02, FR-03, FR-05)

```mermaid
sequenceDiagram
    actor L as Learner
    participant W as Web app
    participant A as Backend API
    participant X as Extractor (OCR + LLM)
    participant T as Taxonomy + skill graph
    participant M as Market data
    L->>W: Upload CV (PDF, DOCX or photo)
    W->>A: POST /cv (server checks its record of consent)
    A->>X: OCR if image, then extract skills
    X-->>A: Skills + evidence lines + confidence
    A->>T: Map to standard skill IDs
    T-->>A: Normalized skills
    A-->>W: Show skills to confirm
    L->>W: Edit and confirm skills, pick role
    W->>A: POST /readiness/baseline
    A->>M: Role competency model + demand
    M-->>A: Importance and demand per skill
    Note over A: Assessment result added after FR-04
    A-->>W: Readiness score + ranked gaps + why
```

---

## 5. AI lock: how assessments stay AI-free (FR-04, FR-09)

```mermaid
stateDiagram-v2
    [*] --> Learning
    Learning --> AssessmentOpen: start assessment
    AssessmentOpen --> Scoring: submit
    AssessmentOpen --> Scoring: time up
    Scoring --> Learning: score stored
    note right of AssessmentOpen
        Backend rejects all coach
        and interview calls.
        State is server-side,
        not a prompt rule.
    end note
```

---

## 6. Learning path generation with RAG (FR-06)

```mermaid
flowchart LR
    GAPS[Ranked gaps] --> Q[Query per gap skill]
    Q --> HY[Hybrid search<br/>keyword + vector]
    Q --> GW[Graph walk<br/>prerequisites]
    CAT[(Resource catalog<br/>semantic chunks with context)] --> HY
    GR[(Skill graph)] --> GW
    HY --> C[Candidates]
    GW --> C
    C --> V{Link live, free or low-cost,<br/>right level?}
    V -- No --> D[Drop]
    V -- Yes --> O[Order by prerequisites<br/>and gap priority]
    O --> FIT[Fit to weekly time budget]
    FIT --> P[Learning path with citations]
```

---

## 7. Socratic coach: progressive assistance (FR-07)

```mermaid
sequenceDiagram
    actor L as Learner
    participant C as Coach agent
    participant R as Retrieval (MCP learning tools)
    participant A as Backend API
    L->>C: Stuck on a practice task
    C->>A: Check state (assessment open?)
    A-->>C: Learning mode, allowed
    C->>R: Fetch module resources
    R-->>C: Cited passages
    C-->>L: Level 1: guiding question
    L->>C: Still stuck
    C-->>L: Level 2: hint with source
    L->>C: Tried, need explanation
    C-->>L: Level 3: explanation with citations
    C->>A: Log assistance level used
```

---

## 8. Mock interview, two agents (FR-11)

```mermaid
sequenceDiagram
    actor L as Learner
    participant RA as Recruiter agent
    participant MA as Mentor agent
    participant S as Rubric scorer (backend)
    loop 5 questions
        RA->>L: Role-specific question
        L->>RA: Answer
        RA->>S: Score against rubric
        S-->>RA: Score + evidence
        MA->>L: Feedback and tip
    end
    S-->>L: Communication sub-score (practice only)
```

---

## 9. Measuring uplift (FR-09)

```mermaid
flowchart LR
    B[Baseline<br/>AI-free form A] --> LP[Learning + practice<br/>assistance level logged]
    LP --> R[Re-assessment<br/>AI-free form B]
    B --> U[Uplift = after - before<br/>per skill and overall]
    R --> U
    U --> REP[Uplift report]
    REP --> PUB[Opt-in public<br/>verification page]
    REP --> KPI[KPIs: score change,<br/>gaps closed, time to ready]
```

---

## 10. Data model (design)

The tables that exist today are in [database-schema.md](database-schema.md).

```mermaid
erDiagram
    LEARNER ||--o{ LEARNER_SKILL : has
    LEARNER ||--o{ ASSESSMENT : takes
    LEARNER ||--o{ LEARNING_PATH : follows
    LEARNER ||--o{ COACH_SESSION : uses
    ROLE ||--o{ ROLE_SKILL : requires
    SKILL ||--o{ LEARNER_SKILL : "is"
    SKILL ||--o{ ROLE_SKILL : "is"
    SKILL ||--o{ SKILL : "prerequisite of"
    LEARNING_PATH ||--o{ MODULE : contains
    MODULE }o--|| RESOURCE : uses
    MODULE }o--|| SKILL : teaches
    ASSESSMENT ||--o{ ANSWER : contains
    ASSESSMENT }o--|| ROLE : "for"

    LEARNER {
        uuid id
        string education_level
        int weekly_minutes
        bool cv_consent
    }
    SKILL {
        string id
        string name
        string taxonomy_ref
        vector embedding
    }
    ROLE {
        string id
        string title
        string onet_code
    }
    ROLE_SKILL {
        float importance
        float demand_freq
        date data_date
    }
    LEARNER_SKILL {
        float level
        string source
        float confidence
    }
    ASSESSMENT {
        string form
        string kind
        float score
        bool ai_locked
        datetime taken_at
    }
    ANSWER {
        string item_id
        string response
        float item_score
    }
    LEARNING_PATH {
        uuid id
        string status
    }
    MODULE {
        int position
        int minutes
        bool done
    }
    RESOURCE {
        string url
        string source
        bool free
        date checked_at
    }
    COACH_SESSION {
        int max_assist_level
        int turns
    }
```

---

## 11. Requirements to scores

```mermaid
flowchart LR
    subgraph FR[Features]
        F2[FR-02 CV extraction]
        F3[FR-03 Market demand]
        F4[FR-04 AI-free baseline]
        F5[FR-05 Gap report]
        F6[FR-06 Learning path]
        F7[FR-07 Socratic coach]
        F9[FR-09 Verified uplift]
        F10[FR-10 Docs page]
        F11[FR-11 Mock interview]
        F12[FR-12 Skill distance]
    end
    subgraph JS[Judging criteria]
        IN[Innovation 20]
        TE[Technical 20]
        BM[Business 20]
        RI[Impact + ethics 20]
        SC[Scalability 10]
        PR[Presentation 10]
    end
    subgraph PJ[Pre-judgment rubric]
        DS[Scrapers, OCR, API pull]
        WHG[Warehouse, graph DB]
        RAG[Contextual RAG, chunking,<br/>graph RAG, hybrid]
        MCPX[MCP servers]
        AGT[Agent frameworks]
    end
    F4 --> IN
    F9 --> IN
    F9 --> RI
    F9 --> BM
    F5 --> TE
    F7 --> IN
    F11 --> PR
    F10 --> PR
    F12 --> SC
    F2 --> DS
    F3 --> DS
    F3 --> WHG
    F12 --> WHG
    F6 --> RAG
    F7 --> RAG
    F7 --> MCPX
    F6 --> MCPX
    F7 --> AGT
    F11 --> AGT
```

---

## 12. Build stages

```mermaid
flowchart LR
    subgraph S1[Stage 1: static frontend + JSON]
        A0[S0 Form and design<br/>by Dec 15] --> A1[S1 Profile and market]
        A1 --> A2[S2 Readiness]
        A2 --> A3[S3 Uplift + docs]
        A3 --> A4[S4 Interview + pivots]
    end
    subgraph S2[Stage 2: backend and advanced tech]
        B1[B1 Neon, Better Auth, CASL] --> B2[B2 Real AI: extraction,<br/>scoring, coach, AI lock]
        B2 --> B3[B3 Data pipeline:<br/>jobs, warehouse, skill graph]
        B3 --> B4[B4 MCP servers,<br/>local-model eval]
    end
    A4 --> B1
    J[(Static JSON<br/>same shape as tables)] -.-> A1
    J -.-> B1
```
