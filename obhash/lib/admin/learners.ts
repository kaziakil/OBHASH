import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { Admin } from "@/lib/admin/access";
import { emailsOf, idsByEmail } from "@/lib/admin/emails";
import { addLog } from "@/lib/admin/log";
import { type AdminLearner, type AdminLearnerList, type LearnerState, PAGE_SIZE, pagesOf } from "@/lib/admin/shared";
import { deleteCvFiles } from "@/lib/cv/storage";
import { db } from "@/lib/prisma";
import { deleteProfile, lockProfile, savedCvPath } from "@/lib/profile/server";
import { OTHER_ROLE, OTHER_ROLE_ID, shownTitle } from "@/lib/roles/shared";

// Reads learners for the admin panel. Every query names the fields it reads: nothing here returns a whole row,
// so a private field can't reach an answer by accident. See the list of what an admin may see in 14-admin-panel.md.

export type StateFilter = "all" | LearnerState;

/** blocked wins over closed; closed = closed by the learner and not blocked; active = neither */
export const stateOf = (p: { blockedAt: Date | null; deletionRequestedAt: Date | null }): LearnerState =>
  p.blockedAt ? "blocked" : p.deletionRequestedAt ? "closed" : "active";

const stateWhere = (state: StateFilter): Prisma.LearnerProfileWhereInput => ({
  all: {},
  blocked: { blockedAt: { not: null } },
  closed: { blockedAt: null, deletionRequestedAt: { not: null } },
  active: { blockedAt: null, deletionRequestedAt: null },
})[state];

/** Name contains the text, or the email does. Without the sign-in table only names are searched. */
async function searchWhere(q: string): Promise<Prisma.LearnerProfileWhereInput> {
  if (!q) return {};
  const ids = await idsByEmail(q);
  // Prisma does not escape % and _ in "contains", so they are escaped here and are plain characters in the search
  const literal = q.replace(/[\\%_]/g, "\\$&");
  return { OR: [{ name: { contains: literal, mode: "insensitive" } }, { authUserId: { in: ids ?? [] } }] };
}

/** Role titles by id, for the given ids. "other" and ids with no role get their own text. */
async function titlesOf(ids: (string | null)[]): Promise<Map<string, string>> {
  const real = [...new Set(ids.filter((id): id is string => !!id && id !== OTHER_ROLE_ID))];
  const roles = real.length ? await db().role.findMany({ where: { id: { in: real } }, select: { id: true, title: true } }) : [];
  return new Map(roles.map((r) => [r.id, shownTitle(r.title)]));
}
const titleOf = (id: string | null, titles: Map<string, string>): string | null =>
  !id ? null : id === OTHER_ROLE_ID ? OTHER_ROLE.title : (titles.get(id) ?? id);

