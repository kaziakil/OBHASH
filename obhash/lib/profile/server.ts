import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { ADDED_BY_YOU, CV_CONSENT_VERSION, OWN_EVIDENCE, withoutCvQuotes } from "@/lib/cv/consent";
import { db } from "@/lib/prisma";
import type { ProfileData, SavedProfile, SavedResults } from "@/lib/profile/schema";
import type { AssessmentResult } from "@/store/types";

/**
 * Changes when a profile is deleted and made again, or when CV consent is given or withdrawn. A page left open since
 * before that still has the old version, so its copy is refused instead of bringing deleted data back.
 */
const profileVersion = (r: { createdAt: Date; cvConsentAt: Date | null; cvConsentWithdrawnAt: Date | null }) =>
  [r.createdAt, r.cvConsentAt, r.cvConsentWithdrawnAt].map((d) => d?.getTime() ?? 0).join(".");
const VERSION_FIELDS = { createdAt: true, cvConsentAt: true, cvConsentWithdrawnAt: true } as const;

/** Held until the transaction ends, so a save and a consent change can't slip in between each other's check and write */
const lockProfile = (tx: Prisma.TransactionClient, authUserId: string) =>
  tx.$executeRaw`SELECT 1 FROM "LearnerProfile" WHERE "authUserId" = ${authUserId} FOR UPDATE`;

/** The browser's copy is based on a profile that was deleted, or on CV consent that has changed since */
export class StaleProfile extends Error {}
/** No saved age confirmation, and none in this request */
export class AgeNotConfirmed extends Error {}

const json = (v: object | null) => (v === null ? Prisma.DbNull : (v as Prisma.InputJsonObject));

export async function readProfile(authUserId: string): Promise<SavedProfile | null> {
  const row = await db().learnerProfile.findUnique({
    where: { authUserId },
    include: { skills: { orderBy: { position: "asc" } }, testResults: true },
  });
  if (!row) return null;
  const results: SavedResults = {};
  for (const t of row.testResults) {
    const form = t.form === "B" ? "B" : "A";
    const r: AssessmentResult = {
      form, takenAt: t.takenAt.toISOString(), scorePct: t.scorePct,
      bySkill: t.bySkill as AssessmentResult["bySkill"], answers: t.answers as AssessmentResult["answers"],
      integrity: t.integrity as AssessmentResult["integrity"],
    };
    const slot = (results[t.roleId] ??= { baseline: null, reassessment: null });
    if (form === "A") slot.baseline = r; else slot.reassessment = r;
  }
  return {
    results,
    version: profileVersion(row),
    askConsent: row.cvConsent && row.cvConsentVersion !== CV_CONSENT_VERSION,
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

/** Throws when this copy may not be saved. Without a version (a new profile, or a page from before versions) it is not checked. */
function checkCopy(d: ProfileData, was: Parameters<typeof profileVersion>[0] & { ageConfirmedAt: Date | null } | null) {
  if (d.version && (!was || profileVersion(was) !== d.version)) throw new StaleProfile();
  if (!was?.ageConfirmedAt && !d.ageConfirmed) throw new AgeNotConfirmed();
}

/** The same check before anything else is touched, such as an older CV file */
export async function checkSavable(authUserId: string, d: ProfileData): Promise<void> {
  checkCopy(d, await db().learnerProfile.findUnique({ where: { authUserId }, select: { ...VERSION_FIELDS, ageConfirmedAt: true } }));
}

/** Replaces the learner's saved profile and skills in one transaction and returns its version. keepSavedFile leaves the saved CV file as it is. */
export async function saveProfile(authUserId: string, d: ProfileData, keepSavedFile = false): Promise<string> {
  const { skillOrder, ...rest } = d;
  const fields = {
    ...rest.profile, targetRoleId: d.targetRoleId, cvConsent: d.cvConsent, cvProfile: json(d.cvProfile),
    ...(!keepSavedFile && { cvFile: json(d.cvFile) }),
    // Left out by a page opened before the release: keep what is saved.
    ...(skillOrder !== undefined && { skillOrder: skillOrder as Prisma.InputJsonObject }),
  };
  return db().$transaction(async (tx) => {
    await lockProfile(tx, authUserId);
    const was = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { ...VERSION_FIELDS, cvConsent: true, ageConfirmedAt: true } });
    checkCopy(d, was);
    const now = new Date();
    const withdrawn = !!was?.cvConsent && !d.cvConsent;
    // A page from before versions showed the older wording, so its consent gets no wording version and is asked again.
    // Dates come from this server's clock and only when something changes: an older consent without a date stays without one.
    const stamps = {
      ...(d.cvConsent && !was?.cvConsent && { cvConsentAt: now, cvConsentVersion: d.version === undefined ? null : CV_CONSENT_VERSION, cvConsentWithdrawnAt: null }),
      ...(withdrawn && { cvConsentWithdrawnAt: now }),
      ...(d.ageConfirmed && !was?.ageConfirmedAt && { ageConfirmedAt: now }),
    };
    const { id, ...row } = await tx.learnerProfile.upsert({
      where: { authUserId }, create: { authUserId, ...fields, ...stamps }, update: { ...fields, ...stamps }, select: { ...VERSION_FIELDS, id: true },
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

/** Closes the account and keeps the first date if it is already closed. Returns false when there is no saved profile. */
export async function closeAccount(authUserId: string): Promise<boolean> {
  const { count } = await db().learnerProfile.updateMany({ where: { authUserId, deletionRequestedAt: null }, data: { deletionRequestedAt: new Date() } });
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
 * Dates a CV consent given now, to the current wording. Returns the new version, or null when there is no saved profile yet.
 * Throws StaleProfile, and records nothing, when the page is out of date: its copy may hold a CV that was deleted since.
 */
export async function recordCvConsent(authUserId: string, pageVersion: string | null): Promise<string | null> {
  return db().$transaction(async (tx) => {
    await lockProfile(tx, authUserId);
    const row = await tx.learnerProfile.findUnique({ where: { authUserId }, select: VERSION_FIELDS });
    if (pageVersion && (!row || profileVersion(row) !== pageVersion)) throw new StaleProfile();
    if (!row) return null;
    return profileVersion(await tx.learnerProfile.update({
      where: { authUserId },
      data: { cvConsent: true, cvConsentAt: new Date(), cvConsentVersion: CV_CONSENT_VERSION, cvConsentWithdrawnAt: null },
      select: VERSION_FIELDS,
    }));
  });
}

/** Deletes the profile with its skills, test results and test sessions. Delete the CV files first: the saved path is lost here. */
export async function deleteProfile(authUserId: string): Promise<void> {
  await db().learnerProfile.deleteMany({ where: { authUserId } });
}

/** Keeps the latest attempt of one test. Returns false when the user has no saved profile to attach it to. */
export async function saveTestResult(authUserId: string, roleId: string, r: AssessmentResult): Promise<boolean> {
  const learner = await db().learnerProfile.findUnique({ where: { authUserId }, select: { id: true } });
  if (!learner) return false;
  const fields = {
    takenAt: new Date(r.takenAt), scorePct: r.scorePct, bySkill: r.bySkill as Prisma.InputJsonObject,
    answers: r.answers as Prisma.InputJsonObject, integrity: r.integrity as Prisma.InputJsonObject,
  };
  await db().testResult.upsert({
    where: { learnerId_roleId_form: { learnerId: learner.id, roleId, form: r.form } },
    create: { learnerId: learner.id, roleId, form: r.form, ...fields }, update: fields,
  });
  return true;
}
