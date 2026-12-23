# WCAG 2.1 AA analysis

What is not done yet, what we fixed, and how we tested. Last updated 23 Dec 2026. The wider checklist is in [compliance-checklist.md](compliance-checklist.md).

## Not done yet

| What | Status |
|---|---|
| Deploy the fix for problem 20, then scan the live site again | Pending |
| Phone-size check after the fix for problem 20 | Pending |
| Keyboard, focus and screen reader check of the parts listed under "Changed since the test" | Pending |
| Written proof for the four items under "Confirmed by the team" | Pending |

## Done

We found 20 problems. All 20 are fixed in the code. Number 20 came from an outside scan, listed in [wcag-report-issues.md](wcag-report-issues.md).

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
| 12 | Some chart colours were too faint, such as the "Before" bars in the progress report (1.95:1). The dashboard goal line was the same green as the bars | Low-vision users | 1.4.11 | AA | Darker or lighter colours, at 3:1 or more, and a black goal line |
| 13 | The film shows scores and screens that the voice never mentions | Blind and low-vision visitors | 1.2.3, 1.2.5 | A, AA | A described version and a transcript on `/accessibility`. The team listened to it and approved it on 22 Dec 2026 |
| 14 | There was no accessibility statement and no way to report a barrier | Everyone who hits a barrier | Good practice | - | A statement at `/accessibility`, and a contact form that saves messages to our database |
| 15 | The assistant's reply was announced again at every new word, about 30 times for one reply | Screen reader users | 4.1.3 | AA | Announce the reply once, when it is finished |
| 16 | While a CV was read, the progress message repeated every 2 seconds. "Remove file" lost focus | Keyboard and screen reader users | 2.4.3, 4.1.3 | A, AA | Announce it once, and keep focus in place |
| 17 | The role and skill fields lost their names while their lists were open | Screen reader users | 4.1.2 | A | Keep the name on the field |
| 18 | On phones, the three steps on the chat page had no text for screen readers | Screen reader users | 1.1.1 | A | Give each step a name |
| 19 | Some home page headings had the wrong level, and some pricing cells were read as "Yearly Save 44%" run together or as a bare dash | Screen reader users | 1.3.1 | A | Correct the levels and the wording |
| 20 | Text was too faint while pages and sections faded in, down to 3.99:1 in the scan. Text tied to scrolling could stay half-faded | Low-vision users | 1.4.3 | AA | Text moves into place without fading |

## Confirmed by the team

The team reported these as done on 22 Dec 2026. No details were written down, so the last column lists what to add as proof.

| Check | WCAG | Record to add |
|---|---|---|
| Sign-in, onboarding, the test and the assistant tested with NVDA and VoiceOver | 4.1.2, 4.1.3 | Who tested, on which device, and what they found |
| Lesson videos checked for audio description | 1.2.5 | Which videos were checked |
| Retake test page (`/reassess`) checked again after the last fixes | 4.1.2 | How it was checked |
| Review by an outside team | Good practice | The team's name, and their report |

## Checks after the fixes

| Check after the fixes | Result |
|---|---|
| Automated rules, 9 public pages at 1440 px and 390 px | No violations |
| Automated rules, 23 signed-in pages at 1280 px and 320 px | No violations |
| Sideways scrolling and keyboard traps on the same pages | None |
| Focus after each fixed action | Lands on a heading, a field, the conversation or the button just used |
| Described film in Chrome | Plays, seeks and shows its captions. The transcript matches the script |
| Borders and icons of fields and buttons on 12 pages at 3:1 | Pass. The few flagged by the script were checked by hand |
| Chart colours: dashboard, readiness, progress report, interviews and home page | 3.29:1 or higher. 3:1 is needed |
| "Pause motion" button in the footer | Works by keyboard, and stops the moving shapes, the logo rows and the film |
| Safari and Firefox | Checked by hand by the team on 22 Dec 2026. Looks good, with small flaws that were not written down. The automated checks ran only in Chrome |
| Captions on lesson videos | Checked by hand by the team on 22 Dec 2026. Captions work |
| Contact form in Chrome | One real test message was saved, then deleted. Errors are announced and typed text is kept. After sending, focus moves to the thank-you heading |
| What a screen reader is given, in Chrome: public pages, onboarding, the test, chat, CV, portfolio and Settings | Names, order, focus and announcements checked. This predicts what is spoken. It is separate from the team's NVDA and VoiceOver test |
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
| Automated rules | 9 public pages (8 in the first round, before `/accessibility` was added) and 23 signed-in pages | axe-core 4.14, A and AA rules for WCAG 2.1 and 2.2, at 1280 px, and at 320 to 390 px for most pages |
| Small screens and zoom | 23 signed-in pages | 320 px wide, the same as 400% zoom on a 1280 px screen |
| Keyboard | 23 signed-in pages | Tab through each page: order, visible focus, hidden focus, traps |
| Opened states | 24 pages | Click the buttons on the page, scan again, and check where focus goes |
| Text spacing | 24 pages | Apply the WCAG 1.4.12 spacing and look for cut-off text |
| Contrast axe could not judge | 14 pages | Compare text colour with the real pixels behind it |
| Code review | Forms, video and links | Read the code |

The signed-in pages were tested with a made-up learner and faked replies in a separate browser. No real account or saved data was used.

**Changed since the test:** `/reminders` was rebuilt on 23 Dec 2026, and the language choices were removed from `/settings`, `/profile` and `/voice-interview`. The assistant, the CV reader and its consent check, sign-in, `/verify`, `/uplift`, `/privacy` and `/assessment/check` also changed that day. On 23 Dec 2026 the automated rules found no violations on `/reminders`, `/settings`, `/profile`, `/voice-interview`, `/verify` and `/privacy` at desktop size. Keyboard, focus and screen reader checks are still needed.

**Not tested:** the JAWS screen reader, voice control, and lessons on other websites beyond their video captions and audio description. A person still has to do these.

## What already passes

- No axe violations on any page when it first loads.
- No sideways scrolling at 320 px and no keyboard traps on the signed-in pages.
- Every page has its own title, a main heading, and a skip link.
- Test time can be extended, moving content can be paused, and form errors are shown in text.

Axe also reported low contrast on some text that was still fading in. We first left this out, then removed the fades on 23 Dec 2026 (problem 20).
