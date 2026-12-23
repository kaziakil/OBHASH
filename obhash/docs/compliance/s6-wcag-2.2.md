# S6: WCAG 2.2 AA

**Status:** 🔍 To check, 0 of 6 finished. Updated 23 Dec 2026.

**Why it helps us:** the newer version of the accessibility standard. It adds 6 A and AA checks to WCAG 2.1. The 2.1 work is in [s1-wcag-2.1.md](s1-wcag-2.1.md).

**What we can say once it is finished:** "Designed for WCAG 2.2 AA"

## Checklist

| Done | Check | WCAG | Level | What to test in OBHASH | What we know today | Who |
|---|---|---|---|---|---|---|
| ☐ | The focused item is not fully hidden | 2.4.11 | AA | Tab through every page and check that the sticky header, the assistant panel and pop-ups never cover the focused item | Not tested | Build |
| ☐ | Nothing needs dragging | 2.5.7 | AA | Every drag action also works with a click or tap | The only drag action found in the code is dropping a CV file, and a file button does the same. Not tested on a page | Build |
| ☐ | Targets are at least 24 by 24 px, or have enough space around them | 2.5.8 | AA | Buttons, links and icons at desktop and phone size | axe found no problem on 8 public pages at desktop size. Signed-in pages and phone size are left | Build |
| ☐ | Help is in the same place on every page | 3.2.6 | A | Compare where the contact link and the assistant appear on public and signed-in pages | Not tested | Build |
| ☐ | People don't have to enter the same thing twice | 3.3.7 | A | Onboarding, profile, test and contact form | Not tested | Build |
| ☐ | Signing in needs no memory test or puzzle | 3.3.8 | AA | Google sign-in, and the bot check on the contact form | Sign-in is by Google. Not tested | Build |

**Finished when** all 6 pass on public and signed-in pages, and [s1-wcag-2.1.md](s1-wcag-2.1.md) has nothing left to do.

## Sources

- [WCAG 2.2](https://www.w3.org/TR/WCAG22/)
