# S5: OWASP ASVS 5.0, level 1

**Status:** 🟡 Started. A first code review was done on 25 Dec 2026, see [below](#first-review-25-dec-2026). No area has been checked requirement by requirement yet, so no area is ticked.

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

Not reviewed: V6, V7, V10 and V12.

**Then:**

- [ ] Write down pass, fail or not applicable for each level 1 requirement.
- [ ] Fix the failures and test them again.
- [ ] Keep the results with the date and the name of the person who checked.

**Who:** Build.

**Finished when** every level 1 requirement passes or does not apply.

## Sources

- [OWASP ASVS](https://owasp.org/projects/asvs)
