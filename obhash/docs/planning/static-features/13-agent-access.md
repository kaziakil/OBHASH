# Plan 13: Agent access

**Not built, and ignored for now** (owner, 24 Dec 2026). Shared rules: [init.md](init.md).

**Goal:** a learner gives their own AI app a private key. The app can read the results they chose, and nothing else.

## What is static today

- [The page](../../../app/(learner)/agent-access/view.tsx) shows a made-up address, token and access log. Nothing reaches a server.
- Its switches do nothing. The "Agent access" switch in `/settings` is hidden (25 Dec 2026).
- The page says "Every call is logged", but there are no calls.
- No page links to it ([accessibility report](../../compliance/s7-accessibility-report.md)).

## How it will work

The learner creates a key, ticks what it may read, and chooses 30 or 90 days. The key is shown once. They can see its last use and recent calls, and remove it.

The server is one read-only route, `/api/mcp`, built with Vercel's `mcp-handler` ([guide](https://vercel.com/docs/mcp/deploy-mcp-servers-to-vercel)).

| Tool | Returns |
|---|---|
| `list_roles` | Up to 20 roles for a search |
| `read_readiness` | Target role, score and its two parts, top 3 gaps, test date |
| `read_skills` | Skills, marked "confirmed by the learner" or with a test score |
| `read_uplift` | Before and after scores ([plan 08](08-uplift-report.md)) |
| `read_path` | Lesson titles and which are done ([plan 01](01-learning-path.md)) |

**Never returned:** name, email, CV or CV quotes, answers, questions, reflections, chats, interview results.

**The key:** `obh_` plus 32 random bytes. Save only its SHA-256 hash and last 4 characters. At most 5 active keys, and what a key may read never changes.

**Checks on every call,** since AI apps have no sign-in cookie:

1. The key exists and is not ended or removed
2. The account is open and the age is confirmed
3. No more than 30 calls a minute, counted in the database
4. The key may use this tool
5. No test is open

**Tables:** `AgentToken` (name, hash, ending, scopes, end date, last use, removed date) and `AgentCall` (tool, result, time; deleted after 30 days). Calls with a wrong key are not saved.

## Build steps

- [ ] **1. Stop the false claims:** remove the made-up log and address, and show "Not available yet"
- [ ] **2. Keys:** tables, `/api/agent-tokens` routes and page, behind a setting that is off. Include the data download, account closing and 30-day clean-up
- [ ] **3. Check Node.js:** `mcp-handler` 2 needs version 22 or later. Add `engines` to `package.json`
- [ ] **4. First tools:** `list_roles`, `read_readiness` and `read_skills`, using `lib/scoring.ts` on the server
- [ ] **5. Test** with MCP Inspector and two real AI apps
- [ ] **6. Release:** update the privacy page, `/docs` and [user-flow.md](../../product/user-flow.md), link the page from Settings, turn the setting on
- [ ] **7. Add** `read_uplift` and `read_path`. Existing keys do not get them

## Risks

- **A leaked key:** it is read-only, it ends, and removal works on the next call.
- **The AI app may keep or share what it read.** We cannot stop this, so say it before the key is made.
- **Some apps accept only OAuth.** Step 5 finds out which.
- **Hidden instructions in the data:** return no text the learner wrote.
- **Not checked:** how a tool reads the key's details in version 2 of the library.

## Decisions for the owner

1. **Key or OAuth first?** Recommended: key.
2. **How long may a key last?** Recommended: 30 or 90 days.
3. **How long do we keep calls?** Recommended: 30 days.
4. **Stop the tools while a test is open?** Recommended: yes.
5. **Free or paid?** Recommended: free for now.

## Done when

- [ ] An AI app reads the same score that `/readiness` shows
- [ ] A key without the `skills` scope is refused by `read_skills`, and the log shows it
- [ ] A removed, ended or made-up key gets 401
- [ ] Closing the account stops every key, and reopening does not bring them back
- [ ] Every tool refuses during a test, and the 31st call in a minute is refused
- [ ] No tool returns anything from the "Never returned" list
- [ ] The database holds no readable key, and deleting the account removes keys and calls
- [ ] The page has no made-up rows
