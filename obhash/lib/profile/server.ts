import "server-only";
import { Prisma, type TestResult } from "@/lib/generated/prisma/client";
import { ADDED_BY_YOU, CV_CONSENT_ACCEPTED, OWN_EVIDENCE, withoutCvQuotes } from "@/lib/cv/consent";
import type { ConsentProof } from "@/lib/cv/consent-proof";
import { db } from "@/lib/prisma";
import type { AiTextChoice } from "@/lib/profile/ai-text";
import type { ProfileData, SavedProfile, SavedResults } from "@/lib/profile/schema";
import { createReport, hasReport } from "@/lib/uplift/server";
import type { AssessmentResult } from "@/store/types";

/**
 * Changes with every save. A page whose copy is older is refused, so it can't overwrite a change from another device or
 * bring deleted data back. The first three parts change only when the profile is made again, or when CV consent is given
 * or withdrawn: then nothing of an older copy may be kept (consentPart in merge.ts).
 */
const profileVersion = (r: { createdAt: Date; cvConsentAt: Date | null; cvConsentWithdrawnAt: Date | null; updatedAt: Date }) =>
  [r.createdAt, r.cvConsentAt, r.cvConsentWithdrawnAt, r.updatedAt].map((d) => d?.getTime() ?? 0).join(".");
const VERSION_FIELDS = { createdAt: true, cvConsentAt: true, cvConsentWithdrawnAt: true, updatedAt: true } as const;

/** Held until the transaction ends, so a save and a consent change can't slip in between each other's check and write */
export const lockProfile = (tx: Prisma.TransactionClient, authUserId: string) =>
  tx.$executeRaw`SELECT 1 FROM "LearnerProfile" WHERE "authUserId" = ${authUserId} FOR UPDATE`;

/** The browser's copy is not based on the profile as it is saved now */
export class StaleProfile extends Error {}
/** No saved age confirmation, and none in this request */
export class AgeNotConfirmed extends Error {}

const json = (v: object | null) => (v === null ? Prisma.DbNull : (v as Prisma.InputJsonObject));

/** Saved results as the browser keeps them, by role */
function byRole(rows: TestResult[]): SavedResults {
  const results: SavedResults = {};
  for (const t of rows) {
    const form = t.form === "B" ? "B" : "A";
    const r: AssessmentResult = {
      form, takenAt: t.takenAt.toISOString(), scorePct: t.scorePct,
      bySkill: t.bySkill as AssessmentResult["bySkill"], answers: t.answers as AssessmentResult["answers"],
      integrity: t.integrity as AssessmentResult["integrity"], scoringVersion: t.scoringVersion,
    };
    const slot = (results[t.roleId] ??= { baseline: null, reassessment: null });
    if (form === "A") slot.baseline = r; else slot.reassessment = r;
  }
  return results;
}

/** Only the test results, for a page that waits for one to be marked */
export const readResults = async (learnerId: string): Promise<SavedResults> => byRole(await db().testResult.findMany({ where: { learnerId } }));

export async function readProfile(authUserId: string): Promise<SavedProfile | null> {
  const row = await db().learnerProfile.findUnique({
    where: { authUserId },
    include: { skills: { orderBy: { position: "asc" } }, testResults: true },
  });
  if (!row) return null;
  return {
    results: byRole(row.testResults),
    version: profileVersion(row),
    askConsent: row.cvConsent && !CV_CONSENT_ACCEPTED.includes(row.cvConsentVersion ?? ""),
    profile: {
      name: row.name, status: row.status as ProfileData["profile"]["status"], education: row.education,
      weeklyHours: row.weeklyHours, language: row.language,
    },
    targetRoleId: row.targetRoleId,
    cvConsent: row.cvConsent,
    ageConfirmed: !!row.ageConfirmedAt,
    cvProfile: row.cvProfile as ProfileData["cvProfile"],
    cvFile: row.cvFile as ProfileData["cvFile"],
    skillOrder: (row.skillOrder ?? {}) as Record<string, string[]>,
    confirmedSkills: row.skills.map((s) => ({ skillId: s.skillId, confidence: s.confidence as "high" | "check", evidence: s.evidence })),
  };
}

/** Throws when this copy may not be saved. A copy without a version may only make a new profile, never replace a saved one. */
function checkCopy(d: ProfileData, was: Parameters<typeof profileVersion>[0] & { ageConfirmedAt: Date | null } | null) {
  if ((d.version ?? null) !== (was ? profileVersion(was) : null)) throw new StaleProfile();
  if (!was?.ageConfirmedAt && !d.ageConfirmed) throw new AgeNotConfirmed();
}

