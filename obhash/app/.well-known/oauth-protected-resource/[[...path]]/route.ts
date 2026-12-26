import { createMetadataHandlers } from "@neon/oauth/mcp/next";
import { connection } from "next/server";
import { agentAccessOpen } from "@/lib/agent/access";
import { mcpAuth } from "@/lib/agent/token";

// Tells an AI app where to sign a learner in for /api/mcp (RFC 9728). Public, and holds nothing about anyone.

async function handle(req: Request): Promise<Response> {
  await connection();
  if (!agentAccessOpen() || !process.env.NEON_AUTH_BASE_URL) return new Response("Not found", { status: 404 });
  return createMetadataHandlers(mcpAuth()).GET(req);
}

export { handle as GET, handle as OPTIONS };
