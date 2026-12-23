# S9: SOC 2

**Status:** 🟡 Partly. The rules are written and the automatic checks are built. The steps only a person can do are open. Updated 23 Dec 2026.

**What this is:** our own control programme, built on the SOC 2 criteria. We have no outside auditor, so our own assessment is final. We follow the standard to protect people's data, not to get a report.

**What we can say:** "We run our own security controls, based on the SOC 2 criteria." Never say that we have a SOC 2 report, are certified or are compliant. Only an independent CPA firm can write a SOC 2 report.

**Type 2** means that the controls also worked over a period, usually 3 to 12 months. **Our period starts on 23 Dec 2026.** The first review is on 23 Mar 2027 and the period ends on 22 Jun 2027. Until then we can only say that it is running.

**The repository is public.** Never write secrets, personal data, access lists or the details of an open weakness here. Those go in the project owner's private notes.

## Scope

The OBHASH web app, its database, sign-in, file storage, AI requests, daily jobs, code and hosting.

| Part of SOC 2 | Covered? | Why |
|---|---|---|
| Security (CC1 to CC9) | Yes | Always required |
| Confidentiality | Yes | We hold CVs, test answers and chats |
| Privacy | Yes, through [S2](s2-gdpr.md) | We hold personal data, some of it from people aged 16 and 17. The privacy work is recorded there and not repeated here |
| Availability | No | We promise no uptime. Backups are still covered below |
| Processing integrity | No | Not promised. How a score is questioned is in S2, record 5 |

## Controls

✅ Works today · 🟡 Partly · ❌ Open. "Works today" is what we saw on 23 Dec 2026. Only the records can show that it keeps working.

| Criteria | Control | Status | Evidence |
|---|---|---|---|
| CC1 Control environment | The project owner is responsible for security. Roles and rules are written down | 🟡 Backup roles are empty | This file, S2 record 2 |
| CC2 Communication | Rules are in the repository. People can report a problem | 🟡 | This file, the contact page, [S4](s4-security-page.md) |
| CC3 Risk assessment | Risks are listed and reviewed every 3 months | 🟡 First review done | "Risks" below, S2 record 3 |
| CC4 Monitoring | Automatic checks on every change and every Monday | 🟡 Built. Starts when it is on GitHub, and the Monday run when it is on `main` | `.github/workflows/checks.yml`, [evidence](evidence) |
| CC5 Control activities | This table is compared with the real system every 3 months | 🟡 First check done | This file |
| CC6 Access: people | Two-step sign-in, access lists, least access | ❌ | Needs a person, see "Open" |
| CC6 Access: learners | Every private route takes the user from the session. Each person reaches only their own data. Closed accounts and people without a confirmed age are refused where it matters | ✅ | Route review of 23 Dec 2026 |
| CC6 Access: jobs | Daily jobs and background calls need a secret or a signature, compared in constant time | ✅ | `lib/cron.ts`, `lib/assessment/background.ts` |
| CC6 Files | CV files are private. The type is read from the file itself. Size and number are limited | ✅ | `app/api/cv/file/route.ts` |
| CC6 Data in transit | HTTPS, enforced by a header. Browser protection headers are set | ✅ | `next.config.ts`, checked in each record |
| CC6 Secrets | Secrets are only in the environment settings. Each run looks for them in the code | ✅ | `scripts/soc2-evidence.mjs` |
| CC7 Input and limits | Input is checked and limited in size. Costly routes have a limit per minute | 🟡 The limit is light: each server counts for itself | `lib/request.ts` |
| CC7 Logs | Errors are logged by type, without CV, chat or profile text | ✅ | Log review of 23 Dec 2026 |
| CC7 Alerts | Someone is told when a job fails or errors rise | ❌ | None yet |
| CC7 Incidents | Written plan | 🟡 Never practised | Policy 3, S2 record 2 |
| CC7 Weak packages | Checked on every run. Update proposals every week | 🟡 Built. Starts when it is on GitHub | `.github/dependabot.yml` |
| CC8 Changes | Type check, lint and our own tests run on every change | 🟡 GitHub does not yet block a change that fails | Policy 2 |
| CC9 Suppliers | List of suppliers and what they handle | 🟡 No contracts recorded | S2 record 1 and G13 |
| CC9 Recovery | Backups and a restore test | ❌ Never tested | Policy 4 |
| Confidentiality | Data is deleted on request. Private details are removed before AI gets a text, where we find them | 🟡 | S2 (G8, G11, G12), `npm run check:private` |
| Privacy | See the 20 items | 🟡 | [S2](s2-gdpr.md) |

