"use client";

import { Chat, useChat } from "@ai-sdk/react";
import { DefaultChatTransport, lastAssistantMessageIsCompleteWithToolCalls } from "ai";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowUp, Check, RotateCcw, Sparkles, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AssistantMarkdown } from "@/components/app/assistant-markdown";
import { cn } from "@/lib/utils";
import { isExamRoute, PAGES, schemas, type AssistantContext, type AssistantMessage, type Page, type ToolName } from "@/lib/assistant/tools";
import { useLearnerStore } from "@/store/client/learner-store";
import { useNextStep } from "@/lib/use-readiness";
import { usePath, useRoles } from "@/store/queries";

// Latest learner context, read when each request is sent. Updated after each render.
const latest: { context: AssistantContext | null } = { context: null };

// One conversation per browser tab: kept outside React so it survives page changes,
// and saved in sessionStorage so it survives a reload. Closing the tab ends it.
const SAVE_KEY = "obhash-assistant";
function loadSaved(): AssistantMessage[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(sessionStorage.getItem(SAVE_KEY) ?? "[]"); } catch { return []; }
}
let chat: Chat<AssistantMessage> | null = null;
function getChat() {
  chat ??= new Chat<AssistantMessage>({
    messages: loadSaved(),
    transport: new DefaultChatTransport({
      api: "/api/assistant",
      prepareSendMessagesRequest: ({ messages }) => ({ body: { messages, context: latest.context } }),
    }),
    // After every pending tool call has an approved or declined result, continue the turn.
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls,
  });
  return chat;
}

type ToolPart = Extract<AssistantMessage["parts"][number], { type: `tool-${ToolName}` }>;

const SETTING_LABEL = { reminders: "Study reminders", publicVerification: "Public result page", employerVisibility: "Employer visibility" } as const;

