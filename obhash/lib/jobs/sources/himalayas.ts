import "server-only";
import { z } from "zod";
import type { JobAdapter } from "@/lib/jobs/import";

// Himalayas' public API: https://himalayas.app/api. Its rules: show a link to the job on Himalayas, use applicationLink
// unchanged, remove expired jobs, and never pass the jobs on to other job boards or into JobPosting structured data.
// The whole feed is over 100,000 jobs, 20 at a time, so we read only the newest ones that are open to people in every country.

const PAGES = 30;
const reply = z.object({ jobs: z.array(z.unknown()) });
const row = z.object({
  guid: z.string(), title: z.string(), companyName: z.string(), applicationLink: z.string(), pubDate: z.number(), expiryDate: z.number().nullish(),
  locationRestrictions: z.array(z.string()).nullish(), description: z.string().nullish(),
});
const iso = (seconds: number) => new Date(seconds * 1000).toISOString();

export const himalayas: JobAdapter = {
  host: "himalayas.app",
  async list() {
    const signal = AbortSignal.timeout(25_000); // for all pages together
    const all: unknown[] = [];
    for (let page = 1; page <= PAGES; page++) {
      const res = await fetch(`https://himalayas.app/jobs/api/search?worldwide=true&sort=recent&page=${page}`, { signal, cache: "no-store" });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const { jobs } = reply.parse(await res.json());
      if (!jobs.length) break;
      all.push(...jobs);
    }
    return all;
  },
  read(raw) {
    const j = row.parse(raw);
    return {
      sourceId: j.guid.replace("https://himalayas.app/companies/", ""), title: j.title, company: j.companyName,
      location: j.locationRestrictions?.join(", ") || "Worldwide", url: j.applicationLink,
      postedAt: iso(j.pubDate), expiresAt: j.expiryDate ? iso(j.expiryDate) : undefined, description: j.description ?? "",
    };
  },
};
