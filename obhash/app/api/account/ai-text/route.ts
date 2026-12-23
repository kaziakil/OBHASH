import { connection } from "next/server";
import { auth } from "@/lib/auth/server";
import type { AiTextChoice } from "@/lib/profile/ai-text";
import { readAiTextChoice, setAiTextChoice } from "@/lib/profile/server";

// Reads (GET), switches on (PUT) or switches off (DELETE) saving the signed-in learner's assistant chats.
// Switching off also erases the saved ones. PUT and not POST: see ../close/route.ts.

const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });

async function handle(work: (userId: string) => Promise<AiTextChoice>): Promise<Response> {
  try {
    const { data } = await auth.getSession();
    if (!data?.user) return reply({ error: "Sign in first." }, 401);
    if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
    return reply({ chats: await work(data.user.id) });
  } catch (e) {
    // Prisma errors can quote saved values, so only the error's type is logged.
    console.error("[ai-text]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't reach your account. Try again." }, 500);
  }
}

export async function GET() {
  await connection();
  return handle(readAiTextChoice);
}
export const PUT = () => handle((id) => setAiTextChoice(id, "on"));
export const DELETE = () => handle((id) => setAiTextChoice(id, "off"));
