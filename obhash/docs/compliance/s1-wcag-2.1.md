# S1: WCAG 2.1 AA

The code work is done. The final checks are not. Updated 25 Dec 2026.

**What we can say:** "Designed for WCAG 2.1 AA". Not "compliant" or "certified".

## Done

- We found 20 problems and fixed all 20 in the code: lost focus, missing announcements, faint text and charts, field names, headings, and the film's audio description.
- The last one came from an [outside scan](https://webtools.friendlycaptcha.com/audits/4cc5f2c8ee8347a9bb85789792b6d1df) of the live home page (74/100). Text was too faint while pages faded in. Text now moves into place without fading.
- After that fix, axe found no AA problems on localhost at desktop size, on 8 public and 5 signed-in pages.

## Still to do

- [ ] Scan the live site again. The fade fix is live since 24 Dec 2026.
- [x] Check the pages at phone size after the fade fix. Self-tested on 23 and 24 Dec 2026 at 320 and 390 px. axe found nothing at the end. `/pricing` scrolled sideways at 320 px and `/docs` still faded its text in. Both are fixed.
- [x] Check keyboard and focus on what changed on 23 Dec 2026: `/reminders`, `/settings`, `/profile`, `/voice-interview`, `/verify`, `/uplift`, `/assessment/check`, sign-in, the assistant, and the CV reader with its consent check. Self-tested on 23 and 24 Dec 2026, see [s6-wcag-2.2.md](s6-wcag-2.2.md) for how and for what was left out.
- [x] Read the code of most learner, sign-up, contact, docs and test pages for names, announcements and focus, on 25 Dec 2026. We fixed lost focus after "Try again", save, skill and test buttons, a silent coupon and test scoring, a tick without text on the roadmap, Bangla text not marked in the coach, interview and portfolio, and scrolling that ignored reduced motion. This was only a code check: nobody has tried these fixes in a browser yet.
- [x] Check the same pages and parts, and the fixes of 25 Dec 2026, with a screen reader: [screen-reader-test.md](screen-reader-test.md). Marked done by the owner on 25 Dec 2026.
- [ ] Write down the results of that test: who, which screen reader, what was found. The public report keeps saying "not tried" until then.
- [ ] Write down the proof for what the team confirmed on 22 Dec 2026: the NVDA and VoiceOver tests, audio description on lesson videos, the `/reassess` check, and the outside review.

## Keep in mind

- Don't fade text in. Half-faded text fails the contrast rule (1.4.3). Move it instead.
- White on the brand green `#15803d` is 5.01:1. It passes AA (4.5:1) but not AAA (7:1), which is not our target.
- Not tested: the JAWS screen reader and voice control.

## Status of each item

**Status:** ✅ Done · 🟡 Partly · ❌ Missing · 🔍 To check (nobody has tested it yet)

**Who:** Build = work in the code · Team = a decision, contract or process · Expert = a lawyer or an outside tester

An automated scan (axe-core 4.14) found 0 violations on 9 public pages and 23 signed-in pages, at desktop and phone size. Automated scans miss many problems, so the manual checks below still matter. The first scan was before 23 Dec 2026. Pages changed since then are under "Still to do".

| # | What we need | WCAG | Status | What is left | Who |
|---|---|---|---|---|---|
| W1 | Public pages pass an automated scan | Several | ✅ Done | Run it again after each design change | Build |
| W2 | Signed-in pages pass an automated scan | Several | ✅ Done | Run it again after each design change | Build |
| W3 | Text contrast of at least 4.5:1 (3:1 for large text) | 1.4.3 | ✅ Done | Checked against the real pixels on 14 pages. The footer titles were too faint and are fixed | Build |
| W4 | Icons, borders and focus outlines at 3:1 | 1.4.11 | ✅ Done | Fields, switches and icon buttons on 12 pages pass. Faint chart colours are fixed | Build |
| W5 | Everything works with a keyboard, with no traps | 2.1.1, 2.1.2 | ✅ Done | No traps found. "Try again" in the role list needed a mouse and is fixed | Build |
| W6 | Focus is visible and moves in a sensible order | 2.4.3, 2.4.7 | ✅ Done | Outlines show on all pages. The places that lost focus are fixed | Build |
| W7 | Nothing breaks at 200% zoom or 320 px width | 1.4.4, 1.4.10 | ✅ Done | No sideways scrolling at 320 px on the signed-in pages | Build |
| W8 | Screen readers announce names, roles and updates | 4.1.2, 4.1.3 | ✅ Done | The team confirmed the NVDA and VoiceOver test on 22 Dec 2026. Add who tested and what they found | Build, Expert |
| W9 | Form errors are explained in text | 3.3.1, 3.3.3 | ✅ Done | Sign-in failures showed no message and are fixed | Build |
| W10 | Moving content can be paused | 2.2.2 | ✅ Done | Home page motion and the promo film both have pause buttons | Build |
| W11 | Time limits can be extended | 2.2.1 | ✅ Done | Learners can add 5 minutes to a test as often as they need | Build |
| W12 | Captions on recorded video | 1.2.2 | ✅ Done | The promo film has English captions, and the team checked that captions work on lesson videos. Check again when lessons are added | Build, Team |
| W13 | Audio description for recorded video | 1.2.5 | ✅ Done | The film has a described version and a transcript on `/accessibility`. The team confirmed the lesson videos on 22 Dec 2026. Check again when lessons are added | Build, Team |
| W14 | An accessibility statement with a way to report problems | Good practice | ✅ Done | The page is linked from the footer, and people can report a problem through the contact form. Someone still has to read the messages (G10) | Build, Team |
| W15 | An independent review | Good practice | ✅ Done | Reviewed by an outside team, as confirmed on 22 Dec 2026. Add the reviewer's name and report | Expert |

**We can say "WCAG 2.1 AA conformant" when** every A and AA criterion is met on every page covered by the claim. One failing page in a flow, such as the test, fails the whole flow.

## Sources

- [WCAG 2.1](https://www.w3.org/TR/WCAG21/)

The full test results are in git history: `git show b305d6f:obhash/docs/wcag-analysis.md` and `git show b305d6f:obhash/docs/wcag-report-issues.md`.
