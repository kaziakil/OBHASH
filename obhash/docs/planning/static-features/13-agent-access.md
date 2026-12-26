# Plan 13: Agent access (one MCP setup for Claude, ChatGPT, Gemini and others)

**Built and switched off** (27 Dec 2026). The setting is `AGENT_ACCESS`. Tested with signed test tokens and an in-memory database, **not yet with the real Neon sign-in or a real AI app**. Sign-in with OAuth replaced the private key of the first plan. Shared rules: [init.md](init.md).

**Goal:** a learner connects their own AI app to OBHASH, chooses what it may read, and can stop it at any time. The app can change nothing.

## What each app needs

**One setup serves them all:** one server, one address and one sign-in, with both CIMD and DCR switched on. Each app uses the method it supports. Other apps that support remote MCP servers with OAuth, such as Cursor or VS Code, should work too, but we name only the ones we tested. Checked on 26 Dec 2026.

| | Claude | ChatGPT | Gemini app | Gemini CLI |
|---|---|---|---|---|
| **Who can add our address** | All plans. Free: one custom connector. Team and Enterprise: an owner adds it first | Business, Enterprise and Edu, on the web. OpenAI's pages disagree about Plus and Pro | Personal accounts, 18+, **in the US, in English**, with History on | Anyone who has the CLI |
| **Sign-in** | OAuth, or a pasted key | OAuth. Its docs say it can't present custom API keys | OAuth | OAuth, or a header |
| **How the app identifies itself** | CIMD or DCR | CIMD or DCR | **DCR** | DCR |
| **Test order** | 1 | 2 | 4, needs a tester in the US | 3 |

- **CIMD:** the app's ID is a web address that describes the app. Nothing is registered with us.
- **DCR:** the app registers itself. Neon has it off by default, because anyone can do this. Gemini needs it, so we switch it on.

**What this means**

- A pasted key can't reach ChatGPT, so there is only OAuth and no key.
- The learner's steps are nearly the same everywhere, but they add the address once in each app.
- Many learners can't add a custom server in ChatGPT or the Gemini app today. A listing in the ChatGPT directory may solve that for ChatGPT (step 8).