export function Assistant({ className, onClose }: { className?: string; onClose?: () => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const store = useLearnerStore();
  const roles = useRoles();
  const path = usePath(store.targetRoleId ?? "");
  const modules = path.data?.modules ?? [];
  const roleName = (id: string) => roles.data?.find((r) => r.id === id)?.title ?? id;
  const moduleName = (id: string) => modules.find((m) => m.id === id)?.title ?? id;

  const next = useNextStep();
  const context: AssistantContext = {
    name: store.profile?.name ?? "",
    page: pathname,
    targetRole: store.targetRoleId ? roleName(store.targetRoleId) : null,
    baselineScore: store.baseline?.scorePct ?? null,
    reassessed: !!store.reassessment,
    cvSkills: store.confirmedSkills.length,
    nextStep: `${next.label} (${next.href})`,
    modules: modules.map((m) => ({ id: m.id, title: m.title, done: store.completedModuleIds.includes(m.id) })),
    settings: { reminders: store.settings.reminders, publicVerification: store.settings.publicVerification, employerVisibility: store.settings.employerVisibility },
  };

  useEffect(() => { latest.context = context; });

  const { messages, setMessages, sendMessage, addToolOutput, status, stop, error, clearError } = useChat({ chat: getChat() });
  const [input, setInput] = useState("");
  const list = useRef<HTMLDivElement>(null);
  const busy = status === "submitted" || status === "streaming";
  // Keep "Thinking…" up until the reply has something visible (text or an action), not only until the stream opens.
  const last = messages.at(-1);
  const thinking = busy && (last?.role !== "assistant" || !last.parts.some((p) => (p.type === "text" && p.text.trim()) || p.type.startsWith("tool-")));

  // Save finished turns only, so a reload never restores a half-streamed reply.
  useEffect(() => {
    if (status === "ready" || status === "error") sessionStorage.setItem(SAVE_KEY, JSON.stringify(messages.slice(-40)));
  }, [messages, status]);

  function newChat() {
    stop();
    setMessages([]);
    clearError();
    sessionStorage.removeItem(SAVE_KEY);
  }

  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" }); }, [messages, status]);

  // Tests are taken alone: no assistant on assessment pages.
  if (isExamRoute(pathname)) return null;

  function describe(p: ToolPart): string {
    switch (p.type) {
      case "tool-navigate": return `Open ${PAGES[p.input?.page as Page] ?? p.input?.page}`;
      case "tool-set_target_role": return `Change target role to ${roleName(p.input?.role_id ?? "")}`;
      case "tool-set_module_done": return `Mark “${moduleName(p.input?.module_id ?? "")}” as ${p.input?.done ? "done" : "not done"}`;
      case "tool-save_reflection": return `Save reflection for “${moduleName(p.input?.module_id ?? "")}”`;
      case "tool-update_setting": return `${p.input?.value ? "Turn on" : "Turn off"} ${SETTING_LABEL[p.input?.setting as keyof typeof SETTING_LABEL] ?? p.input?.setting}`;
    }
  }

  /** Checks the input again, then runs one approved action. Returns the text the model sees. */
  function run(name: ToolName, input: unknown): string {
    const s = useLearnerStore.getState();
    switch (name) {
      case "navigate": {
        const { page } = schemas.navigate.parse(input);
        router.push(page);
        return `Opened ${PAGES[page]}.`;
      }
      case "set_target_role": {
        const { role_id } = schemas.set_target_role.parse(input);
        s.setTargetRole(role_id);
        return `Target role is now ${roleName(role_id)}. That role's saved progress is loaded.`;
      }
      case "set_module_done": {
        const { module_id, done } = schemas.set_module_done.parse(input);
        const m = modules.find((x) => x.id === module_id);
        if (!m) throw new Error(`No module with id ${module_id} on the current path.`);
        if (s.completedModuleIds.includes(module_id) !== done) s.toggleModule(module_id, m.minutes);
        return `“${m.title}” is ${done ? "done" : "not done"}.`;
      }
      case "save_reflection": {
        const { module_id, text } = schemas.save_reflection.parse(input);
        if (!modules.some((x) => x.id === module_id)) throw new Error(`No module with id ${module_id} on the current path.`);
        s.setReflection(module_id, text.trim());
        return "Reflection saved.";
      }
      case "update_setting": {
        const { setting, value } = schemas.update_setting.parse(input);
        s.setSettings({ [setting]: value });
        return `${SETTING_LABEL[setting]} is ${value ? "on" : "off"}.`;
      }
    }
  }

  function decide(p: ToolPart, approve: boolean) {
    const tool = p.type.slice(5) as ToolName;
    if (!approve) {
      addToolOutput({ tool, toolCallId: p.toolCallId, output: "The learner declined this action." });
      return;
    }
    try {
      addToolOutput({ tool, toolCallId: p.toolCallId, output: run(tool, p.input) });
    } catch (e) {
      addToolOutput({ tool, toolCallId: p.toolCallId, state: "output-error", errorText: (e as Error).message });
    }
  }

  function submit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    sendMessage({ text });
    setInput("");
  }

  const suggestions = ["What should I do next?", "Open my learning path", "Turn on study reminders"];

  return (
    <section aria-label="Assistant" className={cn("flex min-h-0 flex-col border bg-card", className)}>
      <header className="flex items-center justify-between border-b px-3 py-2">
        <span className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles className="size-4 text-primary" aria-hidden />Assistant</span>
        <span className="flex items-center gap-1">
          <span className="text-[11px] text-muted-foreground">Asks before every action</span>
          {messages.length > 0 && (
            <button type="button" onClick={newChat} aria-label="New chat" title="New chat" className="p-1 text-muted-foreground hover:text-foreground"><RotateCcw className="size-3.5" /></button>
          )}
          {onClose && <button type="button" onClick={onClose} aria-label="Close assistant" className="p-1 text-muted-foreground hover:text-foreground"><X className="size-4" /></button>}
        </span>
      </header>

      <div ref={list} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-3 text-sm" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-2">
            <p className="text-muted-foreground">I can open pages, change your target role, mark modules done and update settings. I never help with tests.</p>
            <div className="flex flex-wrap gap-1.5">
              {suggestions.map((t) => <button key={t} type="button" onClick={() => sendMessage({ text: t })} className="border px-2 py-1 text-xs hover:bg-muted">{t}</button>)}
            </div>
          </div>
        )}
        {messages.map((m) => (
          <div key={m.id} className={cn("space-y-2", m.role === "user" && "flex flex-col items-end")}>
            {m.parts.map((p, i) => {
              if (p.type === "text") {
                return m.role === "user"
                  ? <p key={i} className="max-w-[90%] whitespace-pre-wrap bg-primary px-3 py-2 text-primary-foreground">{p.text}</p>
                  : <div key={i} className="max-w-[90%] bg-muted px-3 py-2">
                      {/* Choices are clickable only on the latest reply, and not while a reply is streaming. */}
                      <AssistantMarkdown text={p.text} onPick={m.id === last?.id && !busy ? (t) => sendMessage({ text: t }) : undefined} />
                    </div>;
              }
              if (!p.type.startsWith("tool-")) return null;
              const t = p as ToolPart;
              if (t.state === "input-streaming") return <p key={i} className="text-xs text-muted-foreground">Preparing an action…</p>;
              if (t.state === "input-available") {
                return (
                  <div key={i} className="border border-primary/40 bg-primary/5 p-2.5">
                    <p className="text-xs font-medium uppercase tracking-wide text-primary">Approve this action?</p>
                    <p className="mt-1 font-medium">{describe(t)}</p>
                    {t.type === "tool-save_reflection" && <p className="mt-1 border-l-2 pl-2 text-xs text-muted-foreground">{t.input.text}</p>}
                    <div className="mt-2 flex gap-2">
                      <Button size="sm" onClick={() => decide(t, true)}><Check aria-hidden />Approve</Button>
                      <Button size="sm" variant="outline" onClick={() => decide(t, false)}><X aria-hidden />Decline</Button>
                    </div>
                  </div>
                );
              }
              const declined = t.state === "output-available" && t.output === "The learner declined this action.";
              return (
                <p key={i} className={cn("flex items-center gap-1.5 text-xs", t.state === "output-error" ? "text-destructive" : "text-muted-foreground")}>
                  {t.state === "output-error" ? <X className="size-3.5" aria-hidden /> : declined ? <X className="size-3.5" aria-hidden /> : <Check className="size-3.5 text-primary" aria-hidden />}
                  {describe(t)}{t.state === "output-error" ? `: ${t.errorText}` : declined ? " (declined)" : ""}
                </p>
              );
            })}
          </div>
        ))}
        {thinking ? <ThinkingLine /> : null}
        {error && (
          <div role="alert" className="border border-destructive/40 p-2 text-xs text-destructive">
            {error.message.includes("AI_GATEWAY_API_KEY") ? "The assistant isn't set up yet (no AI Gateway key)." : "Something went wrong. Try again."}
            <button type="button" onClick={clearError} className="ml-2 underline">Dismiss</button>
          </div>
        )}
      </div>

      <form onSubmit={submit} className="flex items-end gap-2 border-t p-2">
        <label htmlFor="assistant-input" className="sr-only">Ask the assistant</label>
        <textarea
          id="assistant-input" rows={1} value={input} onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          placeholder="Ask or tell me what to do…" className="max-h-28 min-h-9 flex-1 resize-none border bg-background px-2.5 py-2 text-sm outline-none focus-visible:border-ring"
        />
        {busy
          ? <Button type="button" size="icon" variant="outline" onClick={stop} aria-label="Stop"><Square aria-hidden /></Button>
          : <Button type="submit" size="icon" disabled={!input.trim()} aria-label="Send"><ArrowUp aria-hidden /></Button>}
      </form>
    </section>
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
    <p className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
      <span className="size-1.5 animate-pulse rounded-full bg-primary" aria-hidden />
      <span key={word} className="animate-in fade-in slide-in-from-bottom-1 duration-300 motion-reduce:animate-none">{word}…</span>
    </p>
  );
}
