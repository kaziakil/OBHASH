# store/

Screens get all their data through this folder. Roles, skills and tests come from our API. The rest is still static JSON, so moving it to the database later changes only this folder.

| Folder / file | Holds | Rule |
|---|---|---|
| `data/` | Static JSON: learning path, coach scripts, interviews, jobs, orders, sample portfolio, sample uplift report, demo learner, and the Junior Data Analyst test | Not in the database yet |
| `types.ts` | Shared TypeScript types | Screens and data use only these types |
| `api/` | Async data-access functions | Calls our API or reads `data/`. The server also reads the Junior Data Analyst test from `data/` |
| `queries/` | TanStack Query hooks and query keys | Screens read server data only through these hooks |
| `client/` | Zustand stores for the learner's own state (choices, progress) | Saved in the browser. `lib/profile/sync.ts` also saves the profile, skills, target role and CV details to the account |
| `query-client.ts` | QueryClient defaults | Used by `app/providers.tsx` |

## Rules
1. Components never import from `store/data` or `store/api` directly. Use `store/queries` for data and `store/client` for learner state.
2. Every `store/api` function is `async` and returns the final type, even when it reads static JSON.
3. Add new data as JSON in `data/`, a type in `types.ts`, a function in `api/`, a key and a hook in `queries/`.

## Still to move to the database
- Learning progress, reflections, portfolio items and settings stay in one browser.
- For static data, replace the body in `api/index.ts` with an API call and keep the name and return type.
