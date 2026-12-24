# Plan 7: Public result page

Status: **the code is live since 24 Dec 2026, but sharing is switched off**: the live site still scores written answers by length, so `SHARING_OPEN` in `lib/uplift/shared.ts` is false. The server then makes no link and opens none. AI marking is built but not live. Set it to true once that is live and its marks were compared with a person's. Needs [plan 8](08-uplift-report.md) first. Build order and shared rules: [init.md](init.md).

**Goal:** a learner can share a link, and an employer who opens it sees that learner's real result.

## What is static today

- `/verify/[id]` works for one id only: `nadia-jda-1`, from `store/data/uplift.json`. The name "Nadia R." is written in `components/verify/verify-view.tsx`.
- That page says "Verified by OBHASH" and does not say it is a sample.
- The switch "Make my verification page public" on `/uplift` only saves a choice in the browser. The link it shows is Nadia's, **also when the report above it is the learner's own**. A learner can send an employer someone else's scores.
- Four places link to the sample: `app/(learner)/uplift/view.tsx`, `components/landing/audience-switcher.tsx`, `components/landing/v4/panels.tsx` and `components/landing/v4/verify-lookup.tsx`.

## What the learner gets

1. On their own report, they turn on "Share this result".
2. They see exactly what the page will show, and choose the name on it: first name and initial, or no name.
3. They get a private link that nobody can guess, and copy it.
4. They can turn it off at any time. The link stops working on the next page load. Turning it on again makes a new link.

**The visitor** sees the AI-free test score before and after, scores by skill, the role, both dates, and the tab switch and paste counts. They do not need to sign in.

## Before we call anything "verified"

The page tells an employer that they can trust a score. These points are true in the code today:

| Problem | Needed before real sharing |
|---|---|
| Written answers are scored by word count (`openScore` in `lib/scoring.ts`) | AI marking against the scoring notes. **This blocks the release** |
| The re-test can be repeated with the same questions | One re-test per role, from plan 8. **This blocks the release** |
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

## Database

These fields are added to `UpliftReport` from plan 8:

```prisma
  /// Random id in the public link. Empty means not shared. A new one is made each time sharing is turned on.
  publicId    String?   @unique
  sharedAt    DateTime?
  /// The name the learner chose to show, such as "Nadia R.". Empty means no name.
  displayName String?
```

The server makes the display name from the profile name. The learner picks a format, not free text, so nobody can publish another person's name here without changing their profile.

## API

| Route | Does |
|---|---|
| `PUT /api/uplift/[roleId]/share` | Body `{ name: "initial" or "none" }`. Turns sharing on and returns the link. If it is already on, it changes the name format and keeps the link |
| `DELETE /api/uplift/[roleId]/share` | Turns sharing off. Safe to repeat |

Both use `requireLearner()` and the signed-in learner's own report. There is no public API: the page reads the database on the server.

## Files to change

| File | Change |
|---|---|
| `prisma/schema.prisma` | Add the three fields |
| `lib/uplift/public.ts` (new) | `server-only`. Reads a shared report by id and returns only public fields |
| `app/api/uplift/[roleId]/share/route.ts` (new) | Turn sharing on and off |
| `app/verify/[id]/page.tsx` | Read on the server, inside the `Suspense` it already has. Keep `noindex` |
| `components/verify/verify-view.tsx` | Take the result as props. New wording from this plan |
| `app/verify/example/page.tsx` (new) | The labelled example |
| `app/(learner)/uplift/view.tsx` | Real switch, preview and link |
| `app/(learner)/settings/view.tsx`, `store/client/learner-store.ts` | Remove the `publicVerification` switch, and link to `/uplift` |
| `lib/assistant/tools.ts`, `app/api/assistant/route.ts`, `components/app/assistant.tsx` | Remove the `publicVerification` setting. Update "Public result pages are not live yet" |
| `app/privacy/page.tsx` | It says public pages are not live. Say what is public, who can see it and how to stop it |
| `next.config.ts` | `Cache-Control: no-store`, `X-Robots-Tag: noindex` and `Referrer-Policy: no-referrer` for `/verify/:id` |
| `components/docs/docs-sections.tsx` | It lists public verification as "Live". Correct it until release |

## The example page

Keep one, because the landing page needs something to show. It moves to `/verify/example`, with the data from `uplift.json`.

- A banner at the top says "Example. This is not a real person."
- It has no "Verified" badge.
- The three landing links say "See an example result" and open it.
- `/verify/nadia-jda-1` redirects there, so old links still work.

## Build steps

- [x] 1. **Do this now, before the rest:** build the example page, redirect the old link, and hide the share box on `/uplift`. This stops learners from sharing Nadia's scores
- [x] 2. Add the fields and the share routes, with the switch still hidden
- [x] 3. Draw the real page on the server with the new wording
- [x] 4. Update the privacy page, assistant text and settings
- [ ] 5. When both blockers are fixed, show the switch

## Limits and risks

| Risk | What we do |
|---|---|
| Someone guesses links | 128 random bits make this impractical. A light limit per address with `perMinute()` slows abuse. It counts per server, so it is not exact |
| A visitor keeps a screenshot or PDF | We cannot take that back. Say so next to the switch |
| Copies stay in a cache | `no-store`. Next.js may set its own cache header on pages, so check the real header on a preview deployment |
| The missing page answers with status 200 instead of 404 | Possible, because the page is streamed. It is harmless with `noindex` |
| Old results with a weaker scoring version | Sharing needs the current `scoringVersion` |

## Decisions for the owner

1. **Name on the page.** Recommended: first name and initial by default, with "no name" as a choice.
2. **Word "verified".** Recommended: do not use it on the page until both blockers are fixed. The landing page and pricing use it too, so check those texts at the same time.
3. **Does the link expire?** Recommended: no, but the page always shows the test dates.
4. **Price.** The plans page sells the public link as part of a pass. Recommended: free until real payments exist ([plan 12](12-plans-and-checkout.md)).

## Done when

- [x] In a private window, a shared link shows that learner's real scores
- [x] A learner who never turned sharing on has no public page
- [x] After turning it off, a reload shows "Result not found". After turning it on again, the old link still fails
- [x] Closing the account hides the page, and deleting the data removes it
- [x] The page source holds no email, account id, learner id, answer or CV text
- [x] The response headers say `no-store` and `noindex` (checked on the live site, 24 Dec 2026)
- [x] The example cannot be mistaken for a real person, and no other page uses `nadia-jda-1`
