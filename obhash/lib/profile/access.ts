import "server-only";
import { auth } from "@/lib/auth/server";
import { db } from "@/lib/prisma";

/** names: the sign-in name and the saved profile name, to take out of text before an AI sees it */
export type Learner = { userId: string; name: string; names: string[] };

/**
 * The signed-in person, or the response to send when they may not use a feature: signed out, account closed, or
 * age not confirmed. `ageStated`: the request itself says they are 16 or older, which is all there is during
 * onboarding, before a profile is saved.
 */
export async function requireLearner(ageStated = false): Promise<Learner | Response> {
  const no = (error: string, status: number) => Response.json({ error }, { status });
  try {
    let saved: string | undefined;
    const user = (await auth.getSession()).data?.user;
    if (!user) return no("Sign in first.", 401);
    if (process.env.DATABASE_URL) {
      const row = await db().learnerProfile.findUnique({ where: { authUserId: user.id }, select: { name: true, deletionRequestedAt: true, blockedAt: true, ageConfirmedAt: true } });
      saved = row?.name;
      if (row?.blockedAt) return no("This account is blocked. Contact us if you think this is a mistake.", 403);
      if (row?.deletionRequestedAt) return no("This account is closed.", 403);
      if (!row?.ageConfirmedAt && !ageStated) return no("Confirm that you are 16 or older first.", 403);
    }
    return { userId: user.id, name: user.name ?? "", names: [...new Set([user.name, saved].filter((n) => !!n) as string[])] };
  } catch (e) {
    console.error("[access]", (e as Error).name, (e as { code?: string }).code ?? "");
    return no("We couldn't check your account. Try again.", 503);
  }
}
