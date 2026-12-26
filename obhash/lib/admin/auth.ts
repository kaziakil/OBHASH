import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { db } from "@/lib/prisma";

// Sign-in for our own team, apart from the learners' Neon Auth (lib/auth). Email and password only: there is no Google or
// other provider here, and sign-up is off. Its other calls (set a role, change an email) are never given an address:
// only app/api/admin/session/route.ts and lib/admin/access.ts may import this file.

const create = () => betterAuth({
  baseURL: process.env.NEXT_PUBLIC_SITE_URL,
  basePath: "/api/admin/session",
  secret: process.env.ADMIN_AUTH_SECRET,
  database: prismaAdapter(db(), { provider: "postgresql" }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: { modelName: "adminUser" },
  account: { modelName: "adminAccount", accountLinking: { enabled: false } },
  verification: { modelName: "adminVerification" },
  // 8 hours from sign-in, never made longer
  session: { modelName: "adminSession", expiresIn: 8 * 3600, disableSessionRefresh: true },
  plugins: [admin({ defaultRole: "none", adminRoles: ["admin"] })],
  advanced: {
    cookiePrefix: "obhash-admin", useSecureCookies: true,
    defaultCookieAttributes: { httpOnly: true, secure: true, sameSite: "strict", path: "/" },
    ipAddress: { disableIpTracking: true },
  },
  logger: { disabled: true }, // its messages can hold an email address
  telemetry: { enabled: false },
});

let made: ReturnType<typeof create> | undefined;
/** Made on first use, so the build needs no database or secret. */
export function adminAuth() {
  if ((process.env.ADMIN_AUTH_SECRET ?? "").length < 32) throw new Error("ADMIN_AUTH_SECRET is not set");
  return (made ??= create());
}
