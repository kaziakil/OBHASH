import { connection } from "next/server";
import { getRoleDetail } from "@/lib/roles/server";

export async function GET(_req: Request, ctx: RouteContext<"/api/roles/[id]">) {
  await connection();
  const { id } = await ctx.params;
  try {
    const role = await getRoleDetail(id.slice(0, 120));
    if (!role) return Response.json({ error: "No role with that id." }, { status: 404 });
    return Response.json(role, { headers: { "cache-control": "public, max-age=300" } });
  } catch (e) {
    console.error("[roles]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "Roles are not available right now." }, { status: 503 });
  }
}
