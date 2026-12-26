# Database schema

The Neon Postgres tables that OBHASH uses, as of 25 Dec 2026. The source is `prisma/schema.prisma`: if they differ, trust that file. Neon Auth keeps users and sessions in its own `neon_auth` schema, and Prisma never manages those tables.

There are 20 migrations. The first 19 are on production since 25 Dec 2026. `20261225120000_email_log` is not yet: run `npm run db:deploy` after a backup. `20261225070000_role_meaning` needs the `pgvector` extension, also on a local Postgres.

## Diagram

```mermaid
erDiagram
    LearnerProfile ||--o| Reminder : has
    LearnerProfile ||--o{ PushDevice : has
    LearnerProfile ||--o{ LearnerSkill : has
    Role ||--o{ RoleSkill : has
    Skill ||--o{ RoleSkill : has
    Role ||--o| RoleMeaning : means
    LearnerProfile ||--o{ TestResult : has
    LearnerProfile ||--o{ TestSession : has
    AiRequestLog ||--o| AiRequestText : has
    LearnerProfile ||--o{ PortfolioItem : has
    LearnerProfile ||--o{ LessonProgress : has
    LearnerProfile ||--o{ CoachUse : has
    LearnerProfile ||--o{ InterviewSession : has
    LearnerProfile ||--o{ UpliftReport : has
    LearnerProfile ||--o{ QuestionReport : has
    LearnerProfile ||--o{ RoleStart : has
    LearnerProfile ||--o{ AgentConnection : allows
    AgentConnection ||--o{ AgentCall : has
    AssessmentQuestion ||--o{ QuestionReport : has
    Lesson ||--o{ LessonProgress : has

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
        DateTime cvFileKeptAt "optional"
        String cvFileKeptVersion "optional"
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
    RoleMeaning {
        String roleId PK, FK
        String model
        String textHash
        vector vector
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
        Int difficulty "optional"
        DateTime createdAt
        String writtenBy "optional"
        String checkState "optional"
        DateTime checkedAt "optional"
        String checkedBy "optional"
        DateTime retiredAt "optional"
    }
    QuestionReport {
        String learnerId PK, FK
        String questionId PK, FK
        DateTime createdAt
    }
    RoleStart {
        String learnerId PK, FK
        String roleId PK
        DateTime startedAt
    }
    AssessmentPrep {
        String roleId PK
        String status
        DateTime leaseUntil "optional"
        Int failures
        DateTime checkAfter "optional"
        DateTime slowCheckAfter "optional"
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
        Int scoringVersion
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
        String marking "optional"
        Json sheet "optional"
        Json integrity "optional"
        DateTime markAfter "optional"
        Int markTries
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
    EmailLog {
        String id PK
        String kind
        String subject
        Int recipients
        String status
        Int tries
        String providerId "optional"
        Int statusCode "optional"
        String errorType "optional"
        String environment
        DateTime createdAt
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
    PortfolioItem {
        String id PK
        String learnerId FK
        String title
        String summary
        String_list skillIds
        String_list otherSkills
        String url "optional"
        DateTime doneOn
        String importKey "optional"
        DateTime createdAt
        DateTime updatedAt
    }
    Lesson {
        String id PK
        String skillId
        Int position
        String kind
        String title
        String why
        String body
        Int minutes
        String practice "optional"
        String_list checklist
        Json coachSteps "optional"
        Json quiz "optional"
        String status
        DateTime reviewedAt "optional"
        DateTime createdAt
    }
    LessonPrep {
        String skillId PK
        String status
        DateTime leaseUntil "optional"
        Int failures
        DateTime quizAfter "optional"
        Int quizFailures
        Json quizDraft "optional"
        DateTime updatedAt
    }
    LessonProgress {
        String learnerId PK, FK
        String lessonId PK, FK
        DateTime doneAt "optional"
        DateTime passedAt "optional"
        Int seconds
        DateTime timedAt "optional"
        String reflection "optional"
        DateTime reportedAt "optional"
        DateTime updatedAt
    }
    Resource {
        String id PK
        String skillId
        String url
        String title
        String source
        Int minutes "optional"
        DateTime checkedAt "optional"
        Int failures
    }
    CoachUse {
        String learnerId PK, FK
        String lessonId PK
        String highestLevel
        Int tries
        DateTime day
        Int messagesToday
        DateTime updatedAt
    }
    InterviewQuestion {
        String id PK
        String roleId
        Int position
        String kind
        String prompt
        String_list checklist
        DateTime createdAt
    }
    InterviewSession {
        String id PK
        String learnerId FK
        String roleId
        String mode
        String_list questionIds
        Json turns
        Int scorePct "optional"
        DateTime startedAt
        DateTime finishedAt "optional"
    }
    UpliftReport {
        String id PK
        String learnerId FK
        String roleId
        Json before
        Json after
        Int cvMatchPct
        Int scoringVersion
        String publicId UK "optional"
        DateTime sharedAt "optional"
        String displayName "optional"
        DateTime createdAt
    }
    Job {
        String id PK
        String source
        String sourceId
        String title
        String company
        String location
        String url
        String_list skillIds
        DateTime postedAt
        DateTime lastSeenAt
        Int missedRuns
        DateTime createdAt
    }
```

