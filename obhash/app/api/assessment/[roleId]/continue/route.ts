import { connection } from "next/server";
import { continueInBackground, verify } from "@/lib/assessment/background";

// Server-to-server only: a background run that ran out of time calls this to start the next one.
// The signature (lib/assessment/background.ts) proves the call came from this server.
export const maxDuration = 60; // RUN_SECONDS + 10; Next needs a plain number here

export async function POST(req: Request, ctx: RouteContext<"/api/assessment/[roleId]/continue">) {
  await connection();
  const roleId = (await ctx.params).roleId.slice(0, 120);
  if (!verify(roleId, req.headers.get("x-assessment-signature"))) return new Response(null, { status: 403 });
  continueInBackground(roleId, req);
  return new Response(null, { status: 202 });
}
