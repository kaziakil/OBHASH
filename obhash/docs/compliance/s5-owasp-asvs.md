# S5: OWASP ASVS 5.0, level 1

**Status:** ❌ Missing. No area has been checked against the standard. Updated 23 Dec 2026.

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

**Then:**

- [ ] Write down pass, fail or not applicable for each level 1 requirement.
- [ ] Fix the failures and test them again.
- [ ] Keep the results with the date and the name of the person who checked.

**Who:** Build.

**Finished when** every level 1 requirement passes or does not apply.

## Sources

- [OWASP ASVS](https://owasp.org/projects/asvs)
