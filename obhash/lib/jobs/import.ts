import "server-only";
import { z } from "zod";
import { jobSources, type JobSourceName } from "@/lib/jobs/open";
import { plainLine, plainText } from "@/lib/jobs/plain-text";
import { himalayas } from "@/lib/jobs/sources/himalayas";
import { jobicy } from "@/lib/jobs/sources/jobicy";
import { remotive } from "@/lib/jobs/sources/remotive";
import { db } from "@/lib/prisma";
import { buildSkillIndex, skillsInText, type SkillIndex } from "@/lib/skills/match";
import { getSkillList } from "@/lib/skills/server";

// The daily import: fetch the approved sources' adverts, find the skills in them with our own code, save them.
// Vercel may start it twice or skip a day, and both are fine: adverts are saved by source and source id.

/** One small file per source. `list` fetches the adverts, `read` turns one into the common shape or throws. */
export interface JobAdapter {
  /** Adverts must link to this site */
  host: string;
  list(): Promise<unknown[]>;
  read(raw: unknown): { sourceId: string; title: string; company: string; location: string; url: string; postedAt: string; expiresAt?: string; description: string };
}
const ADAPTERS: Record<JobSourceName, JobAdapter> = { remotive, himalayas, jobicy };

export interface ImportReport { status: "off" | "done" | "failed"; added: number; updated: number; removed: number; skipped: number; problem?: string; /** Some sources worked */ part?: boolean }

const DAY = 86_400_000;
export const MAX_AGE_DAYS = 45;
/** Adverts not seen for this long are hidden, in case the import stops working. */
export const MAX_UNSEEN_DAYS = 7;
/** Fewer skills say nothing about a match. */
const MIN_SKILLS = 3;
const MAX_ADVERTS = 5_000;
/** The broad skill kinds, such as "Speaking", match nearly every advert. */
const KINDS = ["tested", "software", "knowledge"];

const line = (max: number) => z.string().transform((s) => plainLine(s, max)).pipe(z.string().min(1));
const advertSchema = (host: string) => z.object({
  sourceId: z.string().min(1).max(300),
  title: line(160), company: line(120), location: line(100),
  url: z.string().max(500).refine((u) => onHost(u, host)),
  postedAt: z.string().transform((s) => new Date(s)).refine((d) => d.getTime() <= Date.now() + DAY), // an unreadable date fails too
  description: z.string().max(200_000).transform(plainText),
  expiresAt: z.string().transform((s) => new Date(s)).refine((d) => !Number.isNaN(d.getTime())).optional(),
});

function onHost(link: string, host: string) {
  try {
    const u = new URL(link);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && (u.hostname === host || u.hostname.endsWith(`.${host}`));
  } catch { return false; }
}

/** Each source on its own: when one fails, the others are still saved. The counts are for all of them together. */
export async function importJobs(): Promise<ImportReport> {
  const report: ImportReport = { status: "off", added: 0, updated: 0, removed: 0, skipped: 0 };
  if (!jobSources.length) return report;

  const lists = await Promise.allSettled(jobSources.map((source) => ADAPTERS[source].list()));
  const index = buildSkillIndex((await getSkillList()).filter((s) => KINDS.includes(s.kind ?? "")));
  const problems: string[] = [];
  for (const [i, source] of jobSources.entries()) {
    const list = lists[i];
    const problem = list.status === "rejected" ? `fetch: ${(list.reason as Error).name}` : await saveSource(source, list.value, index, report);
    if (problem) problems.push(`${source}: ${problem}`);
  }
  if (problems.length < jobSources.length) { // adverts from a source that is no longer approved
    report.removed += (await db().job.deleteMany({ where: { source: { notIn: jobSources } } })).count;
  }
  return problems.length ? { ...report, status: "failed", problem: problems.join("; "), part: problems.length < jobSources.length } : { ...report, status: "done" };
}

/** Saves one source's adverts and adds to the counts. An empty list, or one we can't read at all, changes nothing: the answer says why. */
async function saveSource(source: JobSourceName, list: unknown[], index: SkillIndex, report: ImportReport): Promise<string | undefined> {
  if (!list.length) return "the list is empty";
  const adapter = ADAPTERS[source];

  const now = new Date();
  const oldest = new Date(now.getTime() - MAX_AGE_DAYS * DAY);
  // An advert stays visible for up to MAX_UNSEEN_DAYS after its last import, so one that ends sooner is left out.
  const endsSoon = new Date(now.getTime() + MAX_UNSEEN_DAYS * DAY);
  const schema = advertSchema(adapter.host);
  const adverts = new Map<string, { title: string; company: string; location: string; url: string; postedAt: Date; skillIds: string[] }>();
  let readable = 0, skipped = 0;
  for (const raw of list.slice(0, MAX_ADVERTS)) {
    try {
      const { sourceId, description, expiresAt, ...a } = schema.parse(adapter.read(raw));
      readable++;
      const skillIds = skillsInText(index, `${a.title}\n${description}`).map((s) => s.id);
      if (a.postedAt >= oldest && (!expiresAt || expiresAt > endsSoon) && skillIds.length >= MIN_SKILLS) adverts.set(sourceId, { ...a, skillIds });
      else skipped++;
    } catch { skipped++; } // one bad advert does not stop the rest
  }
  if (!readable) return "no advert could be read";
  report.skipped += skipped;

  const jobs = db().job;
  const saved = new Map((await jobs.findMany({ where: { source } })).map((j) => [j.sourceId, j]));
  const seen = { lastSeenAt: now, missedRuns: 0 };
  const isNew = [...adverts].filter(([id]) => !saved.has(id));
  report.added += (await jobs.createMany({ data: isNew.map(([sourceId, a]) => ({ source, sourceId, ...a, ...seen })), skipDuplicates: true })).count;

  const changed = [...adverts].filter(([id, a]) => {
    const old = saved.get(id);
    return old && (old.title !== a.title || old.company !== a.company || old.location !== a.location || old.url !== a.url
      || old.postedAt.getTime() !== a.postedAt.getTime() || old.skillIds.join() !== a.skillIds.join());
  });
  for (let i = 0; i < changed.length; i += 5) { // 5 database connections
    await Promise.all(changed.slice(i, i + 5).map(([sourceId, a]) => jobs.updateMany({ where: { source, sourceId }, data: a })));
  }
  report.updated += changed.length;
  await jobs.updateMany({ where: { source, sourceId: { in: [...adverts.keys()] } }, data: seen });

  // Adverts that were not in the list miss one run. A second run on the same day does not count again:
  // the first miss needs 20 hours since the advert was last seen, the second 40 and the third 60.
  for (const missedRuns of [2, 1, 0]) {
    const before = new Date(now.getTime() - (missedRuns + 1) * 20 * 3_600_000);
    await jobs.updateMany({ where: { source, missedRuns, lastSeenAt: { lt: before } }, data: { missedRuns: missedRuns + 1 } });
  }
  // Gone at the source, or too old
  report.removed += (await jobs.deleteMany({ where: { source, OR: [{ missedRuns: { gte: 3 } }, { postedAt: { lt: oldest } }] } })).count;
}
