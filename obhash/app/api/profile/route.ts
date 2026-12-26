import { del } from "@vercel/blob";
import { auth } from "@/lib/auth/server";
import { dropConsentProof, dropFileProof, readConsentProof, readFileProof } from "@/lib/cv/consent-proof";
import { cvFolder, ownsCvPath } from "@/lib/cv/file-owner";
import { deleteCvFiles } from "@/lib/cv/storage";
import { profileSchema } from "@/lib/profile/schema";
import { AgeNotConfirmed, StaleProfile, accountState, checkSavable, deleteProfile, readProfile, savedCvFile, savedCvPath, saveProfile } from "@/lib/profile/server";

// The signed-in learner's own profile. The user always comes from the session, never from the request.

const MAX_BODY = 300_000;
const headers = { "cache-control": "private, no-store" };
const reply = (body: unknown, status = 200) => Response.json(body, { status, headers });

async function handle(work: (userId: string) => Promise<Response>): Promise<Response> {
  try {
    const { data } = await auth.getSession();
    if (!data?.user) return reply({ error: "Sign in first." }, 401);
    if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
    return await work(data.user.id);
  } catch (e) {
    if (e instanceof StaleProfile) return reply({ error: "This page is out of date.", stale: true }, 409);
    if (e instanceof AgeNotConfirmed) return reply({ error: "Confirm that you are 16 or older first.", age: true }, 403);
    // Prisma errors can quote the values being saved, so only the error's type is logged.
    console.error("[profile]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't reach your saved profile. Try again." }, 500);
  }
}

export async function GET() {
  return handle(async (id) => {
    const state = await accountState(id);
    if (state === "open") return reply({ profile: await readProfile(id) });
    // The closed-account page only needs to know whether there is a CV file to download.
    return reply({ profile: null, closed: true, blocked: state === "blocked", cvFile: await savedCvFile(id) });
  });
}

export async function PUT(req: Request) {
  return handle(async (id) => {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return reply({ error: "That profile is too large." }, 413);
    let body: unknown;
    try { body = JSON.parse(raw); } catch { return reply({ error: "Invalid request." }, 400); }
    const parsed = profileSchema.safeParse(body);
    if (!parsed.success) return reply({ error: "Invalid request." }, 400);
    const state = await accountState(id);
    if (state === "blocked") return reply({ error: "This account is blocked. Contact us if you think this is a mistake.", closed: true, blocked: true }, 403);
    if (state === "closed") return reply({ error: "This account is closed.", closed: true }, 403);
    await checkSavable(id, parsed.data);
    const path = parsed.data.cvFile?.pathname ?? null;
    const saved = await savedCvPath(id);
    // The CV file route trusts the saved path, so a path that isn't this account's is never saved.
    // The rest of the profile still is: refusing it all would leave an older browser unable to save anything.
    const foreign = path !== null && !ownsCvPath(id, path, saved);
    // A file from before account folders can be found only while the profile points to it, so a replaced one is
    // deleted before the save. If that fails nothing is saved, and the browser tries again.
    if (saved && !foreign && saved !== path && !saved.startsWith(cvFolder(id))) await del(saved);
    const proof = await readConsentProof(id);
    // Only a file that is new on the profile gets a date: when its owner chose to keep it.
    const kept = path && !foreign && saved !== path ? { proof: await readFileProof(id, path) } : null;
    const version = await saveProfile(id, parsed.data, foreign, proof, kept);
    if (proof) await dropConsentProof(); // it is on the profile now
    if (kept?.proof) await dropFileProof();
    // Any other replaced file goes only after the save, so a refused save never costs the learner their file.
    // If this fails the file is still in the account's folder, where "Delete CV data" removes it.
    if (saved && path && !foreign && saved !== path && saved.startsWith(cvFolder(id))) {
      await del(saved).catch((e) => console.error("[profile] replaced CV file delete failed:", (e as Error).name));
    }
    return reply({ ok: true, version });
  });
}

export async function DELETE() {
  return handle(async (id) => {
    // Files first: if storage fails, the profile is still there and the person can try again.
    try {
      await deleteCvFiles(id, await savedCvPath(id));
    } catch (e) {
      console.error("[profile] CV files delete failed:", (e as Error).name);
      return reply({ error: "We couldn't delete your CV file. Try again." }, 502);
    }
    await deleteProfile(id);
    await dropConsentProof();
    await dropFileProof();
    return reply({ ok: true });
  });
}
