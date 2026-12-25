import { del, get, put } from "@vercel/blob";
import { auth } from "@/lib/auth/server";
import { CV_KEEP_VERSION } from "@/lib/cv/consent";
import { dropConsentProof, dropFileProof, keepFileProof } from "@/lib/cv/consent-proof";
import { cvFolder, ownsCvPath } from "@/lib/cv/file-owner";
import { requireCvConsent } from "@/lib/cv/require-consent";
import { attachment, personFileName } from "@/lib/file-name";
import { MAX_CV_FILES, cvFolderFull, deleteCvFiles, storageConfigured as configured } from "@/lib/cv/storage";
import { signedOutLimit } from "@/lib/cv/signed-out-limit";
import { requireLearner } from "@/lib/profile/access";
import { savedCvPath, withdrawCv } from "@/lib/profile/server";
import { perMinute } from "@/lib/request";

// Keeps the learner's original CV file in a private Vercel Blob store, so it can be downloaded again
// from the profile. Files are never public: they are read back only through this route, by the account that owns them.
// Vercel Functions take at most 4.5 MB per request body, so the file is sent as the raw body (no form
// wrapper) and capped at 4.5 MB. Needs BLOB_READ_WRITE_TOKEN (or Vercel OIDC with a connected store).

const MAX_FILE_BYTES = 4_500_000;

const fail = (error: string, status: number) => Response.json({ error }, { status });

/** Zip archives keep the names of their files as plain text. */
const isWord = (b: Uint8Array) => ["[Content_Types].xml", "word/"].every((name) => Buffer.from(b.buffer, b.byteOffset, b.byteLength).includes(name));

/** The file type from its first bytes, never from the name or the browser's claim. */
function sniff(b: Uint8Array): { ext: string; type: string } | null {
  const starts = (...xs: number[]) => xs.every((x, i) => b[i] === x);
  if (starts(0x25, 0x50, 0x44, 0x46, 0x2d)) return { ext: "pdf", type: "application/pdf" }; // %PDF-
  // A Word file is a zip with these names in it. Any other zip is refused.
  if (starts(0x50, 0x4b, 0x03, 0x04)) return isWord(b) ? { ext: "docx", type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" } : null;
  if (!b.subarray(0, 4096).includes(0)) return { ext: "txt", type: "text/plain; charset=utf-8" };
  return null;
}

// Only our own CV paths, with a random suffix from put(); no "..", no other folders.
const validPath = (p: string | null): p is string => !!p && /^cvs\/[a-z0-9-]{8,64}\/cv-[A-Za-z0-9]+\.(pdf|docx|txt)$/.test(p);

const tooMany = perMinute(10); // uploads per account
const TRY_LATER = "Too many uploads. Wait a minute and try again.";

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

/** Upload: raw file bytes as the body, with the header x-cv-consent: yes, sent when the learner ticked "keep my file", and x-keep-version, the wording they saw. */
export async function POST(req: Request) {
  if (!configured()) return fail("File storage is not set up.", 503);
  if (signedOutLimit(req)) return fail(TRY_LATER, 429);
  if (req.headers.get("x-cv-consent") !== "yes") return fail("Consent is needed to keep your CV.", 400);
  // A page opened before this was sent showed the first wording, which is still the current one.
  if ((req.headers.get("x-keep-version") ?? CV_KEEP_VERSION) !== CV_KEEP_VERSION) return fail("Our text about keeping your CV has changed. Reload this page to read it, then try again.", 409);
  const who = await requireLearner(req.headers.get("x-age-confirmed") === "yes");
  if (who instanceof Response) return who;
  const { userId } = who;
  if (tooMany(userId)) return fail(TRY_LATER, 429);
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
    // Without the record the file is still kept: the learner asked for that.
    await keepFileProof(userId, blob.pathname, CV_KEEP_VERSION).catch((e) => console.error("[cv-file] choice not recorded:", (e as Error).name));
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
 * With ?p=, deletes one kept file. Adding &unsaved=1 (a file replaced before it was saved) refuses the file that the
 * saved profile uses, for example when it was saved in another tab. Without ?p= ("Delete CV data"), deletes every CV file
 * of the account and what we read from them, and withdraws consent. Owner only.
 */
export async function DELETE(req: Request) {
  if (!new URL(req.url).searchParams.has("p")) return deleteAll();
  if (!configured()) return fail("File storage is not set up.", 503);
  const pathname = await ownFile(req);
  if (typeof pathname !== "string") return pathname;
  try {
    if (new URL(req.url).searchParams.has("unsaved") && process.env.DATABASE_URL) {
      const userId = await sessionUser();
      if (!userId) return fail("Sign in first.", 401);
      if ((await savedCvPath(userId)) === pathname) return fail("Your profile uses this file.", 409);
    }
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
    await dropFileProof();
    return Response.json(withdrawn);
  } catch (e) {
    console.error("[cv-file] delete all failed:", (e as Error).name);
    return fail("We couldn't delete your CV data. Try again.", 502);
  }
}
