# Plan 5: Video mock interview

Status: live since 24 Dec 2026, tested only locally with a stubbed camera, microphone and speech recogniser. **A real camera and microphone were not tested.** Still open: step 7, with real devices in Chrome, Edge, Safari and Firefox and on phones. "What is static today" describes the page before this work. Order, table owners and shared rules: [init.md](init.md). It needs [plan 3, text mock interview](03-text-interview.md) for questions and feedback, and [plan 4, voice mock interview](04-voice-interview.md) for the shared speech code.

**Tested as a beginner on 24 Dec 2026 (local):** the typed route works. Still needs a real camera and microphone. From the code: a long silence can stop speech to text for the rest of a recording.

## What is static today

The page is `/video-interview`, in `app/(learner)/video-interview/view.tsx`.

| Part | Today |
|---|---|
| Camera, recording and playback | **Real.** Up to 2 minutes for each answer. The video stays in the tab |
| Microphone level | **Real.** Read from the microphone |
| Speech to text | **Real.** The browser's own speech recognition |
| Questions | 5 fixed questions from `store/data/interview-scripts.json`, Junior Data Analyst only |
| Feedback | One fixed sentence for each question, whatever the learner says |
| Clarity and evidence | Counted from words, sentences, digits and a few phrases such as "for example" |
| Pace | Uses the recording's real length, but the edited text |
| Filler words | Counts every "like" and "actually", so "I like working with data" counts as a filler |
| Saving | Nothing is saved |

**One sentence on the page may be untrue.** It says "Video and audio never leave your browser." We never upload them, but the page also runs the browser's speech recognition. [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) says some browsers send the audio to a web service to do that. Our own [privacy page](../../../app/privacy/page.tsx) says so too. Fix this first.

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
- No analysis of the face, eyes, emotion or confidence. The feedback must never comment on how someone looks.
- "Download" saves the file from the browser. We never receive it.

**Speech** uses `useSpeech` from plan 4, with the same question before audio may go to the browser's maker. If the learner says no, recording still works and they type a short version of their answer.

**Facts about speaking** use `lib/interview/delivery.ts` from plan 4, so voice and video count in the same way. "Like" and "actually" are no longer counted. Pace uses the words from the recording, before edits.

The new text on the page, once speech asks first:

> Your video stays in this tab and is never uploaded. If you turn speech into text, your browser may send the sound to its maker. OBHASH gets only the text you send. There is no face or emotion analysis.

## Database

None. The session is `InterviewSession`, owned by [plan 3](03-text-interview.md), with `mode` set to `video`. No video, audio or picture is stored.

## API

No new routes. The page uses the ones from plan 3:

| Route | Sent from this page |
|---|---|
| `POST /api/interview` | `{ roleId, mode: "video" }` |
| `POST /api/interview/[id]/answer` | `{ n, answer, delivery?: { seconds, words, fillers } }` |
| `GET /api/interview/[id]` | Nothing. Used to continue after a reload. The questions and scores come back. The answers, tips and videos do not |

`delivery` is left out for a typed answer without a recording. It never changes the score.

## Files to change

| File | Change |
|---|---|
| `app/(learner)/video-interview/view.tsx` | Fix the wording first. Then use the shared hooks and plan 3's API, add "Download", remove the scoring formulas and the demo badges |
| `lib/interview/use-speech.ts`, `use-mic-level.ts`, `delivery.ts` | Made in plan 4, used here. `useSpeech` also got `startAgain` |
| `lib/interview/use-recorder.ts`, `components/app/interview/take.tsx` | New. The camera and recordings, and the player with "Download" |
| `app/privacy/page.tsx` | Say that video stays in the browser and that the answer text goes to our AI provider |
| `docs/planning/qa-test-plan.md` | Update D3.5 and D3.6 and add the checks below |

`next.config.ts` already allows the camera and microphone for our own site, so it needs no change.

## Build steps

- [x] **1. Fix the wording now.** Replace "Video and audio never leave your browser" with: "Your video is never uploaded and stays in this tab. To turn speech into text, some browsers send the sound to their maker. There is no face or emotion analysis." A text change only, so it can be released alone
- [x] **2. Fix the filler count.** Use `delivery.ts` from plan 4
- [x] **3. Share the code.** Replace this page's own speech and level code with the two hooks
- [x] **4. Ask about speech.** Add the same choice as the voice page. Recording must work with either answer
- [x] **5. Connect plan 3.** Real questions for each role, real feedback, a saved session
- [x] **6. Add "Download"** for each recording, with a line that says recordings are gone after leaving
- [ ] **7. Test** in Chrome, Edge, Safari and Firefox, and on an Android phone and an iPhone. The demo badges are already gone, because the questions and feedback are real

## Limits and risks

| Risk | What we do |
|---|---|
| A reload loses the videos | Say so before the first recording. Only the questions and scores come back |
| Five recordings of 2 minutes use a lot of memory on a cheap phone | Not measured. Test on one. If it is a problem, ask for a smaller picture than today's 1280 by 720 |
| Recorded file types differ between browsers | Use the recorder's own type for playback, and give the download the matching file ending |
| Speech recognition and recording use the microphone at the same time | May fail on some phones, not verified. The recording goes on, and the learner types the answer |
| The camera is blocked or missing | Typing works, as it does today |
| Learners think the video is being judged | Say next to the feedback: "This feedback is about your words, not your video" |
| No AI model is free (503) | Show "Feedback is waiting" and "Get feedback", as in plan 3 |
| The answer shows the learner may be in danger | Plan 3 returns `concern: true` with a fixed reply. Show that reply, with no score |

## Decisions for the owner

1. **Keep video out of our storage.** Recommended: yes. Saving it would add cost, a new consent and very private data, and the feedback does not need it.
2. **Offer a download.** Recommended: yes. It is the only way to keep a recording, and it stays in the learner's hands.
3. **Comments on eye contact or expression.** Recommended: never. It is unreliable, unfair to many people, and goes against our promise of no emotion scoring.

## Done when

- [ ] The page, the privacy page and the network tab agree about what leaves the browser
- [x] No video or audio is sent to OBHASH during a full interview
- [ ] A nurse gets nursing questions, and two different answers to one question get different feedback
- [x] "I like working with data" counts 0 filler words, and "um, you know, I tried" counts 2
- [ ] The same speech gives the same pace on the voice and video pages
- [x] Saying no to speech recognition still lets the learner record, type and get feedback
- [ ] The camera light goes off after "Turn off camera" and after leaving the page
- [x] With the camera blocked, the learner can finish all 5 questions by typing