## What the tables hold

| Tables | Purpose |
|---|---|
| `LearnerProfile`, `LearnerSkill` | The learner's profile, CV details, consent dates, target role and confirmed skills |
| `TestSession`, `TestResult` | Tests in progress or submitted, and the latest result for each role and form |
| `Reminder`, `PushDevice` | Study reminder settings, and the browsers that get them. No `Reminder` row means reminders are off |
| `RoleMeaning` | Each role's text as numbers, for the search by meaning (off). Empty until `scripts/seed-role-meaning.mjs` runs |
| `Role`, `RoleSkill`, `Skill` | 922 roles and the skill list from O*NET, written only by `npm run db:seed` |
| `AssessmentQuestion`, `AssessmentPrep` | Test questions for each role, and how far the writing is. `npm run db:seed` loads the Junior Data Analyst test, and form A for 307 more roles. AI writes the rest. `checkState` says if AI agreed with the answer without seeing the key. A question with `retiredAt` is never handed out again, but old tests and results still use it |
| `QuestionReport`, `RoleStart` | Test questions a learner reported, and the roles they were the first to start a test for (daily limit) |
| `Lesson`, `LessonPrep`, `Resource` | Lessons for each skill, how far the writing is, and links to free resources. An empty `reviewedAt` means no person has reviewed the lesson |
| `LessonProgress`, `CoachUse` | Which lessons a learner finished or reported, whether the quick check was passed, how long the lesson was open and in use, and how much coach help they used on each lesson |
| `InterviewQuestion`, `InterviewSession` | Interview questions for each role, and a learner's text, voice and video interviews: points covered, score, and the answers as text with their feedback (inside `turns`) until the learner deletes them |
| `PortfolioItem` | Work the learner added to their portfolio |
| `UpliftReport` | The before and after scores of a learner for one role. An empty `publicId` means it is not shared |
| `Job` | Job adverts from an outside source. Empty while `JOB_SOURCE` is not set |
| `ContactMessage` | Messages from the contact form. `handledAt` is set when an admin marks the message answered |
| `AdminUser`, `AdminAccount`, `AdminSession`, `AdminVerification` | Team sign-in for `/admin`, separate from learners' sign-in: admin accounts, password hashes, sessions of 8 hours. `AdminVerification` stays empty. Written only by `scripts/admin-user.mjs` and the admin sign-in |
| `AdminLog` | What an admin did: opened a learner, blocked, unblocked, deleted, marked a message. Only rows are added, never changed or deleted. No time limit yet |
| `AgentConnection`, `AgentCall` | AI apps a learner allowed to read results, with their permissions, and each tool call (never what was read). Calls are deleted after 30 days |
| `EmailLog` | Each email the app tried to send, and if it was accepted. No text or addresses. Sign-in emails are sent by Neon Auth and are not here |
| `AiRequest` | Counts requests for the shared AI rate limit. No personal data |
| `AiRequestLog`, `AiRequestText`, `AiTextBatch`, `AiTextErase` | AI request logging and the daily copy to BigQuery. See [ai-logging-plan.md](ai-logging-plan.md) |

## Notes

