# Plan 4: Voice mock interview

Status: live since 24 Dec 2026, tested only locally with a stubbed speech recogniser and a stubbed microphone. **A real microphone was not tested.** Still open: step 6, with real speech in Chrome, Edge, Safari and Firefox and on phones. The level bar is hidden on phones until it is known that it does not disturb the speech recognition. On-device recognition is used only when the browser says it is ready; we do not start a language download. Order, table owners and shared rules: [init.md](init.md). It uses [plan 3, text mock interview](03-text-interview.md), because all three modes use the same questions, feedback and saved session.

**Tested as a beginner on 24 Dec 2026 (local):** the typed route works. Still needs a real microphone.

## What is static today

The page is `/voice-interview`, in `app/(learner)/voice-interview/view.tsx`.

| Part | Today |
|---|---|
| Questions | 5 fixed questions from `store/data/interview-scripts.json`, Junior Data Analyst only. Other roles see "being prepared" |
| Feedback | One fixed sentence for each question. It is the same whatever the learner says |
| Clarity and evidence | Counted from the number of words and whether the answer has a digit |
| Speech to text | **Real.** It uses the browser's own speech recognition |
| Input level | **Fake.** The bar shows random numbers (`Math.random`) while recording |
| Pace | **Wrong.** The time runs from "Record answer" until "Send answer", so time spent editing the text makes the learner look slow. A second recording also resets the start time but keeps the first recording's words, which makes them look fast |
| Saving | Nothing is saved |

The page only says "Speech is handled by your browser". The [privacy page](../../../app/privacy/page.tsx) is clearer: some browsers send the audio to their maker. The learner should read that before they record.

## What the learner gets

1. Opens `/voice-interview` and gets 5 questions for their own role.
2. Reads one line that says where their speech is turned into text, then presses "Record answer".
3. Sees a bar that moves with their real voice, so they know the microphone works.
4. Stops, fixes any wrong words, records more or starts the answer again.
5. Presses "Send answer" and gets feedback about what they said.
6. Sees their pace in words a minute and their filler words. These are facts about speaking and never change the score.
7. Can type at any point instead.

It stays practice only and never counts towards the AI-free score.

## How it works

**Questions and feedback** come from plan 3. This page sends the final text, the same as the text interview. The clarity and evidence formulas in this file are deleted, and the rubric from plan 3 is shown instead.

**Speech** moves into one shared hook, `useSpeech`, because the voice and video pages each have their own copy of the code today.

- It reports: supported or not, listening or not, the text so far, seconds spoken and an error.
- "Record more" adds to the text and to the seconds. "Start again" clears both.
- Seconds count only while recording. The clock stops when recording stops.
- If the browser ends recognition by itself, for example after a silence, the hook stops the clock and shows "Recording stopped. Press Record more to go on."

**Where the speech is processed.** [MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) says some browsers send the audio to a web service by default. Newer browsers can do it on the device with `processLocally`.

| Browser | What we do | What the page says |
|---|---|---|
| On-device recognition is ready | Set `processLocally = true` | "Your speech is turned into text on this device." |
| Speech works, but not on the device | Ask before the first recording | "Your browser may send your voice to its maker to turn it into text. OBHASH never receives the audio." Buttons: "Use my voice" and "Type instead" |
| No speech recognition | Show the text box only | "This browser can't turn speech into text, so type your answer." |

If a request for on-device recognition fails, never switch to the web service silently. Show the question in the second row first.

**Input level** uses the real microphone. The video page already does this with `AudioContext` and an analyser, so that code moves into a shared `useMicLevel` hook. If the level can't be read, hide the bar. Never show a made-up one.

**Pace and filler words** are counted by code in one shared file, `lib/interview/delivery.ts`:

- Pace = words divided by seconds spoken. Shown only after at least 5 seconds of speech.
- If the learner edits the text, pace uses the words from the recording, not the edited words.
- Filler words: count "um", "uh", "erm", "you know" and "basically". Do not count "like" or "actually", because they are often normal words. Some browsers may leave "um" out of the text, so the page calls this "filler words we heard".

