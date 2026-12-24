"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { authClient } from "@/lib/auth/client";
import { useHydrated, useLearnerStore } from "@/store/client/learner-store";

const ava = { width: 36, height: 36, borderRadius: "50%", flexShrink: 0, background: "#e5e5e5" } as const;
const cta = { height: 40, fontSize: 15, padding: "0 16px", whiteSpace: "nowrap" } as const;

function Cta({ href, className = "", children }: { href: string; className?: string; children: string }) {
  return (
    <motion.span className={className} whileHover={{ y: -1 }} whileTap={{ scale: 0.96 }} tabIndex={-1} style={{ display: "inline-flex" }}>
      <Link className="btn btn-w hdr-cta" href={href} style={cta}>{children}</Link>
    </motion.span>
  );
}

// Header actions: guests see Log in / Get started; signed-in users see their Google photo and a Dashboard button.
// Until the session check answers, this browser's saved sign-in state picks the side, so the header does not jump.
// The server cannot read that state: it sends both sides, and the script in app/layout.tsx lets CSS hide the wrong one before first paint.
export function HeaderAuth() {
  const { data: session, isPending } = authClient.useSession();
  const hydrated = useHydrated();
  const remembered = useLearnerStore((s) => s.signedIn);
  const user = session?.user;

  const both = !user && !hydrated;
  const member = !!user || both || (isPending && remembered);
  const guest = !user && (both || !member);
  const name = user?.name;

  return (
    <>
      {guest && (
        <>
          <Link className={`navl${both ? " hdr-if-guest" : ""}`} href="/sign-in" style={{ whiteSpace: "nowrap" }}>Log in</Link>
          <Cta className={both ? "hdr-if-guest" : ""} href="/sign-in">Get started</Cta>
        </>
      )}
      {member && (
        <>
          {!user ? (
            <span className={`hdr-ava${both ? " hdr-if-member" : ""}`} aria-hidden="true" style={ava} />
          ) : user.image ? (
            // Google photos are served from googleusercontent.com; no-referrer keeps them loading reliably.
            // eslint-disable-next-line @next/next/no-img-element
            <img className="hdr-ava" src={user.image} alt={name ?? "Your profile"} width={36} height={36} referrerPolicy="no-referrer" style={{ ...ava, objectFit: "cover" }} />
          ) : (
            <span className="hdr-ava" role="img" aria-label={name ?? "Your profile"} style={{ ...ava, display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 600 }}>{(name || "?").trim().charAt(0).toUpperCase()}</span>
          )}
          <Cta className={both ? "hdr-if-member" : ""} href="/dashboard">Dashboard</Cta>
        </>
      )}
    </>
  );
}
