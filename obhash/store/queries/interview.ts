"use client";

// Practice interviews, shared by the text, voice and video screens. The server keeps which points were met; the
// answers, quotes and tips live only in the open page.
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { percentMet } from "@/lib/interview/score";
import { getInterviews, getInterviewSession, InterviewApiError, sendInterviewAnswer, startInterview } from "@/store/api";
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

/** Runs one interview: start or resume it, send answers, and ask again for feedback that is waiting. */
export function useInterviewRun(roleId: string | null, mode: InterviewMode) {
  const client = useQueryClient();
  const [session, setSession] = useState<InterviewSession | null>(null);
  const [given, setGiven] = useState<Record<number, GivenAnswer>>({});
  const [busy, setBusy] = useState<number[]>([]);
  const [opening, setOpening] = useState<"start" | "resume" | null>(null);
  const [openError, setOpenError] = useState<string | null>(null);

  const refreshList = () => client.invalidateQueries({ queryKey: queryKeys.interviews });

  async function open(kind: "start" | "resume", load: () => Promise<InterviewSession>) {
    if (opening) return;
    setOpening(kind); setOpenError(null);
    try {
      const next = await load();
      setGiven({}); setBusy([]); setSession(next);
    } catch (e) {
      setOpenError(messageOf(e));
    } finally {
      setOpening(null);
      void refreshList();
    }
  }

  async function send(n: number, text: string, delivery?: InterviewDelivery): Promise<SendResult> {
    if (!session || busy.includes(n)) return { status: "failed", message: "This answer is being checked." };
    const { id } = session;
    setBusy((b) => [...b, n]);
    try {
      const r = await sendInterviewAnswer(id, n, text, delivery);
      if ("concern" in r) {
        setGiven((g) => { const rest = { ...g }; delete rest[n]; return rest; });
        return { status: "concern", reply: r.reply };
      }
      setGiven((g) => ({ ...g, [n]: { text, delivery, feedback: r } }));
      const turn: InterviewTurn = { met: r.points.map((p) => p.met), points: r.points.map((p) => p.text), delivery };
      setSession((s) => (s?.id === id ? { ...s, turns: { ...s.turns, [n]: turn }, scorePct: r.scorePct ?? s.scorePct } : s));
      void refreshList();
      return { status: "marked", feedback: r };
    } catch (e) {
      if (e instanceof InterviewApiError && e.status === 409) {
        // Marked already, from another tab: show what was saved.
        const saved = await getInterviewSession(id).catch(() => null);
        if (saved) {
          setSession((s) => (s?.id === id ? saved : s));
          setGiven((g) => { const rest = { ...g }; delete rest[n]; return rest; });
          return { status: "marked" };
        }
      }
      const message = messageOf(e);
      // An answer that was waiting keeps waiting, whatever went wrong this time.
      if (!canWait(e)) {
        setGiven((g) => (g[n] ? { ...g, [n]: { ...g[n], error: message } } : g));
        return { status: "failed", message };
      }
      setGiven((g) => ({ ...g, [n]: { text, delivery, error: message } }));
      return { status: "waiting", message };
    } finally {
      setBusy((b) => b.filter((x) => x !== n));
    }
  }

  const items: InterviewItem[] = (session?.questions ?? []).map((q) => ({ ...q, turn: session!.turns[q.n], given: given[q.n], busy: busy.includes(q.n) }));
  const met = items.flatMap((i) => (i.turn ? [i.turn.met] : []));

  return {
    session, items,
    /** The question to answer now, or null when each one is marked or waiting */
    current: items.find((i) => !i.turn && !i.given) ?? null,
    finished: items.length > 0 && items.every((i) => i.turn || i.given),
    /** Answers marked so far, and the percent of points met in those. Null: nothing marked yet */
    marked: met.length, percent: percentMet(met),
    opening, openError,
    start: () => (roleId ? open("start", () => startInterview(roleId, mode)) : Promise.resolve()),
    resume: (id: string) => open("resume", () => getInterviewSession(id)),
    send,
    /** Sends an answer again that is waiting for feedback */
    retry: (n: number): Promise<SendResult> => {
      const a = given[n];
      return a ? send(n, a.text, a.delivery) : Promise.resolve({ status: "failed", message: "This answer is no longer in the page." });
    },
    /** Back to the start screen */
    leave: () => { setSession(null); setGiven({}); setBusy([]); setOpenError(null); void refreshList(); },
  };
}
export type InterviewRun = ReturnType<typeof useInterviewRun>;