## Policies

They apply to everyone who works on OBHASH, from 23 Dec 2026. The project owner approves exceptions and writes down the reason and an end date.

### 1. Access

1. Give the least access that the work needs. One account per person, never shared.
2. Two-step sign-in is required for GitHub, Vercel, Neon, Google and the domain account.
3. Secrets live only in Vercel and in a local `.env`. Never put them in code, chat, screenshots or logs.
4. Change a secret when it may have leaked, and when someone who knew it leaves.
5. Look at real learner data only to fix a fault or answer a request. Never copy it to another place.
6. Review all access every 3 months. Remove what nobody needs.

### 2. Code changes

1. Work on a branch. The checks must pass before it goes to `main`.
2. A second person reviews changes to sign-in, access checks, personal data, secrets or the database. If there is no second person, the author waits, reads the whole change again and says so in the pull request.
3. Database changes are migration files. Make a Neon backup branch first. `prisma.config.ts` stops risky commands on a database that is not local.
4. Never test with real learner data.
5. If a release breaks something, go back to the last good one in Vercel first, then fix it.
6. Weak packages: fix critical ones in 7 days and high ones in 30. If one cannot be fixed or does not affect us, accept it with a reason and an end date in `scripts/soc2-evidence.mjs`. After that date the check fails again.

### 3. Incidents

An incident is anything that harms, or could harm, our data or service. For personal data, also follow the breach plan in [S2](s2-gdpr.md), record 2, with its 72-hour rule.

| Level | Example | Start work |
|---|---|---|
| High | Data leaked, a secret is public, someone is in our accounts | At once |
| Medium | A weakness that nobody has used yet, a daily job that keeps failing | Within 2 working days |
| Low | A small fault with no risk to data | In normal work |

1. Write down the time and what was seen. Tell the project owner.
2. Stop the harm: change secrets, close the route or go back to an older release.
3. Save the logs before they expire.
4. Fix it, check the fix, and tell the people affected where the breach plan says so.
5. Within 2 weeks, write what happened, why, and what we changed.

### 4. Backups and restore

1. The database is backed up by Neon. The free plan keeps only 6 hours of history, so make a backup branch before every migration and at least once a month.
2. Code is in GitHub. CV files have no backup: a learner can upload the file again.
3. Test a restore every 6 months, into a new branch and never over the live database. Write down the date, how long it took and whether the data was complete.
4. Backups can hold deleted data for a time. Delete old backup branches after 30 days. After a restore, delete again what people had asked us to delete.

### 5. Suppliers

1. The list is in [S2](s2-gdpr.md), record 1. Add a supplier there before it gets any data.
2. Before we start: what data does it get, where is it kept, is there a data agreement, does it have a security report, and can we delete our data?
3. Review the list once a year and when a supplier has a breach.

### 6. Joiners and leavers

**Joining:** read this file and the breach plan, turn on two-step sign-in, get only the access needed, and write it on the access list.

**Leaving or changing work:** on the same day, remove access to GitHub, Vercel, Neon, Google and the domain account. Change the secrets the person knew. Delete local copies of `.env` and data. Write down the date.

## Calendar for the period

| When | What | Record |
|---|---|---|
| Every change, and every Monday | Automatic checks | GitHub keeps each record for 90 days |
| 1st of each month | Run `npm run evidence:soc2` and commit the file. Read the week's update proposals and failed runs. Make a backup branch. Check that both daily jobs ran | [evidence](evidence) |
| 23 Mar 2027 | Access review, risk review, compare the controls with the real system, review accepted packages | Date, role and result in the log below |
| By 23 Mar 2027 | First restore test and first breach practice | Log below |
| 22 Jun 2027 | Second review and end of the period. Decide what worked, what did not, and start the next period | Log below |
| Every year | Suppliers and policies | Log below |

