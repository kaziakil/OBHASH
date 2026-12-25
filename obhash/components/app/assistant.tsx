"use client";

import { Chat, useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls } from "ai";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { ArrowRight, ArrowUp, Check, RotateCcw, Sparkles, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssistantMarkdown } from "@/components/app/assistant-markdown";
import { ConfirmDialog } from "@/components/app/confirm-dialog";
import { OtherName } from "@/components/app/ui-bits";
import { today } from "@/lib/portfolio/today";
import { OTHER_ROLE_ID } from "@/lib/roles/shared";
import { cn, langOf } from "@/lib/utils";
import { unanswered } from "@/lib/assistant/context";
import { concernInLong, MAX_TEXT, recentHistory } from "@/lib/assistant/history";
import { CHAT_KEY as SAVE_KEY, CLEARED_EVENT } from "@/lib/assistant/tab-data";
import { isExamRoute, pageHref, PAGES, schemas, type AssistantContext, type AssistantMessage, type Page, type ToolName } from "@/lib/assistant/tools";
import { useAiTextChoice } from "@/lib/profile/ai-text";
import { useLearnerStore } from "@/store/client/learner-store";
import { useNextStep, useReadiness } from "@/lib/use-readiness";
import { bothTestsDone } from "@/lib/uplift/shared";
import { matchSkill, matchSkills } from "@/lib/skills/match";
import type { Role } from "@/store/types";
import { useLessonProgress, usePath, usePortfolioActions, useRole, useRoleSearch, useSkillIndex, useSkills } from "@/store/queries";

// Latest learner context, read when each request is sent. Updated after each render.
const latest: { context: AssistantContext | null } = { context: null };

