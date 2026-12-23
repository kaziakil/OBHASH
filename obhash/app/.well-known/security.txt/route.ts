import { securityTxt } from "@/lib/security-txt";
import { site } from "@/lib/seo";

// Tells people who find a security problem where to report it.
export function GET() {
  return new Response(securityTxt(site.url), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
