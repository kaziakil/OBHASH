"use client";

// Practice interviews, shared by the text, voice and video screens. The server keeps each marked answer with its
// feedback. An answer that waits for feedback lives only in the open page.
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NEW_PLAN, nextToTry, planAfter } from "@/lib/interview/retry";
import { percentMet } from "@/lib/interview/score";
import { deleteInterviewAnswers, getInterviews, getInterviewSession, InterviewApiError, sendInterviewAnswer, startInterview } from "@/store/api";
import { queryKeys } from "@/store/queries/keys";
import type { InterviewDelivery, InterviewFeedback, InterviewMode, InterviewSession, InterviewTurn } from "@/store/types";

/** The learner's last interviews, and when they can start the next one */
export function useInterviews() {
  return useQuery({ queryKey: queryKeys.interviews, queryFn: getInterviews, staleTime: 0, retry: 1 });
}

/** An answer given in this page. `feedback` is missing while it waits for the AI. */
interface GivenAnswer { text: string; delivery?: InterviewDelivery; feedback?: InterviewFeedback; error?: string }

/** One question with everything known about it */
export interface InterviewItem {
  n: number;
  prompt: string;
  /** Set once marked, also after a reload */
  turn?: InterviewTurn;
  /** Set only when it was answered in this page */
  given?: GivenAnswer;
  /** The answer is being checked now */
  busy: boolean;
}

/**
 * - `marked`: `feedback` holds the result. It is missing when another tab had this answer marked already.
 * - `waiting`: no model is free. The learner can go on, and `retry(n)` sends the answer again.
 * - `concern`: show `reply`, keep the question open and don't show the answer again.
 * - `failed`: the answer was not taken (for example, a test is open). Keep the learner's text.
 */
export type SendResult =
  | { status: "marked"; feedback?: InterviewFeedback }
  | { status: "waiting"; message: string }
  | { status: "concern"; reply: string }
  | { status: "failed"; message: string };

const messageOf = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong. Try again.");
/** Offline, too many requests, or no free model: the answer itself is fine, so it can be sent again later */
const canWait = (e: unknown) => !(e instanceof InterviewApiError) || e.status === 0 || e.status === 429 || e.status >= 500;
/** The wait the server asked for (its Retry-After header), when store/api passes it on */
const serverWaitMs = (e: unknown) => ((e as { retryAfterSeconds?: number } | null)?.retryAfterSeconds ?? 0) * 1000;

/** What came of an answer that was sent again. `text`: feedback that arrived by itself. `reply`: the fixed reply to a serious message */
export interface RetryNews { n: number; text?: string; reply?: string; /** What had focus just before. It may be gone now */ held: Element | null }

const msUntil = (at: number) => Math.max(at - Date.now(), 1_000);

function subscribeAwake(onChange: () => void) {
  document.addEventListener("visibilitychange", onChange);
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    document.removeEventListener("visibilitychange", onChange);
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}
/** The page is on screen and the browser is online */
const useAwake = () => useSyncExternalStore(subscribeAwake, () => document.visibilityState === "visible" && navigator.onLine, () => false);

