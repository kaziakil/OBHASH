import "server-only";
import { z } from "zod";
import type { JobAdapter } from "@/lib/jobs/import";

// Jobicy's public API: https://github.com/Jobicy/remote-jobs-api. Its rules: name Jobicy, link to the returned address,
// and start at most one import an hour. The feed holds the last 7 days, 100 jobs at a time.

const PAGES = 5;
const reply = z.object({ jobs: z.array(z.unknown()), nextCursor: z.string().nullish() });
const row = z.object({
  id: z.union([z.number(), z.string()]), url: z.string(), jobTitle: z.string(), companyName: z.string(), pubDate: z.string(), expiryDate: z.string().nullish(),
  jobGeo: z.string().nullish(), jobDescription: z.string().nullish(),
});

export const jobicy: JobAdapter = {
  host: "jobicy.com",
  async list() {
    const signal = AbortSignal.timeout(25_000); // for all pages together
    const all: unknown[] = [];
    let cursor: string | null | undefined;
    for (let page = 1; page <= PAGES; page++) {
      const res = await fetch(`https://jobicy.com/api/jobs?count=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { signal, cache: "no-store" });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const body = reply.parse(await res.json());
      all.push(...body.jobs);
      cursor = body.nextCursor;
      if (!cursor) break;
    }
    return all;
  },
  read(raw) {
    const j = row.parse(raw);
    return {
      sourceId: String(j.id), title: j.jobTitle, company: j.companyName, location: !j.jobGeo || j.jobGeo === "Anywhere" ? "Worldwide" : j.jobGeo, url: j.url,
      postedAt: j.pubDate, expiresAt: j.expiryDate ?? undefined, description: j.jobDescription ?? "",
    };
  },
};
