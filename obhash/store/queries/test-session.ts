"use client";

// Runs one AI-free test against the server: it keeps the questions, the order, the answers and the clock.
// The browser only ever holds the questions the learner has already reached.
import { useCallback, useEffect, useRef, useState } from "react";
import { extendTestSession, getTestQuestion, saveTestAnswer, startTestSession, submitTestSession, TestApiError } from "@/store/api";
import type { SubmitReply, TestQuestion, TestQuestionResponse, TestSessionState } from "@/store/types";

type Answer = string | number;
export type TestPhase = "starting" | "running" | "submitting" | "done" | "blocked";

const POLL_MS = 3000;
const RETRY_MS = 5_000;
const TYPING_SAVE_MS = 1500;
const CHOICE_SAVE_MS = 300;
const countsKey = (id: string) => `obhash-test-integrity-${id}`;
const flagsKey = (id: string) => `obhash-test-flags-${id}`;

const isFilled = (a: Answer | undefined) => typeof a === "number" || (typeof a === "string" && a.trim() !== "");

interface Options {
  roleId: string | null | undefined;
  form: "A" | "B";
  /** False until the learner is signed in and wants to start */
  enabled: boolean;
  /**
   * Called once, with the scored result or with `waiting` while written answers are checked.
   * `timeUp` when the clock handed the test in, not the learner.
   */
  onResult: (result: SubmitReply, timeUp: boolean) => void;
}

