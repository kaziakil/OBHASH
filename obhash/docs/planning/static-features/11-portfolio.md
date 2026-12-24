# Plan 11: Portfolio

Status: live since 24 Dec 2026 and mostly tested on the live site ([full live test](../qa-test-plan.md#full-live-test-in-chrome-24-dec-2026)). Shared rules and tables: [init.md](init.md).

There are no sample items, no employer switch and no "verified" label. The label waits for checked projects.

## What the learner gets

1. An empty portfolio with one clear button, instead of someone else's work.
2. Their own work samples on every device, which they can add, edit and remove.
3. Skills chosen from our skill list, and an optional link to the work.
4. A plain "Added by you" label. No item says "Verified" until something really checks it.

## How it works

1. The page asks `GET /api/portfolio` for the learner's items, newest first.
2. Add and edit use one form: title, what you did, skills, date and link. The server checks every field.
3. The assistant's "Add to your portfolio" action uses the same request after the learner approves it. It sends skill names, so the server matches them with `matchSkills()` from `lib/skills/match.ts`.
4. A skill we cannot match is kept as plain text in `otherSkills`, so nothing the learner wrote is lost.
5. Items saved in the browser are imported once, after the profile has loaded for the signed-in person (`useProfileSync.loadedFor`):
   - send all of `addedPortfolio` with its old ids to `/api/portfolio/import`
   - the server saves each one under `importKey`, so a repeated request adds nothing twice
   - clear `addedPortfolio` only after the server confirms
   - the 3 samples were never in `addedPortfolio`, so they are not imported
6. The link must start with `https://`. It is shown with `rel="noopener noreferrer nofollow"`. Our server never opens it.

**Verified items** can come later, from projects that are checked against a checklist. That is not part of this plan, so there is no `verified` column yet.

## API

| Route | Does | Rules |
|---|---|---|
| `GET /api/portfolio` | Lists the learner's items | Own items only |
| `POST /api/portfolio` | Adds one item | Title 1 to 100 characters, summary up to 1,000, up to 8 skills, 50 items at most |
| `PUT /api/portfolio/[id]` | Changes one item | 404 for another learner's item |
| `DELETE /api/portfolio/[id]` | Removes one item | Same |
| `POST /api/portfolio/import` | Imports old browser items once | Up to 50 items. Skips keys that exist |

A learner without a saved profile gets 404 "Save your profile first", the same idea as reminders.

## Limits and risks

| Risk | What we do |
|---|---|
| The import fails halfway | The browser copy stays until the server confirms. `importKey` stops doubles |
| A summary holds private details | It is private to the learner. Any AI use goes through `textForAi()` |
| A link leads to a harmful page | Only the learner sees it today. Decide again before anything is shared |
| Sign-out clears the browser before the import runs | Import right after the profile loads, not when the page opens |

File uploads are not in this plan. They need storage limits, file checks and deletion rules.

## Still open

- [ ] Remove `addedPortfolio` from the browser store in a later release, so learners who return late still get their import
- [ ] See an added item on a second device
- [ ] Idea: AI drafts samples from finished lessons
