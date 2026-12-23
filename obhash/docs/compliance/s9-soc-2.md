# S9: SOC 2

**Status:** ❌ Missing. Nothing has been started. Updated 23 Dec 2026.

**Why it helps us:** large companies, mostly in the US, often ask for a SOC 2 report before they buy. It is not a law. An independent CPA (accounting) firm checks how we protect customer data and writes the report, so we can't do it alone.

**What we can say once it is finished:** "SOC 2 Type 1 report available" or "SOC 2 Type 2 report available", whichever we have. Not "SOC 2 certified", because it is a report and not a certificate.

**When to start:** the audit costs money and takes months. Pay for it only when a customer asks. The steps before the audit are useful anyway.

## Two types

| Type | What the auditor checks |
|---|---|
| Type 1 | Our security rules are well designed, on one date |
| Type 2 | The rules also worked over a period, usually 3 to 12 months |

## Checklist

| Done | Step | Who |
|---|---|---|
| ☐ | Decide whether we need it now, and whether customers want Type 1 or Type 2 | Team |
| ☐ | Choose what the report covers. Security is required. Availability, processing integrity, confidentiality and privacy are optional | Team |
| ☐ | Name one person who is responsible for it | Team |
| ☐ | Finish the security check in [S5](s5-owasp-asvs.md) and fix what fails | Build |
| ☐ | Write our security rules: access, code changes, incidents, backups, suppliers, and people joining or leaving | Team, Build |
| ☐ | List who can reach the database, hosting, code and AI accounts. Remove access nobody needs and turn on two-step sign-in | Team, Build |
| ☐ | Collect the security reports and contracts of our suppliers. This overlaps with G13 in [S2](s2-gdpr.md) | Team |
| ☐ | Practise the breach plan in [S2](s2-gdpr.md) and a restore from backup, and keep the results | Team, Build |
| ☐ | Keep proof that the rules are followed, such as access reviews and code reviews | Team, Build |
| ☐ | Compare our rules with the SOC 2 criteria and fix the gaps | Team, Expert |
| ☐ | Get quotes from CPA firms, check their reputation, and choose one | Team |
| ☐ | Complete the audit and get the report | Expert, Team |

**Finished when** we have the auditor's report. Customers usually expect a recent one, so plan to repeat it.

## Sources

- [AICPA: SOC services](https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2)
- [What SOC 2 is (Secureframe)](https://secureframe.com/hub/soc-2/what-is-soc-2)
- [Type 1 and Type 2 compared (Vanta)](https://www.vanta.com/collection/soc-2/soc-2-type-1-vs-type-2)
