# S7: Accessibility report (VPAT)

**Status:** 🟡 Live since 24 Dec 2026, self-assessed. Two kinds of proof are missing: a written screen reader record and an outside reader. Updated 25 Dec 2026.

**Why it helps us:** universities and large buyers often ask for an Accessibility Conformance Report, which is a filled-in VPAT.

**What we can say:** "Self-assessed accessibility report available". Not "compliant", "conformant", "certified" or "independently checked".

The report is at `/accessibility/report`. The answers are in `app/accessibility/report/criteria.ts`.

## Checklist

| Done | Step | Who | Evidence or what is left |
|---|---|---|---|
| ☐ | Finish the open items in [s1-wcag-2.1.md](s1-wcag-2.1.md) | Build, Team | Open: scan the live site, test with a screen reader, and write down the team's proof. The report says so |
| ☑ | Decide whether to report on WCAG 2.1 or 2.2 | Team | WCAG 2.2, levels A and AA. [S6](s6-wcag-2.2.md) is done |
| ☑ | Use the newest WCAG edition of the VPAT template | Build | The page follows the structure of VPAT 2.5, WCAG edition. We did not download or fill in the official form |
| ☑ | Fill in the product name, version, date, contact and how we tested | Build | At the top of the page. The contact is the `/contact` page |
| ☑ | Give each A and AA criterion one answer | Build | 55 rows: 31 A and 24 AA. A script compared the numbers, names and levels with the W3C text. Each is there once |
| ☑ | Explain every answer that is not "Supports" | Build | Every row has a remark |
| ☐ | Attach proof: who tested with NVDA and VoiceOver | Team | Open. The team confirmed the tests on 22 Dec 2026 without a written record. The report says exactly that. The steps are in [screen-reader-test.md](screen-reader-test.md) |
| – | Attach proof: the outside review | Team | Not planned, self-assessed |
| – | Have someone who did not write it read it | Expert | Not planned, self-assessed |
| ☑ | Publish it and link it from `/accessibility` | Build | Linked under "Known limits". Live since 24 Dec 2026 |
| ☑ | Set a date to update it | Team | After each big release, as the page says |

## Answers

| Answer | A | AA | Total |
|---|---|---|---|
| Supports | 25 | 19 | 44 |
| Partially Supports | 3 | 3 | 6 |
| Does Not Support | 0 | 0 | 0 |
| Not Applicable | 3 | 2 | 5 |

What is not good enough yet:

| WCAG | Why it is "Partially Supports" |
|---|---|
| 1.2.2 | The learner's own interview recording plays back without captions. The check of lesson videos has no written record |
| 2.2.1 | A video interview recording stops after 2 minutes. It can't be extended, only recorded again or typed |
| 2.4.3 | Focus was not tested after every pop-up, such as deleting data or closing an account |
| 2.4.5 | No page links to `/agent-access` |
| 3.1.2 | Assistant replies in languages other than English and Bangla are not marked |
| 4.1.3 | Messages changed from 23 to 25 Dec 2026 were not heard with a screen reader |

## Tested for this report

In Chrome on Linux, on a local copy, 24 Dec 2026:

- axe-core 4.14, A and AA rules for WCAG 2.0, 2.1 and 2.2, at 320, 390 and 1280 px: `/responsible-ai`, `/security`, `/contact?topic=security`, `/accessibility`, `/accessibility/report` and the home page. No violations at the end.
- The same rules at 320 and 1280 px on 8 signed-in pages, and on the assistant with its "AI can be wrong" notice. No violations.
- The real Tab key on the new public pages, the report and the home page.
- The coach page when it locks, opens again and fails to check. The interviews from the first question to the end, with made-up data.
- The film, frame by frame, for flashes, with our own script.

Found and fixed: lost focus in the voice, video and text interviews, on the coach page and in the docs. An empty Tab stop before six home page and header buttons. Answered test questions shown only by a light tint. "Change" and "Status" missing from the uplift table on phones. Faint section dots and silent search in the docs. A tick without text in the video interview. Bangla text not marked as Bangla.

On 25 Dec 2026 we also read the code of most learner and public pages and fixed what we found, listed in [s1-wcag-2.1.md](s1-wcag-2.1.md). Those fixes were not tried in a browser.

## Not tested

JAWS, voice control, real phones, any screen reader on the changes of 23 to 25 Dec 2026, lesson pages on other websites, the pop-ups for deleting data and closing an account, and `/verify/[id]` with a real result.

**Check again when** a big release goes out, or when a row in the report stops being true.

## Sources

- [How to create an accessibility report with a VPAT (Section508.gov)](https://www.section508.gov/sell/how-to-create-acr-with-vpat/)
- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
