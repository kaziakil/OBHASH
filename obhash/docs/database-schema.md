# Database schema

Postgres (Neon) schema for Stage 2. It follows the current data shapes in `store/types.ts`,
the learner state in `store/client/learner-store.ts` and the static JSON in `store/data/`.
Users and sessions come from Neon Auth (`neon_auth.users_sync`); our `learner` row links to it.

## Entity relationship diagram

```mermaid
erDiagram
    AUTH_USER ||--|| LEARNER : "is"
    LEARNER ||--o| CV_PROFILE : has
    LEARNER ||--o| CV_FILE : uploads
    LEARNER ||--|| LEARNER_SETTINGS : has
    LEARNER ||--o{ LEARNER_SKILL : confirms
    LEARNER ||--o{ LEARNER_OTHER_SKILL : lists
    LEARNER }o--o| ROLE : "targets"
    LEARNER ||--o{ ROLE_PROGRESS : tracks
    ROLE ||--o{ ROLE_PROGRESS : "for"
    ROLE_PROGRESS ||--o{ ASSESSMENT_RESULT : records
    ROLE_PROGRESS ||--o{ MODULE_PROGRESS : records
    LEARNER ||--o{ PORTFOLIO_ITEM : owns
    LEARNER ||--o{ UPLIFT : earns
    LEARNER ||--o{ ORDERS : places

    SKILL ||--o{ LEARNER_SKILL : "is"
    SKILL ||--o{ ROLE_SKILL : "is"
    ROLE ||--o{ ROLE_SKILL : requires

    ROLE ||--|| ASSESSMENT_SET : "tested by"
    ASSESSMENT_SET ||--o{ QUESTION : contains
    SKILL ||--o{ QUESTION : "measured by"
    ASSESSMENT_RESULT }o--|| ASSESSMENT_SET : "taken from"

    ROLE ||--|| LEARNING_PATH : "taught by"
    LEARNING_PATH ||--o{ PATH_MODULE : contains
    SKILL ||--o{ PATH_MODULE : "gap closed by"
    PATH_MODULE ||--o{ MODULE_PROGRESS : "progress on"
    PATH_MODULE ||--o{ COACH_STEP : "coached by"

    ROLE ||--o| INTERVIEW_SCRIPT : "practised with"
    ROLE ||--o{ UPLIFT : "measured for"
    JOB }o--o{ SKILL : mentions
    PORTFOLIO_ITEM }o--o{ SKILL : shows

    AUTH_USER {
        text id PK "neon_auth.users_sync.id"
        text email
        text name
        timestamptz created_at
    }
    LEARNER {
        uuid id PK
        text auth_user_id FK "unique"
        text name
        text status "student | graduate | working | switching"
        text education
        int weekly_hours
        text language
        bool onboarded
        bool cv_consent
        text target_role_id FK "nullable"
        timestamptz created_at
        timestamptz updated_at
    }
    LEARNER_SETTINGS {
        uuid learner_id PK, FK
        bool public_verification
        bool employer_visibility
        bool reminders
        bool agent_access
        text language
    }
    CV_PROFILE {
        uuid learner_id PK, FK
        text headline
        text location
        jsonb experience "title, company, start, end, summary"
        jsonb education "degree, school, year"
        text_array all_skills
        text_array certifications
        text_array languages
        timestamptz read_at
    }
    CV_FILE {
        uuid learner_id PK, FK
        text pathname "Vercel Blob path"
        text name
        int size
        text type
        timestamptz uploaded_at
    }
    SKILL {
        text id PK
        text name
        text taxonomy_ref
        text esco_label
    }
    ROLE {
        text id PK
        text title
        text summary
        text onet_code
        text onet_title
        jsonb onet_skills "name, importance"
        text esco_uri
        text esco_label
        text demand "high | steady"
        int job_posts_analysed
        int weeks_to_ready_min
        int weeks_to_ready_max
    }
    ROLE_SKILL {
        text role_id PK, FK
        text skill_id PK, FK
        text importance "core | important | useful"
        real demand_freq "0 to 1"
    }
    LEARNER_SKILL {
        uuid learner_id PK, FK
        text skill_id PK, FK
        text confidence "high | check"
        text evidence "CV line"
    }
    LEARNER_OTHER_SKILL {
        uuid learner_id PK, FK
        text name PK
    }
    ROLE_PROGRESS {
        uuid id PK
        uuid learner_id FK
        text role_id FK
        int minutes_spent
        timestamptz updated_at
    }
    ASSESSMENT_SET {
        text role_id PK, FK
        int duration_minutes
    }
    QUESTION {
        text id PK
        text role_id FK
        text form "A | B"
        text skill_id FK
        text type "mcq | short | practical"
        text prompt
        jsonb options
        int answer_index
        text rubric
        int points
    }
    ASSESSMENT_RESULT {
        uuid id PK
        uuid role_progress_id FK
        text kind "baseline | reassessment"
        text form "A | B"
        timestamptz taken_at
        jsonb answers "question_id -> answer"
        real score_pct
        jsonb by_skill "skill_id -> score"
        int tab_switches
        int pastes
        text webcam "passed | not used"
    }
    LEARNING_PATH {
        text role_id PK, FK
        int weekly_hours
    }
    PATH_MODULE {
        text id PK
        text role_id FK
        text week
        text gap_skill_id FK
        text title
        text kind
        int minutes
        text source
        text url
        bool free
    }
    MODULE_PROGRESS {
        uuid role_progress_id PK, FK
        text module_id PK, FK
        bool completed
        text reflection
        text coach_level "question | hint | explain"
        timestamptz completed_at
    }
    COACH_STEP {
        text module_id PK, FK
        int step_no PK
        text level "question | hint | explain"
        text text
    }
    INTERVIEW_SCRIPT {
        text role_id PK, FK
        jsonb questions
        jsonb feedback
    }
    UPLIFT {
        uuid id PK
        uuid learner_id FK
        text role_id FK
        jsonb before_snapshot "date, score, skills"
        jsonb after_snapshot "date, score, skills"
        int weeks_to_ready
        jsonb integrity
        bool ai_free
    }
    PORTFOLIO_ITEM {
        uuid id PK
        uuid learner_id FK
        text title
        text_array skills
        date date
        text summary
        bool verified
    }
    JOB {
        text id PK
        text title
        text company
        text location
        text_array skills
        date posted
    }
    ORDERS {
        text id PK
        uuid learner_id FK
        date date
        text item
        numeric list_price
        text coupon
        int coupon_percent
        numeric paid
        text method
        text status
        date access_from
        date access_to
    }
```

## Notes

- **Reference data** (`skill`, `role`, `role_skill`, `assessment_set`, `question`, `learning_path`, `path_module`, `coach_step`, `interview_script`, `job`) is seeded from `store/data/*.json`.
- **Learner data** replaces the Zustand store: `progressByRole` becomes `role_progress` rows; `baseline` / `reassessment` become `assessment_result.kind`; `completedModuleIds`, `reflections` and `coachLevels` merge into `module_progress`.
- `Gap` is not stored. It is computed from `role_skill` + `learner_skill` + latest `assessment_result.by_skill` (`lib/scoring.ts`).
- `ownerId` (browser-random id) goes away; `learner.id` groups Blob files instead.
- `CV_PROFILE` holds no contact details, matching the current privacy rule.
- `ORDERS` is plural because `order` is a reserved word in SQL.