/** The same check before anything else is touched, such as an older CV file */
export async function checkSavable(authUserId: string, d: ProfileData): Promise<void> {
  checkCopy(d, await db().learnerProfile.findUnique({ where: { authUserId }, select: { ...VERSION_FIELDS, ageConfirmedAt: true } }));
}

/** Replaces the learner's saved profile and skills in one transaction and returns its version. keepSavedFile leaves the saved CV file as it is. `proof`: the CV consent given during sign-up, if this browser holds one. `kept`: a CV file new to the profile, with the proof of the choice to keep it, if there is one. */
export async function saveProfile(authUserId: string, d: ProfileData, keepSavedFile = false, proof: ConsentProof | null = null, kept: { proof: ConsentProof | null } | null = null): Promise<string> {
  const { skillOrder, ...rest } = d;
  const fields = {
    ...rest.profile, targetRoleId: d.targetRoleId, cvConsent: d.cvConsent, cvProfile: json(d.cvProfile),
    ...(!keepSavedFile && { cvFile: json(d.cvFile) }),
    // No proof means no date: a new file never takes over the date of an older one.
    ...(kept && { cvFileKeptAt: kept.proof?.at ?? null, cvFileKeptVersion: kept.proof?.version ?? null }),
    // Left out by a page opened before the release: keep what is saved.
    ...(skillOrder !== undefined && { skillOrder: skillOrder as Prisma.InputJsonObject }),
  };
  return db().$transaction(async (tx) => {
    await lockProfile(tx, authUserId);
    const was = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { ...VERSION_FIELDS, cvConsent: true, ageConfirmedAt: true } });
    checkCopy(d, was);
    const now = new Date();
    const withdrawn = !!was?.cvConsent && !d.cvConsent;
    // The page's word that someone agreed is not proof. Without ours the consent gets no wording version, and is asked again.
    const agreed = proof && !(was?.cvConsentWithdrawnAt && was.cvConsentWithdrawnAt >= proof.at) ? proof : null;
    // Dates come from this server's clock and only when something changes: an older consent without a date stays without one.
    const stamps = {
      ...(d.cvConsent && !was?.cvConsent && { cvConsentAt: agreed?.at ?? now, cvConsentVersion: agreed?.version ?? null, cvConsentWithdrawnAt: null }),
      ...(withdrawn && { cvConsentWithdrawnAt: now }),
      ...(d.ageConfirmed && !was?.ageConfirmedAt && { ageConfirmedAt: now }),
    };
    const select = { ...VERSION_FIELDS, id: true } as const;
    // There is no row to lock before the first save, so of two first saves at once the second is refused here.
    const { id, ...row } = was
      ? await tx.learnerProfile.update({ where: { authUserId }, data: { ...fields, ...stamps }, select })
      : await tx.learnerProfile.create({ data: { authUserId, ...fields, ...stamps }, select }).catch((e) => {
        throw (e as { code?: string }).code === "P2002" ? new StaleProfile() : e;
      });
    const skills = (withdrawn ? withoutCvQuotes(d.confirmedSkills) : d.confirmedSkills).map((s, position) => ({ ...s, position }));
    await tx.learnerSkill.deleteMany({ where: { learnerId: id } });
    if (skills.length) await tx.learnerSkill.createMany({ data: skills.map((s) => ({ ...s, learnerId: id })) });
    return profileVersion(row);
  });
}

/** True when the learner has closed their account. Its data must not be used until they reopen it. */
export async function isClosed(authUserId: string): Promise<boolean> {
  const row = await db().learnerProfile.findUnique({ where: { authUserId }, select: { deletionRequestedAt: true } });
  return !!row?.deletionRequestedAt;
}

/** The account's state. Blocked wins over closed. Blocked by an admin (lib/admin/learners.ts): the learner's data is kept but not used. */
export async function accountState(authUserId: string): Promise<"open" | "closed" | "blocked"> {
  const row = await db().learnerProfile.findUnique({ where: { authUserId }, select: { deletionRequestedAt: true, blockedAt: true } });
  if (row?.blockedAt) return "blocked";
  return row?.deletionRequestedAt ? "closed" : "open";
}

/** Closes the account and keeps the first date if it is already closed. Returns false when there is no saved profile. */
export async function closeAccount(authUserId: string): Promise<boolean> {
  const now = new Date();
  const [{ count }] = await db().$transaction([
    db().learnerProfile.updateMany({ where: { authUserId, deletionRequestedAt: null }, data: { deletionRequestedAt: now } }),
    // Connected AI apps stay removed when the account is opened again.
    db().agentConnection.updateMany({ where: { learner: { authUserId }, removedAt: null }, data: { removedAt: now } }),
  ]);
  return count > 0 || isClosed(authUserId);
}

