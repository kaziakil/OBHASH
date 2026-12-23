# S4: Security page and security.txt

**Status:** ❌ Missing. Neither exists in the code. Updated 23 Dec 2026.

**Why it helps us:** people who find a security problem need to know where to report it.

**What we can say once it is finished:** a "Report a vulnerability" link

## Checklist

| Done | Step | Who |
|---|---|---|
| ☐ | Choose an inbox for security reports, and name who reads it and a backup | Team |
| ☐ | Decide how fast we answer, such as within 3 working days | Team |
| ☐ | Write a `/security` page: how to report, what to include, what is in scope, what not to do, and when we answer | Build, Team |
| ☐ | Say on the page that we won't take legal action against people who report in good faith. Ask the lawyer to check the wording | Team, Expert |
| ☐ | Add `/.well-known/security.txt` with `Contact` and `Expires`, which are both required | Build |
| ☐ | Link the page from the footer and from `security.txt` | Build |
| ☐ | Connect reports to the breach plan in [s2-gdpr.md](s2-gdpr.md), record 2 | Team |
| ☐ | Send a test report and check that someone answers | Team |
| ☐ | Set a reminder to renew `security.txt` before it expires | Team |

**Finished when** both are live and a test report was answered.

## Sources

- [RFC 9116: security.txt](https://www.rfc-editor.org/rfc/rfc9116)