/** One page of learners, newest first. No authUserId in the answer. */
export async function listLearners({ q, state, page }: { q: string; state: StateFilter; page: number }): Promise<AdminLearnerList> {
  const where: Prisma.LearnerProfileWhereInput = { AND: [stateWhere(state), await searchWhere(q)] };
  const [total, found] = await Promise.all([
    db().learnerProfile.count({ where }),
    db().learnerProfile.findMany({
      where,
      select: { id: true, authUserId: true, name: true, targetRoleId: true, createdAt: true, blockedAt: true, deletionRequestedAt: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const [emails, titles] = await Promise.all([emailsOf(found.map((p) => p.authUserId)), titlesOf(found.map((p) => p.targetRoleId))]);
  return {
    rows: found.map((p) => ({
      id: p.id,
      name: p.name,
      email: emails?.get(p.authUserId) ?? null,
      targetRole: titleOf(p.targetRoleId, titles),
      state: stateOf(p),
      joined: p.createdAt.toISOString(),
    })),
    total,
    page,
    pages: pagesOf(total),
    emailsAvailable: emails !== null,
  };
}

const countOf = (json: unknown, key: string): number => {
  const v = (json as Record<string, unknown> | null)?.[key];
  return typeof v === "number" ? v : 0;
};
const scoreOf = (json: unknown): number | null => {
  const v = (json as { scorePct?: unknown } | null)?.scorePct;
  return typeof v === "number" ? v : null;
};

/** One learner's details, or null. Every section is read with named fields. */
export async function readLearner(id: string): Promise<AdminLearner | null> {
  const p = await db().learnerProfile.findUnique({
    where: { id },
    select: {
      id: true, authUserId: true, name: true, status: true, education: true, weeklyHours: true, language: true, targetRoleId: true,
      createdAt: true, blockedAt: true, deletionRequestedAt: true, cvConsent: true, cvFile: true, reminder: { select: { learnerId: true } },
    },
  });
  if (!p) return null;
  const [emails, skills, tests, unfinished, uplift, done, learning, interviews] = await Promise.all([
    emailsOf([p.authUserId]),
    db().learnerSkill.findMany({ where: { learnerId: id }, orderBy: { position: "asc" }, select: { skillId: true } }),
    db().testResult.findMany({ where: { learnerId: id }, orderBy: { takenAt: "desc" }, select: { roleId: true, form: true, takenAt: true, scorePct: true, integrity: true } }),
    // Not scored yet: still open, or submitted and waiting for marking
    db().testSession.findMany({
      where: { learnerId: id, OR: [{ submittedAt: null }, { marking: "waiting" }] },
      orderBy: { startedAt: "desc" }, take: 20,
      select: { roleId: true, form: true, startedAt: true, submittedAt: true, marking: true },
    }),
    db().upliftReport.findMany({ where: { learnerId: id }, orderBy: { createdAt: "desc" }, select: { roleId: true, before: true, after: true, createdAt: true } }),
    db().lessonProgress.count({ where: { learnerId: id, doneAt: { not: null } } }),
    db().lessonProgress.aggregate({ where: { learnerId: id }, _sum: { seconds: true } }),
    db().interviewSession.findMany({ where: { learnerId: id }, orderBy: { startedAt: "desc" }, take: 20, select: { roleId: true, mode: true, scorePct: true, startedAt: true, finishedAt: true } }),
  ]);
  const skillNames = new Map((await db().skill.findMany({ where: { id: { in: skills.map((s) => s.skillId) } }, select: { id: true, name: true } })).map((s) => [s.id, s.name]));
  const titles = await titlesOf([p.targetRoleId, ...tests.map((t) => t.roleId), ...unfinished.map((t) => t.roleId), ...uplift.map((u) => u.roleId), ...interviews.map((i) => i.roleId)]);
  const role = (id: string) => titleOf(id, titles) ?? id;
  return {
    id: p.id,
    name: p.name,
    email: emails?.get(p.authUserId) ?? null,
    status: p.status,
    education: p.education,
    weeklyHours: p.weeklyHours,
    language: p.language,
    targetRole: titleOf(p.targetRoleId, titles),
    joined: p.createdAt.toISOString(),
    state: stateOf(p),
    blockedAt: p.blockedAt?.toISOString() ?? null,
    closedAt: p.deletionRequestedAt?.toISOString() ?? null,
    skills: skills.map((s) => skillNames.get(s.skillId) ?? s.skillId),
    tests: tests.map((t) => ({ role: role(t.roleId), form: t.form, takenAt: t.takenAt.toISOString(), scorePct: t.scorePct, windowChanges: countOf(t.integrity, "tabSwitches"), pastes: countOf(t.integrity, "pastes") })),
    unfinishedTests: unfinished.map((t) => ({ role: role(t.roleId), form: t.form, startedAt: t.startedAt.toISOString(), submittedAt: t.submittedAt?.toISOString() ?? null, marking: t.marking })),
    uplift: uplift.map((u) => ({ role: role(u.roleId), before: scoreOf(u.before), after: scoreOf(u.after), at: u.createdAt.toISOString() })),
    learning: { lessonsDone: done, minutes: Math.floor((learning._sum.seconds ?? 0) / 60) },
    interviews: interviews.map((i) => ({ role: role(i.roleId), mode: i.mode, scorePct: i.scorePct, startedAt: i.startedAt.toISOString(), finishedAt: i.finishedAt?.toISOString() ?? null })),
    account: { cvRead: p.cvConsent, cvFileKept: p.cvFile !== null, reminders: p.reminder !== null },
  };
}

/** Writes a "view" row, unless this admin opened this learner in the last 15 minutes */
export async function logView(admin: Admin, learnerId: string): Promise<void> {
  const recent = await db().adminLog.findFirst({
    where: { adminEmail: admin.email, action: "view", targetId: learnerId, createdAt: { gt: new Date(Date.now() - 15 * 60_000) } },
    select: { id: true },
  });
  if (!recent) await addLog(admin, "view", learnerId);
}

/**
 * Blocks (true) or unblocks (false) a learner, and logs it in the same transaction. Blocking twice keeps the first date
 * and adds no second row. Returns false when there is no such learner.
 */
export async function setBlocked(admin: Admin, id: string, blocked: boolean, reason: string): Promise<boolean> {
  return db().$transaction(async (tx) => {
    const found = await tx.learnerProfile.findUnique({ where: { id }, select: { authUserId: true } });
    if (!found) return false;
    await lockProfile(tx, found.authUserId); // the same lock as a save, so a save and a block can't cross
    const row = await tx.learnerProfile.findUniqueOrThrow({ where: { id }, select: { blockedAt: true, updatedAt: true } });
    if (!!row.blockedAt === blocked) return true; // already in that state: nothing changes and nothing is logged
    // updatedAt is kept, so the learner's open page is not out of date (as in setAiTextChoice)
    await tx.learnerProfile.update({ where: { id }, data: { blockedAt: blocked ? new Date() : null, updatedAt: row.updatedAt }, select: { id: true } });
    await addLog(admin, blocked ? "block" : "unblock", id, reason, tx);
    return true;
  });
}

/**
 * Deletes what the learner's own "Delete my CV and data" deletes, in this order: the log says it started, the CV files go
 * first (if storage fails the profile stays and nothing else is deleted), then the profile, then the log says it is done.
 * "missing": no such learner. "storage": the CV files could not be deleted.
 */
export async function deleteLearner(admin: Admin, id: string, reason: string): Promise<"ok" | "missing" | "storage"> {
  const found = await db().learnerProfile.findUnique({ where: { id }, select: { authUserId: true } });
  if (!found) return "missing";
  await addLog(admin, "delete_started", id, reason);
  try {
    await deleteCvFiles(found.authUserId, await savedCvPath(found.authUserId));
  } catch (e) {
    console.error("[admin] CV files delete failed:", (e as Error).name);
    return "storage";
  }
  await deleteProfile(found.authUserId);
  await addLog(admin, "delete_done", id, reason);
  return "ok";
}
