# Plan 13: Agent access

Status: plan only, not built. Written 24 Dec 2026. Shared rules and build order: [init.md](init.md).

**Goal:** a learner gives their own AI app a private key. The app can then read chosen results, and nothing else.

## What is static today

All of it is in [view.tsx](../../../app/(learner)/agent-access/view.tsx). Nothing reaches a server.

| Part | Today |
|---|---|
| Main switch | `settings.agentAccess`, saved in the browser only |
| Switch for each tool | Page state. Lost on reload |
| Connection details | A made-up address and token |
| Access log | Three made-up rows |
| "Revoke all access" | Turns the switches off. There is no access to remove |

- The page says "Every call is logged", but there are no calls and no log.
- `/settings` has a second "Agent access" switch, which also does nothing.
- No page links to `/agent-access`, as the [accessibility report](../../compliance/s7-accessibility-report.md) notes.

## What the learner gets

1. Opens `/agent-access` from Settings and presses "Create a key".
2. Names it, ticks what the app may read, and chooses when it ends: 30 or 90 days.
3. Sees the key and the connection details **once**, with a copy button.
4. Pastes them into their AI app.
5. Sees each key with its end date, last use and recent calls, and can remove one key or all of them.

Nothing is ticked at the start: the learner chooses each item.

## How it works

The server is one route, `/api/mcp`, built with Vercel's `mcp-handler` ([guide](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel)). Each tool is added with `registerTool`, and `withMcpAuth` checks the key.

### The tools

All are read-only. None takes a learner ID: the key decides whose data is read.

| Tool | Scope | Returns | Needs |
|---|---|---|---|
| `list_roles` | `roles` | Up to 20 roles for a search text, from `findRoles()` | Nothing |
| `read_readiness` | `readiness` | Target role, readiness, its two parts (CV match and test), top 3 gaps, test date | Nothing |
| `read_skills` | `skills` | Skill names, each marked "confirmed by the learner" or with its test score | Nothing |
| `read_uplift` | `uplift` | Before and after scores with dates | [Plan 08](08-uplift-report.md) |
| `read_path` | `path` | Lesson titles and which are done | [Plan 01](01-learning-path.md) |

- Scores come from saved `TestResult` rows and the functions in `lib/scoring.ts`: `cvMatch`, `readiness` and `rankGaps`. Today `lib/use-readiness.ts` calls them in the browser. The tools call the same functions on the server, so the numbers match.
- The answer keeps test scores apart from skills the learner only confirmed. CV match uses confirmed skills, so an AI app must not call it proven.
- **Never returned:** name, email, CV, `LearnerSkill.evidence` (it quotes the CV), test answers, question text, reflections, coach or assistant chats, interview results.

### The key

- `obh_` plus 32 random bytes. We save only its SHA-256 hash and the last 4 characters, so we cannot show it again.
- A slow password hash is not needed, because the key is random and long.
- At most 5 active keys for each learner.
- Scopes cannot be changed later. The learner makes a new key, so an old one never gains access.

### Checks on every call

AI apps have no sign-in cookie, so `/api/mcp` cannot use `requireLearner()`. This is the one exception to the shared rule. It makes the same checks from the key, in this order:

1. The hash exists, and the key is not ended or removed. If not: 401.
2. The account is not closed (`deletionRequestedAt`) and the age is confirmed (`ageConfirmedAt`). If not: 401, with no reason given.
3. The key is under its limit of 30 calls a minute. The count is in the database, because `perMinute()` in `lib/request.ts` counts for each server separately.
4. The key has the tool's scope. This is checked inside each tool, because `requiredScopes` applies to the whole route.
5. No test is open (`hasOpenTest()`). If one is, every tool answers "Not available during a test."

The routes that create, list and remove keys are used from our own page, so they do use `requireLearner()`.

The project has no `proxy.ts` or `middleware.ts`, so nothing blocks the route before these checks. If one is added later, it must let `/api/mcp` through.

## Database

```prisma
/// A key that lets a learner's own AI app read chosen results. The key itself is never saved.
model AgentToken {
  id         String         @id @default(uuid(7))
  learnerId  String
  learner    LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)
  /// The learner's own name for it
  name       String
  /// SHA-256 of the key, in hex
  hash       String         @unique
  /// Last 4 characters, so the learner can tell keys apart
  ending     String
  /// roles | readiness | skills | uplift | path
  scopes     String[]
  expiresAt  DateTime
  lastUsedAt DateTime?
  revokedAt  DateTime?
  createdAt  DateTime       @default(now())
  calls      AgentCall[]

  @@index([learnerId])
}

/// One tool call: which tool and how it ended. Never what was asked or returned. Deleted after 30 days.
model AgentCall {
  id        String     @id @default(uuid(7))
  tokenId   String
  token     AgentToken @relation(fields: [tokenId], references: [id], onDelete: Cascade)
  tool      String
  /// ok | no_scope | test_open | error
  result    String
  createdAt DateTime   @default(now())

  @@index([tokenId, createdAt])
  @@index([createdAt])
}
```

