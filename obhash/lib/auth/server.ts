import { createNeonAuth } from "@neon/auth/next/server";

// Server-side Neon Auth (managed Better Auth). Values come from .env.local.
export const auth = createNeonAuth({
  baseUrl: process.env.NEON_AUTH_BASE_URL!,
  cookies: {
    secret: process.env.NEON_AUTH_COOKIE_SECRET!,
    // How long the signed copy of the session is trusted without asking Neon, in seconds (their default is 300).
    // A cookie copied before sign-out works no longer than this.
    sessionDataTtl: 60,
  },
});
