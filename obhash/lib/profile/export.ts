import "server-only";
import { list } from "@vercel/blob";
import { fullQuestions } from "@/lib/assessment/server";
import { cvFolder } from "@/lib/cv/file-owner";
import { storageConfigured } from "@/lib/cv/storage";
import { db } from "@/lib/prisma";
import type { ScoreSheet } from "@/lib/scoring";
import type { Question } from "@/store/types";

type SessionUser = { id: string; name: string; email: string; emailVerified: boolean; image?: string | null; createdAt: Date | string };

const AI_REQUESTS_NOTE = "Basic facts about each time AI worked for you. \"waitingText\" is assistant chat text that we have not copied to Google BigQuery yet. "
  + "Text we did copy is not in this file. \"textInBigQuery\" shows if we still have it there: up to 60 days, unless you erase it sooner. "
  + "To get a copy of it, write to us on the contact page (/contact) from the email you sign in with.";

/**
 * One person's saved data. Every query is limited to the session's user. Answers from finished tests get their question
 * and option text, so they can be read. Answer keys, rubrics and questions not answered yet must never leave the server.
 * What is left out, and why, is listed in docs/compliance/s2-gdpr.md, record 1. A new table or field must be added here or there.
 */
export async function exportAccount(user: SessionUser) {
  const [row, contactMessages, aiLogs] = await Promise.all([
    db().learnerProfile.findUnique({
      where: { authUserId: user.id },
      omit: { id: true, authUserId: true },
      include: {
        skills: { omit: { learnerId: true }, orderBy: { position: "asc" } },
        testResults: { omit: { learnerId: true }, orderBy: { takenAt: "asc" } },
        testSessions: { omit: { learnerId: true, markAfter: true, markTries: true }, orderBy: { startedAt: "asc" } },
        reminder: { omit: { learnerId: true } },
        portfolio: { omit: { learnerId: true, importKey: true }, orderBy: { doneOn: "asc" } },
        lessonProgress: { omit: { learnerId: true }, include: { lesson: { select: { title: true } } }, orderBy: { updatedAt: "asc" } },
        coachUses: { omit: { learnerId: true }, orderBy: { updatedAt: "asc" } },
        interviews: { omit: { learnerId: true }, orderBy: { startedAt: "asc" } },
        upliftReports: { omit: { learnerId: true }, orderBy: { createdAt: "asc" } },
        questionReports: { select: { createdAt: true, question: { select: { roleId: true, prompt: true } } }, orderBy: { createdAt: "asc" } }, // only questions they were shown
        agentConnections: { omit: { id: true, learnerId: true }, include: { calls: { select: { tool: true, result: true, at: true }, orderBy: { at: "asc" } } }, orderBy: { createdAt: "asc" } },
        roleStarts: { omit: { learnerId: true }, orderBy: { startedAt: "asc" } },
        pushDevices: { select: { endpoint: true, createdAt: true }, orderBy: { createdAt: "asc" } }, // the keys are secrets
      },
    }),
    // Anyone can type any address in the contact form, so messages are matched only to an address proven to be theirs.
    user.emailVerified === true && user.email
      ? db().contactMessage.findMany({ where: { email: user.email.trim().toLowerCase() }, orderBy: { createdAt: "asc" } })
      : [],
    db().aiRequestLog.findMany({
      where: { authUserId: user.id }, omit: { authUserId: true },
      include: { text: { select: { input: true, output: true } } }, orderBy: { createdAt: "asc" },
    }),
  ]);
  const erased = new Set((await db().aiTextErase.findMany({
    where: { requestId: { in: aiLogs.flatMap((l) => (l.textTable ? [l.id] : [])) }, doneAt: { not: null } }, select: { requestId: true },
  })).map((e) => e.requestId));
  const { skills = [], testResults = [], testSessions = [], reminder = null, pushDevices = [], portfolio = [], lessonProgress = [], coachUses = [], interviews = [], upliftReports = [], questionReports = [], roleStarts = [], agentConnections = [], ...profile } = row ?? {};
  const roles = [...new Set(testResults.map((r) => r.roleId))];
  const forms = new Map(await Promise.all(roles.map(async (id) => [id, await fullQuestions(id)] as const)));
  const results = testResults.map((r) => ({ ...r, answersInWords: inWords(forms.get(r.roleId)?.[r.form as "A" | "B"] ?? [], r.answers as Record<string, string | number>) }));
  // The full sheet would show which multiple-choice answers were right, so only the written answers are listed.
  const sessions = testSessions.map(({ sheet, ...s }) => ({ ...s, writtenAnswerMarks: writtenMarks(sheet as ScoreSheet | null) }));
  const saved = (row?.cvFile as { pathname: string } | null)?.pathname ?? null;
  // The file list is the only part that needs storage: when that is down, the rest can still be downloaded.
  const files = await cvFiles(user.id, saved).catch((e) => {
    console.error("[export] CV file list failed:", (e as Error).name);
    return "We couldn't list your CV files just now. Download your data again later to get the list.";
  });
  const aiRequests = {
    about: AI_REQUESTS_NOTE,
    requests: aiLogs.map(({ textTable, text, ...facts }) => ({ ...facts, textInBigQuery: !!textTable && !erased.has(facts.id) && !expired(textTable), waitingText: text })),
  };
  return {
    signIn: { id: user.id, name: user.name, email: user.email, emailConfirmed: user.emailVerified, photo: user.image ?? null, createdAt: user.createdAt },
    profile: row && profile, skills, testResults: results, testSessions: sessions, reminder, reminderDevices: pushDevices,
    portfolio, lessonProgress, coachUses, interviews, upliftReports, questionReports, roleStarts, agentConnections, contactMessages, aiRequests, storedCvFiles: files,
  };
}

/** A table is named after its day (UTC) and BigQuery deletes it 60 days later. One day more, to be sure. */
const expired = (table: string) => {
  const [, y, m, d] = /(\d{4})(\d\d)(\d\d)$/.exec(table) ?? [];
  return Date.now() > Date.UTC(+y, +m - 1, +d + 61);
};

/** For each written answer: how many of the points it covers, or that it was left out of the score or still waits */
type WrittenMark = { question: string; pointsCovered?: number; pointsPossible?: number; leftOutOfScore?: true; waiting?: true };
const writtenMarks = (sheet: ScoreSheet | null) => Object.entries(sheet ?? {}).flatMap(([question, r]): WrittenMark[] =>
  r.out ? [{ question, leftOutOfScore: true }] : r.share === null ? [{ question, waiting: true }]
    : r.met ? [{ question, pointsCovered: r.met.filter(Boolean).length, pointsPossible: r.met.length }] : []);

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