A missed step stays missed. Write it down as missed. Never fill in or date a record back.

**GitHub stops scheduled runs** in a public repository after 60 days without activity. The monthly step catches that.

## Log

Add a line for each step a person did. Use roles, not names.

| Date | What | Who | Result |
|---|---|---|---|
| 23 Dec 2026 | Security review of every route in `app/api`, headers, logs, secrets and packages, done with an AI coding assistant | Build | Problems fixed in the code. The rest is under "Risks" and "Open". The project owner has not reviewed it yet |
| 23 Dec 2026 | First automatic record | Build | See [evidence](evidence) |

## Risks

Reviewed on 23 Dec 2026. Details of a weakness are not written here.

| Risk | Level | What we do |
|---|---|---|
| One account without two-step sign-in could open everything | High | Open. First step in the list below |
| We could not restore the data, or only after a long time | High | Open. Restore test |
| Test questions and answers become known, so a score proves less | High | Partly fixed. The project owner decides on the rest |
| AI companies may keep or train on what we send | High | Known, see S2 (G13) |
| Changes reach `main` without a check or a second reader | Medium | Checks are built. Turn on branch protection |
| A fault or attack goes unnoticed | Medium | Open. Alerts |
| Someone uses up our AI credit or shared AI limit | Medium | Limits per person and minute. Set a spending limit at the supplier |
| Scripts written inside pages are allowed by our content policy | Medium | Accepted for now, because the pages are built ahead of time. Review with [S5](s5-owasp-asvs.md) |
| Weak packages in developer tools | Low | Two are accepted until 23 Mar 2027, with reasons in each record |

## Open: only a person can do these

- [ ] Turn on two-step sign-in for GitHub, Vercel, Neon, Google and the domain account
- [ ] Write the access lists for those accounts, in private notes, and remove access nobody needs
- [ ] Protect `main` and `develop` on GitHub: a pull request and a passing "checks" run. Both were off on 23 Dec 2026
- [ ] Turn on GitHub's secret scanning and Dependabot alerts, or confirm that they are on
- [ ] Confirm in Neon which ways to sign in are on. We only use Google
- [ ] Set a spending limit for AI, and alerts for failed jobs and errors
- [ ] Do the restore test and the breach practice
- [ ] Collect supplier contracts and security reports (S2, G13)
- [ ] Name a backup for the project owner and fill the roles in the breach plan
- [ ] Put the monthly and 3-month dates in a calendar

## Checklist

| Done | Step | Who |
|---|---|---|
| ☑ | Decide the type: Type 2, checked by ourselves | Team |
| ☑ | Choose what it covers: security, confidentiality and privacy | Build |
| ☑ | Make one role responsible: the project owner | Build |
| ☐ | Finish the security check in [S5](s5-owasp-asvs.md). A first review is done and its fixes are in. The full list is not | Build |
| ☑ | Write our security rules | Build |
| ☐ | List who can reach each account, remove access nobody needs, turn on two-step sign-in | Team |
| ☐ | Collect the security reports and contracts of our suppliers | Team |
| ☐ | Practise the breach plan and a restore | Team, Build |
| ☐ | Keep proof that the rules are followed. The tool and first record exist. It needs the whole period | Team, Build |
| ☑ | Compare our rules with the SOC 2 criteria | Build |
| ☐ | Fix the gaps in "Controls" | Team, Build |
| ☐ | Finish the period on 22 Jun 2027 and write our own result | Team |
| – | Outside audit and report. Not planned. If a customer asks for one, only a CPA firm can do it | Team |

**Finished when** the period is over, every control is ✅ or has an accepted reason, and the records cover the whole period.

## Sources

- [AICPA: SOC services](https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2)
- [What SOC 2 is (Secureframe)](https://secureframe.com/hub/soc-2/what-is-soc-2)
- [Type 1 and Type 2 compared (Vanta)](https://www.vanta.com/collection/soc-2/soc-2-type-1-vs-type-2)
- [GitHub: scheduled workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule)
