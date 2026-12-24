"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { MAX, TOPICS, topicFrom } from "@/lib/contact/schema";
import { SimplePage } from "./simple-page";

const field = { width: "100%", boxSizing: "border-box", height: 48, padding: "0 14px", borderRadius: 10, border: 0, boxShadow: "inset 0 0 0 1px #858585", fontSize: 16, fontFamily: "inherit", background: "#fff", color: "#0a0a0a", lineHeight: 1.4 } as const;
const selectStyle = { ...field, appearance: "none", WebkitAppearance: "none", paddingRight: 44, cursor: "pointer", backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 10 10'%3E%3Cpath d='M1 3l4 4 4-4' fill='none' stroke='%23525252' stroke-width='1.5'/%3E%3C/svg%3E\")", backgroundRepeat: "no-repeat", backgroundPosition: "right 16px center" } as const;
const label = { display: "flex", flexDirection: "column", gap: 8, fontSize: 15, color: "#0a0a0a" } as const;

function TopicSelect({ topic = "learner" }: { topic?: keyof typeof TOPICS }) {
  return (
    <select name="topic" style={selectStyle} defaultValue={topic}>
      {Object.entries(TOPICS).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
    </select>
  );
}

// Read in the browser, so the page itself can still be prerendered.
function AskedTopic() {
  return <TopicSelect topic={topicFrom(useSearchParams().get("topic"))} />;
}

export function ContactPage() {
  const [sent, setSent] = useState(false);
  const again = useRef(false); // true after "Send another", so the first page load leaves focus alone
  const busy = useRef(false); // stops a second send at once, before React has re-rendered
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    const body = JSON.stringify(Object.fromEntries(new FormData(e.currentTarget)));
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "content-type": "application/json" }, body });
      if (res.ok) setSent(true); // stays busy, so the form can't send again while it fades out
      else {
        busy.current = false;
        setError(((await res.json().catch(() => null)) as { error?: string } | null)?.error ?? "We couldn't send your message. Try again.");
      }
    } catch {
      busy.current = false;
      setError("We couldn't send your message. Check your connection and try again.");
    }
    setSending(false);
  }

  return (
    <SimplePage eyebrow="Contact" title="Talk to us" intro="Questions about your score, a partnership, or something that looks wrong? Send a note and we will get back to you.">
      <div className="g2" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(0,.7fr)", gap: 48, alignItems: "start" }}>
        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div key="ok" initial={{ y: 12 }} animate={{ y: 0 }} style={{ borderRadius: 16, padding: 28, background: "#f0fdf4", boxShadow: "inset 0 0 0 1px #bbf7d0" }}>
              <h2 tabIndex={-1} ref={(el) => el?.focus()} style={{ marginTop: 0 }}>Thanks, we have your message.</h2>
              <p>It is saved for our team to read. If you need an answer, we will write to the email address you gave.</p>
              <button type="button" className="btn btn-w" onClick={() => { again.current = true; busy.current = false; setSent(false); }}>Send another</button>
            </motion.div>
          ) : (
            <motion.form key="f" initial={false} exit={{ opacity: 0 }} onSubmit={submit} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <label style={label}>Your name<input ref={(el) => { if (el && again.current) { again.current = false; el.focus(); } }} required maxLength={MAX.name} name="name" autoComplete="name" style={field} /></label>
              <label style={label}>Email<input required type="email" maxLength={MAX.email} name="email" autoComplete="email" style={field} /></label>
              <label style={label}>Topic
                <Suspense fallback={<TopicSelect />}><AskedTopic /></Suspense>
              </label>
              <label style={label}>Message<textarea required maxLength={MAX.message} name="message" rows={6} style={{ ...field, height: "auto", padding: 14, resize: "vertical" }} /></label>
              {/* A trap for bots: people never see or reach this field */}
              <div hidden><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
              <p style={{ margin: 0, fontSize: 15 }}>We use your details only to answer you. See our <Link href="/privacy">privacy page</Link>.</p>
              {error && <p role="alert" style={{ margin: 0, color: "#b91c1c" }}>{error}</p>}
              <button type="submit" className="btn" aria-disabled={sending} style={{ alignSelf: "flex-start", height: 46, fontSize: 16, opacity: sending ? 0.6 : 1 }}>{sending ? "Sending…" : "Send message"}</button>
            </motion.form>
          )}
        </AnimatePresence>
        <aside style={{ display: "flex", flexDirection: "column", gap: 24, fontSize: 16 }}>
          <div><h2 style={{ fontSize: 20, margin: "0 0 6px" }}>Checking a result?</h2><p style={{ margin: 0 }}>If someone sent you a result link, open it on the <Link href="/verify">shared result page</Link>.</p></div>
          <div><h2 style={{ fontSize: 20, margin: "0 0 6px" }}>How scores work</h2><p style={{ margin: 0 }}>Read the <Link href="/responsible-ai#scoring">scoring method</Link> before you write.</p></div>
          <div><h2 style={{ fontSize: 20, margin: "0 0 6px" }}>Plans and payments</h2><p style={{ margin: 0 }}>The planned prices are on the <Link href="/pricing">pricing page</Link>. We do not take real payments yet.</p></div>
        </aside>
      </div>
    </SimplePage>
  );
}
