import { del, get, put } from "@vercel/blob";
import { auth } from "@/lib/auth/server";
import { dropConsentProof } from "@/lib/cv/consent-proof";
import { cvFolder, ownsCvPath } from "@/lib/cv/file-owner";
import { requireCvConsent } from "@/lib/cv/require-consent";
import { attachment, personFileName } from "@/lib/file-name";
import { MAX_CV_FILES, cvFolderFull, deleteCvFiles, storageConfigured as configured } from "@/lib/cv/storage";
import { requireLearner } from "@/lib/profile/access";
import { savedCvPath, withdrawCv } from "@/lib/profile/server";

// Keeps the learner's original CV file in a private Vercel Blob store, so it can be downloaded again
// from the profile. Files are never public: they are read back only through this route, by the account that owns them.
// Vercel Functions take at most 4.5 MB per request body, so the file is sent as the raw body (no form
// wrapper) and capped at 4.5 MB. Needs BLOB_READ_WRITE_TOKEN (or Vercel OIDC with a connected store).

const MAX_FILE_BYTES = 4_500_000;

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** The file type from its first bytes, never from the name or the browser's claim. */
function sniff(b: Uint8Array): { ext: string; type: string } | null {
  const starts = (...xs: number[]) => xs.every((x, i) => b[i] === x);
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return { ext: "pdf", type: "application/pdf" }; // %PDF-
  if (starts(0x50, 0x4b, 0x03, 0x04)) return { ext: "docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" };
  if (!b.subarray(0, 4096).includes(0)) return { ext: "txt", type: "text/plain; charset=utf-8" };
  return null;
}

// Only our own CV paths, with a random suffix from put(); no "..", no other folders.
const validPath = (p: string | null): p is string => !!p && /^cvs\/[a-z0-9-]{8,64}\/cv-[A-Za-z0-9]+\.(pdf|docx|txt)$/.test(p);

/* light per-client rate limit */
const hits = new Map<string, number[]>();
function limited(key: string) {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  hits.set(key, recent);
  if (hits.size > 5_000) hits.clear();
  return recent.length > 10;
}
const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";

/** The signed-in user's id, always from the session and never from the request */
const sessionUser = async () => (await auth.getSession()).data?.user?.id ?? null;

/** The requested file's path when it belongs to the signed-in user, otherwise the response to send */
async function ownFile(req: Request): Promise<string | Response> {
  try {
    const userId = await sessionUser();
    if (!userId) return fail("Sign in first.", 401);
    const pathname = new URL(req.url).searchParams.get("p");
    // Someone else's file gets the same answer as a missing one.
    if (!validPath(pathname)) return fail("Not found.", 404);
    const saved = pathname.startsWith(cvFolder(userId)) ? null : await savedCvPath(userId);
    return ownsCvPath(userId, pathname, saved) ? pathname : fail("Not found.", 404);
  } catch (e) {
    console.error("[cv-file] owner check failed:", (e as Error).name);
    return fail("We couldn't reach your file. Try again.", 503);
  }
}

/** Upload: raw file bytes as the body, with the header x-cv-consent: yes, sent when the learner ticked "keep my file". */
export async function POST(req: Request) {
  if (!configured()) return fail("File storage is not set up.", 503);
  if (limited(ipOf(req))) return fail("Too many uploads. Wait a minute and try again.", 429);
  if (req.headers.get("x-cv-consent") !== "yes") return fail("Consent is needed to keep your CV.", 400);
  const who = await requireLearner(req.headers.get("x-age-confirmed") === "yes");
  if (who instanceof Response) return who;
  const { userId } = who;
  const refused = await requireCvConsent(userId);
  if (refused) return refused;
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_FILE_BYTES) return fail("That file is over 4.5 MB.", 413);

  const bytes = new Uint8Array(await req.arrayBuffer());
  if (!bytes.length) return fail("That file is empty.", 400);
  if (bytes.length > MAX_FILE_BYTES) return fail("That file is over 4.5 MB.", 413);
  const kind = sniff(bytes);
  if (!kind) return fail("Only PDF, Word (.docx) or text files can be kept.", 415);

  try {
    if (await cvFolderFull(userId)) return fail(`You already have ${MAX_CV_FILES} CV files. Use "Delete CV data" on your profile first.`, 409);
    const blob = await put(`${cvFolder(userId)}cv.${kind.ext}`, Buffer.from(bytes), {
      access: "private",
      addRandomSuffix: true,
      contentType: kind.type,
    });
    return Response.json({ pathname: blob.pathname, size: bytes.length, type: kind.ext, uploadedAt: new Date().toISOString() });
  } catch (e) {
    console.error("[cv-file] upload failed:", (e as Error).name);
    return fail("We couldn't keep your file. Your skills were still read.", 502);
  }
}

/** Download a kept CV. Owner only. */
export async function GET(req: Request) {
  if (!configured()) return fail("File storage is not set up.", 503);
  const pathname = await ownFile(req);
  if (typeof pathname !== "string") return pathname;
  const result = await get(pathname, { access: "private" }).catch(() => null);
  if (!result || result.statusCode !== 200) return fail("Not found.", 404);
  const ext = pathname.split(".").pop()!;
  const name = (await auth.getSession().catch(() => null))?.data?.user?.name;
  return new Response(result.stream, {
    headers: {
      "content-type": result.blob.contentType,
      "content-disposition": attachment(personFileName(name, "CV", ext), `CV.${ext}`),
      "x-content-type-options": "nosniff",
      "cache-control": "private, no-store",
    },
  });
}

/**
 * With ?p=, deletes one kept file (when a new CV replaces it). Without it ("Delete CV data"), deletes every CV file
 * of the account and what we read from them, and withdraws consent. Owner only.
 */
export async function DELETE(req: Request) {
  if (!new URL(req.url).searchParams.has("p")) return deleteAll();
  if (!configured()) return fail("File storage is not set up.", 503);
  const pathname = await ownFile(req);
  if (typeof pathname !== "string") return pathname;
  try {
    await del(pathname);
  } catch (e) {
    console.error("[cv-file] delete failed:", (e as Error).name);
    return fail("We couldn't delete your file. Try again.", 502);
  }
  return new Response(null, { status: 204 });
}

async function deleteAll(): Promise<Response> {
  try {
    const userId = await sessionUser();
    if (!userId) return fail("Sign in first.", 401);
    // Files first: if that fails, the saved profile still points to them and the person can try again.
    await deleteCvFiles(userId, await savedCvPath(userId));
    const withdrawn = await withdrawCv(userId);
    await dropConsentProof();
    return Response.json(withdrawn);
  } catch (e) {
    console.error("[cv-file] delete all failed:", (e as Error).name);
    return fail("We couldn't delete your CV data. Try again.", 502);
  }
}
