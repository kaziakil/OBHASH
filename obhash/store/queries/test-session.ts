"use client";

// Runs one AI-free test against the server: it keeps the questions, the order, the answers and the clock.
// The browser only ever holds the questions the learner has already reached.
import { useCallback, useEffect, useRef, useState } from "react";
import { afterFailedSave, mayHandIn, SAVE_WAITS_MS } from "@/lib/assessment/session-rules";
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
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
  const [paused, setPaused] = useState(false);
  /** The question that became ready, and started the clock again, while the learner was looking at another one */
  const [ready, setReady] = useState<number | null>(null);
  /** Goes up each time an answer could not be saved, to try again after a pause. 0: nothing to try. */
  const [unsaved, setUnsaved] = useState(0);
  const [handInFailed, setHandInFailed] = useState(false);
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
  /** The learner was told that a change can't be saved while the clock is paused */
  const warned = useRef(false);
  const live = useRef({ session, answers, counts, index, paused });
  useEffect(() => { live.current = { session, answers, counts, index, paused }; });
  const onResultRef = useRef(onResult);
  useEffect(() => { onResultRef.current = onResult; });

  const apply = useCallback((s: TestSessionState) => {
    setOffset(Date.parse(s.serverNow) - Date.now());
    setSession(s);
    // Only a question's response ends the pause (take): this one can be older than the pause.
    if (s.paused) setPaused(true);
  }, []);

  const valueOf = useCallback((n: number): Answer | null => {
    const a = live.current.answers[n];
    return isFilled(a) ? (a as Answer) : null;
  }, []);
  /** Positions whose answer on this page differs from the saved one */
  const changed = useCallback(() => Object.keys(live.current.answers).map(Number).filter((n) => valueOf(n) !== (saved.current[n] ?? null)), [valueOf]);

  /** Sends the answer at n, and again after a short wait when that fails. Never hands in the test. */
  const send = useCallback(async (sessionId: string, n: number) => {
    for (let sent = 1; ; sent++) {
      const value = valueOf(n); // read again each time: the learner may go on typing
      try {
        apply(await saveTestAnswer(sessionId, n, value));
        saved.current[n] = value;
        return { result: "saved" as const, message: "" };
      } catch (e) {
        const result = afterFailedSave(e instanceof TestApiError ? e.status : 0, sent);
        if (result !== "retry") return { result, message: (e as Error).message };
        await sleep(SAVE_WAITS_MS[sent - 1]);
      }
    }
  }, [apply, valueOf]);

  const submit = useCallback(async (timeUp = false) => {
    const s = live.current.session;
    if (!s || submitted.current) return;
    submitted.current = true;
    setPhase("submitting");
    if (!timeUp) setError(null); // an automatic try keeps the message, or a screen reader reads it again every time
    // When the time is up this is best effort: the server scores what it has. Otherwise the learner hears what is not saved.
    for (const n of changed()) {
      const { result, message } = await send(s.sessionId, n);
      if (result === "timeUp") break;
      if (mayHandIn(result, timeUp, warned.current)) continue;
      if (result === "paused") { warned.current = true; setPaused(true); }
      if (result === "later") setUnsaved((u) => u + 1);
      submitted.current = false;
      setPhase("running");
      setError(result === "paused"
        ? `Your last change to question ${n + 1} can't be saved while the clock is paused. Submit again to hand in without it.`
        : `Your test is not handed in, because your answer to question ${n + 1} is not saved yet. ${result === "refused" ? message : "Try again in a moment."}`);
      return;
    }
    try {
      const result = await submitTestSession(s.sessionId, live.current.counts);
      sessionStorage.removeItem(countsKey(s.sessionId));
      sessionStorage.removeItem(flagsKey(s.sessionId));
      setPhase("done");
      onResultRef.current(result, timeUp);
    } catch (e) {
      submitted.current = false;
      setPhase("running");
      setHandInFailed(timeUp);
      setError((e as Error).message);
    }
  }, [changed, send]);

  /**
   * Saves the answer at n if it changed. False when the learner has to stay here: it is not saved, or time ran out (the
   * test is then submitted). True while the clock is paused: the change stays on this page and is saved after the pause.
   */
  const save = useCallback(async (n: number, force = false): Promise<boolean> => {
    const s = live.current.session;
    if (!s) return false;
    const dirty = changed().includes(n);
    if (!force && !dirty) return true;
    const { result, message } = await send(s.sessionId, n);
    if (submitted.current) return false;
    if (result === "timeUp") { void submit(true); return false; }
    if (result === "paused") { setPaused(true); return true; }
    if (result === "saved") {
      if (!changed().length) { setUnsaved(0); setError(null); }
      return true;
    }
    if (result === "later" && dirty) {
      setUnsaved((u) => u + 1);
      setError(`Your answer to question ${n + 1} is not saved yet. We keep trying, so keep this page open.`);
    } else setError(result === "later" ? "We couldn't open the next question. Try again." : message);
    return false;
  }, [changed, send, submit]);

  const take = useCallback((r: TestQuestionResponse) => {
    apply(r);
    const nowPaused = !!r.waiting || !!r.paused;
    setPaused(nowPaused);
    if (r.waiting) return;
    if (!nowPaused && live.current.paused) {
      warned.current = false;
      if (r.n !== live.current.index) setReady(r.n);
    }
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
    setReady(null);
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

  const total = session?.total ?? 0;
  const unlocked = session?.unlocked ?? 0;
  /** The question being written is always the last one reached */
  const waiting = paused && index === unlocked - 1;

  // While a question is being written, ask again every few seconds, also when the learner looks at an earlier one.
  // The clock is paused on the server meanwhile, and starts again when the question is there.
  useEffect(() => {
    if (!paused || !session || phase !== "running") return;
    const id = session.sessionId, n = session.unlocked - 1;
    const t = setInterval(() => {
      getTestQuestion(id, n).then(take).catch(() => null);
    }, POLL_MS);
    return () => clearInterval(t);
  }, [paused, session, phase, take]);

  // Changes that are not saved: again after a while, or as soon as a pause ends
  useEffect(() => {
    if (phase !== "running" || paused) return;
    const t = setTimeout(async () => { for (const n of changed()) if (!(await save(n))) return; }, unsaved ? RETRY_MS : 0);
    return () => clearTimeout(t);
  }, [phase, paused, unsaved, changed, save]);

  // Clock: ticks every second; frozen while paused
  useEffect(() => {
    if (phase !== "running") return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [phase]);
  const liveMs = session ? Math.max(0, Date.parse(session.deadline) - (now + offset)) : 0;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFrozenMs((f) => (paused ? (f ?? liveMs) : null));
  }, [paused, liveMs]);
  const remainingMs = paused && frozenMs !== null ? frozenMs : liveMs;

  useEffect(() => {
    if (phase !== "running" || !session || paused || liveMs > 0) return;
    // Time is up: hand the test in. If that just failed, for example offline, try again after a pause and not in a loop.
    const t = setTimeout(() => void submit(true), handInFailed ? RETRY_MS : 0);
    return () => clearTimeout(t);
  }, [phase, session, paused, liveMs, handInFailed, submit]);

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
    if (current === undefined || paused) return;
    const t = setTimeout(() => void save(index), typeof current === "string" ? TYPING_SAVE_MS : CHOICE_SAVE_MS);
    return () => clearTimeout(t);
  }, [current, index, paused, save]);

  const run = useCallback(async (fn: () => Promise<void>) => {
    setBusy(true);
    try { await fn(); } finally { setBusy(false); }
  }, []);

  return {
    session, phase, blocked, error, busy, moves, waiting, paused, ready, index, total, unlocked, remainingMs, counts, flagged,
    question: waiting ? undefined : questions[index],
    answer: answers[index],
    answers,
    isAnswered: (n: number) => (answers[n] !== undefined ? isFilled(answers[n]) : !!session?.answered.includes(n)),
    setAnswer: (v: Answer) => { if (!paused) setAnswers((a) => ({ ...a, [index]: v })); },
    /** Fills every reached question (demo helper) */
    setAnswers,
    toggleFlag: () => setFlagged((f) => (f.includes(index) ? f.filter((x) => x !== index) : [...f, index])),
    onPaste: () => !paused && setCounts((c) => ({ ...c, pastes: c.pastes + 1 })),
    /** Sends this answer (or a skip) and opens the next question. While the clock is paused it only opens it. */
    next: () => run(async () => { if (paused || (await save(index, true))) { await open(index + 1); setMoves((m) => m + 1); } }),
    /** Opens a question already reached, saving the current answer first */
    goTo: (n: number) => run(async () => {
      if (n < 0 || n >= unlocked || n === index) return;
      if (!paused && !(await save(index))) return;
      await open(n);
      setMoves((m) => m + 1);
    }),
    extend,
    submit,
  };
}
