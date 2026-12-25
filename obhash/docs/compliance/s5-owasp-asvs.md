# S5: OWASP ASVS 5.0, level 1

**Status:** 🟡 Partly. All 70 level 1 requirements have a [result](#result-for-each-requirement-25-dec-2026): 1 fails and 8 are with a supplier. A person has not checked them, so no area is ticked.

**Why it helps us:** a public list of security checks for web apps. It also covers part of the security work in [s2-gdpr.md](s2-gdpr.md) (G16).

**What we can say once it is finished:** "Security self-assessed against OWASP ASVS 5.0 level 1"

## Checklist

Tick an area only after every level 1 requirement in it has a result. "What we have" comes from our code and docs. It is not a pass.

| Done | Area | What to look at in OBHASH | What we have |
|---|---|---|---|
| ☐ | V1 Encoding and sanitization | Assistant replies, CV text, database queries | Not reviewed |
| ☐ | V2 Validation and business logic | Input checks on every API route, test timer, limits | Basic rate limits. A bot check on the contact form |
| ☐ | V3 Web frontend security | Security headers, content policy, cookies | Headers and a content policy are set. The policy allows inline scripts, so review that |
| ☐ | V4 API and web service | Every route in `app/api` | Not reviewed |
| ☐ | V5 File handling | CV upload: type, size, storage, download | CV files are in private storage |
| ☐ | V6 Authentication | Google sign-in through Neon Auth | Google sign-in |
| ☐ | V7 Session management | Session length, sign-out, closed accounts | A closed account is blocked on the server |
| ☐ | V8 Authorization | Each person can reach only their own data | CV reading and the assistant need sign-in, an open account and a confirmed age |
| ☐ | V9 Self-contained tokens | Signed cookies and tokens | The consent cookie is signed |
| ☐ | V10 OAuth and OIDC | Google sign-in settings | Not reviewed |
| ☐ | V11 Cryptography | How cookies are signed, random values | Not reviewed |
| ☐ | V12 Secure communication | HTTPS everywhere, also to the database and AI | Not reviewed |
| ☐ | V13 Configuration | Secrets, environment settings, debug output | The app signs in to Google Cloud without a stored key |
| ☐ | V14 Data protection | Private data in logs, caches and the browser | AI errors are logged without CV or chat text |
| ☐ | V15 Secure coding and architecture | Outdated packages, unused code | Not reviewed |
| ☐ | V16 Security logging and error handling | What is logged, what errors show to users | Not reviewed |
| ☐ | V17 WebRTC | Confirm that we don't use it, then mark it not applicable | Not reviewed |

## First review, 25 Dec 2026

Done by AI (Claude Code) on `develop`, by reading the code and sending signed-out requests to the local site. A person has not checked it. It is not a pass for any area.

| Area | What was checked | Result |
|---|---|---|
| V1 | Raw HTML and raw SQL in `app`, `lib`, `components` | One raw script, in `app/layout.tsx`: our own text. The unsafe SQL calls in `lib/bigquery/copy.ts` were read: values are passed as parameters, and what is put in the text is our own constants. No `eval` |
| V2 | Input checks on API routes | Routes that take a body check its shape and size |
| V3 | Headers on `/` | HSTS, content policy, no framing, no sniffing, referrer and permissions policy are sent. **Open:** the content policy allows inline scripts, because pages are prerendered |
| V4, V8 | 24 signed-out requests to private routes and job routes | Nothing was handed out: 401 for 22, 403 for the signed job call, 400 for a CV request without its details |
| V5 | CV files | The type comes from the first bytes, the limit is 4.5 MB, the path is checked against its owner |
| V8 | Tests and portfolio items by id | The code looks them up together with the signed-in learner. **Open:** not tried with two real accounts |
| V9, V11 | Consent cookies, job signatures, the daily job secret | HMAC-SHA256. The daily job secret is compared in constant time |
| V13 | Files in git | No `.env` or key file, now or in the history of `.env` |
| V14, V16 | Error logging in the routes that were read | Only the error type and code are logged |
| V15 | `npm audit --omit=dev` | 4 high findings, all under the `prisma` command line tool (`effect`, `mysql2`). We use Postgres, and the app does not call this tool while it runs. **Open:** update when Prisma 7 has a fix. The offered fix is a jump to version 8 |
| V17 | WebRTC | No peer connections in the code: does not apply |

## Result for each requirement, 25 Dec 2026

Checked by AI (Claude Code), mostly by reading the code. A person has not checked it, and little was tried signed in. **Supplier** means that only Neon or Google can show it. The fixes marked here are not released yet.

49 pass, 12 don't apply, 8 are with a supplier, 1 fails.

| ID | Result | Evidence |
|---|---|---|
| V1.2.1 | Pass | React escapes all text. The only raw script is our own fixed text (`app/layout.tsx`). Download names are cleaned before they go in a header (`lib/file-name.ts`). |
| V1.2.2 | Pass | Portfolio links must be https without sign-in details (`lib/portfolio/schema.ts`). Assistant links are app paths or https (`components/app/assistant-markdown.tsx`). Job links must be https on the source's host (`lib/jobs/import.ts`). Lesson links come from our own list. |
| V1.2.3 | Pass | JSON is made with `Response.json`. No script is built from user data. |
| V1.2.4 | Pass | Prisma, and raw SQL with bound values. The `Unsafe` calls in `lib/bigquery/copy.ts` put only our own constants in the text. |
| V1.2.5 | Pass | No code in `app`, `lib`, `components` or `store` starts a system command. |
| V1.3.1 | Not applicable | The app takes no HTML from users. Chat text is drawn as React elements, never as HTML. |
| V1.3.2 | Pass | No `eval` or `new Function` in our code. The content policy allows `unsafe-eval` only in development (`next.config.ts`). |
| V1.5.1 | Pass | XML is read only inside Word files, in the learner's own browser, by mammoth with xmldom, which does not load external entities. XFA forms are off for PDF (`lib/cv/extract-text.ts`). The server reads no XML. |
| V2.1.1 | Pass after a fix | The rules are now in one table: `docs/technical/input-rules.md` |
| V2.2.1 | Pass | Routes with a body check type, length, range and allowed values with zod. Ids in addresses are matched to a pattern, cut, or looked up. Tab switches and pastes are counted by the browser, so they are information only and never change the score. |
| V2.2.2 | Pass | The checks run in the routes on the server. CV text is cleaned again there (`app/api/cv/route.ts`). |
| V2.3.1 | Pass after a fix | `lib/assessment/session.ts`: the re-test needs a baseline and enough lessons, questions open one by one, and each test is taken once. Fixed: a test already handed in could still be given one more question. A lesson with a quick check needs that check first (`lib/path/server.ts`). |
| V3.2.1 | Pass | `next.config.ts`: content policy and `nosniff` on every path. `app/api/cv/file/route.ts`: a CV is sent as a download. `proxy.ts` (new) refuses API calls from other sites |
| V3.2.2 | Pass | React escapes text. The only raw HTML is our own fixed script in `app/layout.tsx` |
| V3.3.1 | Pass, fixed 25 Dec 2026 | Neon Auth cookies start with `__Secure-` and are always Secure (`@neon/auth/dist/server.js`). Our two CV cookies had no such prefix; now they do and are always Secure (`lib/cv/consent-proof.ts`). Read in code, not seen in a browser |
| V3.4.1 | Pass | `next.config.ts`: 2 years, on every path. Seen on the local site for a page and two API routes. The live site was not checked |
| V3.4.2 | Pass | No cross-origin sharing header is set in `app`, `lib` or `next.config.ts` |
| V3.5.1 | Pass, fixed 25 Dec 2026 | Before, only SameSite=Lax cookies protected us. `proxy.ts` (new) now checks `Sec-Fetch-Site`, or `Origin` in older browsers, on all of `/api`. Rules tried with 13 cases; the local site gave 403 to a cross-site GET and 200 to our own |
| V3.5.2 | Pass, fixed 25 Dec 2026 | We do not rely on preflight. `proxy.ts` refuses simple cross-site requests too |
| V3.5.3 | Pass, fixed 25 Dec 2026 | Clear changes use POST, PUT, PATCH or DELETE. Some GETs also do work: opening a role's test can start question writing, and opening a question assigns it. `proxy.ts` now refuses these from other sites. Daily job GETs need a secret (`lib/cron.ts`) |
| V4.1.1 | Pass | Seen on the local site: pages send `text/html; charset=utf-8`, API routes `application/json` (always UTF-8). `security.txt` and text CVs name UTF-8 in the code. Only a few addresses were requested. |
| V4.4.1 | Not applicable | Our code opens no WebSocket. |
| V5.2.1 | Pass | CV files: 4.5 MB, 10 uploads a minute, 20 files for each account (`app/api/cv/file/route.ts`, `lib/cv/storage.ts`). The server never unpacks them. The browser reads at most 10 PDF pages. |
| V5.2.2 | Pass after a fix | The server picks the type and the ending from the content, never from the name. Fixed: any zip file was kept as a Word file. Now it must hold the parts of a Word file (`app/api/cv/file/route.ts`). Tried signed in on 25 Dec 2026: a plain zip got 415, a file with Word parts was kept |
| V5.3.1 | Pass | Files are in private storage, not in a public folder. They are sent only as a download, with `nosniff`. |
| V5.3.2 | Pass | The path is made from a hash of the user id and a random ending. A path from the browser must match a strict pattern and belong to the account (`lib/cv/file-owner.ts`). Push addresses must be on a list of known hosts (`lib/reminders/server.ts`). |
| V6.1.1 | Not applicable | We have no passwords to guess. Google handles sign-in attempts |
| V6.2.1 | Not applicable | No passwords: `app/sign-in/page.tsx` offers Google only. `app/api/auth/[...path]/route.ts` now refuses sign-up, other sign-ins and password calls. The owner must confirm that email sign-in is off in Neon, because Neon's own address can be called directly |
| V6.2.2 | Not applicable | No passwords, see V6.2.1 |
| V6.2.3 | Not applicable | No passwords, see V6.2.1 |
| V6.2.4 | Not applicable | No passwords, see V6.2.1 |
| V6.2.5 | Not applicable | No passwords, see V6.2.1 |
| V6.2.6 | Not applicable | No password field in the app |
| V6.2.7 | Not applicable | No password field in the app |
| V6.2.8 | Not applicable | No passwords, see V6.2.1 |
| V6.3.1 | Supplier | Google protects its accounts, Neon limits its own sign-in calls. Neither was checked |
| V6.3.2 | Pass | No admin role or built-in user found in `app`, `lib` or the seed scripts. The user list in Neon was not opened |
| V6.4.1 | Not applicable | We give out no first passwords or codes |
| V6.4.2 | Pass | No hints or secret questions in the app |
| V7.2.1 | Pass | Private routes ask `auth.getSession()` on the server, which checks a signature or asks Neon |
| V7.2.2 | Pass | Neon Auth makes a session token per sign-in. No fixed key stands in for a user session |
| V7.2.3 | Supplier | Neon makes the session token. Its length and randomness cannot be seen in our code |
| V7.2.4 | Supplier | Neon makes a new session after Google sign-in. Whether it ends the old one was not checked |
| V7.4.1 | **Fail, smaller** | Sign-out ends the session at Neon and removes the cookies. A cookie copied before that works for up to 1 minute (it was 5), because the app trusts a signed copy of the session for that long (`lib/auth/server.ts`). To close it fully, ask Neon on every call |
| V7.4.2 | Pass | A closed account is refused on each request, on every device (`lib/profile/access.ts`, `app/api/profile/route.ts`). Its owner can still sign in to reopen, download or delete. Neon sessions on other devices are not ended |
| V8.1.1 | Pass after a fix | The main rule and its exceptions are now in `docs/planning/static-features/init.md` |
| V8.2.1 | Pass | All routes in `app/api` were read. There are no server actions and no admin role. Private routes need a session. Daily jobs need a secret, and the job hand-over a signature. Public by choice: skills, roles, contact, shared results. Settings inside Neon Auth were not checked. |
| V8.2.2 | Pass | Tests, interviews, work samples, reports, reminders and CV files are looked up with the signed-in user, and someone else's answers 404. The profile save takes only listed fields: scores and dates are set by the server. `npm run check:access-db` tries it with two made-up learners on 52 route calls (25 Dec 2026). Not tried with two real accounts. |
| V8.3.1 | Pass | The server decides access, the test clock, question and option order, daily limits and scores. The app's responses leave out answer keys. |
| V9.1.1 | Pass | Session copy: signature checked before use (`@neon/auth/dist/server.js`). CV cookies: HMAC checked in constant time (`lib/cv/consent-proof.ts`) |
| V9.1.2 | Pass | The session copy accepts HS256 only. The CV cookies have one fixed method |
| V9.1.3 | Pass | The key comes from our server settings, never from the token |
| V9.2.1 | Pass | The session copy has an end time that is checked. CV cookies are refused after 24 hours |
| V10.4.1 | Supplier | Google and Neon Auth are the authorization servers, we run none. The owner should check the return addresses in Google and the trusted domains in Neon |
| V10.4.2 | Supplier | Google issues the code, Neon uses it. It never reaches our code |
| V10.4.3 | Supplier | Google sets how long a code lives |
| V10.4.4 | Supplier | Google and Neon decide the allowed flows. Our code only starts the Google sign-in |
| V10.4.5 | Supplier | Our code gets no Google refresh token |
| V11.3.1 | Pass | Our code does no encryption of its own, so no weak mode is used |
| V11.3.2 | Pass | Same as V11.3.1. Reminder messages are encrypted by the `web-push` package, which was not read |
| V11.4.1 | Pass | Only SHA-256 and HMAC-SHA256 in `lib`. No MD5 or SHA-1. `Math.random` only shuffles, picks and sets waiting times |
| V12.1.1 | Pass | Tested on the live site, 25 Dec 2026: only TLS 1.2 and 1.3 connect |
| V12.2.1 | Pass | Tested on the live site, 25 Dec 2026: http goes to https, and HSTS is sent |
| V12.2.2 | Pass | Tested on the live site, 25 Dec 2026: the certificate is valid and publicly trusted |
| V13.4.1 | Pass | Tested on the live site, 25 Dec 2026: `.git/config`, `.git/HEAD` and `.env` answer 404 |
| V14.2.1 | Pass | Private text goes in the body. The CV address holds a hashed folder and a random file name, and works only for its owner. A shared result's link is secret on purpose and is not passed on (`next.config.ts`). Google sign-in returns with a verifier in the address, which also needs a cookie |
| V14.3.1 | Pass, fixed 25 Dec 2026 | Sign-out clears the saved profile, chat and CV edits, then loads the page anew (`components/auth/your-data.tsx`). Onboarding answers could stay when Neon could not be reached; now they are cleared too. The service worker keeps no cache. Read in code, not tried signed in |
| V15.1.1 | Pass after a fix | `docs/compliance/s9-soc-2.md`, policy 2: 7 days for critical, 30 for high, 90 for medium, and every 3 months for low ones and normal updates. The owner can change them |
| V15.2.1 | Pass, with accepted risks | The 4 high findings of 25 Dec 2026 come from 2 weaknesses under the `prisma` tool, accepted until 23 Mar 2027 with reasons (`scripts/soc2-evidence.mjs`). The audit was not run again here |
| V15.3.1 | Pass | Tests, interviews, coach tasks and lesson checks are sent without their answers (`present` in `lib/assessment/session.ts` and `lib/interview/session.ts`, `coachTask`, `quizForLearner`). A shared result picks its fields (`lib/uplift/public.ts`). Not every route's fields were read |

**Then:**

- [x] Write down pass, fail or not applicable for each level 1 requirement.
- [ ] Decide on V7.4.1: accept the last minute, or ask Neon on every call.
- [ ] Try the fixes signed in, and have a person check the results.
- [ ] Confirm the supplier rows in the Neon and Google settings.

**Who:** Build.

**Finished when** every level 1 requirement passes or does not apply.

## Sources

- [OWASP ASVS](https://owasp.org/projects/asvs)
