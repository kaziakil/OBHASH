# store/

All app data lives here, even static data, so moving to a real backend later changes only this folder.

| Folder / file | Holds | Rule |
|---|---|---|
| `data/` | Static JSON (roles, skills, role skills, demo learner) | Same shape as the future database tables |
| `types.ts` | Shared TypeScript types | Screens and data use only these types |
| `api/` | Async data-access functions | The only code that reads `data/`. Stage 2: swap each body for a `fetch` call |
| `queries/` | TanStack Query hooks and query keys | Screens read server data only through these hooks |
| `client/` | Zustand stores for the learner's own state (choices, progress) | Saved in the browser in Stage 1; Stage 2 turns actions into API mutations |
| `query-client.ts` | QueryClient defaults | Used by `app/providers.tsx` |

## Rules
1. Components never import from `store/data` or `store/api` directly. Use `store/queries` for data and `store/client` for learner state.
2. Every `store/api` function is `async` and returns the final type, even when it reads static JSON.
3. Add new data as JSON in `data/`, a type in `types.ts`, a function in `api/`, a key and a hook in `queries/`.

## Moving to the backend (Stage 2)
- Replace the bodies in `api/index.ts` with API calls; keep the names and return types.
- Turn `client/` actions into `useMutation` hooks that write to the API and invalidate the matching query keys.
