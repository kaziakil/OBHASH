import "server-only";
import { db } from "@/lib/prisma";

// Checks the free pages in the Resource table. People add them (scripts/review-lessons.mjs), never AI.

/** A link is hidden after this many failed checks in a row */
export const HIDE_AFTER = 2;
const TRUSTED = ["learn.microsoft.com", "support.microsoft.com", "developer.mozilla.org", "www.freecodecamp.org", "www.khanacademy.org", "docs.python.org", "pandas.pydata.org", "www.postgresql.org"];
const TIMEOUT_MS = 8_000;
const RUN_MS = 45_000;
const AT_ONCE = 5;

/** https, on the trusted list, and not only a site's home page */
export function trusted(address: string): boolean {
  try {
    const u = new URL(address);
    return u.protocol === "https:" && !u.port && !u.username && TRUSTED.includes(u.hostname) && u.pathname.replace(/\/+$/, "") !== "";
  } catch { return false; }
}

/** Opens a page and follows up to 3 redirects by hand, so a page can't send us to a site that is not trusted. */
async function works(address: string): Promise<boolean> {
  let url = address;
  try {
    for (let hop = 0; hop < 4; hop++) {
      if (!trusted(url)) return false;
      const res = await fetch(url, { redirect: "manual", signal: AbortSignal.timeout(TIMEOUT_MS), headers: { "user-agent": "link-check" } });
      await res.body?.cancel();
      const to = res.headers.get("location");
      if (res.status < 300 || res.status >= 400 || !to) return res.ok;
      url = new URL(to, url).href;
    }
  } catch { /* no answer */ }
  return false;
}

/** Checks the links that were checked longest ago first. What doesn't fit in this run is first in the next one. */
export async function checkLinks(): Promise<{ ok: number; failed: number; left: number }> {
  const stopAt = Date.now() + RUN_MS;
  const all = await db().resource.findMany({ orderBy: { checkedAt: { sort: "asc", nulls: "first" } }, select: { id: true, url: true } });
  const report = { ok: 0, failed: 0, left: all.length };
  while (report.left && Date.now() < stopAt) {
    const batch = all.slice(all.length - report.left, all.length - report.left + AT_ONCE);
    await Promise.all(batch.map(async ({ id, url }) => {
      const ok = await works(url);
      await db().resource.update({ where: { id }, data: { checkedAt: new Date(), failures: ok ? 0 : { increment: 1 } } });
      report[ok ? "ok" : "failed"]++;
    }));
    report.left -= batch.length;
  }
  return report;
}
