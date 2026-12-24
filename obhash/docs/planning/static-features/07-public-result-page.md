# Plan 7: Public result page

Status: the code is live since 24 Dec 2026, but **sharing is switched off**. `SHARING_OPEN` in `lib/uplift/shared.ts` is false, so the server makes no link and opens none. Needs [plan 8](08-uplift-report.md). Shared rules and tables: [init.md](init.md).

**Goal:** a learner can share a link, and an employer who opens it sees that learner's real result.

The server makes the display name from the profile name: first name and initial by default, or no name. The learner picks a format, not free text, so nobody can publish another person's name without changing their profile. The link does not expire, but the page always shows the test dates.

## What the learner gets

1. On their own report, they turn on "Share this result".
2. They see exactly what the page will show, and choose the name on it: first name and initial, or no name.
3. They get a private link that nobody can guess, and copy it.
4. They can turn it off at any time. The link stops working on the next page load. Turning it on again makes a new link.

**The visitor** sees the AI-free test score before and after, scores by skill, the role, both dates, and the tab switch and paste counts. They do not need to sign in.

## Before we call anything "verified"

The page tells an employer that they can trust a score. So these points come first:

| Problem | Needed before real sharing |
|---|---|
| AI marks the written answers, and nobody has compared its marks with a person's | Compare them on 30 answers. **This blocks sharing** |
| Extra time has no limit, and the result does not show it | Keep it, because people may need it for accessibility. Say on the page that extra time is allowed |
| Tab switches and pastes are counted in the browser, so they can be faked | Call them "Reported by the browser", never "checks passed" |
| We lock our own AI, but cannot see other tools or who takes the test | Say "OBHASH's AI was off". Do not say "no AI was used" |

So the heading becomes "OBHASH result" instead of "Verified by OBHASH", and a section called "What this does not prove" lists the last two points.

## How it works

1. Turning on sharing calls the server. It makes a random id with `randomBytes(16)` in base64url, which is 22 characters.
2. The page is drawn on the server. It finds the report by `publicId`, and only when the account is not closed.
3. The query selects only the fields the page shows. The learner id, account id, email, CV, answers and readiness are never read for it.
4. Turning off sharing empties `publicId`. The old id then matches nothing, for good.
5. A wrong, old or closed link shows the same "Result not found" text, so nobody can learn that it once existed.

**Why the test score and not readiness:** 40% of readiness comes from CV skills that the learner confirmed themselves. An employer should see only what was tested.

**Old switches:** the `publicVerification` choice saved in browsers is dropped and never turned into sharing. Those learners never saw what a real page would show.

## API

| Route | Does |
|---|---|
| `PUT /api/uplift/[roleId]/share` | Body `{ name: "initial" or "none" }`. Turns sharing on and returns the link. If it is already on, it changes the name format and keeps the link |
| `DELETE /api/uplift/[roleId]/share` | Turns sharing off. Safe to repeat |

Both use `requireLearner()` and the signed-in learner's own report. There is no public API: the page reads the database on the server.

## The example page

Keep one, because the landing page needs something to show. It moves to `/verify/example`, with the data from `uplift.json`.

- A banner at the top says "Example. This is not a real person."
- It has no "Verified" badge.
- The three landing links say "See an example result" and open it.
- `/verify/nadia-jda-1` redirects there, so old links still work.

## Limits and risks

| Risk | What we do |
|---|---|
| Someone guesses links | 128 random bits make this impractical. A light limit per address with `perMinute()` slows abuse. It counts per server, so it is not exact |
| A visitor keeps a screenshot or PDF | We cannot take that back. Say so next to the switch |
| Copies stay in a cache | `no-store`. Next.js may set its own cache header on pages, so check the real header on a preview deployment |
| The missing page answers with status 200 instead of 404 | Possible, because the page is streamed. It is harmless with `noindex` |
| Old results with a weaker scoring version | Sharing needs the current `scoringVersion` |

## Still open

- [ ] Compare the AI's marks with a person's on 30 test answers, then set `SHARING_OPEN` to true
