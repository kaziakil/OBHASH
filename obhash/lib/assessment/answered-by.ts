/** The model that answered. After a gateway fallback the SDK can still report the one we asked for; the gateway's own list is right. */
export function answeredBy(reported: string | undefined, metadata: unknown): string | undefined {
  const tried = (metadata as { gateway?: { routing?: { modelAttempts?: unknown } } } | undefined)?.gateway?.routing?.modelAttempts;
  if (!Array.isArray(tried) || tried.length < 2) return reported;
  return (tried as ({ success?: boolean; canonicalSlug?: string } | null)[]).find((t) => t?.success)?.canonicalSlug ?? reported;
}
