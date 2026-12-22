import "server-only";

/** Logs a failed AI request by type and status only: the error itself can hold the CV or chat text that was sent. */
export function logAiError(where: string, e: unknown) {
  const err = e as { name?: string; statusCode?: number; cause?: { name?: string } } | null;
  console.error(where, err?.name ?? "Error", err?.statusCode ?? "", err?.cause?.name ?? "");
}