// One conversation per browser tab: kept outside React so it survives page changes,
// and saved in sessionStorage so it survives a reload. Closing the tab ends it.
function loadSaved(): AssistantMessage[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(sessionStorage.getItem(SAVE_KEY) ?? "[]"); } catch { return []; }
}
let chat: Chat<AssistantMessage> | null = null;
function getChat() {
  if (chat) return chat;
  const made = new Chat<AssistantMessage>({
    messages: loadSaved(),
    transport: new DefaultChatTransport({
      api: "/api/assistant",
      prepareSendMessagesRequest: ({ messages }) => ({ body: { messages: recentHistory(messages), context: latest.context }, headers: { "x-age-confirmed": useLearnerStore.getState().ageConfirmed ? "yes" : "no" } }),
    }),
    // After every pending tool call has an approved or declined result, continue the turn.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  });
  chat = made;
  // Nobody is signed in any more, or someone else is: the next person must not see this chat.
  if (typeof window !== "undefined") window.addEventListener(CLEARED_EVENT, () => { void made.stop(); made.messages = []; made.clearError(); });
  return chat;
}

const DECLINED = "The learner declined this action.";
const SKIPPED = "The learner skipped this and wrote something else.";
const isPending = (p: AssistantMessage["parts"][number]) => p.type.startsWith("tool-") && "state" in p && (p.state === "input-available" || p.state === "input-streaming");

/** The approval card for a role change: the exact role found for the learner's words, or a short list to pick from.
 *  `say` reads the result out once the reply has finished. */
function RoleChoice({ query, say, onPick }: { query: string; say?: (text: string) => void; onPick: (r: Role) => void }) {
  const found = useRoleSearch(query);
  const list = found.data ?? [];
  const exact = list.find((r) => r.title.toLowerCase() === query.trim().toLowerCase());
  const news = found.isError ? "I couldn\u2019t look up roles right now. Try again in a moment."
    : found.isLoading ? ""
    : !list.length ? `No job found for “${query}”. Tell me another title.`
    : exact ? `Approve this action? Change target role to ${exact.title}.${exact.hasTest ? "" : " Its test is being prepared."}`
    : `Which job do you mean by “${query}”? ${list.slice(0, 5).map((r) => r.title).join(", ")}`;
  useEffect(() => { if (news) say?.(news); }, [news, say]);
  if (found.isError) return <p className="mt-1 text-sm">I couldn&rsquo;t look up roles right now. Try again in a moment.</p>;
  if (found.isLoading) return <p className="mt-1 text-sm text-muted-foreground">Looking for “{query}”…</p>;
  if (!list.length) return <p className="mt-1 text-sm">No job found for “{query}”. Tell me another title.</p>;
  if (exact) {
    return (
      <>
        <p className="mt-1 font-medium">Change target role to {exact.title}</p>
        {!exact.hasTest && <p className="text-xs text-muted-foreground">Its test is being prepared. You can still see its skills.</p>}
        <Button size="sm" className="mt-2" onClick={() => onPick(exact)}><Check aria-hidden />Approve</Button>
      </>
    );
  }
  return (
    <>
      <p className="mt-1 font-medium">Which job do you mean by “{query}”?</p>
      <ul className="mt-1 space-y-1">
        {list.slice(0, 5).map((r) => (
          <li key={r.id}>
            <Button size="sm" variant="outline" className="h-auto min-h-8 w-full justify-start whitespace-normal py-1.5 text-left" onClick={() => onPick(r)}>
              {r.title}{r.matchedTitle ? <span className="ml-1 text-xs font-normal text-muted-foreground"><OtherName name={r.matchedTitle} /></span> : null}
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}

type ToolPart = Extract<AssistantMessage["parts"][number], { type: `tool-${ToolName}` }>;

/** How an answered action ended, shown after its description. */
const outcome = (t: ToolPart) => t.state === "output-error" ? `: ${t.errorText}` : t.state !== "output-available" ? "" : t.output === SKIPPED ? " (not answered)" : t.output === DECLINED ? " (declined)" : "";

/** A reply without its Markdown signs, for reading out. */
const plainText = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/^\s*(?:[-*•]|#{1,6}|>)\s+/gm, "").replace(/^[|\s:-]+$/gm, "").replace(/\*|`|~~|__/g, "").replace(/\|/g, " ").trim();

/** Our own errors arrive as JSON with a plain sentence for the learner. Anything else stays generic. */
function errorText({ name, message }: Error): string {
  if (message.includes("AI_GATEWAY_API_KEY")) return "The assistant isn't set up yet (no AI Gateway key).";
  try {
    const { error } = JSON.parse(message) as { error?: unknown };
    if (typeof error === "string") return error;
  } catch { /* not one of ours */ }
  // What fetch throws in every browser when the connection fails
  return name === "TypeError" ? "We couldn't reach the assistant. Check your connection." : "Something went wrong.";
}

/** The approved action being saved now, if any. Outside React, so closing and opening the panel can't run it twice. */
const running = new Set<string>();

const STATUS_LABEL = { student: "Student", graduate: "Fresh graduate", working: "Working", switching: "Changing careers" } as const;

/** "panel": the side panel on every page. "full": the big chat on the Home page. */
export function Assistant({ className, onClose, variant = "panel" }: { className?: string; onClose?: () => void; variant?: "panel" | "full" }) {
  const full = variant === "full";
  const Title = full ? "h1" : "span";
  // In the full view the conversation sits in a centred column, like a chat app.
  const col = full ? "mx-auto w-full max-w-3xl" : "";
  const router = useRouter();
  const pathname = usePathname();
  const store = useLearnerStore();
  const targetRole = useRole(store.targetRoleId ?? "");
  const skillList = useSkills();
  const skillIndex = useSkillIndex();
  const skillName = (id: string) => skillList.data?.find((s) => s.id === id)?.name ?? id;
  const path = usePath(store.targetRoleId ?? "");
  const modules = path.data?.modules ?? [];
  // The assistant gets a short id for each lesson: the full one costs tokens in every message and is easy to copy wrong.
  const shortId = (id: string) => `m${id.slice(-7)}`;
  const byShortId = (id: string) => modules.find((m) => shortId(m.id) === id);
  const lesson = useLessonProgress();
  const moduleName = (id: string) => byShortId(id)?.title ?? "a lesson";

  const portfolio = usePortfolioActions();
  const [saving, setSaving] = useState(false);

  const { baseline, reassessment } = store;
  const next = useNextStep();
  const rd = useReadiness();
  const context: AssistantContext = {
    page: pathname,
    targetRole: store.targetRoleId ? (targetRole.data?.title ?? "your role") : null,
    roleHasTest: targetRole.data?.hasTest ?? true,
    baselineScore: store.baseline?.scorePct ?? null,
    readiness: rd.score,
    cvMatch: Math.round(rd.cv),
    gaps: rd.gaps.slice(0, 5).map((g) => ({ skill: rd.skillName(g.skillId), score: g.score })),
    gapsTotal: rd.gaps.length,
    reassessed: !!reassessment,
    retest: reassessment ? {
      score: reassessment.scorePct,
      comparable: bothTestsDone(baseline, reassessment) && (baseline?.scoringVersion ?? 1) === (reassessment.scoringVersion ?? 1),
      skills: [...new Set([...Object.keys(baseline?.bySkill ?? {}), ...Object.keys(reassessment.bySkill)])].slice(0, 30)
        .map((id) => ({ skill: rd.skillName(id).slice(0, 60), before: baseline?.bySkill[id] ?? null, after: reassessment.bySkill[id] ?? null })),
    } : undefined,
    // While lessons are being written, the number needed is still too low to name
    lessons: path.data?.hasBaseline && (path.data.unlocked || !path.data.skills.some((s) => s.state === "writing" || s.state === "tomorrow")) ? { done: modules.filter((m) => m.doneAt).length, needed: path.data.needed, open: path.data.unlocked } : undefined,
    cvSkills: store.confirmedSkills.length,
    skills: store.confirmedSkills.slice(0, 60).map((s) => skillName(s.skillId).slice(0, 60)),
    nextStep: `${next.label} (${next.href})`,
    background: store.profile ? {
      status: store.profile.status,
      education: store.profile.education,
      weeklyHours: store.profile.weeklyHours || undefined,
      headline: store.cvProfile?.headline ?? "",
      jobs: (store.cvProfile?.experience ?? []).slice(0, 4).map((j) => `${j.title}${j.start || j.end ? ` (${[j.start, j.end].filter(Boolean).join("–")})` : ""}`.slice(0, 160)),
      cvSkills: (store.cvProfile?.allSkills ?? []).slice(0, 25).map((x) => x.slice(0, 40)),
    } : undefined,
    modules: modules.map((m) => ({ id: shortId(m.id), title: m.title, done: !!m.doneAt, check: !!m.quiz && !m.passed })),
  };

  useEffect(() => { latest.context = context; });

  const { messages, setMessages, sendMessage, addToolOutput, status, stop, error, clearError, regenerate } = useChat({ chat: getChat() });
  const [input, setInput] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const talk = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  // The button just pressed goes away: keep focus in the conversation, not the text box, which would open a phone's keyboard.
  const focusTalk = () => talk.current?.focus({ preventScroll: true });
  const inputId = useId();
  const length = input.trim().length;
  // A long message about self-harm is still sent: it gets the helplines, not a request to write less.
  const tooLong = length > MAX_TEXT && !concernInLong(input);
  // Grow the input with its text, up to its max height, then scroll inside it.
  const grow = (el: HTMLTextAreaElement) => { el.style.height = "auto"; el.style.height = `${el.scrollHeight}px`; };
  const busy = status === "submitted" || status === "streaming";
  // Keep "Thinking…" up until the reply has something visible (text or an action), not only until the stream opens.
  const last = messages.at(-1);
  // It is replying, asks for an approval or shows an error: the wide-screen sidebar then keeps its colour (learner-shell.tsx).
  const awake = busy || !!error || !!last?.parts.some((p) => p.type.startsWith("tool-") && (p as ToolPart).state === "input-available");
  const thinking = busy && (last?.role !== "assistant" || !last.parts.some((p) => (p.type === "text" && p.text.trim()) || p.type.startsWith("tool-")));

  // The conversation is not a live region: a streamed reply would be read again at every word.
  // Instead the finished reply is read out once, then cleared so it is not met twice while browsing the page.
  const [wasBusy, setWasBusy] = useState(busy);
  const [said, setSaid] = useState("");
  const [turned, setTurned] = useState(false); // a card saved from an earlier page is not read out again
  if (busy !== wasBusy) {
    setWasBusy(busy);
    setSaid(busy || error ? "" : spoken(last));
    setTurned(true);
  }
  /** Adds a line to what is read out, once. */
  const say = useCallback((text: string) => setSaid((s) => (s.split("\n").includes(text) ? s : s ? `${s}\n${text}` : text)), []);
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(""), 5000);
    return () => clearTimeout(t);
  }, [said]);

  // Saved when a question is sent and when its turn ends, so a reload keeps the question but never a half-streamed reply.
  useEffect(() => {
    if (status !== "streaming") sessionStorage.setItem(SAVE_KEY, JSON.stringify(messages.slice(-40)));
  }, [messages, status]);

  const [clearing, setClearing] = useState(false); // asks before the chat is erased
  function newChat() {
    if (running.size) return;
    stop();
    setMessages([]);
    clearError();
    sessionStorage.removeItem(SAVE_KEY);
    requestAnimationFrame(focusTalk); // after the dialog is gone, which moves focus too
  }

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [messages, status]);

  // Tests are taken alone: no assistant on assessment pages.
  if (isExamRoute(pathname)) return null;

  /** What is new in a finished reply, as plain text: from the last answered action on, because a turn continues in the same message. */
  function spoken(m?: AssistantMessage): string {
    if (m?.role !== "assistant") return "";
    const from = m.parts.findLastIndex((p) => p.type.startsWith("tool-") && !isPending(p));
    return m.parts.slice(Math.max(0, from)).map((p) => {
      if (p.type === "text") return plainText(p.text);
      if (!p.type.startsWith("tool-")) return "";
      const t = p as ToolPart;
      if (isPending(p) && t.type === "tool-set_target_role") return ""; // its card reads itself out, see RoleChoice
      return isPending(p) ? `Approve this action? ${describe(t)}` : `${describe(t)}${outcome(t)}`;
    }).filter(Boolean).join("\n");
  }

  function describe(p: ToolPart): string {
    switch (p.type) {
      case "tool-navigate": return `Open ${PAGES[p.input?.page as Page] ?? p.input?.page}`;
      case "tool-set_target_role": return p.state === "output-available" && typeof p.output === "string" && p.output.startsWith("Target role is now")
        ? p.output.split(". ")[0].replace(/\.$/, "")
        : `Change target role to “${p.input?.role ?? ""}”`;
      case "tool-set_module_done": return `Mark “${moduleName(p.input?.module_id ?? "")}” as ${p.input?.done ? "done" : "not done"}`;
      case "tool-save_reflection": return `Save reflection for “${moduleName(p.input?.module_id ?? "")}”`;
      case "tool-add_skills": return `Add to your skills: ${(p.input?.skills ?? []).map((t) => matchSkill(skillIndex, t ?? "")?.name ?? t).join(", ")}`;
      case "tool-update_profile": return `Update your profile: ${[p.input?.name && `name “${p.input.name}”`, p.input?.education, p.input?.status && STATUS_LABEL[p.input.status], p.input?.weekly_hours && `${p.input.weekly_hours} h a week`].filter(Boolean).join(", ") || "no changes"}`;
      case "tool-add_portfolio_item": return `Add to your portfolio: “${p.input?.title ?? ""}”`;
      case "tool-remove_skill": return `Remove “${matchSkill(skillIndex, p.input?.skill ?? "")?.name ?? p.input?.skill}” from your skills`;
    }
  }

  /** Checks the input again, then runs one approved action. Returns the text the model sees. */
  async function run(name: ToolName, input: unknown): Promise<string> {
    const s = useLearnerStore.getState();
    switch (name) {
      case "navigate": {
        const { page } = schemas.navigate.parse(input);
        router.push(pageHref(page));
        return page === "/assessment" ? "Opened the Before your test page. The learner starts the test there, alone." : `Opened ${PAGES[page]}.`;
      }
      case "set_target_role": throw new Error("A role change is approved on its own card."); // see chooseRole
      case "set_module_done": {
        const { module_id, done } = schemas.set_module_done.parse(input);
        const m = byShortId(module_id);
        if (!m) throw new Error("That lesson is not on the current path.");
        if (!!m.doneAt !== done) await lesson.mutateAsync({ lessonId: m.id, done });
        return `“${m.title}” is ${done ? "done" : "not done"}.`;
      }
      case "save_reflection": {
        const { module_id, text } = schemas.save_reflection.parse(input);
        const m = byShortId(module_id);
        if (!m) throw new Error("That lesson is not on the current path.");
        await lesson.mutateAsync({ lessonId: m.id, reflection: text.trim() });
        return "Reflection saved.";
      }
      case "add_skills": {
        const { skills } = schemas.add_skills.parse(input);
        if (!skillIndex.size) throw new Error("The skill list isn't loaded yet. Try again in a moment.");
        const ids = matchSkills(skillIndex, skills).map((m) => m.skill.id);
        const other = skills.filter((t) => !matchSkill(skillIndex, t)).map((t) => t.trim());
        const fresh = ids.filter((id) => !s.confirmedSkills.some((x) => x.skillId === id));
        for (const id of fresh) s.addSkill({ skillId: id, confidence: "check", evidence: "Told the assistant" });
        if (other.length) s.addOtherSkills(other);
        return [
          fresh.length ? `Added to your skills: ${fresh.map(skillName).join(", ")}.` : ids.length ? "Those skills were already there." : "",
          other.length ? `Saved to the profile as other skills (not on our skill list yet): ${other.join(", ")}.` : "",
        ].filter(Boolean).join(" ");
      }
      case "update_profile": {
        const p = schemas.update_profile.parse(input);
        if (!s.profile) throw new Error("Finish sign-up first.");
        s.updateProfile({ ...(p.name && { name: p.name.trim() }), ...(p.education && { education: p.education }), ...(p.status && { status: p.status }), ...(p.weekly_hours && { weeklyHours: p.weekly_hours }) });
        return "Profile updated.";
      }
      case "add_portfolio_item": {
        const p = schemas.add_portfolio_item.parse(input);
        return portfolio.add({ title: p.title, summary: p.summary, skillNames: p.skills.filter((x) => x.trim()), date: today() })
          .then((item) => `Added “${item.title}” to the portfolio (not verified).`);
      }
      case "remove_skill": {
        const { skill } = schemas.remove_skill.parse(input);
        const id = matchSkill(skillIndex, skill)?.id;
        if (!id || !s.confirmedSkills.some((x) => x.skillId === id)) throw new Error(`"${skill}" is not one of the learner's skills.`);
        s.removeSkill(id);
        return `Removed ${skillName(id)}.`;
      }
    }
  }

  /** Runs an approved role change. The id comes from the role the learner saw on the card, never from the model. */
  function chooseRole(p: ToolPart, role: Role) {
    const s = useLearnerStore.getState();
    s.setTargetRole(role.id);
    addToolOutput({ tool: "set_target_role", toolCallId: p.toolCallId, output: `Target role is now ${role.title}. That role's saved progress is loaded.${role.hasTest ? "" : " Its test is being prepared, so there is no test to take yet."}` });
    focusTalk();
  }

  async function decide(p: ToolPart, approve: boolean) {
    if (running.size) return;
    const tool = p.type.slice(5) as ToolName;
    if (!approve) {
      addToolOutput({ tool, toolCallId: p.toolCallId, output: DECLINED });
      focusTalk();
      return;
    }
    try {
      running.add(p.toolCallId);
      setSaving(true);
      addToolOutput({ tool, toolCallId: p.toolCallId, output: await run(tool, p.input) });
      focusTalk();
    } catch (e) {
      addToolOutput({ tool, toolCallId: p.toolCallId, state: "output-error", errorText: (e as Error).message });
      focusTalk(); // the card is replaced by its error, so its buttons are gone too
    } finally {
      running.delete(p.toolCallId);
      setSaving(false);
    }
  }

  /** Sends a message. Any approval card still open is marked skipped first, so the history stays valid. */
  function send(text: string) {
    if (running.size) return; // its card would be marked as skipped while it is being saved
    if (messages.some((m) => m.parts.some(isPending))) {
      setMessages(messages.map((m) => ({ ...m, parts: m.parts.map((p) => (isPending(p) ? { ...p, state: "output-available", output: SKIPPED } as typeof p : p)) })));
    }
    sendMessage({ text });
  }

  /** Sends a suggested reply. */
  function pick(text: string) {
    send(text);
    focusTalk();
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || tooLong || busy || running.size) return;
    send(text);
    setInput("");
    if (box.current) box.current.style.height = "auto";
  }

  // A local welcome (no AI call): greets the learner and offers choices that fit where they are.
  const firstName = store.profile?.name?.split(" ")[0] ?? "";
  const welcome = !store.confirmedSkills.length
    ? { text: "Let's start by finding the skills you already have. Do you have a CV?", choices: ["I have a CV to add", "I don't have a CV"] }
    : !store.targetRoleId || store.targetRoleId === OTHER_ROLE_ID
      ? { text: "Next, let's choose the job you're aiming for.", choices: ["Help me pick a role", "Show me the roles"] }
      : !store.baseline
        ? { text: "Your skills are in. Next is a short test to see where you stand. No AI help is allowed during it.", choices: ["What is the test like?", "How should I prepare?", "Show my skills"] }
        : { text: "Here's where you are. What would you like to do?", choices: ["What should I do next?", "What are my skill gaps?", "Open my learning path"] };

  return (
    <section aria-label="Assistant" data-awake={awake || undefined} className={cn("flex min-h-0 flex-col", full ? "bg-background" : "border bg-card", className)}>
      <header className={cn("flex items-center justify-between px-3 py-2", full ? "mx-auto w-full max-w-3xl" : "border-b")}>
        {/* The Home page has no other title, so this is its main heading. */}
        <Title className={cn("flex items-center gap-1.5 text-sm font-semibold", full && "text-muted-foreground")}><Sparkles className="size-4 text-primary" aria-hidden />{full ? "Your OBHASH guide" : "Assistant"}</Title>
        <span className="flex items-center gap-1">
          <span className="text-[11px] text-muted-foreground">Asks before every action</span>
          {messages.length > 0 && (
            <button type="button" aria-disabled={saving} onClick={() => { if (!saving) setClearing(true); }} aria-label="New chat" title="New chat" className="p-1 text-muted-foreground hover:text-foreground aria-disabled:opacity-50"><RotateCcw className="size-3.5" /></button>
          )}
          {onClose && <button type="button" onClick={onClose} aria-label="Close assistant" className="p-1 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>}
        </span>
      </header>

      {/* relative: hidden text for screen readers is placed absolutely, and would make the whole page scroll. */}
      <div ref={list} className={cn("relative min-h-0 flex-1 overflow-y-auto", full ? "px-4 py-6 text-[15px]" : "p-3 text-sm")}>
       <div ref={talk} tabIndex={-1} role="group" aria-label="Conversation" className={cn("space-y-3 outline-none", col)}>
        {messages.length === 0 && (
          <div className={cn("space-y-3", full && "pt-[8vh]")}>
            {full && <p className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">Hi{firstName ? ` ${firstName}` : ""}! 👋</p>}
            <p className={full ? "text-base text-foreground" : "text-muted-foreground"}>
              {!full && <>Hi{firstName ? ` ${firstName}` : ""}! </>}I&apos;m your OBHASH guide. {welcome.text}
            </p>
            <div className="flex flex-col items-start gap-1.5">
              {welcome.choices.map((t) => (
                <button key={t} type="button" onClick={() => pick(t)} className="group flex items-center gap-2 rounded-full border border-primary/30 bg-background px-4 py-1.5 text-left hover:border-primary hover:bg-primary/5">
                  {t}<ArrowRight aria-hidden className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
                </button>
              ))}
            </div>
            <p className="text-xs text-muted-foreground">I ask before I change anything. I never help during tests.</p>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("space-y-2", m.role === "user" && "flex flex-col items-end")}>
            {m.parts.map((p, i) => {
              if (p.type === "text") {
                return m.role === "user"
                  ? <p key={i} lang={langOf(p.text)} className="max-w-[85%] whitespace-pre-wrap rounded-[18px] rounded-br-[6px] bg-primary px-3.5 py-2 text-primary-foreground">{p.text}</p>
                  : <div key={i} className="max-w-[90%] rounded-[18px] rounded-bl-[6px] bg-muted px-3.5 py-2.5">
                      {/* Choices are clickable only on the latest reply, and not while a reply is streaming. */}
                      <AssistantMarkdown text={p.text} onPick={m.id === last?.id && !busy ? pick : undefined} />
                    </div>;
              }
              if (!p.type.startsWith("tool-")) return null;
              const t = p as ToolPart;
              if (t.state === "input-streaming") return <p key={i} className="text-xs text-muted-foreground">Preparing an action…</p>;
              if (t.state === "input-available") {
                return (
                  <div key={i} className="max-w-[90%] rounded-[16px] border border-primary/40 bg-primary/5 p-3">
                    <p className="text-xs font-medium uppercase tracking-wide text-primary">Approve this action?</p>
                    {t.type === "tool-set_target_role" ? <RoleChoice query={t.input?.role ?? ""} say={turned && !busy ? say : undefined} onPick={(r) => chooseRole(t, r)} /> : <p className="mt-1 font-medium">{describe(t)}</p>}
                    {t.type === "tool-set_target_role" && store.baseline && <p className="mt-1 text-xs text-muted-foreground">Your results, lessons and report for the present role stay saved. They come back when you switch back.</p>}
                    {t.type === "tool-save_reflection" && <p className="mt-1 border-l-2 pl-2 text-xs text-muted-foreground">{t.input.text}</p>}
                    {t.type === "tool-add_portfolio_item" && <p className="mt-1 whitespace-pre-line border-l-2 pl-2 text-xs text-muted-foreground">{[t.input.summary, t.input.skills.length ? `Skills: ${t.input.skills.join(", ")}` : ""].filter(Boolean).join("\n")}</p>}
                    <div className="mt-2 flex gap-2">
                      {t.type !== "tool-set_target_role" && <Button size="sm" aria-disabled={saving} className="aria-disabled:opacity-50" onClick={() => decide(t, true)}><Check aria-hidden />{saving ? "Saving…" : "Approve"}</Button>}
                      <Button size="sm" variant="outline" onClick={() => decide(t, false)}><X aria-hidden />Decline</Button>
                    </div>
                  </div>
                );
              }
              const declined = t.state === "output-available" && (t.output === DECLINED || t.output === SKIPPED);
              return (
                <p key={i} className={cn("flex items-center gap-1.5 text-xs", t.state === "output-error" ? "text-destructive" : "text-muted-foreground")}>
                  {t.state === "output-error" ? <X className="size-3.5" aria-hidden /> : declined ? <X className="size-3.5" aria-hidden /> : <Check className="size-3.5 text-primary" aria-hidden />}
                  {describe(t)}{outcome(t)}
                </p>
              );
            })}
          </div>
        ))}
        {thinking ? <ThinkingLine /> : null}
        {!busy && !error && unanswered(messages) && (
          <p role="status" className="text-xs text-muted-foreground">
            This question has no answer yet.
            <button type="button" onClick={() => { focusTalk(); void regenerate(); }} className="ml-2 min-h-6 underline hover:text-foreground">Try again</button>
          </p>
        )}
        {error && (
          <div role="alert" className="border border-destructive/40 p-2 text-xs text-destructive">
            {errorText(error)}
            {/* Not after an action: sending the question again could offer the same action twice. */}
            {!last?.parts.some((p) => p.type.startsWith("tool-")) && <button type="button" onClick={() => { focusTalk(); void regenerate(); }} className="ml-2 underline">Try again</button>}
            <button type="button" onClick={() => { focusTalk(); clearError(); }} className="ml-2 underline">Dismiss</button>
          </div>
        )}
       </div>
      </div>

      <div aria-live="polite" className="sr-only">{said && said.split(/\n+/).map((line, i) => <p key={i} lang={langOf(line)}>{line}</p>)}</div>

      {/* Before the text box, so it is met before writing. */}
      {/* One rounded composer, like a chat app: the text grows with the message and the button sits inside. */}
      <form onSubmit={submit} className={cn(full ? "mx-auto w-full max-w-3xl px-4 pb-4" : "p-2")}>
        <div
          className={cn(
            "flex items-end gap-2 border border-input bg-background shadow-sm transition-colors focus-within:border-primary focus-within:ring-1 focus-within:ring-primary",
            full ? "rounded-[28px] py-2 pl-5 pr-2" : "rounded-[20px] py-1.5 pl-3 pr-1.5",
          )}
          onClick={(e) => (e.currentTarget.querySelector("textarea") as HTMLTextAreaElement | null)?.focus()}
        >
          <label htmlFor={inputId} className="sr-only">Ask the assistant</label>
          <textarea
            id={inputId} ref={box} rows={1} value={input}
            onChange={(e) => { setInput(e.target.value); grow(e.target); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
            placeholder={full ? "Ask anything about your journey, or tell me what to do…" : "Ask or tell me what to do…"}
            aria-invalid={tooLong || undefined} aria-describedby={tooLong ? `${inputId}-long` : undefined}
            className={cn("flex-1 resize-none self-center bg-transparent outline-none placeholder:text-muted-foreground", full ? "max-h-48 py-2 text-base" : "max-h-32 py-1 text-sm")}
          />
          {busy ? (
            <button type="button" onClick={stop} aria-label="Stop" className={cn("flex shrink-0 items-center justify-center rounded-full bg-foreground text-background hover:bg-foreground/80", full ? "size-10" : "size-8")}>
              <Square className="size-3.5 fill-current" aria-hidden />
            </button>
          ) : (
            /* Not `disabled`: it takes the place of "Stop", which can hold the keyboard focus. submit() ignores an empty text. */
            <button type="submit" aria-disabled={!length || tooLong} aria-label="Send" className={cn("flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground hover:bg-[color-mix(in_oklab,var(--primary),black_15%)] aria-disabled:bg-muted aria-disabled:text-muted-foreground", full ? "size-10" : "size-8")}>
              <ArrowUp className="size-4" strokeWidth={2.5} aria-hidden />
            </button>
          )}
        </div>
        {tooLong && (
          <div className="mt-1.5 flex flex-wrap gap-x-2 px-1 text-xs text-destructive">
            <p id={`${inputId}-long`} role="alert">Your message is too long. Shorten it to {MAX_TEXT.toLocaleString("en")} characters to send it.</p>
            {/* Outside the alert, which would be read out again at every key press. */}
            <span>{length.toLocaleString("en")} now</span>
          </div>
        )}
        <ChatNotice full={full} onLeave={onClose} />
      </form>
      <ConfirmDialog open={clearing} onOpenChange={setClearing} title="Start a new chat?" text="This clears the chat on this screen. You can't get it back here." action="Clear chat" onConfirm={newChat} />
    </section>
  );
}

/** One line under the message box: AI can be wrong, whether this chat is saved, and where to read more or report an answer. While saving is not known, it says that chats are saved. */
function ChatNotice({ full, onLeave }: { full: boolean; onLeave?: () => void }) {
  const { choice, failed } = useAiTextChoice();
  const link = "inline-flex min-h-6 items-center underline underline-offset-2 hover:text-foreground";
  const settings = <Link href="/settings#assistant-chats" onClick={onLeave} className={link}>Settings</Link>;
  return (
    <div className={cn("mt-1.5 flex flex-wrap items-center gap-x-3 text-[11px] text-muted-foreground", full ? "justify-center" : "px-1")}>
      <p>
        AI can be wrong.{" "}
        {/* {!failed && choice === "off" ? <>Your chats are not saved. Change this in {settings}.</>
          : !failed && choice === "none" ? "Your chats are not saved, because you have no saved profile yet."
          : <>Chats are saved for up to 60 days to improve OBHASH. You can turn this off in {settings}.</>} */}
      </p>
      <Link href="/responsible-ai" onClick={onLeave} className={link}>How we use AI</Link>
      <Link href="/responsible-ai#report" onClick={onLeave} className={link}>Report a bad answer</Link>
    </div>
  );
}

/* ---------- "thinking" status: playful words so a wait doesn't feel stuck ---------- */

const MOODS = [
  "Skill-sniffing", "Gap-hunting", "Roadmapping", "Upskilling the reply", "Connecting the dots",
  "Consulting the syllabus", "Sharpening pencils", "Brewing an answer", "Pondering", "Noodling",
  "Flipping flashcards", "Untangling", "Mulling it over", "Polishing words", "Doing the homework",
];

/** Shows "Reading your message…" first, then a new playful word every 1.6s until the reply starts. */
function ThinkingLine() {
  const [i, setI] = useState(-1);
  useEffect(() => {
    const start = Math.floor(Math.random() * MOODS.length);
    let n = 0;
    const t = setInterval(() => setI((start + n++) % MOODS.length), 1600);
    return () => clearInterval(t);
  }, []);
  const word = i < 0 ? "Reading your message" : MOODS[i];
  return (
    <div className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
      <span className="size-1.5 motion-safe:animate-pulse rounded-full bg-primary" aria-hidden />
      {/* The changing words are only for show: read out, they would interrupt every 1.6 seconds. */}
      <p className="sr-only">Working on a reply</p>
      <span key={word} aria-hidden className="animate-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">{word}…</span>
    </div>
  );
}
