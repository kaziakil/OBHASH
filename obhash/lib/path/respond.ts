import "server-only";
import { requireLearner } from "@/lib/profile/access";

export const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

/** Runs a path request for the signed-in learner. Database errors can quote saved values, so only their type is logged. */
export async function asLearner(work: (userId: string) => Promise<Response>): Promise<Response> {
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  const who = await requireLearner();
  if (who instanceof Response) return who;
  try {
    return await work(who.userId);
  } catch (e) {
    console.error("[path]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't reach your learning path. Try again." }, 503);
  }
}