`LearnerProfile` gets `agentTokens AgentToken[]`. Calls with a wrong key and calls over the limit are not saved, so nobody can fill the table with them.

## API

| Route | Who calls it | What it does |
|---|---|---|
| `GET`, `POST /api/mcp` | The AI app, with `Authorization: Bearer obh_…` | Runs the tools |
| `GET /api/agent-tokens` | The page | Lists keys and the last 50 calls. Never the hash |
| `POST /api/agent-tokens` | The page | Creates a key and returns it once, with `no-store` |
| `DELETE /api/agent-tokens/[id]` | The page | Removes one key |
| `DELETE /api/agent-tokens` | The page | Removes all keys |

## Files to change

| File | Change |
|---|---|
| `package.json` | Add `mcp-handler@2` and `@modelcontextprotocol/server@2`. `zod` 4 is already there |
| `prisma/schema.prisma` | The two tables |
| `lib/agent/tokens.ts` (new) | Create, check, list and remove keys |
| `lib/agent/tools.ts` (new) | The tools and what each may return |
| `lib/profile/readiness.ts` (new) | Readiness on the server, from saved rows and `lib/scoring.ts` |
| `app/api/mcp/route.ts` (new) | The MCP route |
| `app/api/agent-tokens/route.ts` and `[id]/route.ts` (new) | Key routes |
| `store/api/index.ts`, `store/queries/` | Functions and hooks for keys |
| `app/(learner)/agent-access/view.tsx` | Real keys and log. Remove `LOG`, `CONFIG` and the badges |
| `app/(learner)/settings/view.tsx` | Replace the switch with a link to `/agent-access` |
| `store/client/learner-store.ts` | Drop `agentAccess` and raise the saved version |
| `lib/profile/server.ts` | `closeAccount()` also removes every key |
| `lib/profile/export.ts` | Add key names, scopes, dates and calls. Never the hash |
| `app/api/jobs/ai-logs/route.ts` | Also delete calls older than 30 days, even if the BigQuery copy fails |
| Privacy page, `/docs`, [feature-flows.md](../../product/feature-flows.md) | Say what AI apps can read |

## Build steps

- [ ] **1. Stop the false claims.** Remove the made-up log and address, and show "Not available yet"
- [ ] **2. Keys.** Add the tables, routes and page behind a server setting that is off. Add export, account closing and the 30-day clean-up
- [ ] **3. Check the runtime.** `mcp-handler` 2 needs Node.js 22 or later. The project does not state a version, so check the Vercel setting and add `engines` to `package.json`
- [ ] **4. First tools.** Add `/api/mcp` with `list_roles`, `read_readiness` and `read_skills`
- [ ] **5. Test** with MCP Inspector and two real AI apps, then write connection steps only for the apps that worked
- [ ] **6. Release.** Update the privacy page, link the page from Settings, and turn the setting on
- [ ] **7. Add `read_uplift`** after plan 08, and **`read_path`** after plan 01. Existing keys do not get them

## Limits and risks

| Risk | What we do |
|---|---|
| A key is leaked | Read-only, few scopes, an end date, last use on the page, and removal that works on the next call |
| The AI app keeps or shares what it read | We cannot stop this. The page says so before the key is created |
| Some AI apps accept only OAuth, not a pasted key | Not checked yet which. Step 5 finds out. Add OAuth later if learners need those apps |
| Text in the data gives the AI app instructions | Return our own role and skill names, numbers and dates. Return no text the learner wrote |
| How a tool reads the key's details in version 2 of the library | Not checked yet. Confirm in its README before step 4 |
| Written answers are scored by length today | Tell the AI app how the test is scored, until AI marking is built ([todo.md](../todo.md), step 3) |

These tools use no AI model on our side, so they do not use up the free model limit.

## Decisions for the owner

1. **Key or OAuth first?** Recommended: a key. It is much smaller to build. OAuth can use the same tools later.
2. **How long may a key last?** Recommended: 30 or 90 days, with no "never ends" choice.
3. **How long do we keep calls?** Recommended: 30 days.
4. **Should tools stop while a test is open?** Recommended: yes. It keeps the "AI is off during tests" promise simple.
5. **Free or paid?** Recommended: free for now, since real payments are not planned.

## Done when

- [ ] An AI app with a key reads the same readiness score that `/readiness` shows
- [ ] A key without the `skills` scope is refused by `read_skills`, and the log shows it
- [ ] A removed, ended or made-up key gets 401 on the next call
- [ ] Closing the account stops every key, and reopening it does not bring them back
- [ ] With a test open, every tool refuses
- [ ] The 31st call in a minute is refused
- [ ] No tool returns the name, email, CV lines, answers or chats: checked with an account that has all of them
- [ ] The database holds no readable key, and "Delete my CV and data" removes keys and calls
- [ ] The page has no made-up rows and no `DemoBadge`
