import { z } from "zod";

// The answers of /api/admin/*. Used by the server and by the screens, so no server-only import here.
// Dates are ISO strings. Only the fields listed here ever leave the server: never a whole database row.

export const PAGE_SIZE = 25;
/** The log is longer: 50 rows on a page */
export const LOG_PAGE_SIZE = 50;
/** The highest page anyone can ask for, so a huge number can't overflow the database offset */
export const MAX_PAGE = 100_000;

/** A reason for an admin action: trimmed, 3 to 300 characters */
export const reasonSchema = z.string().trim().min(3).max(300);

/** The page number from a query: from 1. Anything else is page 1. */
export const pageOf = (req: Request): number => {
  const n = Number(new URL(req.url).searchParams.get("page"));
  return Number.isSafeInteger(n) && n >= 1 ? Math.min(n, MAX_PAGE) : 1;
};

export const pagesOf = (total: number, size = PAGE_SIZE): number => Math.max(1, Math.ceil(total / size));

export type LearnerState = "active" | "closed" | "blocked";

export type AdminOverview = {
  learners: number;
  newLearners: number;
  closed: number;
  blocked: number;
  testsWeek: number;
  messagesWaiting: number;
  failedAi: number;
  /** Only roles with at least 10 learners */
  topRoles: { id: string; title: string; learners: number }[];
};

export type AdminLearnerRow = {
  id: string;
  name: string;
  /** Null when the sign-in table can't be read right now */
  email: string | null;
  targetRole: string | null;
  state: LearnerState;
  joined: string;
};

export type AdminLearnerList = {
  rows: AdminLearnerRow[];
  total: number;
  page: number;
  pages: number;
  emailsAvailable: boolean;
};

export type AdminLearner = {
  id: string;
  name: string;
  email: string | null;
  status: string;
  education: string;
  weeklyHours: number;
  language: string;
  targetRole: string | null;
  joined: string;
  state: LearnerState;
  blockedAt: string | null;
  closedAt: string | null;
  skills: string[];
  tests: { role: string; form: string; takenAt: string; scorePct: number; windowChanges: number; pastes: number }[];
  unfinishedTests: { role: string; form: string; startedAt: string; submittedAt: string | null; marking: string | null }[];
  /** The score from each test, or null when the saved report has none */
  uplift: { role: string; before: number | null; after: number | null; at: string }[];
  learning: { lessonsDone: number; minutes: number };
  interviews: { role: string; mode: string; scorePct: number | null; startedAt: string; finishedAt: string | null }[];
  account: { cvRead: boolean; cvFileKept: boolean; reminders: boolean };
};

export type AdminMessageRow = {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
  handledAt: string | null;
};

export type AdminMessageList = { rows: AdminMessageRow[]; total: number; page: number; pages: number };

export type AdminLogRow = {
  id: string;
  createdAt: string;
  adminEmail: string;
  action: string;
  targetId: string | null;
  reason: string | null;
};

export type AdminLogList = { rows: AdminLogRow[]; total: number; page: number; pages: number };
