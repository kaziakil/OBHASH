import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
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
  const skills = d.confirmedSkills.map((s, position) => ({ ...s, position }));
  await db().$transaction(async (tx) => {
    const { id } = await tx.learnerProfile.upsert({
      where: { authUserId }, create: { authUserId, ...fields }, update: fields, select: { id: true },
    });
    await tx.learnerSkill.deleteMany({ where: { learnerId: id } });
    if (skills.length) await tx.learnerSkill.createMany({ data: skills.map((s) => ({ ...s, learnerId: id })) });
  });
}

/** The path of the CV file saved on the account's profile, if any */
export async function savedCvPath(authUserId: string): Promise<string | null> {
  const row = await db().learnerProfile.findUnique({ where: { authUserId }, select: { cvFile: true } });
  return (row?.cvFile as ProfileData["cvFile"])?.pathname ?? null;
}

/** Deletes the profile and its skills. Returns the kept CV file's path, so the caller can delete that too. */
export async function deleteProfile(authUserId: string): Promise<string | null> {
  const pathname = await savedCvPath(authUserId);
  await db().learnerProfile.deleteMany({ where: { authUserId } });
  return pathname;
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