export function useTestSession({ roleId, form, enabled, onResult }: Options) {
  const [session, setSession] = useState<TestSessionState | null>(null);
  const [phase, setPhase] = useState<TestPhase>("starting");
  /** Why the test can't start (403 no baseline, 404 no test, 401 signed out) */
  const [blocked, setBlocked] = useState<{ status: number; message: string } | null>(null);
  const [index, setIndex] = useState(0);
  const [questions, setQuestions] = useState<Record<number, TestQuestion>>({});
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [flagged, setFlagged] = useState<number[]>([]);
  const [waiting, setWaiting] = useState(false);
  const [busy, setBusy] = useState(false);
  /** How many times the learner moved to another question; the page moves focus when it changes */
  const [moves, setMoves] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [frozenMs, setFrozenMs] = useState<number | null>(null);
  const [offset, setOffset] = useState(0); // server clock minus browser clock
  const [counts, setCounts] = useState({ tabSwitches: 0, pastes: 0 });

  const saved = useRef<Record<number, Answer | null>>({});
  const submitted = useRef(false);
  const live = useRef({ session, answers, counts, index });
  useEffect(() => { live.current = { session, answers, counts, index }; });
  const onResultRef = useRef(onResult);
  useEffect(() => { onResultRef.current = onResult; });

  const apply = useCallback((s: TestSessionState) => {
    setOffset(Date.parse(s.serverNow) - Date.now());
    setSession(s);
  }, []);

  const submit = useCallback(async (timeUp = false) => {
    const s = live.current.session;
    if (!s || submitted.current) return;
    submitted.current = true;
    setPhase("submitting");
    if (!timeUp) setError(null); // an automatic try keeps the message, or a screen reader reads it again every time
    // Best effort: keep the answer on screen. A "time is up" here is fine, the server scores what it has.
    const n = live.current.index;
    const a = live.current.answers[n];
    if (a !== undefined && a !== saved.current[n]) await saveTestAnswer(s.sessionId, n, isFilled(a) ? a : null).catch(() => null);
    try {
      const result = await submitTestSession(s.sessionId, live.current.counts);
      sessionStorage.removeItem(countsKey(s.sessionId));
      sessionStorage.removeItem(flagsKey(s.sessionId));
      setPhase("done");
      onResultRef.current(result, timeUp);
    } catch (e) {
      submitted.current = false;
      setPhase("running");
      setError((e as Error).message);
    }
  }, []);

  /** Saves the answer at n if it changed. False when time ran out (the test is then submitted). */
  const save = useCallback(async (n: number, force = false): Promise<boolean> => {
    const s = live.current.session;
    if (!s) return false;
    const a = live.current.answers[n];
    const value = isFilled(a) ? (a as Answer) : null;
    if (!force && (a === undefined || value === (saved.current[n] ?? null))) return true;
    try {
      apply(await saveTestAnswer(s.sessionId, n, value));
      saved.current[n] = value;
      return true;
    } catch (e) {
      if (e instanceof TestApiError && e.status === 409) { void submit(true); return false; }
      setError((e as Error).message);
      return false;
    }
  }, [apply, submit]);

  const take = useCallback((r: TestQuestionResponse) => {
    apply(r);
    if (r.waiting) { setWaiting(true); return; }
    setWaiting(false);
    setQuestions((q) => ({ ...q, [r.n]: r.question }));
    if (r.answer !== undefined) {
      saved.current[r.n] = r.answer;
      setAnswers((a) => (a[r.n] === undefined ? { ...a, [r.n]: r.answer as Answer } : a));
    }
  }, [apply]);

  const open = useCallback(async (n: number) => {
    const s = live.current.session;
    if (!s) return;
    setError(null);
    setIndex(n);
    try {
      take(await getTestQuestion(s.sessionId, n));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [take]);

  /** Adds time near the end. Resolves to the time left, or null when it failed. */
  const extend = useCallback(async (): Promise<number | null> => {
    const s = live.current.session;
    if (!s) return null;
    try {
      const next = await extendTestSession(s.sessionId);
      apply(next);
      setFrozenMs((f) => (f === null ? null : Date.parse(next.deadline) - Date.parse(next.serverNow)));
      return Date.parse(next.deadline) - Date.parse(next.serverNow);
    } catch (e) {
      setError((e as Error).message);
      return null;
    }
  }, [apply]);

  // Start or resume
  useEffect(() => {
    if (!enabled || !roleId) return;
    let cancelled = false;
    startTestSession(roleId, form).then(async (s) => {
      if (cancelled) return;
      apply(s);
      live.current.session = s;
      try {
        const c = JSON.parse(sessionStorage.getItem(countsKey(s.sessionId)) ?? "null");
        if (c) { setCounts(c); live.current.counts = c; }
        const f = JSON.parse(sessionStorage.getItem(flagsKey(s.sessionId)) ?? "null");
        if (f) setFlagged(f);
      } catch { /* counts start at zero, with no flags */ }
      setPhase("running");
      if (s.expired) { void submit(true); return; }
      const answered = new Set(s.answered);
      let first = -1;
      for (let i = 0; i < s.unlocked; i++) if (!answered.has(i)) { first = i; break; }
      await open(first >= 0 ? first : Math.max(s.unlocked - 1, 0));
    }).catch((e: Error) => {
      if (cancelled) return;
      setBlocked({ status: e instanceof TestApiError ? e.status : 0, message: e.message });
      setPhase("blocked");
    });
    return () => { cancelled = true; };
  }, [enabled, roleId, form, apply, open, submit]);

  // While question n is being written, ask again every few seconds. The clock is paused on the server meanwhile.
  useEffect(() => {
    if (!waiting || !session) return;
    const id = session.sessionId;
    const t = setInterval(() => {
      getTestQuestion(id, index).then(take).catch(() => null);
    }, POLL_MS);
    return () => clearInterval(t);
  }, [waiting, session, index, take]);

  // Clock: ticks every second; frozen while waiting
  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);
  const liveMs = session ? Math.max(0, Date.parse(session.deadline) - (now + offset)) : 0;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrozenMs((f) => (waiting ? (f ?? liveMs) : null));
  }, [waiting, liveMs]);
  const remainingMs = waiting && frozenMs !== null ? frozenMs : liveMs;

  useEffect(() => {
    if (phase !== "running" || !session || waiting || liveMs > 0) return;
    // Time is up: hand the test in. If that just failed, for example offline, try again after a pause and not in a loop.
    const t = setTimeout(() => void submit(true), error ? RETRY_MS : 0);
    return () => clearTimeout(t);
  }, [phase, session, waiting, liveMs, error, submit]);

  // Integrity: leaving the tab or window counts once per absence
  useEffect(() => {
    if (phase !== "running" || !session) return;
    let away = false;
    const leave = () => { if (!away) { away = true; setCounts((c) => ({ ...c, tabSwitches: c.tabSwitches + 1 })); } };
    const back = () => { away = false; };
    const vis = () => (document.visibilityState === "hidden" ? leave() : back());
    document.addEventListener("visibilitychange", vis);
    window.addEventListener("blur", leave);
    window.addEventListener("focus", back);
    return () => {
      document.removeEventListener("visibilitychange", vis);
      window.removeEventListener("blur", leave);
      window.removeEventListener("focus", back);
    };
  }, [phase, session]);
  useEffect(() => {
    if (session && !submitted.current) sessionStorage.setItem(countsKey(session.sessionId), JSON.stringify(counts));
  }, [counts, session]);
  useEffect(() => {
    if (session && phase === "running") sessionStorage.setItem(flagsKey(session.sessionId), JSON.stringify(flagged));
  }, [flagged, session, phase]);

  // Save an answer a moment after it is chosen or typing stops, so a refresh doesn't lose it
  const current = answers[index];
  useEffect(() => {
    if (current === undefined) return;
    const t = setTimeout(() => void save(index), typeof current === "string" ? TYPING_SAVE_MS : CHOICE_SAVE_MS);
    return () => clearTimeout(t);
  }, [current, index, save]);

  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  }, []);

  const total = session?.total ?? 0;
  const unlocked = session?.unlocked ?? 0;

  return {
    session, phase, blocked, error, busy, moves, waiting, index, total, unlocked, remainingMs, counts, flagged,
    question: waiting ? undefined : questions[index],
    answer: answers[index],
    answers,
    isAnswered: (n: number) => (answers[n] !== undefined ? isFilled(answers[n]) : !!session?.answered.includes(n)),
    setAnswer: (v: Answer) => setAnswers((a) => ({ ...a, [index]: v })),
    /** Fills every reached question (demo helper) */
    setAnswers,
    toggleFlag: () => setFlagged((f) => (f.includes(index) ? f.filter((x) => x !== index) : [...f, index])),
    onPaste: () => setCounts((c) => ({ ...c, pastes: c.pastes + 1 })),
    /** Sends this answer (or a skip) and opens the next question */
    next: () => run(async () => { if (await save(index, true)) { await open(index + 1); setMoves((m) => m + 1); } }),
    /** Opens a question already reached, saving the current answer first */
    goTo: (n: number) => run(async () => {
      if (n < 0 || n >= unlocked || n === index) return;
      if (!waiting && !(await save(index))) return;
      await open(n);
      setMoves((m) => m + 1);
    }),
    extend,
    submit,
  };
}