## Database

None. The session is `InterviewSession`, owned by [plan 3](03-text-interview.md), with `mode` set to `voice`. Audio is never sent to OBHASH or saved.

## API

No new routes. The page uses the ones from plan 3:

| Route | Sent from this page |
|---|---|
| `POST /api/interview` | `{ roleId, mode: "voice" }` |
| `POST /api/interview/[id]/answer` | `{ n, answer, delivery?: { seconds, words, fillers } }` |
| `GET /api/interview/[id]` | Nothing. Used to continue after a reload |

`delivery` is left out when the answer was typed. The numbers come from the browser and can be faked, so the server checks their range and never uses them in the score.

## Files to change

| File | Change |
|---|---|
| `lib/interview/use-speech.ts` | New. Shared speech hook |
| `lib/interview/use-mic-level.ts` | New. Moved from the video page |
| `lib/interview/delivery.ts` | New. Words, pace and filler words |
| `app/(learner)/voice-interview/view.tsx` | Use the hooks and plan 3's API. Remove the random level, the word-count scores and the demo badges |
| `app/privacy/page.tsx` | Check that the speech line still matches. Add that the answer text goes to our AI provider, if plan 3 has not |
| `docs/planning/qa-test-plan.md` | Update D3.3 and add the checks below |

## Build steps

- [x] **1. Say where speech goes.** Add the text about the browser's maker next to "Record answer". This can be released alone, together with step 1 of [plan 5](05-video-interview.md)
- [x] **2. Fix the false numbers.** Add `useMicLevel` and `delivery.ts`, remove `Math.random`, and stop the clock when recording stops. This also works with today's fixed questions
- [x] **3. Share the speech code.** Add `useSpeech`, with "Record more" and "Start again"
- [x] **4. Ask before sending speech away.** Add the choice in the table above, and use on-device recognition where it is ready
- [x] **5. Connect plan 3.** Real questions for each role, real feedback, a saved session
- [ ] **6. Test** in Chrome, Edge, Safari and Firefox, and on an Android phone and an iPhone. Then remove the demo badges

## Limits and risks

| Risk | What we do |
|---|---|
| Speech recognition does not work in every browser | Typing always works and gets the same feedback |
| It mishears an accent, a name or a technical word | The learner edits the text before sending. The feedback judges the text, never the accent |
| The language is fixed to `en-US` | Keep it for now, since the app is in English. Test other English settings before offering a choice |
| Reading the level and recognising speech at the same time may clash on some phones | Not verified. Test on real phones. If they clash, hide the level bar there |
| On-device recognition needs a language download in some browsers | The exact behaviour of `available()` and `install()` is not verified. Try them before step 4 |
| Speech from other people nearby is recorded | Tell the learner to practise alone. The text can be edited before sending |
| No AI model is free (503) | Show "Feedback is waiting" and "Get feedback", as in plan 3 |
| The answer shows the learner may be in danger | Plan 3 returns `concern: true` with a fixed reply. Show that reply, with no score |

A separate paid speech service is not part of this plan. It would mean sending audio to one more company and paying for it.

## Decisions for the owner

1. **Speech that may go to the browser's maker.** Recommended: ask once in each browser, and remember the choice there. The other option is on-device only, which removes voice for many learners.
2. **Saving pace and filler words.** Recommended: show them and save only the per-answer numbers in plan 3's session. Never save the audio.

## Done when

- [ ] A nurse gets nursing questions by voice, and two different answers to one question get different feedback
- [ ] The level bar is flat in silence and moves with speech
- [ ] Recording for 30 seconds, then editing for 2 minutes, gives the same pace as sending at once
- [x] Two recordings for one answer add up their words and their seconds
- [x] No recording starts before the learner has seen where the speech goes
- [x] With the microphone blocked, the learner can finish all 5 questions by typing
- [ ] The network tab shows no audio sent to OBHASH
- [ ] The page works with a keyboard and a screen reader, and recording start and stop are announced
