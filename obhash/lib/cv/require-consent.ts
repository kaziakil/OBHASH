import "server-only";
import { readConsentProof } from "@/lib/cv/consent-proof";
import { savedCvConsent } from "@/lib/profile/server";

/** Null when our own record shows this person agreed to us reading their CV, otherwise the response to send. */
export async function requireCvConsent(userId: string): Promise<Response | null> {
  try {
    const saved = process.env.DATABASE_URL ? await savedCvConsent(userId) : null;
    // A saved profile decides alone, so a consent withdrawn on another device counts here too.
    if (saved ?? !!(await readConsentProof(userId))) return null;
    return Response.json({ error: "Tick the box to agree first, then try again." }, { status: 403 });
  } catch (e) {
    console.error("[cv-consent]", (e as Error).name, (e as { code?: string }).code ?? "");
    return Response.json({ error: "We couldn't check your consent. Try again." }, { status: 503 });
  }
}
