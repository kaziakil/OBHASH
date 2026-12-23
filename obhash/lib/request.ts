import "server-only";

/** The JSON body, or null when it is not JSON or longer than `max` characters. Callers check its shape next. */
export async function readJson(req: Request, max = 20_000): Promise<unknown> {
  if (Number(req.headers.get("content-length")) > max * 4) return null; // a character takes at most 4 bytes
  const raw = await req.text().catch(() => "");
  if (raw.length > max) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

/** A light limit per key and minute. Each server instance counts for itself, so it slows abuse down and is not an exact limit. */
export function perMinute(max: number): (key: string) => boolean {
  const hits = new Map<string, number[]>();
  return (key) => {
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((t) => now - t < 60_000);
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5_000) hits.clear();
    return recent.length > max;
  };
}
