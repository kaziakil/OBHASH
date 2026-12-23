import "server-only";
import { createHash } from "node:crypto";

/** The storage folder for one account's CV files. Hashed, so the path does not reveal the user id. */
export const cvFolder = (userId: string) => `cvs/${createHash("sha256").update(userId).digest("hex").slice(0, 40)}/`;

/**
 * Whether a stored CV belongs to this account: it is in the account's folder, or it is the file already saved on
 * the account's profile (files kept before folders were tied to accounts sit in a folder named by a browser id).
 */
export const ownsCvPath = (userId: string, pathname: string, savedPath: string | null) =>
  pathname.startsWith(cvFolder(userId)) || pathname === savedPath;
