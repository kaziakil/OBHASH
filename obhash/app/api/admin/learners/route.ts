import { z } from "zod";
import { adminReply, adminRoute } from "@/lib/admin/access";
import { type StateFilter, listLearners } from "@/lib/admin/learners";
import { pageOf } from "@/lib/admin/shared";

// The learner list. The search text is cut at 80 characters, and an unknown state means "all".
const states = z.enum(["all", "active", "closed", "blocked"]).catch("all");

export const GET = (req: Request) => adminRoute(req, async () => {
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").slice(0, 80).trim();
  const state: StateFilter = states.parse(url.searchParams.get("state"));
  return adminReply(await listLearners({ q, state, page: pageOf(req) }));
});
