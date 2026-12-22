# WCAG 2.1 AA analysis

What is not done yet, what we fixed, and how we tested. Last updated 22 Dec 2026. The wider checklist is in [compliance-checklist.md](compliance-checklist.md).

## Not done yet

| # | What is left | Why it matters | WCAG | Who |
|---|---|---|---|---|
| 1 | Listen to the described film and approve it, mainly how the voice says "OBHASH" and the web address | The film shows scores and screens that the voice never mentions. The described version and transcript are built, but nobody has approved the sound | 1.2.3, 1.2.5 | Team |
| 2 | Connect the contact form to a real inbox, then update the accessibility statement | The statement is built at `/accessibility`, but people cannot report a barrier because the form sends nothing | Good practice | Build, Team |
| 3 | Test sign-in, onboarding, the test and the assistant with NVDA and VoiceOver | Nobody has listened to the app with a real screen reader | 4.1.2, 4.1.3 | Expert or team |
| 4 | Test in Safari and Firefox | All our checks ran in Chrome | Several | Team |
| 5 | Check captions on the videos that lessons link to | We only know that our own film has captions | 1.2.2 | Team |
| 6 | Check that chart colours reach 3:1 contrast | Fields, buttons and icons were checked, charts were not | 1.4.11 | Build |

## Done

We found 13 problems in two rounds of testing. These 11 are fixed. The other two are numbers 1 and 2 in the list above.

| # | Problem | Who it affects | WCAG | Level | Fix |
|---|---|---|---|---|---|
| 1 | On "Your CV and skills", focus is lost after adding or removing a skill, and nothing is announced | Keyboard and screen reader users | 2.4.3, 4.1.3 | A, AA | Move focus to the list heading and announce the change |
| 2 | In the assistant, focus is lost after choosing a suggestion, approving an action or starting a new chat | Keyboard and screen reader users | 2.4.3 | A | Move focus to the conversation |
| 3 | In the portfolio, focus is lost after removing a work sample | Keyboard and screen reader users | 2.4.3 | A | Move focus to the page heading |
| 4 | In onboarding, the "Choose a target role" error is not linked to its field | Screen reader users | 1.3.1, 3.3.1 | A | Link the error to the field |
| 5 | Footer column titles have 4.41:1 contrast over the green glow on phones. They need 4.5:1 | Low-vision visitors | 1.4.3 | AA | Lighter grey |
| 6 | In onboarding, the CV line behind each skill is cut off, with no way to read the rest | Everyone, most of all people who enlarge text | 1.4.4, 1.4.10 | AA | Let the text wrap |
| 7 | When Google sign-in fails, no error shows and the button stays stuck | Everyone | 4.1.3 | AA | Show the error and let people try again |
| 8 | Focus is lost while a CV is read, and the number of skills found is not announced | Keyboard and screen reader users | 2.4.3, 4.1.3 | A, AA | Keep focus on the button, then move it to the new heading |
| 9 | When the role list fails to load, "Try again" works only with a mouse | Keyboard users | 2.1.1 | A | Move the button out of the list |
| 10 | In Settings, focus is lost when deleting data fails | Keyboard and screen reader users | 2.4.3 | A | Keep focus on the button |
| 11 | On the contact page, focus is lost after "Send another" | Keyboard and screen reader users | 2.4.3 | A | Move focus to the name field |

## Checks after the fixes

| Check after the fixes | Result |
|---|---|
| Automated rules, 9 public pages at 1440 px and 390 px | No violations once the page has finished fading in |
| Automated rules, 23 signed-in pages at 1280 px and 320 px | No violations |
| Sideways scrolling and keyboard traps on the same pages | None |
| Focus after each fixed action | Lands on a heading, a field, the conversation or the button just used |
| Described film in Chrome | Plays, seeks and shows its captions. The transcript matches the script |
| Borders and icons of fields and buttons on 12 pages at 3:1 | Pass. The few flagged by the script were checked by hand |
| Type check and lint | No errors |
| Production build | Passes |

Failures such as a rejected sign-in were simulated. The errors were not produced by Google or by our own server.

## Decided not to change

| What | Why |
|---|---|
| Role cards cut long descriptions to 3 lines | The full text is on the role's own page |
| Axe reports hidden but focusable content while a role or skill list is open | False alarm. By keyboard, Tab and Escape both close the list and focus stays on something visible |

## How we tested

| Check | Covers | How |
|---|---|---|
| Automated rules | 8 public pages and 23 signed-in pages | axe-core 4.14, A and AA rules for WCAG 2.1 and 2.2, at 1280 px, and at 320 to 390 px for most pages |
| Small screens and zoom | 23 signed-in pages | 320 px wide, the same as 400% zoom on a 1280 px screen |
| Keyboard | 23 signed-in pages | Tab through each page: order, visible focus, hidden focus, traps |
| Opened states | 24 pages | Click the buttons on the page, scan again, and check where focus goes |
| Text spacing | 24 pages | Apply the WCAG 1.4.12 spacing and look for cut-off text |
| Contrast axe could not judge | 14 pages | Compare text colour with the real pixels behind it |
| Code review | Forms, video and links | Read the code |

The signed-in pages were tested with a made-up learner and faked replies in a separate browser. No real account or saved data was used.

**Not tested:** real screen readers (NVDA, JAWS, VoiceOver), Safari and Firefox, voice control, and lessons on other websites. A person still has to do these.

## What already passes

- No axe violations on any page when it first loads.
- No sideways scrolling at 320 px and no keyboard traps on the signed-in pages.
- Every page has its own title, a main heading, and a skip link.
- Test time can be extended, moving content can be paused, and form errors are shown in text.

Axe also reported low contrast on some text that was still fading in. That text passes once the fade ends, so it is not listed below.
