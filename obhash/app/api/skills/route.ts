import { connection } from "next/server";
import { getSkillList } from "@/lib/skills/server";

// The public skill list: no learner data, so no sign-in.
export async function GET() {
  await connection(); // read at request time, so the build does not need a database
  try {
    return Response.json(await getSkillList(), { headers: { "cache-control": "public, max-age=300" } });
  } catch (e) {
    console.error("[skills]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "The skill list is not available right now." }, { status: 503 });
  }
}