Sources: Claude [sign-in](https://claude.com/docs/connectors/building/authentication.md) and [plans](https://support.claude.com/en/articles/11175166-getting-started-with-custom-connectors). ChatGPT [sign-in](https://developers.openai.com/apps-sdk/build/auth.md), [developer mode](https://developers.openai.com/api/docs/guides/developer-mode.md) and [plans](https://help.openai.com/en/articles/12584461). Gemini [app](https://support.google.com/gemini/answer/17209137), [sign-in](https://developers.google.com/connected-apps/mcp/oauth.md.txt) and [CLI](https://github.com/google-gemini/gemini-cli/blob/main/docs/tools/mcp-server.md).

## How it will work

1. The learner adds `https://<our site>/api/mcp` in their AI app.
2. The app opens our sign-in page, and the learner continues with Google.
3. Our consent page shows the app's name and the address it returns to. The learner ticks what it may read.
4. The app calls our tools with a token that lasts one hour, and renews it by itself.
5. `/agent-access` lists the connected apps and their recent calls, with a "Remove" button.

[Neon Auth is the OAuth server](https://neon.com/docs/auth/guides/plugins/oauth-provider.md) (beta). It issues the tokens; we build the two pages and the MCP route. No new sign-in company is needed.

### Permissions are ours, not Neon's

Neon has no custom scopes, and its docs describe no way for a user to withdraw consent. So we save each connection with its permissions and **check it on every call**. "Remove" then works on the next call, even while the token is still valid.

| Table | Fields |
|---|---|
| `AgentConnection` | learner, client ID, app name, permissions, created, last used, removed. One for each learner and client ID |
| `AgentCall` | connection, tool, result, time. Deleted after 30 days |

Both are deleted with the learner's profile (`onDelete: Cascade`).

### Tools

All are read-only and marked `readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: false`. ChatGPT treats a tool without the first mark as one that changes data.

| Tool | Permission | Returns | Built from |
|---|---|---|---|
| `list_roles` | none | Up to 20 roles for a search | `findRoles()` |
| `read_readiness` | `readiness` | Target role, score and its two parts, top 3 gaps, test date | `cvMatch()`, `readiness()`, `rankGaps()` |
| `read_skills` | `skills` | Skill names, marked "confirmed by the learner" or with a test score | `LearnerSkill`, `TestResult` |
| `read_uplift` | `uplift` | Before and after scores with dates | `readReport()`, chosen fields only |
| `read_path` | `path` | Lesson titles and which are done | The read part of `lib/path/server.ts` |

**Never returned:** name, email, CV or CV quotes, test questions and answers, reflections, chats, interview results.

**Watch out for**

- The readiness score is put together in the browser today ([use-readiness.ts](../../../lib/use-readiness.ts)). Make one shared function for the screen and the tool, so they can't show different numbers.
- `pathFor()` starts AI lesson writing. The tool must not call it, or an AI app could use up our free AI limit.
- `readReport()` also returns the learner's name, and a skill's `evidence` can quote the CV. Pick fields one by one; never return a whole row.

### One learner never sees another's data

- The learner is the `sub` of the checked token. No tool takes a learner, user or account as input.
- `admit()` in [access.ts](../../../lib/agent/access.ts) is the only way from a token to a learner. It looks for a connection by learner **and** app, because many learners use the same app.
- Each request gets its own server, made for that learner. Nothing is kept between requests, and no answer may be cached.
- An app's token does not work on `/api/agent-connections`, so an app can't give itself permissions.
- [The tests](../../../tests/integration/agent-access.test.mjs) use two learners with the same app, also at the same moment. Three leaks were put into a copy of the code on purpose, and the tests found each one.

### Checks on every call

1. The token is valid: signature, exact issuer, and made for our address. All Neon branches share signing keys, so the signature alone is not enough. If not: 401 with the address of our sign-in details
2. The learner comes from the token, never from what the AI app sends
3. The account is open and the age is confirmed, as in [requireLearner()](../../../lib/profile/access.ts)
4. The connection exists and is not removed
5. It has the permission for this tool
6. No more than 30 calls a minute, counted in the database
7. No test is open (`hasOpenTest()`)

Checks 3 to 7 answer with a clear tool error, not 401. A 401 would send the app back to sign-in again and again.

## Build steps

- [ ] **1. Try the real sign-in** on a Neon test branch. The owner chose to build first and test this later (27 Dec 2026). Find out:
  - Is `sub` in the token the same ID as `authUserId` in our database? If not, every call is refused and no data leaks, but nothing works
  - Does the session made through our `/api/auth` proxy work in Neon's OAuth flow?
  - With DCR on, does Neon's metadata offer everything at once: CIMD, `none` as a sign-in method for apps, S256 and a `registration_endpoint`?
  - Do Claude and ChatGPT still choose CIMD when DCR is on too?
  - Do apps that register themselves count towards Neon's limit of 100 clients? Can we list and delete old ones?
  - Does Gemini CLI connect with only our address, and ask for a token for it? Neon's other tokens can't be checked
  - After "Remove", does reconnecting show our consent page again?
- [x] **2. Stop the false claims:** take the made-up log, address and switches off [the page](../../../app/(learner)/agent-access/view.tsx) and show "Not available yet". This can be released on its own
- [x] **3. Tables and rules:** the migration, the seven checks, data download, clean-up in a daily job. Closing the account removes every connection
- [x] **4. Sign-in and consent pages** (not tried with Neon yet)**:** `/connect/sign-in` and `/connect/consent`
  - `/sign-in` can't be used: it sends signed-in learners to `/chat`, which would break the flow
  - Save the connection from the signed-in session, just before telling Neon "yes"
  - A learner without a profile gets a link to onboarding, and then connects the app again
- [x] **5. Server and first tools:** `/api/mcp`, `/.well-known/oauth-protected-resource/api/mcp`, then all five tools. All behind a setting that is off
- [x] **6. Real `/agent-access` page:** one address to copy, where to paste it in each app, connected apps, recent calls, "Remove" and "Allow again"
- [ ] **7. Test and release:** MCP Inspector, then Claude, ChatGPT, Gemini CLI and one other app. The Gemini app needs a tester in the US; until then, call it "not tested". See [the release order](#release-order). Update the privacy page, [S2](../../compliance/s2-gdpr.md), [S5](../../compliance/s5-owasp-asvs.md), `/docs` and [user-flow.md](../../product/user-flow.md). Link the page from Settings and turn the setting on
- [ ] **8. After the release:** ask for a place in the Claude and ChatGPT directories. Read their rules first; we have not

### Release order

1. Run `npm run db:deploy` on the database **before** the code goes live, also while the setting is off. Closing an account and downloading data use the new tables, and fail without them. The migration is `20261227090000_agent_access`.
2. In Neon Auth, switch on the OAuth server for the branch: login page `<our site>/connect/sign-in`, consent page `<our site>/connect/consent`, MCP server `<our site>/api/mcp`, with CIMD and DCR on. Our site must be a trusted domain.
3. Check that `NEXT_PUBLIC_SITE_URL` is the real address. Tokens work only for exactly that address.
4. Set `AGENT_ACCESS=on` and deploy again.

## Risks

- **The AI app may keep or share what it read.** We can't stop this. Say it on the consent page, before "Allow".
- **A false app with a trusted name:** with DCR, anyone can register an app and call it "Claude". It can read nothing until a learner allows it. Always show the return address next to the name, say that we have not checked the app, and warn when the address is on the learner's own computer.
- **Too many registered apps:** if they fill Neon's limit or are misused, switch DCR off. Claude and ChatGPT should keep working through CIMD; Gemini could no longer make new connections.
- **Gemini app links may break:** Neon changes the refresh token at each use, and Google advises against that. The learner would have to connect again.
- **Neon's OAuth server and `@neon/oauth` are in beta.** The setting turns our side off at once.
- **Hidden instructions in the data:** return no text that the learner wrote.
- **Help during a test:** the tools stop, but the AI app itself still works in another window. This plan doesn't change that.
- **The apps' rules change often.** Check the table again before step 7.

## Decisions for the owner

1. **Switch on DCR?** Decided on 26 Dec 2026: yes, for one setup. On the live site only after step 1 passes.
2. **Which plan can we test ChatGPT with?** Business is the safe choice. First see if a Plus or Pro account shows "Add custom MCP server".
3. **How long do we keep calls?** Recommended: 30 days.
4. **Does a connection end by itself?** Recommended: after 90 days without use.
5. **Free or paid?** Recommended: free for now.

## Done when

- [ ] Claude, ChatGPT, Gemini CLI and one other app connect with the same address and no setup of their own on our side, and read the same score that `/readiness` shows
- [ ] A connection without the `skills` permission is refused by `read_skills`, and the log shows it
- [ ] A made-up or ended token, or one from another Neon branch, gets 401
- [ ] The consent page shows the return address and "not checked by us" for an app that registered itself
- [ ] "Remove" works on the next call, and "Allow again" brings the app back
- [ ] Closing the account stops every connection, and reopening does not bring them back
- [ ] Every tool refuses during a test, and the 31st call in a minute is refused
- [ ] A test proves that no tool returns anything from the "Never returned" list
- [ ] `read_path` starts no AI request
- [ ] Deleting the learner's data removes connections and calls, and the download includes them
- [ ] The page has no made-up rows
