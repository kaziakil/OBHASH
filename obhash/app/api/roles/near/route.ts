import { connection } from "next/server";
import { z } from "zod";
import { readJson } from "@/lib/request";
import { closestRoles } from "@/lib/roles/server";

const body = z.object({ skillIds: z.array(z.string().max(120)).max(500), exclude: z.string().max(120).optional() });

// The 3 closest roles for a list of skill ids. Nothing is saved, so no sign-in.
export async function POST(req: Request) {
  await connection();
  const parsed = body.safeParse(await readJson(req, 80_000));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  try {
    return Response.json(await closestRoles(parsed.data.skillIds, parsed.data.exclude), { headers: { "cache-control": "private, no-store" } });
  } catch (e) {
    console.error("[roles]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "Roles are not available right now." }, { status: 503 });
  }
}