/** Reopens a closed account. Returns false when there is no saved profile. */
export async function reopenAccount(authUserId: string): Promise<boolean> {
  const { count } = await db().learnerProfile.updateMany({ where: { authUserId }, data: { deletionRequestedAt: null } });
  return count > 0;
}

/** The CV file saved on the account's profile, if any */
export async function savedCvFile(authUserId: string): Promise<ProfileData["cvFile"]> {
  const row = await db().learnerProfile.findUnique({ where: { authUserId }, select: { cvFile: true } });
  return (row?.cvFile as ProfileData["cvFile"]) ?? null;
}
export const savedCvPath = async (authUserId: string) => (await savedCvFile(authUserId))?.pathname ?? null;

/**
 * Withdraws CV consent and removes what we read from the CV. Confirmed skills stay, without the lines quoted from it.
 * Returns the version before (`was`) and after, null without a saved profile. A browser whose copy is not `was` is outdated.
 */
export async function withdrawCv(authUserId: string): Promise<{ was: string | null; version: string | null }> {
  return db().$transaction(async (tx) => {
    await lockProfile(tx, authUserId);
    const row = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { ...VERSION_FIELDS, id: true, cvConsent: true, cvProfile: true, cvFile: true } });
    if (!row) return { was: null, version: null };
    // Also dated when only data was left: the new version keeps an open page from saving it back.
    const had = row.cvConsent || row.cvProfile || row.cvFile;
    const now = await tx.learnerProfile.update({
      where: { id: row.id },
      data: { cvConsent: false, cvProfile: Prisma.DbNull, cvFile: Prisma.DbNull, ...(had && { cvConsentWithdrawnAt: new Date() }) },
      select: VERSION_FIELDS,
    });
    await tx.learnerSkill.updateMany({ where: { learnerId: row.id, evidence: { notIn: OWN_EVIDENCE } }, data: { evidence: ADDED_BY_YOU } });
    return { was: profileVersion(row), version: profileVersion(now) };
  });
}

/**
 * Dates a CV consent given now, to the wording the page showed. Returns the new version, or null when there is no saved profile yet.
 * Throws StaleProfile, and records nothing, when the page is out of date: its copy may hold a CV that was deleted since.
 */
export async function recordCvConsent(authUserId: string, pageVersion: string | null, wording: string): Promise<string | null> {
  return db().$transaction(async (tx) => {
    await lockProfile(tx, authUserId);
    const row = await tx.learnerProfile.findUnique({ where: { authUserId }, select: VERSION_FIELDS });
    if (pageVersion !== (row ? profileVersion(row) : null)) throw new StaleProfile();
    if (!row) return null;
    return profileVersion(await tx.learnerProfile.update({
      where: { authUserId },
      data: { cvConsent: true, cvConsentAt: new Date(), cvConsentVersion: wording, cvConsentWithdrawnAt: null },
      select: VERSION_FIELDS,
    }));
  });
}

/** Whether the account holds a CV consent that still counts. Null without a saved profile: then only the sign-up proof can tell. */
export async function savedCvConsent(authUserId: string): Promise<boolean | null> {
  const row = await db().learnerProfile.findUnique({ where: { authUserId }, select: { cvConsent: true, cvConsentVersion: true } });
  return row && row.cvConsent && CV_CONSENT_ACCEPTED.includes(row.cvConsentVersion ?? "");
}

/** Erasing saved chats can touch many rows, and a busy database must not stop it half-way: it is all or nothing. */
const ERASE = { maxWait: 5_000, timeout: 20_000 };

/**
 * Erases the learner's saved AI text: deletes what still waits here, and lists what may be in BigQuery for the daily job.
 * Change or delete the profile first, in the same transaction: that makes a save in flight finish before this
 * (lib/ai/request-log.ts), so its text is found here.
 */
