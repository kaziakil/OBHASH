import "server-only";
import { del, list } from "@vercel/blob";
import { cvFolder } from "@/lib/cv/file-owner";

export const storageConfigured = () => !!(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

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
