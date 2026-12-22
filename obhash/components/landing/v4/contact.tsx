"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { SimplePage } from "./simple-page";

const field = { width: "100%", boxSizing: "border-box", height: 48, padding: "0 14px", borderRadius: 10, border: 0, boxShadow: "inset 0 0 0 1px #858585", fontSize: 16, fontFamily: "inherit", background: "#fff", color: "#0a0a0a", lineHeight: 1.4 } as const;
const selectStyle = { ...field, appearance: "none", WebkitAppearance: "none", paddingRight: 44, cursor: "pointer", backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 10 10'%3E%3Cpath d='M1 3l4 4 4-4' fill='none' stroke='%23525252' stroke-width='1.5'/%3E%3C/svg%3E\")", backgroundRepeat: "no-repeat", backgroundPosition: "right 16px center" } as const;
const label = { display: "flex", flexDirection: "column", gap: 8, fontSize: 15, color: "#0a0a0a" } as const;

export function ContactPage() {
  const [sent, setSent] = useState(false);
  const again = useRef(false); // true after "Send another", so the first page load leaves focus alone
  return (
    <SimplePage eyebrow="Contact" title="Talk to us" intro="Questions about your score, a partnership, or something that looks wrong? Send a note and we will get back to you.">
      <div className="g2" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.3fr) minmax(0,.7fr)", gap: 48, alignItems: "start" }}>
        <AnimatePresence mode="wait">
          {sent ? (
            <motion.div key="ok" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} style={{ borderRadius: 16, padding: 28, background: "#f0fdf4", boxShadow: "inset 0 0 0 1px #bbf7d0" }}>
              <h2 tabIndex={-1} ref={(el) => el?.focus()} style={{ marginTop: 0 }}>Thanks, we have your message.</h2>
              <p>This demo build does not send email yet, so nothing left your browser. In the live product, replies come within two working days.</p>
              <button type="button" className="btn btn-w" onClick={() => { again.current = true; setSent(false); }}>Send another</button>
            </motion.div>
          ) : (
            <motion.form key="f" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onSubmit={(e) => { e.preventDefault(); setSent(true); }} style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <label style={label}>Your name<input ref={(el) => { if (el && again.current) { again.current = false; el.focus(); } }} required name="name" autoComplete="name" style={field} /></label>
              <label style={label}>Email<input required type="email" name="email" autoComplete="email" style={field} /></label>
              <label style={label}>Topic
                <select name="topic" style={selectStyle} defaultValue="Learner question">
                  <option>Learner question</option><option>Universities and training centres</option><option>Employers</option><option>Report a problem</option>
                </select>
              </label>
              <label style={label}>Message<textarea required name="message" rows={6} style={{ ...field, height: "auto", padding: 14, resize: "vertical" }} /></label>
              <button type="submit" className="btn" style={{ alignSelf: "flex-start", height: 46, fontSize: 16 }}>Send message</button>
            </motion.form>
          )}
        </AnimatePresence>
        <aside style={{ display: "flex", flexDirection: "column", gap: 24, fontSize: 16 }}>
          <div><h2 style={{ fontSize: 20, margin: "0 0 6px" }}>Checking a result?</h2><p style={{ margin: 0 }}>Anyone can check a verified result on the <Link href="/verify">verify page</Link>.</p></div>
          <div><h2 style={{ fontSize: 20, margin: "0 0 6px" }}>How scores work</h2><p style={{ margin: 0 }}>Read the <Link href="/docs#scoring">scoring method</Link> before you write.</p></div>
          <div><h2 style={{ fontSize: 20, margin: "0 0 6px" }}>Plans and payments</h2><p style={{ margin: 0 }}>Prices are on the <Link href="/pricing">pricing page</Link>.</p></div>
        </aside>
      </div>
    </SimplePage>
  );
}