- `authUserId` is the Neon Auth user ID. It has no foreign key, so Prisma leaves the auth tables alone.
- `targetRoleId` and `LearnerSkill.skillId` have no foreign key either, so loading roles and skills again never touches learner data.
- Deleting a profile also deletes its skills, tests, results, reminders, devices, portfolio, lesson progress, coach use, interviews and uplift reports.
- Skill gaps are not stored. They are worked out from the role's skills, the learner's skills and the latest result (`lib/scoring.ts`).
- `cvConsentAt` and `cvConsentVersion` come from the server's own record of the consent. During sign-up that is a signed cookie, copied at the first save. An empty version means there was no proof, so the learner is asked again.
- `cvFile` is filled only if the learner chose to keep the file. Older profiles can have one without that choice.
- `TestSession.marking` is `waiting` while AI still has to check written answers. The `TestResult` is made when all are checked, so a half-marked score is never saved. `sheet` holds the points of each question.
- `TestResult.scoringVersion` says how it was scored. Results with different versions are never compared: an older baseline is marked again when the re-test starts (`lib/assessment/mark.ts`).
- `TestResult.integrity` holds `{ tabSwitches, pastes }`. Older rows also hold an unused `webcam` value.
- `AiRequestLog.authUserId` is empty when saving chats is switched off, without a saved profile, for shared work (writing questions, lessons and interviews, and checking questions), and after "Delete my CV and data".

## Not in the database

- **Static JSON in `store/data/`:** orders, the example uplift report on `/docs`, and a short skill list.
- **Seed files:** the Junior Data Analyst test (`data/tests/`) and lessons (`data/lessons/`). The app reads them from the database.
- **Vercel Blob:** the original CV files.

## Protecting production

`.env` points at the live Neon database, so a careless local command can change live data. `prisma migrate dev` may even offer to reset it.

1. Develop against a local Postgres 18. Put its address in `.env.local`, which is read before `.env`.
2. Create migrations locally with `npm run db:migrate`. The live database only ever gets `npm run db:deploy`.
3. The seed scripts stop when the host is not local, unless you add `--confirm-production`.
4. Never touch the `neon_auth` schema.
5. Create a Neon backup branch before each live migration. The free plan keeps only 6 hours of history.

**Rolling back:** redeploy the previous version. New tables can stay, because old code ignores them.

## Where the role data comes from

O*NET 31.1, as JSON files from `https://www.onetcenter.org/dl_files/database/db_31_1_json/`. The server is slow, and large files can time out.

| Command | Makes |
|---|---|
| `node scripts/onet-skills.mjs [folder]` | `data/onet-skills.json` |
| `node scripts/onet-roles.mjs <folder>` | `data/onet-roles.json`: 922 roles, each with 5 to 8 skills and its main tasks |
| `npm run db:seed` | Loads both files into the database. It never writes to learner tables |

Good to know:

- Knowledge and skills are kept when their importance is 3.5 or more and O*NET has not marked them as unreliable.
- Software has no importance score in O*NET. It is kept when it is "in demand" or "hot". Never invent a score for it.
- O*NET describes US jobs. Use it as a guide to skills, not to local demand or pay.

### Licence

O*NET data is CC BY 4.0. We may use and change it, but must credit it, link the licence and say that we changed it. `components/app/onet-credit.tsx` holds the required text. Show it wherever role data is shown.

## Google sign-in

Status: live. Neon Auth is managed Better Auth, marked Beta in the Neon docs. The code is in `lib/auth/`, `app/api/auth/[...path]/route.ts` and `app/sign-in/page.tsx`. It uses the package `@neon/auth`.

| Setting | Value |
|---|---|
| `NEON_AUTH_BASE_URL` | The Auth URL from the Neon console (project `obhash`, branch `production`) |
| `NEON_AUTH_COOKIE_SECRET` | 32 or more characters, made with `openssl rand -base64 32` |

### Still to confirm in the Neon console

- [ ] **Our own Google client** instead of Neon's shared keys, which are for development only. Its redirect address is `{NEON_AUTH_BASE_URL}/callback/google`
- [ ] **Trusted domains:** the live domain is listed
- [ ] **Google only:** other ways to sign in are off
- [ ] **Localhost:** "Allow Localhost" is on only if local sign-in needs it
