# S6: WCAG 2.2 AA

**Status:** ✅ Done, 6 of 6 passed our own test. Tested 23 and 24 Dec 2026.

**Why it helps us:** the newer version of the accessibility standard. It adds 6 A and AA checks to WCAG 2.1. The 2.1 work is in [s1-wcag-2.1.md](s1-wcag-2.1.md).

**What we can say:** "Designed for WCAG 2.2 AA". Not "compliant", "conformant" or "certified".

## Checklist

| Done | Check | WCAG | Level | Result (self-tested, 23 and 24 Dec 2026) | Evidence |
|---|---|---|---|---|---|
| ☑ | The focused item is not fully hidden | 2.4.11 | AA | Pass after 3 fixes | We focused every control on each page, forwards and backwards, and checked whether anything covered it. We also pressed the real Tab key on 10 pages. Found and fixed: the assistant button hid the last link on `/dashboard` at 320 px, the open assistant panel hid items behind it with no way to close it from there (Escape now closes it from anywhere), and the "Add 5 minutes" bar hid answer options in a test on a phone |
| ☑ | Nothing needs dragging | 2.5.7 | AA | Pass, no fix needed | Dropping a CV file is the only drag action in the code. "Choose a file" does the same, checked in the browser. The order of skills on a role page changes with up and down buttons |
| ☑ | Targets are at least 24 by 24 px, or have enough space around them | 2.5.8 | AA | Pass, no fix needed | We measured every target, and axe `target-size` found nothing. Smaller targets pass by the spacing rule, by being links inside a sentence, or because the whole row with the label can be clicked. The dots on `/docs` are exactly 24 by 24 px |
| ☑ | Help is in the same place on every page | 3.2.6 | A | Pass, no fix needed | We compared the page order. Contact is in the footer, after the main content, on the public pages that share that footer. The assistant comes after the menu on all signed-in pages that have it. It is off during tests on purpose. `/docs` and `/sign-in` have no help link, which this rule allows |
| ☑ | People don't have to enter the same thing twice | 3.3.7 | A | Pass, no fix needed | Read in the code: onboarding takes the name from Google and fills in what the CV says, and Back or a refresh keeps the answers. Profile and CV builder start with saved details. A test keeps its answers. The contact form keeps its text when sending fails, and the browser can fill in name and email. We did not send any form |
| ☑ | Signing in needs no memory test or puzzle | 3.3.8 | AA | Pass, no fix needed | Sign-in is one Google button, with no password, code or puzzle of ours. The contact form has a hidden trap field for bots and no puzzle. Google's own pages are not ours and were not tested |

## How we tested

- In Chrome on Linux, on a local copy, at 320, 390 and 1280 px wide. The phone widths were a narrow frame on a computer, not a real phone.
- Public pages: `/`, `/pricing`, `/contact`, `/docs`, `/docs/architecture`, `/accessibility`, `/privacy`, `/terms`, `/verify`, `/sign-in`.
- Signed-in pages: all of them, with a real account in view-only use. These were shown with made-up data and no account, because the real account could not show them: onboarding, both tests while running, `/path`, `/coach`, the three interviews and the reminders form.
- axe-core with the WCAG 2.0, 2.1 and 2.2 A and AA rules found no problems at the end. Along the way it found one: the day buttons on `/reminders` had a name that did not contain the word on the button (2.5.3). Fixed.

## Not tested

- Real phones, Safari, Firefox, and screen readers for this round.
- The screens that ask for your age and for CV consent when you open the app, the delete and close-account pop-ups, a finished interview, and results after sending a form.
- `/verify/[id]` with a real result.

**Check again when** a page gets a new sticky bar, pop-up, drag action, small button, form or sign-in step. [s1-wcag-2.1.md](s1-wcag-2.1.md) still has open items for WCAG 2.1.

## Sources

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
