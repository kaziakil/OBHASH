import "server-only";
import { createMcpAuth } from "@neon/oauth/mcp";
import { site } from "@/lib/seo";

/** The address learners paste into their AI app. Tokens must be made for exactly this address. */
export const mcpAddress = () => `${site.url}/api/mcp`;

let made: ReturnType<typeof createMcpAuth> | undefined;
/**
 * Checks tokens from Neon Auth: signature, end time, that this database branch's sign-in issued it (all branches share
 * signing keys) and that it was made for our address. Made on first use, so the build needs no settings.
 * No email or profile scope is offered, because we never share those.
 */
export const mcpAuth = () => (made ??= createMcpAuth({ baseUrl: process.env.NEON_AUTH_BASE_URL!, resource: mcpAddress(), scopesSupported: ["openid", "offline_access"] }));
