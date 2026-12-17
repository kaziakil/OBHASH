import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/prisma";
import type { ProfileData } from "@/lib/profile/schema";

const json = (v: object | null) => (v === null ? Prisma.DbNull : (v as Prisma.InputJsonObject));

export async function readProfile(authUserId: string): Promise<ProfileData | null> {
  const row = await db().learnerProfile.findUnique({
    where: { authUserId },
    include: { skills: { orderBy: { position: "asc" } } },
  });
  if (!row) return null;
  return {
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

/** Replaces the learner's saved profile and skills in one transaction. */
export async function saveProfile(authUserId: string, d: ProfileData): Promise<void> {
  const { skillOrder, ...rest } = d;
  const fields = {
    ...rest.profile, targetRoleId: d.targetRoleId, cvConsent: d.cvConsent, cvProfile: json(d.cvProfile), cvFile: json(d.cvFile),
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

/** Deletes the profile and its skills. Returns the kept CV file's path, so the caller can delete that too. */
export async function deleteProfile(authUserId: string): Promise<string | null> {
  const row = await db().learnerProfile.findUnique({ where: { authUserId }, select: { cvFile: true } });
  await db().learnerProfile.deleteMany({ where: { authUserId } });
  return (row?.cvFile as ProfileData["cvFile"])?.pathname ?? null;
}
