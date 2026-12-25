# Plan 5: Video mock interview

Status: live since 24 Dec 2026. The typed route works. **A real camera and microphone were not tested**, only stubbed ones. Questions and feedback come from [plan 3](03-text-interview.md), the speech code from [plan 4](04-voice-interview.md). Shared rules and tables: [init.md](init.md).

No video, audio or picture is stored. A learner can download a recording before leaving the page. We never comment on eye contact or expression: it is unreliable and unfair, and we promise no emotion scoring.

## What the learner gets

1. Opens `/video-interview` and gets 5 questions for their own role.
2. Reads what happens to the video, the voice and the text, then turns on the camera.
3. Chooses whether to turn their speech into text or type what they said.
4. Records an answer, watches it and records again if they like.
5. Checks the text and presses "Get feedback".
6. Gets feedback about what they said, and simple facts about how they spoke: length, pace and filler words.
7. Can download a recording before leaving. After that it is gone.

It stays practice only and never counts towards the AI-free score.

## How it works

**Questions and feedback** come from plan 3. Only the text is sent. The scoring formulas in this file are deleted.

**Video** stays as it is: recorded with `MediaRecorder`, played from the tab's memory and removed when the learner leaves.

- No upload, and no copy on our server.
- Since 26 Dec 2026, while the camera is on and not recording, the browser counts the faces in view and gives a hint: "We can't see your face" or "more than one face". Nothing from it is saved or sent, and it never changes the feedback (`lib/interview/use-face-hint.ts`).
- No analysis of identity, eyes, expression, emotion or confidence. The feedback must never comment on how someone looks.
- "Download" saves the file from the browser. We never receive it.

**Speech** uses `useSpeech` from plan 4, with the same question before audio may go to the browser's maker. If the learner says no, recording still works and they type a short version of their answer.

**Facts about speaking** use `lib/interview/delivery.ts` from plan 4, so voice and video count in the same way. "Like" and "actually" are no longer counted. Pace uses the words from the recording, before edits.

The new text on the page, once speech asks first:

> Your video stays in this tab and is never uploaded. If you turn speech into text, your browser may send the sound to its maker. OBHASH gets only the text you send. While the camera is on and not recording, your browser counts the faces in view, to help you sit in view. We do not check who you are, your eyes or your emotions.

## API

No new routes. The page uses the ones from plan 3:

| Route | Sent from this page |
|---|---|
| `POST /api/interview` | `{ roleId, mode: "video" }` |
| `POST /api/interview/[id]/answer` | `{ n, answer, delivery?: { seconds, words, fillers } }` |
| `GET /api/interview/[id]` | Nothing. Used to continue after a reload. The questions and scores come back. The answers, tips and videos do not |

`delivery` is left out for a typed answer without a recording. It never changes the score.

## Limits and risks

| Risk | What we do |
|---|---|
| A reload loses the videos | Say so before the first recording. Only the questions and scores come back |
| Five recordings of 2 minutes use a lot of memory on a cheap phone | Not measured. Test on one. If it is a problem, ask for a smaller picture than 1280 by 720 |
| Recorded file types differ between browsers | Use the recorder's own type for playback, and give the download the matching file ending |
| Speech recognition and recording use the microphone at the same time | May fail on some phones, not verified. The recording goes on, and the learner types the answer |
| The camera is blocked or missing | Typing works |
| Learners think the video is being judged | Say next to the feedback: "This feedback is about your words, not your video" |
| No AI model is free (503) | Show "Feedback is waiting" and "Get feedback", as in plan 3 |
| The answer shows the learner may be in danger | Plan 3 returns `concern: true` with a fixed reply. Show that reply, with no score |

## Still open

- [ ] From the code: a long silence can stop speech to text for the rest of a recording

Test with real devices in Chrome, Edge, Safari and Firefox, and on an Android phone and an iPhone:

- [ ] The page, the privacy page and the network tab agree about what leaves the browser
- [ ] A nurse gets nursing questions, and two different answers get different feedback
- [ ] The same speech gives the same pace on the voice and video pages
- [ ] The camera light goes off after "Turn off camera" and after leaving the page
