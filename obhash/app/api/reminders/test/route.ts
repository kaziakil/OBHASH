import { z } from "zod";
import { requireLearner } from "@/lib/profile/access";
import { publicKey, sendTest } from "@/lib/reminders/server";

// Sends a test reminder to the browser that asks, if it belongs to the signed-in learner.

const bodySchema = z.object({ endpoint: z.string().max(1000) });

export async function PUT(req: Request) {
  if (!process.env.DATABASE_URL || !publicKey()) return Response.json({ error: "Reminders are not set up yet." }, { status: 503 });
  const who = await requireLearner();
  if (who instanceof Response) return who;
  const body = bodySchema.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  try {
    const result = await sendTest(who.userId, body.data.endpoint);
    return Response.json({ result }, { status: result === "sent" ? 200 : result === "gone" ? 404 : 502 });
  } catch (e) {
    console.error("[reminders]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "We couldn't reach your account. Try again." }, { status: 500 });
  }
}
