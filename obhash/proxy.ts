// Stops other websites from using a signed-in learner's cookies on our API: they get 403 before any route runs.
// Browsers add these headers themselves and a page cannot change them. Calls from a server (the daily jobs, the hand-over
// in lib/assessment/background.ts) send neither, and carry a secret or a signature instead of cookies.

const SAFE = ["GET", "HEAD", "OPTIONS"];

function fromOtherSite(req: Request): boolean {
  const safe = SAFE.includes(req.method);
  // The way back from Google may pass here, and it starts on another site.
  if (safe && new URL(req.url).pathname.startsWith("/api/auth/")) return false;
  const site = req.headers.get("sec-fetch-site");
  if (site) return site !== "same-origin" && !(safe && site === "none"); // none: typed in the address bar
  // Older browsers send only Origin, and not on a plain GET.
  const origin = req.headers.get("origin");
  if (safe || !origin) return false;
  return !URL.canParse(origin) || new URL(origin).host !== req.headers.get("host");
}

export function proxy(req: Request) {
  if (fromOtherSite(req)) return Response.json({ error: "Not allowed." }, { status: 403, headers: { "cache-control": "private, no-store" } });
}

export const config = { matcher: "/api/:path*" };
