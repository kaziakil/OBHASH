import "server-only";
import { z } from "zod";
import { jobSource, type JobSourceName } from "@/lib/jobs/open";
import { plainLine, plainText } from "@/lib/jobs/plain-text";
import { remotive } from "@/lib/jobs/sources/remotive";
import { db } from "@/lib/prisma";
import { buildSkillIndex, skillsInText } from "@/lib/skills/match";
import { getSkillList } from "@/lib/skills/server";

// The daily import: fetch the approved source's adverts, find the skills in them with our own code, save them.
// Vercel may start it twice or skip a day, and both are fine: adverts are saved by source and source id.

/** One small file per source. `list` fetches the adverts, `read` turns one into the common shape or throws. */
export interface JobAdapter {
  /** Adverts must link to this site */
  host: string;
  list(): Promise<unknown[]>;
  read(raw: unknown): { sourceId: string; title: string; company: string; location: string; url: string; postedAt: string; description: string; tags: string[] };
}
const ADAPTERS: Record<JobSourceName, JobAdapter> = { remotive };

export interface ImportReport { status: "off" | "done" | "failed"; added: number; updated: number; removed: number; skipped: number; problem?: string }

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
  sourceId: z.string().min(1).max(100),
  title: line(160), company: line(120), location: line(100),
  url: z.string().max(500).refine((u) => onHost(u, host)),
  postedAt: z.string().transform((s) => new Date(s)).refine((d) => d.getTime() <= Date.now() + DAY), // an unreadable date fails too
  description: z.string().max(200_000).transform(plainText),
  tags: z.array(z.string().max(100)).max(100),
});

function onHost(link: string, host: string) {
  try {
    const u = new URL(link);
    return u.protocol === "https:" && !u.username && !u.password && !u.port && (u.hostname === host || u.hostname.endsWith(`.${host}`));
  } catch { return false; }
}

export async function importJobs(): Promise<ImportReport> {
  const report: ImportReport = { status: "off", added: 0, updated: 0, removed: 0, skipped: 0 };
  if (!jobSource) return report;
  const source = jobSource;
  const adapter = ADAPTERS[source];
  const failed = (problem: string): ImportReport => ({ ...report, status: "failed", problem });

  // A failed or empty fetch, or a list we can't read at all, changes nothing.
  let list: unknown[];
  try { list = await adapter.list(); } catch (e) { return failed(`fetch: ${(e as Error).name}`); }
  if (!list.length) return failed("the list is empty");

  const now = new Date();
  const oldest = new Date(now.getTime() - MAX_AGE_DAYS * DAY);
  const index = buildSkillIndex((await getSkillList()).filter((s) => KINDS.includes(s.kind ?? "")));
  const schema = advertSchema(adapter.host);
  const adverts = new Map<string, { title: string; company: string; location: string; url: string; postedAt: Date; skillIds: string[] }>();
  let readable = 0;
  for (const raw of list.slice(0, MAX_ADVERTS)) {
    try {
      const { sourceId, description, tags, ...a } = schema.parse(adapter.read(raw));
      readable++;
      const skillIds = skillsInText(index, `${a.title}\n${description}`, tags).map((s) => s.id);
      if (a.postedAt >= oldest && skillIds.length >= MIN_SKILLS) adverts.set(sourceId, { ...a, skillIds });
      else report.skipped++;
    } catch { report.skipped++; } // one bad advert does not stop the rest
  }
  if (!readable) return failed("no advert could be read");

  const jobs = db().job;
  const saved = new Map((await jobs.findMany({ where: { source } })).map((j) => [j.sourceId, j]));
  const seen = { lastSeenAt: now, missedRuns: 0 };
  const isNew = [...adverts].filter(([id]) => !saved.has(id));
  report.added = (await jobs.createMany({ data: isNew.map(([sourceId, a]) => ({ source, sourceId, ...a, ...seen })), skipDuplicates: true })).count;

  const changed = [...adverts].filter(([id, a]) => {
    const old = saved.get(id);
    return old && (old.title !== a.title || old.company !== a.company || old.location !== a.location || old.url !== a.url
      || old.postedAt.getTime() !== a.postedAt.getTime() || old.skillIds.join() !== a.skillIds.join());
  });
  for (let i = 0; i < changed.length; i += 5) { // 5 database connections
    await Promise.all(changed.slice(i, i + 5).map(([sourceId, a]) => jobs.updateMany({ where: { source, sourceId }, data: a })));
  }
  report.updated = changed.length;
  await jobs.updateMany({ where: { source, sourceId: { in: [...adverts.keys()] } }, data: seen });

  // Adverts that were not in the list miss one run. A second run on the same day does not count again:
  // the first miss needs 20 hours since the advert was last seen, the second 40 and the third 60.
  for (const missedRuns of [2, 1, 0]) {
    const before = new Date(now.getTime() - (missedRuns + 1) * 20 * 3_600_000);
    await jobs.updateMany({ where: { source, missedRuns, lastSeenAt: { lt: before } }, data: { missedRuns: missedRuns + 1 } });
  }
  // Gone at the source, too old, or from a source that is no longer the approved one
  report.removed = (await jobs.deleteMany({ where: { OR: [{ missedRuns: { gte: 3 } }, { postedAt: { lt: oldest } }, { source: { not: source } }] } })).count;
  return { ...report, status: "done" };
}
