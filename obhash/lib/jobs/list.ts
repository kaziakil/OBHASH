import "server-only";
import { JOB_SOURCES, jobSources, type JobSourceName } from "@/lib/jobs/open";
import { MAX_AGE_DAYS, MAX_UNSEEN_DAYS } from "@/lib/jobs/import";
import { db } from "@/lib/prisma";
import type { Job } from "@/store/types";

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

/** The newest 200 adverts of each approved source, newest first. The same for every learner: the browser ranks them. */
export async function currentJobs(): Promise<Job[]> {
  const lists = await Promise.all(jobSources.map((source) => db().job.findMany({
    where: { source, postedAt: { gte: daysAgo(MAX_AGE_DAYS) }, lastSeenAt: { gte: daysAgo(MAX_UNSEEN_DAYS) } },
    orderBy: [{ postedAt: "desc" }, { id: "asc" }], take: 200,
    select: { id: true, source: true, title: true, company: true, location: true, url: true, skillIds: true, postedAt: true },
  })));
  const rows = lists.flat().sort((a, b) => b.postedAt.getTime() - a.postedAt.getTime());
  // The same job on two sites shows once, from the site that has it newest
  const key = (j: (typeof rows)[number]) => `${j.title}|${j.company}`.toLowerCase();
  const elsewhere = new Map<string, string>();
  for (const j of rows) if (!elsewhere.has(key(j))) elsewhere.set(key(j), j.source);
  return rows.filter((j) => elsewhere.get(key(j)) === j.source)
    .map(({ skillIds, postedAt, source, ...j }) => ({ ...j, skills: skillIds, postedAt: postedAt.toISOString(), source: JOB_SOURCES[source as JobSourceName] }));
}
