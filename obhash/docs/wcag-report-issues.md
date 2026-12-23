# Accessibility report: issues to fix

From the [Friendly Captcha scan](https://webtools.friendlycaptcha.com/audits/4cc5f2c8ee8347a9bb85789792b6d1df) of the live home page, 23 Dec 2026. Score: 74/100 (C). Level A passed. Level AA failed on one rule.

## Summary

| Issue | Type | Level | Elements | Status |
|---|---|---|---|---|
| 1. Text contrast below the minimum (1.4.3) | Failed | AA | 6 | Done |
| 2. Text contrast below the enhanced level (1.4.6) | Failed | AAA, not needed for AA | 66 | Done |
| 3. Minimum contrast the tool could not judge (1.4.3) | Manual check | AA | 61 | Done, checked by hand |
| 4. Enhanced contrast the tool could not judge (1.4.6) | Manual check | AAA | 3 | Done, checked by hand |

**Done** means fixed or checked on localhost in Chrome. The live site changes only after a deploy, so scan it again then.

**Cause of issues 1 and 2:** pages faded in when they opened, and some text faded in on scroll. The scan ran while the page was about 88% visible, so every colour looked paler than it is. Text now moves into place without fading.

**Last 8 rows of issue 2:** these were still under 7:1 after the fades were removed. The card grey is now `#525252` (7.49:1). The step labels in the readiness meter are now `#d4d4d4` (at least 9:1) and are no longer dimmed.

**Not AAA overall:** the scan on localhost finds other text under 7:1 that this report did not list, mostly white on the brand green `#15803d` (5.01:1). It passes AA. Meeting AAA would mean changing the brand green.

**Issue 3 by hand:** the lowest contrast is 3.3:1, at the light end of the green gradient headings. They are large text, which needs 3:1. The smallest text is at least 4.5:1.

**Issue 4 by hand:** two one-letter words and a decorative square. The words use the same colours as the words around them.

## Issue 1: minimum contrast (AA)

| # | Text | Where | What the report says | Status |
|---|---|---|---|---|
| 1 | Get your gap report → | `.sc.g2 > div:nth-child(1) > a[href$="sign-in"]` | Element has insufficient color contrast of 3.99 (foreground color: #329055, background color: #ffffff, needs 4.5:1 | Done |
| 2 | 35 | `div[aria-hidden="true"] > div:nth-child(3) > div:nth-child(3) > b` | Element has insufficient color contrast of 4.05 (foreground color: #bd6827, background color: #ffffff, needs 4.5:1 | Done |
| 3 | 30 | `div:nth-child(3) > div:nth-child(4) > b` | Element has insufficient color contrast of 4.05 (foreground color: #bd6827, background color: #ffffff, needs 4.5:1 | Done |
| 4 | O*NET | `[data-mq="f"] > .mq-t[data-mqt="true"]:nth-child(1) > .lg:nth-child(1)` | Element has insufficient color contrast of 3.99 (foreground color: #ffffff, background color: #329055, needs 4.5:1 | Done |
| 5 | O*NET | `[data-mq="f"] > .mq-t[data-mqt="true"]:nth-child(1) > .lg:nth-child(6)` | Element has insufficient color contrast of 3.99 (foreground color: #ffffff, background color: #329055, needs 4.5:1 | Done |
| 6 | Internet banking | `[data-mq="r"] > .mq-t[data-mqt="true"]:nth-child(2) > .lg:nth-child(6)` | Element has insufficient color contrast of 3.99 (foreground color: #ffffff, background color: #329055, needs 4.5:1 | Done |

## Issue 2: enhanced contrast (AAA)

| # | Text | Where | What the report says | Status |
|---|---|---|---|---|
| 1 | Turn | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(1)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 2 | one | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(2)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 3 | CV | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(3)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 4 | into | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(4)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 5 | clear | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(6)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 6 | plan, | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(7)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 7 | with | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(8)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 8 | every | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(9)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 9 | gap | `say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(10)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 10 | ranked | `say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(11)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 11 | by | `say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(12)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 12 | 01 / 03 | `div:nth-child(1) > .sc.g2 > div:nth-child(1) > span` | Element has insufficient color contrast of 5.33 (foreground color: #33784d, background color: #ffffff, needs 7:1 | Done |
| 13 | Upload a PDF or Word file, or paste the text. Every skill we | `div:nth-child(1) > .sc.g2 > div:nth-child(1) > p` | Element has insufficient color contrast of 5.65 (foreground color: #676767, background color: #ffffff, needs 7:1 | Done |
| 14 | 12 skills found | `ld(2) > div[aria-hidden="true"] > div:nth-child(1) > span:nth-child(2)` | Element has insufficient color contrast of 5 (foreground color: #6d6d6d, background color: #fbfbfb, needs 7:1 | Done |
| 15 | “ Built monthly sales sheets for 4 regions ” | `.cv-row:nth-child(1) > span:nth-child(1)` | Element has insufficient color contrast of 5.46 (foreground color: #676767, background color: #fbfbfb, needs 7:1 | Done |
| 16 | Excel | `.cv-row:nth-child(1) > span:nth-child(2)` | Element has insufficient color contrast of 6.02 (foreground color: #316847, background color: #e0fcea, needs 7:1 | Done |
| 17 | “ Course: Business Statistics ” | `.cv-row:nth-child(2) > span:nth-child(1)` | Element has insufficient color contrast of 5.46 (foreground color: #676767, background color: #fbfbfb, needs 7:1 | Done |
| 18 | Statistics | `.cv-row:nth-child(2) > span:nth-child(2)` | Element has insufficient color contrast of 6.02 (foreground color: #316847, background color: #e0fcea, needs 7:1 | Done |
| 19 | “ Wrote the weekly team report ” | `.cv-row:nth-child(3) > span:nth-child(1)` | Element has insufficient color contrast of 5.46 (foreground color: #676767, background color: #fbfbfb, needs 7:1 | Done |
| 20 | Written communication | `.cv-row:nth-child(3) > span:nth-child(2)` | Element has insufficient color contrast of 6.02 (foreground color: #316847, background color: #e0fcea, needs 7:1 | Done |
| 21 | 02 / 03 | `div:nth-child(2) > .sc.g2 > div:nth-child(1) > span` | Element has insufficient color contrast of 5.33 (foreground color: #33784d, background color: #ffffff, needs 7:1 | Done |
| 22 | Search any job and see the skills it needs, grouped as core, | `div:nth-child(2) > .sc.g2 > div:nth-child(1) > p` | Element has insufficient color contrast of 5.65 (foreground color: #676767, background color: #ffffff, needs 7:1 | Done |
| 23 | Skills for this role | `ld(2) > div[aria-hidden="true"] > div:nth-child(1) > span:nth-child(2)` | Element has insufficient color contrast of 5 (foreground color: #6d6d6d, background color: #fbfbfb, needs 7:1 | Done |
| 24 | Core | `dden="true"] > div:nth-child(2) > div:nth-child(1) > span:nth-child(3)` | Element has insufficient color contrast of 5.46 (foreground color: #676767, background color: #fbfbfb, needs 7:1 | Done |
| 25 | Core | `dden="true"] > div:nth-child(2) > div:nth-child(2) > span:nth-child(3)` | Element has insufficient color contrast of 5.46 (foreground color: #676767, background color: #fbfbfb, needs 7:1 | Done |
| 26 | Important | `dden="true"] > div:nth-child(2) > div:nth-child(3) > span:nth-child(3)` | Element has insufficient color contrast of 5.46 (foreground color: #676767, background color: #fbfbfb, needs 7:1 | Done |
| 27 | Important | `dden="true"] > div:nth-child(2) > div:nth-child(4) > span:nth-child(3)` | Element has insufficient color contrast of 5.46 (foreground color: #676767, background color: #fbfbfb, needs 7:1 | Done |
| 28 | Useful | `div:nth-child(5) > span:nth-child(3)` | Element has insufficient color contrast of 5.46 (foreground color: #676767, background color: #fbfbfb, needs 7:1 | Done |
| 29 | ■ Missing from your CV | `ld(2) > div[aria-hidden="true"] > div:nth-child(3) > span:nth-child(1)` | Element has insufficient color contrast of 5 (foreground color: #6d6d6d, background color: #fbfbfb, needs 7:1 | Done |
| 30 | Source: O*NET 31.1, sample | `div[aria-hidden="true"] > div:nth-child(3) > span:nth-child(2)` | Element has insufficient color contrast of 5 (foreground color: #6d6d6d, background color: #fbfbfb, needs 7:1 | Done |
| 31 | 03 / 03 | `div:nth-child(3) > .sc.g2 > div:nth-child(1) > span` | Element has insufficient color contrast of 5.33 (foreground color: #33784d, background color: #ffffff, needs 7:1 | Done |
| 32 | A short test sets your starting score for each skill, before | `div:nth-child(3) > .sc.g2 > div:nth-child(1) > p` | Element has insufficient color contrast of 5.65 (foreground color: #676767, background color: #ffffff, needs 7:1 | Done |
| 33 | AI-free · 20 min | `ld(2) > div[aria-hidden="true"] > div:nth-child(1) > span:nth-child(2)` | Element has insufficient color contrast of 5 (foreground color: #6d6d6d, background color: #fbfbfb, needs 7:1 | Done |
| 34 | / 100 overall | `ld(2) > div[aria-hidden="true"] > div:nth-child(2) > span:nth-child(2)` | Element has insufficient color contrast of 5 (foreground color: #6d6d6d, background color: #fbfbfb, needs 7:1 | Done |
| 35 | Tell it what you can do or what to change. It shows the chan | `.reel-body > p` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |
| 36 | score | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(2)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 37 | employers | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(3)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 38 | can | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(4)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 39 | trust. | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(5)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 40 | Test | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(6)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 41 | again, | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(7)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 42 | track | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(8)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 43 | the | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(9)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 44 | change, | `say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(10)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 45 | and | `say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(11)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 46 | prove | `say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(12)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 47 | it | `.w:nth-child(13)` | Element has insufficient color contrast of 4.05 (foreground color: #7e7e7e, background color: #ffffff, needs 4.5:1 | Done |
| 48 | 01 / 03 | `.rail-bar > span:nth-child(1)` | Element has insufficient color contrast of 5.33 (foreground color: #33784d, background color: #ffffff, needs 7:1 | Done |
| 49 | Opens again after you submit | `> div[aria-hidden="true"] > div:nth-child(2) > div > div:nth-child(2)` | Element has insufficient color contrast of 5.17 (foreground color: #6d6d6d, background color: #ffffff, needs 7:1 | Done |
| 50 | ESCO | `[data-mq="f"] > .mq-t[data-mqt="true"]:nth-child(1) > .lg:nth-child(2)` | Element has insufficient color contrast of 5.96 (foreground color: #894e2d, background color: #fef4ce, needs 7:1 | Done |
| 51 | ESCO skills | `[data-mq="f"] > .mq-t[data-mqt="true"]:nth-child(1) > .lg:nth-child(5)` | Element has insufficient color contrast of 6.02 (foreground color: #316847, background color: #e0fcea, needs 7:1 | Done |
| 52 | ESCO | `[data-mq="f"] > .mq-t[data-mqt="true"]:nth-child(1) > .lg:nth-child(7)` | Element has insufficient color contrast of 5.96 (foreground color: #894e2d, background color: #fef4ce, needs 7:1 | Done |
| 53 | Nagad | `[data-mq="r"] > .mq-t[data-mqt="true"]:nth-child(2) > .lg:nth-child(2)` | Element has insufficient color contrast of 5.33 (foreground color: #ffffff, background color: #33784d, needs 7:1 | Done |
| 54 | Rocket | `[data-mq="r"] > .mq-t[data-mqt="true"]:nth-child(2) > .lg:nth-child(3)` | Element has insufficient color contrast of 6.02 (foreground color: #316847, background color: #e0fcea, needs 7:1 | Done |
| 55 | Card | `[data-mq="r"] > .mq-t[data-mqt="true"]:nth-child(2) > .lg:nth-child(5)` | Element has insufficient color contrast of 5.41 (foreground color: #894e2d, background color: #fde998, needs 7:1 | Done |
| 56 | Nagad | `[data-mq="r"] > .mq-t[data-mqt="true"]:nth-child(2) > .lg:nth-child(8)` | Element has insufficient color contrast of 5.33 (foreground color: #ffffff, background color: #33784d, needs 7:1 | Done |
| 57 | Employers hire from about 70 | `div[aria-hidden="true"]:nth-child(4) > .m-hire` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |
| 58 | AI-free | `.m-lab:nth-child(3) > span:nth-child(2)` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |
| 59 | free, 6 weeks | `.m-lab:nth-child(4) > span:nth-child(2)` | Element has insufficient color contrast of 5.23 (foreground color: #9a9a9a, background color: #282828, needs 7:1 | Done |
| 60 | AI-free | `.m-lab:nth-child(5) > span:nth-child(2)` | Element has insufficient color contrast of 5.23 (foreground color: #9a9a9a, background color: #282828, needs 7:1 | Done |
| 61 | Product | `nav[aria-label="Footer"] > div:nth-child(1) > span` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |
| 62 | Resources | `nav[aria-label="Footer"] > div:nth-child(2) > span` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |
| 63 | Company | `nav[aria-label="Footer"] > div:nth-child(3) > span` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |
| 64 | © 2026 OBHASH. All rights reserved. | `.wrap > div:nth-child(3) > span` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |
| 65 | Designed for | `.badge[href$="accessibility"] > span > small` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |
| 66 | Working towards | `.badge[href$="privacy"] > span > small` | Element has insufficient color contrast of 6.64 (foreground color: #aeaeae, background color: #282828, needs 7:1 | Done |

## Issue 3: minimum contrast, manual check (AA)

| # | Text | Where | What the report says | Status |
|---|---|---|---|---|
| 1 | Pricing | `.navl[href$="pricing"]` | Element's background color could not be determined due to a background gradient | Done |
| 2 | Docs | `.navl[href$="docs"]` | Element's background color could not be determined due to a background gradient | Done |
| 3 | Find | `.hero-h-desk > span[aria-hidden="true"]:nth-child(2) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 4 | the | `.hero-h-desk > span[aria-hidden="true"]:nth-child(3) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 5 | missing | `.hero-h-desk > span[aria-hidden="true"]:nth-child(4) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 6 | skills | `span[aria-hidden="true"]:nth-child(5) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 7 | for | `span[aria-hidden="true"]:nth-child(7) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 8 | the | `span[aria-hidden="true"]:nth-child(8) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 9 | job | `span[aria-hidden="true"]:nth-child(9) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 10 | you | `span[aria-hidden="true"]:nth-child(10) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 11 | want. | `span[aria-hidden="true"]:nth-child(11) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 12 | Upload your CV, close your skill gaps for free, then prove i | `.hero-sub` | Element's background color could not be determined due to a background gradient | Done |
| 13 | AI can coach you while you learn. | `.hero-ai` | Element's background color could not be determined due to a background gradient | Done |
| 14 | Check my readiness | `.hero-side > div > span > .btn[href$="sign-in"]` | Element has a 1:1 contrast ratio with the background | Done |
| 15 | Watch with sound | `.film-btn:nth-child(2)` | Element's background color could not be determined because element contains an image node | Done |
| 16 | what | `ap > .say[data-say="true"] > .gt[aria-hidden="true"] > .w:nth-child(1)` | Element's background color could not be determined due to a background gradient | Done |
| 17 | employers | `ap > .say[data-say="true"] > .gt[aria-hidden="true"] > .w:nth-child(2)` | Element's background color could not be determined due to a background gradient | Done |
| 18 | actually | `ap > .say[data-say="true"] > .gt[aria-hidden="true"] > .w:nth-child(3)` | Element's background color could not be determined due to a background gradient | Done |
| 19 | ask | `ap > .say[data-say="true"] > .gt[aria-hidden="true"] > .w:nth-child(4)` | Element's background color could not be determined due to a background gradient | Done |
| 20 | for. | `.gt[aria-hidden="true"] > .w:nth-child(5)` | Element's background color could not be determined due to a background gradient | Done |
| 21 | ■ | `div:nth-child(3) > span:nth-child(1) > span` | Element content contains only non-text characters | Done |
| 22 | asks | `.gt-d[aria-hidden="true"] > .w:nth-child(1)` | Element's background color could not be determined due to a background gradient | Done |
| 23 | before | `.gt-d[aria-hidden="true"] > .w:nth-child(2)` | Element's background color could not be determined due to a background gradient | Done |
| 24 | it | `.gt-d[aria-hidden="true"] > .w:nth-child(3)` | Element's background color could not be determined due to a background gradient | Done |
| 25 | explains, | `.gt-d[aria-hidden="true"] > .w:nth-child(4)` | Element's background color could not be determined due to a background gradient | Done |
| 26 | (title button) | `.reel-item:nth-child(2) > .reel-t` | Element's background color could not be determined because it is overlapped by another element | Done |
| 27 | 02 | `.reel-item:nth-child(2) > .reel-t > .reel-n` | Element's background color could not be determined because it is overlapped by another element | Done |
| 28 | (title button) | `.reel-item:nth-child(3) > .reel-t` | Element's background color could not be determined because it is overlapped by another element | Done |
| 29 | 03 | `.reel-item:nth-child(3) > .reel-t > .reel-n` | Element's background color could not be determined because it is overlapped by another element | Done |
| 30 | (title button) | `.reel-item:nth-child(4) > .reel-t` | Element's background color could not be determined because it is overlapped by another element | Done |
| 31 | 04 | `.reel-item:nth-child(4) > .reel-t > .reel-n` | Element's background color could not be determined because it is overlapped by another element | Done |
| 32 | Your guide | `> div > div[aria-hidden="true"] > div:nth-child(1) > span:nth-child(1)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 33 | Asks before every action | `> div > div[aria-hidden="true"] > div:nth-child(1) > span:nth-child(2)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 34 | I know Excel and customer service. I can study 8 hours a wee | `> div > div[aria-hidden="true"] > div:nth-child(2) > span:nth-child(1)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 35 | Approve this action? | `> div[aria-hidden="true"] > div:nth-child(2) > div > span:nth-child(1)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 36 | Add to your skills: Microsoft Excel, Customer communication | `> div[aria-hidden="true"] > div:nth-child(2) > div > span:nth-child(2)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 37 | Approve | `aria-hidden="true"] > div:nth-child(2) > div > div > span:nth-child(1)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 38 | Decline | `aria-hidden="true"] > div:nth-child(2) > div > div > span:nth-child(2)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 39 | ✓ Weekly time set to 8 hours | `> div > div[aria-hidden="true"] > div:nth-child(2) > span:nth-child(3)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 40 | with | `ap > .say[data-say="true"] > .gt[aria-hidden="true"] > .w:nth-child(1)` | Element's background color could not be determined due to a background gradient | Done |
| 41 | AI | `ap > .say[data-say="true"] > .gt[aria-hidden="true"] > .w:nth-child(2)` | Element's background color could not be determined due to a background gradient | Done |
| 42 | switched | `ap > .say[data-say="true"] > .gt[aria-hidden="true"] > .w:nth-child(3)` | Element's background color could not be determined due to a background gradient | Done |
| 43 | off. | `ap > .say[data-say="true"] > .gt[aria-hidden="true"] > .w:nth-child(4)` | Element's background color could not be determined due to a background gradient | Done |
| 44 | 01 | `.rail-card:nth-child(1) > div:nth-child(1) > span` | Element's background color could not be determined due to a background gradient | Done |
| 45 | Coach locked | `.rail-card:nth-child(1) > div:nth-child(1) > h3` | Element's background color could not be determined due to a background gradient | Done |
| 46 | A new version of the same test. The coach is unavailable unt | `.rail-card:nth-child(1) > div:nth-child(1) > p` | Element's background color could not be determined due to a background gradient | Done |
| 47 | 02 | `.rail-card:nth-child(2) > div:nth-child(1) > span` | Element's background color could not be determined due to a background gradient | Done |
| 48 | Integrity checks | `.rail-card:nth-child(2) > div:nth-child(1) > h3` | Element's background color could not be determined due to a background gradient | Done |
| 49 | Tab and paste checks back up every score that counts. | `.rail-card:nth-child(2) > div:nth-child(1) > p` | Element's background color could not be determined due to a background gradient | Done |
| 50 | All checks passed | `-card:nth-child(2) > div:nth-child(2) > div[aria-hidden="true"] > span` | Element's background color could not be determined due to a background gradient | Done |
| 51 | What do I need to start? | `.open > button` | Element has a 1:1 contrast ratio with the background | Done |
| 52 | One CV, as a PDF or Word file (or pasted text), and about 30 | `.open > div > p` | Element has a 1:1 contrast ratio with the background | Done |
| 53 | Is it really free? | `.fq:nth-child(2) > button` | Element has a 1:1 contrast ratio with the background | Done |
| 54 | How do you know the score is AI-free? | `.fq:nth-child(3) > button` | Element has a 1:1 contrast ratio with the background | Done |
| 55 | Who can see my results? | `.fq:nth-child(4) > button` | Element has a 1:1 contrast ratio with the background | Done |
| 56 | Can I pay with bKash or Nagad? | `.fq:nth-child(5) > button` | Element has a 1:1 contrast ratio with the background | Done |
| 57 | Free to start · about 30 minutes | `.wrap > div:nth-child(1) > span` | Element's background color could not be determined because it is overlapped by another element | Done |
| 58 | Find out how ready you are, then prove it. | `.wrap > div:nth-child(1) > h2` | Element's background color could not be determined because it is overlapped by another element | Done |
| 59 | then prove it. | `h2 > .gt-d` | Element's background color could not be determined because it is overlapped by another element | Done |
| 60 | 48 | `.wrap > div[aria-hidden="true"]:nth-child(2) > span:nth-child(1)` | Element's background color could not be determined because it is overlapped by another element | Done |
| 61 | / 100 | `.wrap > div[aria-hidden="true"]:nth-child(2) > span:nth-child(2)` | Element's background color could not be determined because it is overlapped by another element | Done |

## Issue 4: enhanced contrast, manual check (AAA)

| # | Text | Where | What the report says | Status |
|---|---|---|---|---|
| 1 | a | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(5)` | Element content is too short to determine if it is actual text content | Done |
| 2 | ■ | `div:nth-child(3) > span:nth-child(1) > span` | Element content contains only non-text characters | Done |
| 3 | A | `-say="true"] > span[aria-hidden="true"]:nth-child(2) > .w:nth-child(1)` | Element content is too short to determine if it is actual text content | Done |
