import "server-only";
import { z } from "zod";
import type { JobAdapter } from "@/lib/jobs/import";

// Remotive's public API: https://github.com/remotive-com/remote-jobs-api. Its rules: at most 4 requests a day,
// link to the advert on Remotive and name Remotive. Our page needs a sign-in, so it needs their written yes first.
// Written from that page and never run against the real API.

const reply = z.object({ jobs: z.array(z.unknown()) });
const row = z.object({
  id: z.union([z.number(), z.string()]), url: z.string(), title: z.string(), company_name: z.string(), publication_date: z.string(),
  candidate_required_location: z.string().nullish(), description: z.string().nullish(), tags: z.array(z.string()).nullish(),
});

export const remotive: JobAdapter = {
  host: "remotive.com",
  async list() {
    const res = await fetch("https://remotive.com/api/remote-jobs", { signal: AbortSignal.timeout(25_000), cache: "no-store" });
    if (!res.ok) throw new Error(`Status ${res.status}`);
    return reply.parse(await res.json()).jobs;
  },
  read(raw) {
    const j = row.parse(raw);
    return {
      sourceId: String(j.id), title: j.title, company: j.company_name, location: j.candidate_required_location || "Remote", url: j.url,
      // Their dates have no time zone, so they are read as UTC
      postedAt: /(?:z|[+-]\d\d:?\d\d)$/i.test(j.publication_date) ? j.publication_date : `${j.publication_date}Z`,
      description: j.description ?? "", tags: j.tags ?? [],
    };
  },
};
