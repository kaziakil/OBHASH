# Database schema

The Neon Postgres tables that OBHASH uses, as of 23 Dec 2026. The source is `prisma/schema.prisma`: if they differ, trust that file. Neon Auth keeps users and sessions in its own `neon_auth` schema, and Prisma never manages those tables.

`Reminder` and `PushDevice` are on `develop`. Their migration has not been run on production yet.

## Diagram

```mermaid
erDiagram
    LearnerProfile ||--o| Reminder : has
    LearnerProfile ||--o{ PushDevice : has
    LearnerProfile ||--o{ LearnerSkill : has
    Role ||--o{ RoleSkill : has
    Skill ||--o{ RoleSkill : has
    LearnerProfile ||--o{ TestResult : has
    LearnerProfile ||--o{ TestSession : has
    AiRequestLog ||--o| AiRequestText : has

    LearnerProfile {
        String id PK
        String authUserId UK
        String name
        String status
        String education
        Int weeklyHours
        String language
        String targetRoleId "optional"
        Boolean cvConsent
        Json cvProfile "optional"
        Json cvFile "optional"
        Json skillOrder "optional"
        DateTime deletionRequestedAt "optional"
        DateTime cvConsentAt "optional"
        String cvConsentVersion "optional"
        DateTime cvConsentWithdrawnAt "optional"
        DateTime ageConfirmedAt "optional"
        DateTime aiTextOptOutAt "optional"
        DateTime createdAt
        DateTime updatedAt
    }
    Reminder {
        String learnerId PK, FK
        Int_list days
        String time
        String timeZone
        DateTime nextAt
        DateTime createdAt
    }
    PushDevice {
        String endpoint PK
        String learnerId FK
        String p256dh
        String auth
        DateTime createdAt
    }
    LearnerSkill {
        String learnerId PK, FK
        String skillId PK
        String confidence
        String evidence
        Int position
    }
    Skill {
        String id PK
        String name
        String kind
        String_list aliases
        String industry "optional"
        String onetId "optional"
        String onetName "optional"
        String taxonomyRef "optional"
        String escoLabel "optional"
        Int occupations
        String onetVersion
    }
    Role {
        String id PK
        String title
        String description
        String onetId UK
        String onetTitle
        String_list otherTitles
        String_list tasks
        String onetVersion
    }
    RoleSkill {
        String roleId PK, FK
        String skillId PK, FK
        String label
        Int position
        String importance
    }
    AiRequest {
        BigInt id PK
        String model
        DateTime at
    }
    AssessmentQuestion {
        String id PK
        String roleId
        String form
        Int position
        Int batch
        String skillId
        String type
        String prompt
        String_list options
        Int answerIndex "optional"
        String rubric "optional"
        Int points
        DateTime createdAt
    }
    AssessmentPrep {
        String roleId PK
        String status
        DateTime leaseUntil "optional"
        Int failures
        DateTime updatedAt
    }
    TestResult {
        String id PK
        String learnerId FK
        String roleId
        String form
        DateTime takenAt
        Int scorePct
        Json bySkill
        Json answers
        Json integrity
        DateTime createdAt
    }
    TestSession {
        String id PK
        String learnerId FK
        String roleId
        String form
        DateTime startedAt
        DateTime deadline
        String_list questionIds
        Json optionOrder
        Json answers
        Int unlocked
        DateTime waitingSince "optional"
        DateTime submittedAt "optional"
    }
    ContactMessage {
        String id PK
        String name
        String email
        String topic
        String message
        DateTime createdAt
        DateTime handledAt "optional"
    }
    AiRequestLog {
        String id PK
        String authUserId "optional"
        String feature
        String requestedModel
        String usedModel "optional"
        Int inputTokens "optional"
        Int outputTokens "optional"
        Int durationMs
        String status
        String finishReason "optional"
        String errorType "optional"
        Int statusCode "optional"
        String environment
        String textTable "optional"
        DateTime createdAt
    }
    AiRequestText {
        String requestId PK, FK
        String input
        String output
        String batchId "optional"
        DateTime createdAt
    }
    AiTextBatch {
        String id PK
        String tableName
        String status
        DateTime leaseUntil "optional"
        Int rows
        DateTime createdAt
        DateTime finishedAt "optional"
    }
    AiTextErase {
        String requestId PK
        String tableName
        DateTime requestedAt
        DateTime doneAt "optional"
    }
```

## What the tables hold

| Tables | Purpose |
|---|---|
| `LearnerProfile`, `LearnerSkill` | The learner's profile, CV details, consent dates, target role and confirmed skills |
| `TestSession`, `TestResult` | Tests in progress or submitted, and the latest result for each role and form |
| `Reminder`, `PushDevice` | Study reminder settings, and the browsers that get them. No `Reminder` row means reminders are off |
| `Role`, `RoleSkill`, `Skill` | 922 roles and the skill list from O*NET, written only by `npm run db:seed` |
| `AssessmentQuestion`, `AssessmentPrep` | Test questions that AI wrote for each role, and how far the writing is |
| `ContactMessage` | Messages from the contact form |
| `AiRequest` | Counts requests for the shared AI rate limit. No personal data |
| `AiRequestLog`, `AiRequestText`, `AiTextBatch`, `AiTextErase` | AI request logging and the daily copy to BigQuery. See [ai-logging-plan.md](ai-logging-plan.md) |

## Notes

- `authUserId` is the Neon Auth user ID. It has no foreign key, so Prisma leaves the auth tables alone.
- `targetRoleId` and `LearnerSkill.skillId` have no foreign key either, so loading roles and skills again never touches learner data.
- Deleting a profile also deletes its skills, tests, results, reminders and devices.
- Skill gaps are not stored.
- `cvConsentAt` and `cvConsentVersion` come from the server's own record of the consent. During sign-up that is a signed cookie, copied at the first save. An empty version means there was no proof, so the learner is asked again.
- `cvFile` is filled only if the learner chose to keep the file. Older profiles can have one without that choice.
- `TestResult.integrity` holds `{ tabSwitches, pastes }`. Older rows also hold an unused `webcam` value.
- `AiRequestLog.authUserId` is empty when saving chats is switched off, without a saved profile, for question writing, and after "Delete my CV and data". They are worked out from the role's skills, the learner's skills and the latest result (`lib/scoring.ts`).

## Not in the database

- **In the browser only:** learning progress, reflections, coach use, study time, portfolio items and most settings.
- **Static JSON in `store/data/`:** the learning path, coach scripts, interviews, jobs, orders, sample uplift report and the Junior Data Analyst test.
- **Vercel Blob:** the original CV files.
- **Planned:** tables for learning paths, lessons and progress are in [role-content-plan.md](../content/role-content-plan.md).
