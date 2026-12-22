# Reference video analysis: "Run my day"

Written 22 Dec 2026. A breakdown of `run-my-day-1280x720.mp4`, a ClickUp Brain product film, as a reference for an OBHASH product video or landing animation.

Times come from scene-cut detection and sampled frames. Easing, tool and CSS values are estimates made by eye, and are marked as such.

## 1. At a glance

| | |
|---|---|
| Length | 31.7 s, 30 fps, 1280x720 (16:9) |
| Audio | None. The file has no audio track |
| Shots | 11, averaging 2.9 s (shortest 1.4 s, longest 5.0 s) |
| Transitions | Hard cuts, with a fade from white at the start and to white at the end |
| On-screen copy | Only UI text. No captions, headline, logo card or call to action |
| People | Avatars only |

**Story in one line:** a person types three words, and the AI plans the day, ranks the tasks, shares a decision, updates the document, builds the numbers and presents them.

**Why it works:** each shot shows one cause and one visible result, inside a UI that looks real. The film never explains the feature in words.

## 2. Shot list

| # | Time (s) | Screen | What happens | Job in the story |
|---|---|---|---|---|
| 1 | 0.0–1.7 | Calendar, full slab | A blank slab fades in from white. Sidebar, then calendar content appear. Today's column is empty | Set the scene: an unplanned day |
| 2 | 1.7–4.7 | Prompt bar over calendar | The bar unrolls from left to right like a strip of paper. "Run my day" is typed. On send, a light wave crosses the calendar and the bar reads "Planning your day" | **The trigger** |
| 3 | 4.7–7.7 | Calendar, close | Three blocks land in the empty column: "1:1 Evan", "Focus time", "Review plan" | First payoff |
| 4 | 7.7–10.5 | Task list, wide | Four rows unfold, then physically re-sort: Urgent, High, Normal, Low. "Prioritized by Brain" appears | AI makes a judgement |
| 5 | 10.5–11.9 | Task list, close | "Brain is on it" appears on the top task, with a glow running along the row | AI starts the work |
| 6 | 11.9–14.6 | Chat composer | A message is typed: "Decision: Q3 launch moves to Sept 30. @Super Agent share it with the team" | **Second trigger**, now to an agent |
| 7 | 14.6–17.8 | Chat thread | The agent replies "Sharing the decision". Three result cards land: people notified, 3 tasks moved, doc updated. Status becomes "Done. Everyone who needs it has it." | One message, three results |
| 8 | 17.8–21.8 | Document | A decision banner is inserted. Old dates are struck out and retyped in purple | Proof that the change is real |
| 9 | 21.8–23.3 | Notification, close | "Sales Update, in 10 min" slides in, then Salesforce and QuickBooks chips | New need, and the data sources |
| 10 | 23.3–26.7 | Spreadsheet | Six rows fill one by one. `=SUM(D2:D7)` is typed and resolves to $84,500 | Show the working |
| 11 | 26.7–31.7 | Slide deck | The number counts from 0.0k to 84.5k, bars grow, "Everyone at Mango Tech: Shared" lands. The camera pulls back and fades to white | **Climax**, then exit |

## 3. Pacing

- **Three acts:** plan the day (0–11.9), share a decision (11.9–21.8), deliver the numbers (21.8–31.7). Each takes about 10 to 12 seconds.
- **Fast start:** the prompt bar is on screen by 2 s and the request is complete by 3.8 s.
- **Shot rhythm:** establish, act, hold. Most shots end with a short still moment so the result can be read.
- **Stagger:** repeated items land about 0.4 to 0.6 s apart (calendar blocks, result cards). Table rows are quicker, at about 0.2 s.
- **Longest shot last:** the final slide gets 5 s, including about 2 s with little movement.

## 4. Visual style

**Set**

- The whole app is one thick, pale slab floating over a white floor with a fine dot grid.
- Soft diagonal light and shadow bands, like window light, cross the surface.
- Blur on distant areas directs the eye in close shots.
- The dark sidebar is the only heavy shape. It anchors the frame.

**Colour** (approximate, sampled from compressed frames)

| Use | Colour |
|---|---|
| Surface | `#e6eaee` to `#f1f6fc` |
| Main accent (big number) | `#463cf8` |
| Chart bars | Blue `#1d52ff`, lilac `#b3a4f2`, and orange-red |
| AI glow | Cyan to blue to pink to orange |

