import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { type ItemData, MAX_ITEMS, type OldItem } from "@/lib/portfolio/schema";
import { db } from "@/lib/prisma";
import { requireLearner } from "@/lib/profile/access";
import { buildSkillIndex, matchSkill, type SkillIndex } from "@/lib/skills/match";
import { getSkillList } from "@/lib/skills/server";
import type { PortfolioItem } from "@/store/types";

// The learner's own work samples. Every query is limited to the signed-in person's rows.

export const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: { "cache-control": "private, no-store" } });
export const NO_PROFILE = "Save your profile first.";
export const NO_ITEM = "This work sample is not there any more.";
export const NEWER = "This work sample was changed in another tab or on another device. What you typed here is not saved yet.";

export const NEWER_KEPT = "This work sample was changed in another tab or on another device, so we did not remove it.";

/** Sign-in check and error answers shared by the portfolio routes */
export async function handle(work: (userId: string) => Promise<Response>): Promise<Response> {
  if (!process.env.DATABASE_URL) return reply({ error: "The database is not set up." }, 503);
  const who = await requireLearner();
  if (who instanceof Response) return who;
  try {
    return await work(who.userId);
  } catch (e) {
    // Prisma errors can quote saved values, so only the error's type is logged.
    console.error("[portfolio]", (e as Error).name, (e as { code?: string }).code ?? "");
    return reply({ error: "We couldn't reach your portfolio. Try again." }, 500);
  }
}

/** Another site can make a visitor's browser post a form, but not JSON. */
export const isJson = (req: Request) => !!req.headers.get("content-type")?.toLowerCase().startsWith("application/json");

const FIELDS = { id: true, title: true, summary: true, skillIds: true, otherSkills: true, url: true, doneOn: true, updatedAt: true } as const;
type Row = Prisma.PortfolioItemGetPayload<{ select: typeof FIELDS }>;
const toItem = ({ skillIds, doneOn, updatedAt, ...r }: Row): PortfolioItem =>
  ({ ...r, skills: skillIds, date: doneOn.toISOString().slice(0, 10), updatedAt: updatedAt.toISOString() });

const skillIndex = async () => {
  const list = await getSkillList();
  return { ids: new Set(list.map((s) => s.id)), index: buildSkillIndex(list) };
};

/** Skill ids from our list, and the names we can't match as text. Each skill once. */
function sortSkills({ ids, index }: { ids: Set<string>; index: SkillIndex }, chosen: string[], names: string[]) {
  const known = new Set(chosen.filter((id) => ids.has(id)));
  const other = new Map<string, string>();
  for (const name of [...chosen.filter((id) => !ids.has(id)), ...names]) {
    const skill = matchSkill(index, name);
    if (skill) known.add(skill.id); else if (!other.has(name.toLowerCase())) other.set(name.toLowerCase(), name);
  }
  return { skillIds: [...known], otherSkills: [...other.values()] };
}

const toRow = async (d: ItemData) => ({
  title: d.title, summary: d.summary, url: d.url, doneOn: new Date(d.date), ...sortSkills(await skillIndex(), d.skillIds, d.skillNames),
});

/** The learner's items, newest work first. Null without a saved profile. */
export async function listItems(authUserId: string): Promise<PortfolioItem[] | null> {
  const row = await db().learnerProfile.findUnique({
    where: { authUserId }, select: { portfolio: { select: FIELDS, orderBy: [{ doneOn: "desc" }, { createdAt: "desc" }] } },
  });
  return row && row.portfolio.map(toItem);
}

/** Locks the learner's profile until the transaction ends, so two requests can't both take the last free place. */
async function lockLearner(tx: Prisma.TransactionClient, authUserId: string): Promise<string | null> {
  const rows = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "LearnerProfile" WHERE "authUserId" = ${authUserId} FOR UPDATE`;
  return rows[0]?.id ?? null;
}

export async function addItem(authUserId: string, d: ItemData): Promise<PortfolioItem | "no-profile" | "full"> {
  const data = await toRow(d);
  return db().$transaction(async (tx) => {
    const learnerId = await lockLearner(tx, authUserId);
    if (!learnerId) return "no-profile";
    if ((await tx.portfolioItem.count({ where: { learnerId } })) >= MAX_ITEMS) return "full";
    return toItem(await tx.portfolioItem.create({ data: { learnerId, ...data }, select: FIELDS }));
  });
}

const sameWork = (a: Omit<Row, "id" | "updatedAt">, b: typeof a) =>
  a.title === b.title && a.summary === b.summary && a.url === b.url && +a.doneOn === +b.doneOn
  && a.skillIds.join() === b.skillIds.join() && a.otherSkills.join("\n") === b.otherSkills.join("\n");

/**
 * Null when the learner has no item with this id. With `startedFrom`, only that version is changed:
 * a newer one stays as it is and comes back as `newer`. The lock lets one change through at a time.
 */
export async function changeItem(authUserId: string, id: string, d: ItemData, startedFrom?: string): Promise<{ item: PortfolioItem } | { newer: PortfolioItem } | null> {
  const data = await toRow(d);
  return db().$transaction(async (tx) => {
    const learnerId = await lockLearner(tx, authUserId);
    if (!learnerId) return null;
    const [row] = await tx.portfolioItem.updateManyAndReturn({
      where: { id, learnerId, ...(startedFrom && { updatedAt: new Date(startedFrom) }) }, data, select: FIELDS,
    });
    if (row) return { item: toItem(row) };
    const now = await tx.portfolioItem.findFirst({ where: { id, learnerId }, select: FIELDS });
    if (!now) return null;
    // The same text again is a repeat of a save whose answer got lost, not a conflict.
    return sameWork(now, data) ? { item: toItem(now) } : { newer: toItem(now) };
  });
}

/** Null when the learner has no item with this id. With `startedFrom`, only that version is removed: a newer one stays and comes back as `newer`. */
export async function removeItem(authUserId: string, id: string, startedFrom?: string): Promise<{ removed: true } | { newer: PortfolioItem } | null> {
  const mine = { id, learner: { authUserId } };
  const { count } = await db().portfolioItem.deleteMany({ where: { ...mine, ...(startedFrom && { updatedAt: new Date(startedFrom) }) } });
  if (count) return { removed: true };
  const now = await db().portfolioItem.findFirst({ where: mine, select: FIELDS });
  return now && { newer: toItem(now) };
}

/**
 * Saves items an older version kept in the browser and returns the browser ids that are now on the account.
 * Safe to repeat. Items may go over the limit for adding, up to twice that, so old work is not refused.
 */
export async function importItems(authUserId: string, items: OldItem[]): Promise<string[] | null> {
  const skills = await skillIndex();
  return db().$transaction(async (tx) => {
    const learnerId = await lockLearner(tx, authUserId);
    if (!learnerId) return null;
    const there = await tx.portfolioItem.findMany({ where: { learnerId, importKey: { in: items.map((i) => i.importKey) } }, select: { importKey: true } });
    const done = new Set(there.map((r) => r.importKey!));
    const room = Math.max(0, 2 * MAX_ITEMS - (await tx.portfolioItem.count({ where: { learnerId } })));
    const fresh = items.filter((i) => !done.has(i.importKey)).slice(0, room);
    await tx.portfolioItem.createMany({
      data: fresh.map((i) => ({ learnerId, importKey: i.importKey, title: i.title, summary: i.summary, doneOn: new Date(i.date), ...sortSkills(skills, [], i.skillNames) })),
      skipDuplicates: true,
    });
    return [...done, ...fresh.map((i) => i.importKey)];
  });
}
