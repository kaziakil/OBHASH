import { connection } from "next/server";
import { asLearner, reply } from "@/lib/path/respond";
import { pathFor } from "@/lib/path/server";

// The signed-in learner's path for a role. Missing lessons are written after the response (lib/path/write.ts).

export const maxDuration = 60; // see the time limits in lib/path/write.ts

export async function GET(_req: Request, ctx: RouteContext<"/api/path/[roleId]">) {
  await connection();
  const { roleId } = await ctx.params;
  if (!/^[\w-]{1,120}$/.test(roleId)) return reply({ error: "There is no such role." }, 404);
  return asLearner(async (userId) => {
    const path = await pathFor(userId, roleId);
    return path ? reply(path) : reply({ error: "This role has no learning path yet." }, 404);
  });
}
