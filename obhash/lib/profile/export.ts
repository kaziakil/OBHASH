import "server-only";
import { list } from "@vercel/blob";
import { fullQuestions } from "@/lib/assessment/server";
import { cvFolder } from "@/lib/cv/file-owner";
import { storageConfigured } from "@/lib/cv/storage";
import { db } from "@/lib/prisma";
import type { Question } from "@/store/types";

type SessionUser = { id: string; name: string; email: string; emailVerified: boolean; image?: string | null; createdAt: Date | string };

/**
 * One person's saved data. Every query is limited to the session's user. Answers from finished tests get their question
 * and option text, so they can be read. Answer keys, rubrics and questions not answered yet must never leave the server.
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
  const roles = [...new Set(testResults.map((r) => r.roleId))];
  const forms = new Map(await Promise.all(roles.map(async (id) => [id, await fullQuestions(id)] as const)));
  const results = testResults.map((r) => ({ ...r, answersInWords: inWords(forms.get(r.roleId)?.[r.form as "A" | "B"] ?? [], r.answers as Record<string, string | number>) }));
  const saved = (row?.cvFile as { pathname: string } | null)?.pathname ?? null;
  // The file list is the only part that needs storage: when that is down, the rest can still be downloaded.
  const files = await cvFiles(user.id, saved).catch((e) => {
    console.error("[export] CV file list failed:", (e as Error).name);
    return "We couldn't list your CV files just now. Download your data again later to get the list.";
  });
  return {
    signIn: { id: user.id, name: user.name, email: user.email, photo: user.image ?? null, createdAt: user.createdAt },
    profile: row && profile, skills, testResults: results, testSessions, contactMessages, storedCvFiles: files,
  };
}

const inWords = (questions: Question[], answers: Record<string, string | number>) =>
  questions.filter((q) => String(answers[q.id] ?? "").trim()).map((q) => {
    const a = answers[q.id];
    return { question: q.prompt, yourAnswer: typeof a === "number" ? q.options?.[a] ?? a : a };
  });

/** Every CV file we hold for the account, including uploads that were never saved to the profile */
async function cvFiles(userId: string, saved: string | null) {
  if (!storageConfigured()) return [];
  const link = (p: string) => `/api/cv/file?p=${encodeURIComponent(p)}`;
  // A file from before account folders is known only from the profile.
  const files: { pathname: string; size?: number; uploadedAt?: Date; download: string }[] =
    saved && !saved.startsWith(cvFolder(userId)) ? [{ pathname: saved, download: link(saved) }] : [];
  let cursor: string | undefined;
  do {
    const page = await list({ prefix: cvFolder(userId), cursor, limit: 1000 });
    files.push(...page.blobs.map((b) => ({ pathname: b.pathname, size: b.size, uploadedAt: b.uploadedAt, download: link(b.pathname) })));
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor);
  return files;
}
