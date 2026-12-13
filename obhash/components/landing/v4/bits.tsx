"use client";

import { useState, type CSSProperties, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";

export function Ic({ d, size = 14, stroke = "currentColor", sw = 2.4, fill = "none", style }: { d: string | string[]; size?: number; stroke?: string; sw?: number; fill?: string; style?: CSSProperties }) {
  const ds = Array.isArray(d) ? d : [d];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={stroke} strokeWidth={sw} aria-hidden="true" style={style}>
      {ds.map((p) => <path key={p} d={p} />)}
    </svg>
  );
}

export const P = {
  doc: ["M14 3H6v18h12V7z", "M14 3v4h4M9 13h6M9 17h4"],
  docS: ["M14 3H6v18h12V7z", "M14 3v4h4"],
  chat: "M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z",
  bars: "M4 20V10M10 20V4M16 20v-7M22 20H2",
  bars3: "M4 20V10M10 20V4M16 20v-7",
  lock: ["M8 11V7a4 4 0 0 1 8 0v4", "M5 11h14v10H5z"],
  check: "M20 6L9 17l-5-5",
  alert: ["M12 8v5M12 17h.01", "M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0"],
  arrow: "M5 12h14M13 6l6 6-6 6",
  play: "M8 5v14l11-7z",
};

// Splits a sentence into word spans so GSAP can reveal it word by word on scroll.
export function Say({ children }: { children: ReactNode }) {
  const walk = (node: ReactNode, key = "k"): ReactNode => {
    if (typeof node === "string")
      return node.split(/(\s+)/).filter(Boolean).map((t, i) => (/^\s+$/.test(t) ? " " : <span className="w" key={`${key}${i}`}>{t}</span>));
    return node;
  };
  const arr = Array.isArray(children) ? children : [children];
  return (
    <p className="say" data-say>
      {arr.map((c, i) => {
        if (typeof c === "string") return <span key={i}>{walk(c, `s${i}`)}</span>;
        const el = c as { props: { className?: string; children: string } };
        return <span key={i} className={el.props.className}>{walk(el.props.children, `g${i}`)}</span>;
      })}
    </p>
  );
}

export function Stack({ items, initial, dark }: { items: { label: string; body: ReactNode }[]; initial: number; dark?: boolean }) {
  const [open, setOpen] = useState(initial);
  return (
    <div className={`stack${dark ? "" : ""}`} data-reveal>
      {items.map((it, i) => (
        <div key={it.label} className={`it${open === i ? " open" : ""}`}>
          <button className="lb" type="button" aria-expanded={open === i} onClick={() => setOpen(i)}>{it.label}</button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div key="b" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: "hidden" }}>
                <div className="bd">{it.body}</div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

export function Faq({ items }: { items: [string, string][] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq" style={{ width: "100%" }}>
      {items.map(([q, a], i) => (
        <motion.div key={q} className={`fq${open === i ? " open" : ""}`} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.5, delay: i * 0.06, ease: [0.22, 1, 0.36, 1] }}>
          <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)}>{q}</button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: "hidden" }}>
                <p>{a}</p>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      ))}
    </div>
  );
}

export function Cursor({ left, top }: { left: number; top: number }) {
  return (
    <svg className="cur" aria-hidden="true" style={{ left, top }} width="26" height="26" viewBox="0 0 24 24">
      <path d="M4 2l15 7-6.5 2.2L10 18z" fill="#0a0a0a" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

export function SHead({ icon, children, dark }: { icon: ReactNode; children: ReactNode; dark?: boolean }) {
  return (
    <div className="shead" data-shead>
      <i aria-hidden="true" style={dark ? { background: "#fafafa" } : undefined}>{icon}</i>
      <h2>{children}</h2>
    </div>
  );
}
