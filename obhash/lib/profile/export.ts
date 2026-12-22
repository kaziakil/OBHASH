import "server-only";
import { db } from "@/lib/prisma";

type SessionUser = { id: string; name: string; email: string; emailVerified: boolean; image?: string | null; createdAt: Date | string };

/**
 * One person's saved data. Every query is limited to the session's user. Questions are left out:
 * they are shared by all learners, and their answer keys and rubrics must never leave the server.
 */
export async function exportAccount(user: SessionUser) {
  const [row, contactMessages] = await Promise.all([
    db().learnerProfile.findUnique({
      where: { authUserId: user.id },
      omit: { id: true, authUserId: true },
      include: {
        skills: { omit: { learnerId: true }, orderBy: { position: "asc" } },
        testResults: { omit: { learnerId: true }, orderBy: { takenAt: "asc" } },
        testSessions: { omit: { learnerId: true }, orderBy: { startedAt: "asc" } },
      },
    }),
    // Anyone can type any address in the contact form, so messages are matched only to an address proven to be theirs.
    user.emailVerified === true && user.email
      ? db().contactMessage.findMany({ where: { email: user.email.trim().toLowerCase() }, orderBy: { createdAt: "asc" } })
      : [],
  ]);
  const { skills = [], testResults = [], testSessions = [], ...profile } = row ?? {};
  return {
    signIn: { id: user.id, name: user.name, email: user.email, photo: user.image ?? null, createdAt: user.createdAt },
    profile: row && profile, skills, testResults, testSessions, contactMessages,
  };
}
