import { connection } from "next/server";
import { findRoles } from "@/lib/roles/server";

// The public role list and search: no learner data, so no sign-in.
export async function GET(req: Request) {
  await connection(); // read at request time, so the build does not need a database
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80);
  try {
    return Response.json(await findRoles(q), { headers: { "cache-control": "public, max-age=300" } });
  } catch (e) {
    console.error("[roles]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "Roles are not available right now." }, { status: 503 });
  }
}
