import "server-only";
import { del, list } from "@vercel/blob";
import { cvFolder } from "@/lib/cv/file-owner";

export const storageConfigured = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

/** More than anyone needs: one file is kept, and uploads never saved to a profile stay until "Delete CV data" */
export const MAX_CV_FILES = 20;

/** Whether the account has reached the limit, so nobody can fill our storage */
export const cvFolderFull = async (userId: string): Promise<boolean> =>
  (await list({ prefix: cvFolder(userId), limit: MAX_CV_FILES })).blobs.length >= MAX_CV_FILES;

/**
 * Deletes every CV file an account has: its whole folder, including uploads never saved to a profile, and an older
 * saved file kept outside the folder. Throws if anything could not be deleted, so callers never report success.
 */
export async function deleteCvFiles(userId: string, savedPath: string | null): Promise<void> {
  if (!storageConfigured()) {
    // Local development without storage: fine when there is no file, but a saved file cannot be deleted.
    if (savedPath) throw new Error("File storage is not set up");
    return;
  }
  const folder = cvFolder(userId);
  const paths = savedPath && !savedPath.startsWith(folder) ? [savedPath] : [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: folder, cursor, limit: 1000 });
    paths.push(...page.blobs.map((b) => b.pathname));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  for (let i = 0; i < paths.length; i += 100) await del(paths.slice(i, i + 100));
}