The UI is almost neutral, and **the rainbow gradient is reserved for AI activity**. Viewers learn within seconds that the glow means "the AI did this".

**Type:** one clean sans-serif. The perspective slants it, which adds energy without a second font. Key text is large, and secondary UI text is left small and unreadable on purpose.

## 5. Motion patterns worth reusing

| Pattern | Seen at | How it behaves | Web approach (suggested) |
|---|---|---|---|
| Tilted slab | All shots | UI sits on a 3D plane. The angle changes on each cut | CSS `perspective` with `rotateX` / `rotateZ` |
| Slow drift | All shots | The camera never fully stops | A long, near-linear transform on the scene wrapper |
| Unrolling bar | 2.0–2.6 | The prompt bar curls down onto the surface | Needs WebGL or a video. A `scaleX` plus `rotateY` reveal is a simpler stand-in |
| Card landing | 5.1, 15.7, 28.7 | The card starts raised and faint, flexes, then settles while a pink glow passes under it | `translateZ`, opacity and shadow, plus a blurred gradient moving left to right |
| Light wave | 4.2–4.7 | Send triggers a glow across the whole surface | A large gradient with animated position |
| Status text shimmer | 11, 15–17 | A gradient sweeps through the letters, with three pulsing dots | `background-clip: text` with animated position |
| Physical re-sort | 9.4–10.0 | Rows lift with visible thickness and swap places | `motion` layout animation or GSAP Flip |
| Strike and retype | 19–21 | The old value is struck out, and the new one typed in the accent colour | Text timeline |
| Count-up with bars | 27.1–28.3 | The number climbs quickly then eases, while bars grow in turn | GSAP number tween with staggered `scaleY` |

`gsap` and `motion` are already in `package.json`, so apart from the paper curl and realistic depth blur, these need no new library.

## 6. Strengths and weaknesses

**Strengths**

- One simple request leads the whole story.
- Every AI claim is followed by visible evidence.
- The data is consistent. The six rows add up to $84,500, and the slide shows the same total split into 22.7k, 34k and 27.8k. All the document dates move by 14 days.
- It works silently, which suits autoplay on a landing page.

**Weaknesses to avoid**

- No logo card, slogan or call to action, so it relies on the page around it.
- Small text (table cells, slide footers) will not be readable on a phone.
- Seven different screens in 32 s is a lot for someone new to the product.
- The link between acts is loose. The sales update does not follow from the launch decision.

## 7. Applying it to OBHASH

This section is a proposal. OBHASH has a stronger single thread than the reference: one learner going from a starting score to proof for one role.

**Suggested 30 s storyboard**

| Time (s) | Screen | Action | Borrowed from |
|---|---|---|---|
| 0–4 | Chat | The learner types a target role | Shot 2 |
| 4–8 | Skills from CV | Skill cards land one by one | Shot 3 |
| 8–12 | Baseline test | An answer is chosen, and the starting score counts up | Shot 11 |
| 12–17 | Roadmap | Gaps re-sort so the weakest skill comes first | Shot 4 |
| 17–21 | Lesson or coach | Status shimmer, then a finished step | Shots 5 and 7 |
| 21–26 | Re-test and uplift report | The old score is struck out, and the new one counts up beside a before/after bar | Shots 8 and 11 |
| 26–30 | Public proof page | A "Verified" card lands, then logo and call to action | Shot 11, plus the ending it lacks |

**Rules to carry over**

1. One action and one result per shot, at about 3 s each.
2. Keep the UI neutral, and give AI activity its own glow. Use OBHASH's green rather than ClickUp's rainbow.
3. Use one learner, one role and one set of numbers from start to finish. Scores must add up.
4. Label sample scores as examples. Do not present them as real learner results.
5. End on a logo and one call to action.
6. On the web, honour `prefers-reduced-motion` and show a still final frame instead.
7. For phones, crop closer or make a vertical version. Do not just shrink the 16:9 one.

**Copyright:** use this film for structure and technique only. Do not publish its footage, or copy ClickUp's name, logo, icons or screens.

## 8. Open decisions

- **Format:** a rendered video, or a live animation in the landing page? A live one stays sharp and can be translated. A video allows the paper curl and real depth blur.
- **Placement:** landing hero, the Learn section, or a separate social clip?
- **Language:** English, Bangla or both?
