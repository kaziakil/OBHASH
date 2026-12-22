import { requireLearner } from "@/lib/profile/access";
import { StaleProfile, recordCvConsent } from "@/lib/profile/server";

// Records, at the moment it happens, that the learner agreed to us reading and keeping their CV.
// During onboarding there is no saved profile yet, so nothing is recorded here: the first save dates it.
export async function PUT(req: Request) {
  const who = await requireLearner(req.headers.get("x-age-confirmed") === "yes");
  if (who instanceof Response) return who;
  try {
    return Response.json({ version: process.env.DATABASE_URL ? await recordCvConsent(who.userId, req.headers.get("x-profile-version")) : null });
  } catch (e) {
    if (e instanceof StaleProfile) return Response.json({ error: "This page is out of date.", stale: true }, { status: 409 });
    console.error("[cv-consent]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "We couldn't save your answer. Try again." }, { status: 503 });
  }
}
