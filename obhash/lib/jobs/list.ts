import "server-only";
import { JOB_SOURCES, jobSource } from "@/lib/jobs/open";
import { MAX_AGE_DAYS, MAX_UNSEEN_DAYS } from "@/lib/jobs/import";
import { db } from "@/lib/prisma";
import type { Job } from "@/store/types";

const daysAgo = (n: number) => new Date(Date.now() - n * 86_400_000);

/** The newest 200 adverts from the approved source. The same for every learner: the browser ranks them. */
export async function currentJobs(): Promise<Job[]> {
  if (!jobSource) return [];
  const rows = await db().job.findMany({
    where: { source: jobSource, postedAt: { gte: daysAgo(MAX_AGE_DAYS) }, lastSeenAt: { gte: daysAgo(MAX_UNSEEN_DAYS) } },
    orderBy: [{ postedAt: "desc" }, { id: "asc" }], take: 200,
    select: { id: true, title: true, company: true, location: true, url: true, skillIds: true, postedAt: true },
  });
  return rows.map(({ skillIds, postedAt, ...j }) => ({ ...j, skills: skillIds, postedAt: postedAt.toISOString(), source: JOB_SOURCES[jobSource as keyof typeof JOB_SOURCES] }));
}
