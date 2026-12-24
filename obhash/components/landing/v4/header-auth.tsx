"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { authClient } from "@/lib/auth/client";

// Header actions: guests see Log in / Get started; signed-in users see their Google photo and a Dashboard button.
// The guest links also show while the session loads, so the header is complete on first paint.
export function HeaderAuth() {
  const { data: session } = authClient.useSession();

  if (!session?.user) {
    return (
      <>
        <Link className="navl" href="/sign-in" style={{ whiteSpace: "nowrap" }}>Log in</Link>
        <motion.span whileHover={{ y: -1 }} whileTap={{ scale: 0.96 }} tabIndex={-1} style={{ display: "inline-flex" }}>
          <Link className="btn btn-w hdr-cta" href="/sign-in" style={{ height: 40, fontSize: 15, padding: "0 16px", whiteSpace: "nowrap" }}>Get started</Link>
        </motion.span>
      </>
    );
  }

  const { name, image } = session.user;
  const initial = (name || "?").trim().charAt(0).toUpperCase();
  return (
    <>
      {image ? (
        // Google photos are served from googleusercontent.com; no-referrer keeps them loading reliably.
        // eslint-disable-next-line @next/next/no-img-element
        <img className="hdr-ava" src={image} alt={name ?? "Your profile"} width={36} height={36} referrerPolicy="no-referrer" style={{ width: 36, height: 36, borderRadius: "50%", objectFit: "cover" }} />
      ) : (
        <span className="hdr-ava" role="img" aria-label={name ?? "Your profile"} style={{ width: 36, height: 36, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: "#e5e5e5", fontWeight: 600 }}>{initial}</span>
      )}
      <motion.span whileHover={{ y: -1 }} whileTap={{ scale: 0.96 }} tabIndex={-1} style={{ display: "inline-flex" }}>
        <Link className="btn btn-w hdr-cta" href="/dashboard" style={{ height: 40, fontSize: 15, padding: "0 16px", whiteSpace: "nowrap" }}>Dashboard</Link>
      </motion.span>
    </>
  );
}
