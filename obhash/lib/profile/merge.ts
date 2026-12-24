import type { ProfileData } from "@/lib/profile/schema";

// Brings an outdated copy of the profile together with the saved one, field by field. No browser or server code here, so it can be tested offline.

/** The part of a profile version that changes only when the profile is made again or CV consent changes (profileVersion in server.ts) */
export const consentPart = (version: string | null) => version?.split(".").slice(0, 3).join(".") ?? null;

/** Sorts keys: the database gives them back in another order */
const text = (v: unknown) => JSON.stringify(v, (_, x: unknown) =>
  x && typeof x === "object" && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x);
const same = (a: unknown, b: unknown) => text(a) === text(b);

/**
 * Keeps a local change only where the saved profile still has the value the change was made on (`base`).
 * Everywhere else the saved profile wins. Without a base nothing local is kept.
 * `kept`: there are local changes left to save. `lost`: a local change was dropped.
 */
export function mergeProfile(base: ProfileData | null, local: ProfileData, saved: ProfileData): { data: ProfileData; kept: boolean; lost: boolean } {
  let kept = false, lost = false;
  function pickFields<T extends object>(b: T | undefined, l: T, s: T): T {
    const out = { ...s };
    for (const k of Object.keys(l) as (keyof T)[]) {
      if (same(l[k], s[k]) || (b && same(l[k], b[k]))) continue;
      if (b && same(s[k], b[k])) { out[k] = l[k]; kept = true; } else lost = true;
    }
    return out;
  }
  const top = pickFields<ProfileData>(base ? { ...base, profile: saved.profile } : undefined, { ...local, profile: saved.profile }, saved);
  return { data: { ...top, profile: pickFields(base?.profile, local.profile, saved.profile) }, kept, lost };
}
