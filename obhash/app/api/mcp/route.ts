import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { withMcpAuth } from "@neon/oauth/mcp/next";
import { agentAccessOpen } from "@/lib/agent/access";
import { serverFor } from "@/lib/agent/server";
import { mcpAuth } from "@/lib/agent/token";
import { readJson } from "@/lib/request";

// The MCP server for learners' own AI apps. There is no sign-in cookie here: a token from Neon Auth says who the learner is.
// Nothing is kept between requests, so one learner's request can never use another's connection.

const failed = (status: number, message: string, headers = {}) =>
  Response.json({ jsonrpc: "2.0", error: { code: -32000, message }, id: null }, { status, headers });

async function handle(req: Request): Promise<Response> {
  if (!agentAccessOpen()) return failed(404, "Not found.");
  if (!process.env.DATABASE_URL || !process.env.NEON_AUTH_BASE_URL) return failed(503, "Not set up.");
  const auth = mcpAuth();
  return withMcpAuth(auth, async (request, who) => {
    if (request.method !== "POST") return failed(405, "Method not allowed.", { allow: "POST" });
    const parsedBody = await readJson(request);
    if (!parsedBody || typeof parsedBody !== "object") return failed(400, "The request is not JSON, or it is too long.");
    if (Array.isArray(parsedBody)) return failed(400, "Send one message at a time.");
    const server = serverFor({ authUserId: who.sub, clientId: who.clientId });
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
    await server.connect(transport);
    return transport.handleRequest(request, { parsedBody });
  }, { onError: (e) => console.error("[mcp]", (e as Error).name) })(req, undefined);
}

async function reply(req: Request): Promise<Response> {
  const res = await handle(req);
  const headers = new Headers(res.headers);
  headers.set("cache-control", "private, no-store"); // one learner's results must never be kept by a cache
  return new Response(res.body, { status: res.status, headers });
}

export { reply as GET, reply as POST, reply as DELETE };
