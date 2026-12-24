import { connection } from "next/server";
import { z } from "zod";
import { hasOpenTest } from "@/lib/assessment/session";
import { MAX_PROJECTS } from "@/lib/cv/summary-check";
import { writeSummary } from "@/lib/cv/summary";
import { requireLearner } from "@/lib/profile/access";
import { perMinute, readJson } from "@/lib/request";

// Up to two AI calls, one after the other.
export const maxDuration = 60;

const tooMany = perMinute(4);
/** Places in a saved list. Its length is checked against the database. */
const places = (max: number) => z.array(z.number().int().min(0).max(max - 1)).max(max).refine((l) => new Set(l).size === l.length, "Duplicate entry").optional();
const schema = z.object({
  tone: z.enum(["plain", "confident"]), projectIds: z.array(z.string().min(1).max(80)).max(MAX_PROJECTS),
  // As many as a profile can hold (lib/profile/schema.ts). Optional: a page opened before this existed leaves them out.
  jobs: places(60), education: places(40),
  /** false: the learner unticked the education level from the profile */ level: z.boolean().optional(),
});
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

/** Suggests a new CV summary from the learner's saved facts. Nothing is saved: the learner decides on the page. */
export async function POST(req: Request) {
  await connection();
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  const who = await requireLearner();
  if (who instanceof Response) return who;
  const body = schema.safeParse(await readJson(req, 2_000));
  if (!body.success) return reply({ error: "Invalid request." }, 400);
  if (tooMany(who.userId)) return reply({ error: "Too many tries. Wait a minute and try again." }, 429);
  try {
    if (await hasOpenTest(who.userId)) return reply({ error: "You have a test open. Finish it first, then rewrite your summary." }, 409);
    const { tone, ...ticked } = body.data;
    const result = await writeSummary(who, tone, ticked);
    if (result === "no-profile") return reply({ error: "Save your profile first." }, 409);
    if (result === "no-facts") return reply({ error: "Add your skills or your CV first, so there is something to write about." }, 409);
    if (result === "changed") return reply({ error: "Your saved CV has changed. Reload this page, then try again." }, 409);
    return reply(result);
  } catch (e) {
    // Database errors can quote saved values, so only the error's type is logged.
    console.error("[cv-summary]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't rewrite your summary. Try again." }, 503);
  }
}