async function eraseAiText(tx: Prisma.TransactionClient, authUserId: string) {
  // The waiting rows go first. If the daily job is moving one, this waits for it, and the row then shows up as copied below.
  // Separate queries, because each one sees what the job has saved by then.
  const waiting = await tx.$queryRaw<{ requestId: string; batchId: string | null }[]>`
    DELETE FROM "AiRequestText" t USING "AiRequestLog" l
    WHERE l."id" = t."requestId" AND l."authUserId" = ${authUserId} RETURNING t."requestId", t."batchId"`;
  // A row in a batch may already be in BigQuery, even if the job has not confirmed it yet.
  const batchIds = [...new Set(waiting.flatMap((w) => w.batchId ?? []))];
  const batches = batchIds.length ? await tx.aiTextBatch.findMany({ where: { id: { in: batchIds } }, select: { id: true, tableName: true } }) : [];
  const tableOf = new Map(batches.map((b) => [b.id, b.tableName]));
  const copied = await tx.aiRequestLog.findMany({ where: { authUserId, textTable: { not: null } }, select: { id: true, textTable: true } });
  const erase = [
    ...waiting.map((w) => ({ requestId: w.requestId, tableName: tableOf.get(w.batchId ?? "") })),
    ...copied.map((c) => ({ requestId: c.id, tableName: c.textTable })),
  ].flatMap(({ requestId, tableName }) => (tableName ? [{ requestId, tableName }] : []));
  // Rows already listed, or already erased, stay as they are.
  if (erase.length) await tx.aiTextErase.createMany({ data: erase, skipDuplicates: true });
}

/** Whether new assistant chats may be saved: "none" without a saved profile, when they never are. */
export async function readAiTextChoice(authUserId: string): Promise<AiTextChoice> {
  const row = await db().learnerProfile.findUnique({ where: { authUserId }, select: { aiTextOptOutAt: true } });
  return !row ? "none" : row.aiTextOptOutAt ? "off" : "on";
}

/**
 * Switches saving assistant chats on or off. Off also erases the saved ones and takes the user out of
 * the basic facts about AI requests, now and for later requests (lib/ai/request-log.ts). On does not bring either back.
 * Not part of the versioned profile save, so an open page stays up to date. Returns "none" when there is no saved profile.
 */
export async function setAiTextChoice(authUserId: string, choice: "on" | "off"): Promise<AiTextChoice> {
  return db().$transaction(async (tx) => {
    await lockProfile(tx, authUserId);
    const row = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { aiTextOptOutAt: true, updatedAt: true } });
    if (!row) return "none";
    // Switched off twice: the first date stays.
    const aiTextOptOutAt = choice === "on" ? null : row.aiTextOptOutAt ?? new Date();
    await tx.learnerProfile.update({ where: { authUserId }, data: { aiTextOptOutAt, updatedAt: row.updatedAt }, select: { id: true } }); // same updatedAt: the profile version stays
    if (choice === "off") {
      await eraseAiText(tx, authUserId); // first: it finds the chats by the user
      await tx.aiRequestLog.updateMany({ where: { authUserId }, data: { authUserId: null } });
    }
    return choice;
  }, ERASE);
}

/**
 * Deletes the profile and everything that belongs to it (each table cascades), erases saved assistant chats, and takes the user
 * out of the basic facts about AI requests. Delete the CV files first: the saved path is lost here.
 */
export async function deleteProfile(authUserId: string): Promise<void> {
  await db().$transaction(async (tx) => {
    await tx.learnerProfile.deleteMany({ where: { authUserId } }); // first, see eraseAiText
    await eraseAiText(tx, authUserId);
    await tx.aiRequestLog.updateMany({ where: { authUserId }, data: { authUserId: null } });
  }, ERASE);
}

/**
 * Keeps the latest attempt of one test, fully marked. The second of the two tests also makes the uplift report. Returns false, and saves
 * nothing, when the user has no saved profile their report for this role is already made, or a
 * baseline is saved and `replace` is not set.
 */
export async function saveTestResult(tx: Prisma.TransactionClient, authUserId: string, roleId: string, r: AssessmentResult, replace = false): Promise<boolean> {
  await lockProfile(tx, authUserId); // two saves at once can't make two reports
  const learner = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { id: true } });
  if (!learner || (await hasReport(tx, learner.id, roleId))) return false;
  // A saved baseline is where the learner started, so another sitting never overwrites it (mayReplace in lib/assessment/mark.ts).
  if (r.form === "A" && !replace && (await tx.testResult.count({ where: { learnerId: learner.id, roleId, form: "A" } }))) return false;
  const fields = {
    takenAt: new Date(r.takenAt), scorePct: r.scorePct, bySkill: r.bySkill as Prisma.InputJsonObject,
    answers: r.answers as Prisma.InputJsonObject, integrity: r.integrity as Prisma.InputJsonObject,
    scoringVersion: r.scoringVersion ?? 1,
  };
  await tx.testResult.upsert({
    where: { learnerId_roleId_form: { learnerId: learner.id, roleId, form: r.form } },
    create: { learnerId: learner.id, roleId, form: r.form, ...fields }, update: fields,
  });
  await createReport(tx, learner.id, roleId); // also after a baseline: it can be marked again while the re-test is already done
  return true;
}