/** Runs one interview: start or resume it, send answers, and ask again for feedback that is waiting, also by itself. */
export function useInterviewRun(roleId: string | null, mode: InterviewMode) {
  const client = useQueryClient();
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [given, setGiven] = useState<Record<number, GivenAnswer>>({});
  const [busy, setBusy] = useState<number[]>([]);
  const [opening, setOpening] = useState<"start" | "resume" | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);
  const [plan, setPlan] = useState(NEW_PLAN);
  const [news, setNews] = useState<RetryNews | null>(null);
  /** Questions opened again by a serious message. They come after the others, so the answer being written never moves to another question. */
  const [reopened, setReopened] = useState<number[]>([]);
  /** Questions being sent now. A new set for each opened interview, so a late reply never lands in another one. */
  const sending = useRef(new Set<number>());
  const awake = useAwake();

  const reset = () => { sending.current = new Set(); setGiven({}); setBusy([]); setPlan(NEW_PLAN); setNews(null); setReopened([]); };
  const refreshList = () => client.invalidateQueries({ queryKey: queryKeys.interviews });

  async function open(kind: "start" | "resume", load: () => Promise<InterviewSession>) {
    if (opening) return;
    setOpening(kind); setOpenError(null);
    try {
      const next = await load();
      reset(); setSession(next);
    } catch (e) {
      setOpenError(messageOf(e));
    } finally {
      setOpening(null);
      void refreshList();
    }
  }

  /** `how`: a first answer, "Get feedback", or a try by itself */
  async function send(n: number, text: string, delivery?: InterviewDelivery, how: "first" | "button" | "auto" = "first"): Promise<SendResult> {
    const mine = sending.current;
    if (!session || mine.has(n)) return { status: "failed", message: "This answer is being checked." };
    const { id } = session, auto = how === "auto";
    const left = () => sending.current !== mine;
    const gone: SendResult = { status: "failed", message: "This interview is closed." };
    const note = (result: "marked" | "waiting" | "stopped", e?: unknown) => { const now = Date.now(); setPlan((p) => planAfter(p, n, auto, result, now, serverWaitMs(e))); };
    const arrived = (what: string) => {
      // Read before React draws the result. A serious reply that is already shown stays.
      const held = document.activeElement;
      if (auto) setNews((was) => ({ n, text: `Feedback for question ${n + 1} is here${what}.`, reply: was?.reply, held }));
    };
    mine.add(n);
    setBusy((b) => [...b, n]);
    if (how === "first") setNews(null);
    try {
      const r = await sendInterviewAnswer(id, n, text, delivery);
      if (left()) return gone;
      if ("concern" in r) {
        // A first answer shows the reply itself. This one was sent again, for example after being offline.
        if (how !== "first") { setNews({ n, reply: r.reply, held: null }); setReopened((q) => [...q.filter((x) => x !== n), n]); }
        setGiven((g) => { const rest = { ...g }; delete rest[n]; return rest; });
        return { status: "concern", reply: r.reply };
      }
      setGiven((g) => ({ ...g, [n]: { text, delivery, feedback: r } }));
      const turn: InterviewTurn = { met: r.points.map((p) => p.met), points: r.points.map((p) => p.text), delivery, answer: text, quotes: r.points.map((p) => p.quote), tip: r.tip };
      setSession((s) => (s?.id === id ? { ...s, turns: { ...s.turns, [n]: turn }, scorePct: r.scorePct ?? s.scorePct } : s));
      note("marked"); arrived(`: ${r.score} of ${r.points.length} points covered`);
      void refreshList();
      return { status: "marked", feedback: r };
    } catch (e) {
      if (left()) return gone;
      if (e instanceof InterviewApiError && e.status === 409) {
        // Marked already, from another tab: show what was saved.
        const saved = await getInterviewSession(id).catch(() => null);
        if (left()) return gone;
        if (saved) {
          note("marked"); arrived("");
          setSession((s) => (s?.id === id ? saved : s));
          setGiven((g) => { const rest = { ...g }; delete rest[n]; return rest; });
          return { status: "marked" };
        }
      }
      const message = messageOf(e);
      // An answer that was waiting keeps waiting, whatever went wrong this time.
      if (!canWait(e)) {
        note("stopped", e);
        setGiven((g) => (g[n] ? { ...g, [n]: { ...g[n], error: message } } : g));
        return { status: "failed", message };
      }
      note("waiting", e);
      setGiven((g) => ({ ...g, [n]: { text, delivery, error: message } }));
      return { status: "waiting", message };
    } finally {
      mine.delete(n);
      if (!left()) setBusy((b) => b.filter((x) => x !== n));
    }
  }

  const items: InterviewItem[] = (session?.questions ?? []).map((q) => ({ ...q, turn: session!.turns[q.n], given: given[q.n], busy: busy.includes(q.n) }));
  const unanswered = items.filter((i) => !i.turn && !i.given);

  // Feedback that waits is asked for again by itself: one answer at a time, only while the page is on screen and online.
  // Leaving the page or the interview clears the timer. Next keeps a hidden page's state, so coming back goes on from there.
  const next = nextToTry(items.filter((i) => !i.turn && i.given).map((i) => i.n), plan);
  const tryAgain = useEffectEvent((n: number) => {
    const a = given[n];
    if (a && !sending.current.size) void send(n, a.text, a.delivery, "auto");
  });
  const ready = awake && !busy.length;
  useEffect(() => {
    if (next === null || !ready) return;
    const timer = setTimeout(() => tryAgain(next), msUntil(plan.at));
    return () => clearTimeout(timer);
  }, [next, ready, plan.at]);

  const met = items.flatMap((i) => (i.turn ? [i.turn.met] : []));

  return {
    session, items,
    /** The question to answer now, or null when each one is marked or waiting */
    current: unanswered.find((i) => !reopened.includes(i.n)) ?? unanswered[0] ?? null,
    finished: items.length > 0 && items.every((i) => i.turn || i.given),
    /** Answers marked so far, and the percent of points met in those. Null: nothing marked yet */
    marked: met.length, percent: percentMet(met),
    opening, openError,
    start: () => (roleId ? open("start", () => startInterview(roleId, mode)) : Promise.resolve()),
    resume: (id: string) => open("resume", () => getInterviewSession(id)),
    send: (n: number, text: string, delivery?: InterviewDelivery) => send(n, text, delivery),
    /** What came of the last answer that was sent again. Shown by RetryNews */
    news,
    /** Sends an answer again that is waiting for feedback */
    retry: (n: number): Promise<SendResult> => {
      const a = given[n];
      return a ? send(n, a.text, a.delivery, "button") : Promise.resolve({ status: "failed", message: "This answer is no longer in the page." });
    },
    /** Deletes the saved answers of this interview. Gives a message when it failed. */
    deleteSaved: async (): Promise<string | null> => {
      if (!session) return null;
      const { id } = session;
      if (sending.current.size) return "An answer is being checked. Try again in a moment.";
      try { await deleteInterviewAnswers(id); } catch (e) { return messageOf(e); }
      setSession((s) => (s?.id === id ? { ...s, turns: Object.fromEntries(Object.entries(s.turns).map(([n, { met, points, delivery }]) => [n, { met, points, delivery }])) } : s));
      return null;
    },
    /** Back to the start screen */
    leave: () => { reset(); setSession(null); setOpenError(null); void refreshList(); },
  };
}
export type InterviewRun = ReturnType<typeof useInterviewRun>;
