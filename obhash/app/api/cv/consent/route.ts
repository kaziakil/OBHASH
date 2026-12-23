import { CV_CONSENT_FIRST, CV_CONSENT_VERSION } from "@/lib/cv/consent";
import { keepConsentProof } from "@/lib/cv/consent-proof";
import { requireLearner } from "@/lib/profile/access";
import { StaleProfile, recordCvConsent } from "@/lib/profile/server";

// Records, at the moment it happens, that the learner agreed to us reading their CV, and to which wording.
// During sign-up there is no saved profile yet, so it goes in a signed cookie that the first save copies.
export async function PUT(req: Request) {
  const who = await requireLearner(req.headers.get("x-age-confirmed") === "yes");
  if (who instanceof Response) return who;
  // The wording on the learner's screen. Pages opened before this was sent showed the first one.
  const wording = req.headers.get("x-consent-version") ?? CV_CONSENT_FIRST;
  if (wording !== CV_CONSENT_VERSION && wording !== CV_CONSENT_FIRST) {
    return Response.json({ error: "Our text about your CV has changed. Reload this page to read it, then try again.", oldText: true }, { status: 409 });
  }
  try {
    const version = process.env.DATABASE_URL ? await recordCvConsent(who.userId, req.headers.get("x-profile-version"), wording) : null;
    if (!version) await keepConsentProof(who.userId, wording);
    return Response.json({ version });
  } catch (e) {
    if (e instanceof StaleProfile) return Response.json({ error: "This page is out of date.", stale: true }, { status: 409 });
    console.error("[cv-consent]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "We couldn't save your answer. Try again." }, { status: 503 });
  }
}
