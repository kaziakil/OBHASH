import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { ADDED_BY_YOU, CV_CONSENT_VERSION, OWN_EVIDENCE, withoutCvQuotes } from "@/lib/cv/consent";
import { db } from "@/lib/prisma";
import type { ProfileData, SavedProfile, SavedResults } from "@/lib/profile/schema";
import type { AssessmentResult } from "@/store/types";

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

/** Replaces the learner's saved profile and skills in one transaction. keepSavedFile leaves the saved CV file as it is. */
export async function saveProfile(authUserId: string, d: ProfileData, keepSavedFile = false): Promise<void> {
  const { skillOrder, ...rest } = d;
  const fields = {
    ...rest.profile, targetRoleId: d.targetRoleId, cvConsent: d.cvConsent, cvProfile: json(d.cvProfile),
    ...(!keepSavedFile && { cvFile: json(d.cvFile) }),
    // Left out by a page opened before the release: keep what is saved.
    ...(skillOrder !== undefined && { skillOrder: skillOrder as Prisma.InputJsonObject }),
  };
  await db().$transaction(async (tx) => {
    const was = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { cvConsent: true, ageConfirmedAt: true } });
    const now = new Date();
    const withdrawn = !!was?.cvConsent && !d.cvConsent;
    // Dates come from this server's clock and only when something changes: an older consent without a date stays without one.
    const stamps = {
      ...(d.cvConsent && !was?.cvConsent && { cvConsentAt: now, cvConsentVersion: CV_CONSENT_VERSION, cvConsentWithdrawnAt: null }),
      ...(withdrawn && { cvConsentWithdrawnAt: now }),
      ...(d.ageConfirmed && !was?.ageConfirmedAt && { ageConfirmedAt: now }),
    };
    const { id } = await tx.learnerProfile.upsert({
      where: { authUserId }, create: { authUserId, ...fields, ...stamps }, update: { ...fields, ...stamps }, select: { id: true },
    });
    const skills = (withdrawn ? withoutCvQuotes(d.confirmedSkills) : d.confirmedSkills).map((s, position) => ({ ...s, position }));
    await tx.learnerSkill.deleteMany({ where: { learnerId: id } });
    if (skills.length) await tx.learnerSkill.createMany({ data: skills.map((s) => ({ ...s, learnerId: id })) });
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

/** Withdraws CV consent and removes what we read from the CV. Confirmed skills stay, without the lines quoted from it. */
export async function withdrawCv(authUserId: string): Promise<void> {
  await db().$transaction(async (tx) => {
    const row = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { id: true, cvConsent: true } });
    if (!row) return;
    await tx.learnerProfile.update({
      where: { id: row.id },
      data: { cvConsent: false, cvProfile: Prisma.DbNull, cvFile: Prisma.DbNull, ...(row.cvConsent && { cvConsentWithdrawnAt: new Date() }) },
    });
    await tx.learnerSkill.updateMany({ where: { learnerId: row.id, evidence: { notIn: OWN_EVIDENCE } }, data: { evidence: ADDED_BY_YOU } });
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
