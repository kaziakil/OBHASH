# store/

Screens get all their data through this folder. Almost everything comes from our API. Only a few small files are still static JSON.

| Folder / file | Holds | Rule |
|---|---|---|
| `data/` | Static JSON: `orders.json` (the sample order on `/plans`), `skills.json` (a short skill list) and `uplift.json` (the example report on `/docs`) | Never add learner data |
| `types.ts` | Shared TypeScript types | Screens and data use only these types |
| `api/` | Async data-access functions | Calls our API. Only the sample order and the short skill list come from `data/` |
| `queries/` | TanStack Query hooks and query keys | Screens read server data only through these hooks |
| `client/` | Zustand store for the learner's own state (choices, test results) | Saved in the browser. `lib/profile/sync.ts` also saves the profile, skills, target role and CV details to the account |
| `query-client.ts` | QueryClient defaults | Used by `app/providers.tsx` |

## Rules
1. Components never import from `store/data` or `store/api` directly. Use `store/queries` for data and `store/client` for learner state.
2. Every `store/api` function is `async` and returns the final type, even when it reads static JSON.
3. New data comes from an API route: add a type in `types.ts`, a function in `api/`, and a key and a hook in `queries/`.

## Exceptions and what is left
- `app/api/cv/route.ts` and `components/docs/docs-sections.tsx` import a file from `data/` directly.
- `skills.json` is the fallback when the skill list can't be loaded.
- `orders.json` goes away with [plan 12](../docs/planning/static-features/12-plans-and-checkout.md).
- Lesson progress, reflections, portfolio, interviews and reports are in the database, each with its own API route.
