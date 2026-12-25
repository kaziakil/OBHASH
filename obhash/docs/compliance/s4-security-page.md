# S4: Security page and security.txt

**Status:** 🟡 Live since 24 Dec 2026: the page and `security.txt` both open on the live site. A test report, a backup person and a renewal reminder are still open. Updated 26 Dec 2026.

**Why it helps us:** people who find a security problem need to know where to report it.

**What we can say once it is finished:** a "Report a vulnerability" link

We checked this ourselves. We have no lawyer or outside auditor, so nobody outside the team has reviewed it.

## Checklist

| Done | Step | Who | Notes |
|---|---|---|---|
| ☐ | Choose an inbox for security reports, and name who reads it and a backup | Team | Inbox: the contact form, topic "Report a security problem". The project owner reads it. **No backup is named yet** |
| ☑ | Decide how fast we answer, such as within 3 working days | Team | We aim to reply within 3 working days. It is an aim, not a guarantee |
| ☑ | Write a `/security` page: how to report, what to include, what is in scope, what not to do, and when we answer | Build, Team | `app/security/page.tsx`. We checked each protection it lists against the code |
| ☑ | Say on the page that we won't take legal action against people who report in good faith | Team | Self-reviewed, no lawyer |
| ☑ | Add `/.well-known/security.txt` with `Contact` and `Expires`, which are both required | Build | `lib/security-txt.ts`. It also has `Canonical`, `Policy` and `Preferred-Languages` |
| ☑ | Link the page from the footer and from `security.txt` | Build | Both link to it |
| ☑ | Connect reports to the breach plan in [s2-gdpr.md](s2-gdpr.md), record 2 | Team | Record 2 says when a report starts the breach plan |
| ☐ | Send a test report and check that someone answers | Team | Not sent, because the form writes to the real database. We tested only that the form's rules accept the new topic and refuse unknown ones |
| ☐ | Set a reminder to renew `security.txt` before it expires | Team | It expires on 30 Nov 2027. `npm run check:security-txt` fails when fewer than 30 days are left, but nothing runs it by itself: the weekly GitHub checks are switched off ([S9](s9-soc-2.md), CC4). `npm run evidence:soc2`, run each month, includes it. Also put 31 Oct 2027 in a calendar |

**Finished when** both are live and a test report was answered.

## Good to know

- **The email alert is built, but off.** Set `RESEND_API_KEY`, `ALERT_EMAIL_TO` and `ALERT_EMAIL_FROM` on Vercel, release, then send a test report. A test email from a computer arrived on 25 Dec 2026. The email holds only the topic, and at most 5 are sent an hour for reports (1 for other messages). An alert can get lost, so still look in the database once a week. Until then, nothing tells us when a report arrives. To reply within 3 working days, the project owner has to look for the topic `security` every working day.
- **The live address must start with `https://`.** The links in `security.txt` use `NEXT_PUBLIC_SITE_URL`, or the Vercel production address if that is not set. Checked in the live file on 24 Dec 2026: all three links start with `https://obhash.mahmudunnabikajal.com`.
- **To renew:** check that the contact form works and `/security` is still true. Then move `EXPIRES` in `lib/security-txt.ts`, to less than a year ahead, and release.

## Sources

- [RFC 9116: security.txt](https://www.rfc-editor.org/rfc/rfc9116)
