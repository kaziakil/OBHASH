# Neon Auth with Google sign-in: plan

**Status, 23 Dec 2026: built and live.** Google sign-in works and the session is connected to the learner's saved profile. Prisma uses the same Neon database. Still to confirm in the Neon console: our own Google client instead of the shared keys, and the trusted domains. The text below is the original plan.

Scope for now: Google sign-in only, wired to the `/sign-in` page. Nothing else (no proxy, no database tables, no Prisma yet).

## What we know

- Neon Auth is managed Better Auth. The Neon console (project `obhash`, branch `production`, Better Auth section) shows it is enabled.
- Google is already listed as an OAuth provider with **Shared keys**. Shared keys are for development only. Production needs our own Google OAuth client.
- Auth URL for this branch: `https://ep-bitter-band-bij5gmjr.neonauth.c-5.ap-southeast-1.aws.neon.tech/neondb/auth`
- Neon Auth is marked Beta in the docs.
- Google's redirect URI is `{NEON_AUTH_BASE_URL}/callback/google`. Add this to the Google client when we move off shared keys.

## Packages and config

- Package: `@neon/auth` (the Neon reference docs use this name; `@neondatabase/auth` also exists on npm but is not what the reference shows).
- Env vars in `.env.local` (gitignored):
  - `NEON_AUTH_BASE_URL`: the Auth URL above.
  - `NEON_AUTH_COOKIE_SECRET`: 32+ characters, generated with `openssl rand -base64 32`.

## Files to change

| File | Purpose |
|---|---|
| `lib/auth/server.ts` | `createNeonAuth({ baseUrl, cookies: { secret } })` |
| `lib/auth/client.ts` | `createAuthClient()` for browser code |
| `app/api/auth/[...path]/route.ts` | `export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();` |
| `app/sign-in/page.tsx` | "Continue with Google" calls `authClient.signIn.social({ provider: "google", callbackURL: "/onboarding" })` |
| `.env.example` | Add the two variables with placeholder values |

## Verify

1. `npm run build` passes (or `npx tsc --noEmit`).
2. `npm run lint` passes on changed files.
3. In Chrome on `http://localhost:3000/sign-in`, click Google, complete sign-in, and confirm we land on `/onboarding` with a session.

## Open items

- **Localhost:** the Neon Auth settings have an "Allow Localhost" toggle, currently off. It may need to be on for `http://localhost:3000` to work. This is an account setting change, so it needs the owner's approval.
- **Trusted domains:** `callbackURL` must be on a trusted domain. Add the production domain before deploy.
- **Production Google client:** replace shared keys before launch (see the `neon neon-auth oauth-provider update` command in the Neon docs).
- **Downstream:** the learner store and demo data still drive the app after sign-in. Wiring the Neon session into the learner store is a later step.
- **Prisma:** planned later on the same Neon database. Not part of this step.
