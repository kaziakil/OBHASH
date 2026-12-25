# Screen reader test for a person

Marked done by the owner on 25 Dec 2026. No results are written down yet: add who tested, with which screen reader, and what was found. Written 25 Dec 2026 from the code. About 30 minutes for each screen reader.

Code can't show what a screen reader really says. This test fills the open boxes in [s1-wcag-2.1.md](s1-wcag-2.1.md) and [s7-accessibility-report.md](s7-accessibility-report.md).

## Before you start

- Do it twice: NVDA with Chrome or Firefox on Windows, and VoiceOver with Safari on a Mac.
- Use a test account, never a real learner's. It needs a target role with lessons, at least one skill, a saved baseline and an unfinished lesson. For step 4 use a second account that has a role and skills but no baseline.
- Steps 3, 4 and 5 use AI replies. Do them once.
- Put the mouse away. The exact words can differ. The meaning must be the same.

| To do this | NVDA | VoiceOver |
|---|---|---|
| Start or stop | Ctrl+Alt+N | Cmd+F5 |
| Next heading | H | Ctrl+Option+Cmd+H |
| Next item | Down arrow | Ctrl+Option+Right arrow |
| List of headings and landmarks | NVDA+F7 | Ctrl+Option+U |
| Page title | NVDA+T | Read when the page opens |

## Steps

| # | Minutes | Do this | You should hear |
|---|---|---|---|
| 1 | 3 | Open the home page. Press Tab once, then Enter. Then list the headings and landmarks | "Skip to main content", then the main area. One heading of level 1 and one main area |
| 2 | 3 | Open `/contact`. Go through the fields. Send it with an empty name. Do not send a real message | The name of each field and that it is required. Then a message about the empty name, with the focus in that field |
| 3 | 4 | Sign in and open `/chat`. Ask a short question and wait. Then ask one in Bangla | "Working on a reply" once. The full reply once, not word by word. Bangla in a Bangla voice, if one is installed |
| 4 | 6 | With the second account, open `/assessment/check` and start the test. Answer question 1, press "Next question", then "Report this question" | "Question 2 of …" and its text after the change. The clock is not read every second, but you can go to it and hear the time left. After the report: "Thank you. We will check it." |
| 5 | 3 | In the same test, press "Submit test", then Escape. Open it again and press "Submit now" | The title and text of the pop-up. After Escape you are back on "Submit test". After sending: "Scoring your test", then the next page |
| 6 | 4 | With the first account, open `/path`. Open a lesson. Write a note and save it. Answer the quick check wrong once, then right | "Expanded" or "collapsed" on the lesson. "Saved". How many answers are not right yet. After a right answer you are on the lesson's title, not at the top of the page |
| 7 | 3 | Open a role from `/roles`. Press "I have this" on a skill, then remove it. If it is your target role, move a skill to the top | "… added to your skills", "… removed from your skills", "… moved to position 1 of …". The focus stays in the same row |
| 8 | 2 | Open `/settings`. Open "Delete my CV and data", then press Escape. Do the same with "Close my account". **Do not confirm** | The title and the warning. After Escape you are back on the button you pressed |
| 9 | 2 | Open `/plans`. Type a wrong coupon and press "Apply". Then use HACKATHON100 | "This coupon code is not valid." Then "Coupon HACKATHON100 applied" and the new total |

Extra, if there is time: `/interview` (feedback and the next question are read after each answer), `/reminders`, and `/docs` (the new section's title is read after "Next").

## It fails when

- a button, link or field has no name, or a wrong one
- something changes on screen and you hear nothing
- the focus jumps to the top of the page or gets lost
- the same text is read again and again

## Write down the result

| Date | Tester | Screen reader and version | Browser and version | Step | Pass or fail | What was heard |
|---|---|---|---|---|---|---|
| | | | | | | |

Then update S1 and S7. Report only what was heard.
