# Diagrams

How OBHASH works today. Updated 24 Dec 2026. Feature status: sections 2 and 3 of [requirements.md](../product/requirements.md). Every table and column: [database-schema.md](database-schema.md).

## 1. The learner's journey

```mermaid
flowchart LR
    CV[Add CV, confirm skills] --> R[Choose a role]
    R --> B[Baseline test<br/>AI off]
    B --> G[Readiness score<br/>and gaps]
    G --> P[Learning path<br/>and coach]
    P --> T[Re-assessment<br/>AI off]
    T --> U[Uplift report]
```

## 2. System

```mermaid
flowchart TB
    L[Learner's browser] --> N[Next.js app on Vercel]
    N --> A[Neon Auth<br/>Google sign-in]
    N --> D[(Neon Postgres<br/>Singapore)]
    N --> S[Vercel Blob<br/>private CV files]
    N --> G[AI Gateway<br/>free models, Schematron for CVs]
    N --> Q[BigQuery<br/>AI request logs]
    N --> W[Web push reminders]
```

## 3. CV to gaps

```mermaid
sequenceDiagram
    actor L as Learner
    participant B as Browser
    participant S as Server
    participant AI as Schematron
    L->>B: Choose a CV
    B->>B: Read the text, remove private details
    B->>S: Send the text
    S->>S: Check consent
    S->>AI: Extract skills
    AI-->>S: Skills
    S-->>L: Show skills to confirm
    L->>S: Confirm skills, choose a role
    S-->>L: Gaps, ranked by importance
```

## 4. AI lock during tests

```mermaid
stateDiagram-v2
    [*] --> Learning
    Learning --> TestOpen: start test
    TestOpen --> Learning: submit or time up, score saved
    note right of TestOpen
        The server refuses
        assistant, coach and
        interview calls.
    end note
```

## 5. Coach

```mermaid
flowchart LR
    T[Practice task] --> Q[1. Guiding question]
    Q --> H[2. Hint]
    H --> Y[Learner tries]
    Y --> E[3. Explanation]
```

The help used is saved. When AI is busy, the coach shows prepared steps.

## 6. Data model

The main tables. Shared data has no learner in it.

```mermaid
erDiagram
    LearnerProfile ||--o{ LearnerSkill : confirms
    LearnerProfile ||--o{ TestSession : takes
    LearnerProfile ||--o{ TestResult : gets
    LearnerProfile ||--o{ UpliftReport : has
    LearnerProfile ||--o{ LessonProgress : makes
    LearnerProfile ||--o{ CoachUse : logs
    LearnerProfile ||--o{ InterviewSession : practises
    LearnerProfile ||--o{ PortfolioItem : adds
    LearnerProfile ||--o{ QuestionReport : sends
    Lesson ||--o{ LessonProgress : tracks
    AssessmentQuestion ||--o{ QuestionReport : receives
    Role ||--o{ RoleSkill : needs
    Skill ||--o{ RoleSkill : "used in"
```

The target role on a profile and the skill on a lesson are plain ids, not foreign keys, so reloading roles never changes learner data.
