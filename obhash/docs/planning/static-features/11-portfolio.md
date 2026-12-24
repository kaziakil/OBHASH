# Plan 11: Portfolio

Status: live since 24 Dec 2026, tested locally. Step 7 waits for a later release. Shared rules, tables and build order: [init.md](init.md).

**Tested as a beginner on 24 Dec 2026 (local):** works. AI could draft samples from finished lessons.

## What is static today

- `/portfolio` shows 3 sample items from `store/data/portfolio.json` to every learner, mixed with their own. Two of them say "Verified", and nothing checked them.
- The sample items cannot be removed. Nothing on the page says they are samples.
- Items a learner adds are real, but stay in one browser (`addedPortfolio` in `store/client/learner-store.ts`). They are lost on sign-out, and there is no edit button.
- Skills are typed as free text, so they often do not match our skill list.
- "Share with employers I approve" changes a browser setting only. No employer can sign in or see anything.
- The CV builder reads the same samples: see [plan 10](10-cv-builder.md).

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

## Database

```prisma
/// A work sample the learner added. Nothing here is checked by us.
model PortfolioItem {
  id          String         @id @default(uuid(7))
  learnerId   String
  title       String
  summary     String         @default("")
  /// Skill ids from our list. No foreign key, like LearnerSkill
  skillIds    String[]
  /// Skills the learner named that are not in our list
  otherSkills String[]
  /// https only. Shown as a link, never opened by our server
  url         String?
  /// The day the work was done, chosen by the learner
  doneOn      DateTime       @db.Date
  /// The browser id of an imported item, so an import can be repeated safely
  importKey   String?
  createdAt   DateTime       @default(now())
  updatedAt   DateTime       @updatedAt
  learner     LearnerProfile @relation(fields: [learnerId], references: [id], onDelete: Cascade)

  @@unique([learnerId, importKey])
  @@index([learnerId, doneOn])
}
```

Add `portfolio PortfolioItem[]` to `LearnerProfile`.

## API

| Route | Does | Rules |
|---|---|---|
| `GET /api/portfolio` | Lists the learner's items | Own items only |
| `POST /api/portfolio` | Adds one item | Title 1 to 100 characters, summary up to 1,000, up to 8 skills, 50 items at most |
| `PUT /api/portfolio/[id]` | Changes one item | 404 for another learner's item |
| `DELETE /api/portfolio/[id]` | Removes one item | Same |
| `POST /api/portfolio/import` | Imports old browser items once | Up to 50 items. Skips keys that exist |

A learner without a saved profile gets 404 "Save your profile first", the same idea as reminders.

## Files to change

| File | Change |
|---|---|
| `prisma/schema.prisma` | Add `PortfolioItem` |
| `lib/portfolio/schema.ts`, `lib/portfolio/server.ts` | New: checks and database work |
| `app/api/portfolio/**` | New routes |
| `store/api/index.ts`, `store/queries/index.ts` | `getPortfolio()` calls the API. Add save, change and remove, and refresh the list after each |
| `store/types.ts` | `PortfolioItem` loses `verified`, gains `url` and `otherSkills` |
| `store/client/learner-store.ts` | Remove `addedPortfolio` after the import has been live for a while |
| `app/(learner)/portfolio/view.tsx` | Empty state, edit button, `components/app/skill-search.tsx` for skills, remove the employer switch |
| `components/app/assistant.tsx` | `add_portfolio_item` saves through the API and reports a failure |
| `lib/profile/export.ts` | Add the items |
| `app/privacy/page.tsx`, `components/auth/your-data.tsx` | Portfolio is now on the account, not only in the browser |
| `store/data/portfolio.json` | Delete in step 1 |

## Build steps

- [x] **1. Remove the samples.** `getPortfolio()` returns an empty list, the file is deleted, and the page gets an empty state. Check the CV builder with no projects. No database needed
- [x] **2. Remove the employer switch** from `/portfolio` and `/settings`, and the same setting from the assistant (`SETTINGS` in `lib/assistant/tools.ts`, and its context)
- [x] **3. Add the table, routes and export.** Nothing uses them yet
- [x] **4. Move the page to the account:** add, edit, remove, then the one-time import. Update the privacy text in the same release
- [x] **5. Move the assistant action** to the API
- [x] **6. Add the link field and skill search** to the form
- [ ] **7. Clean up:** remove `addedPortfolio` from the browser store in a later release, so learners who return late still get their import

Between steps 1 and 4, added items stay in the browser as they do today.

## Limits and risks

| Risk | What we do |
|---|---|
| Learners see their list become empty after step 1 | Only samples go. Their own items stay. The empty state says what to add |
| The import fails halfway | The browser copy stays until the server confirms. `importKey` stops doubles |
| A summary holds private details | It is private to the learner. Any AI use goes through `textForAi()` |
| A link leads to a harmful page | Only the learner sees it today. Decide again before anything is shared |
| Sign-out clears the browser before the import runs | Import right after the profile loads, not when the page opens |

File uploads are not in this plan. They need storage limits, file checks and deletion rules.

## Decisions for the owner

1. **Samples:** remove them, or show them as labelled examples? *Recommended: remove. One example sentence in the empty state is enough.*
2. **Employer switch:** hide it until employers can sign in? *Recommended: yes. It promises something that does not happen.*
3. **Verified label:** wait for checked projects? *Recommended: yes.*

## Done when

- [x] A new learner sees no items on `/portfolio` and no projects in `/cv-builder`
- [ ] An item added on one device shows on another (saved on the account and shown after a reload; not tried on a second device)
- [x] An item added before the release appears once, also after a reload during the import
- [x] Learner A gets 404 when they change or delete learner B's item
- [x] A link starting with `http:` or `javascript:` is refused by the server
- [x] The data download includes the items, and "Delete my CV and data" removes them (the delete was tested in the database, not with the button)
- [x] An item approved in the assistant shows on the page
- [x] No screen shows "Verified" on a portfolio item
