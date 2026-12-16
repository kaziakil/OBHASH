import "server-only";
import { cacheLife } from "next/cache";
import { db } from "@/lib/prisma";
import type { Skill } from "@/store/types";

/** Every skill a learner can have, tested ones first, then the ones most occupations need. */
export async function getSkillList(): Promise<Skill[]> {
  "use cache";
  cacheLife("hours");
  const rows = await db().skill.findMany({
    select: { id: true, name: true, kind: true, aliases: true, industry: true, taxonomyRef: true, escoLabel: true },
    orderBy: [{ occupations: "desc" }, { name: "asc" }],
  });
  if (!rows.length) throw new Error("The Skill table is empty. Run `npm run db:seed`."); // an error is not cached
  const list = rows.map(({ taxonomyRef, escoLabel, industry, aliases, kind, ...r }): Skill => ({
    ...r, kind: kind as Skill["kind"], ...(aliases.length && { aliases }), ...(industry && { industry }), ...(taxonomyRef && { taxonomyRef }), ...(escoLabel && { escoLabel }),
  }));
  return [...list.filter((s) => s.kind === "tested"), ...list.filter((s) => s.kind !== "tested")];
}
