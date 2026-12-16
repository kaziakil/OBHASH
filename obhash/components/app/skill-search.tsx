"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Skill } from "@/store/types";

const MAX = 8;

/** Search box over the whole skill list. Picking a result adds it. */
export function SkillSearch({ skills, loading, onAdd }: { skills: Skill[]; loading: boolean; onAdd: (s: Skill) => void }) {
  const [text, setText] = useState("");
  const q = text.trim().toLowerCase();
  // Names that start with the text come first, then names that contain it, then other names for the skill.
  const rank = (s: Skill) => {
    const name = s.name.toLowerCase();
    if (name.startsWith(q)) return 0;
    if ((s.aliases ?? []).some((a) => a.toLowerCase().startsWith(q))) return 1;
    if (name.includes(q)) return 2;
    return (s.aliases ?? []).some((a) => a.toLowerCase().includes(q)) ? 3 : 4;
  };
  const found = q ? skills.map((s) => ({ s, r: rank(s) })).filter((x) => x.r < 4).sort((a, b) => a.r - b.r) : [];
  const add = (s: Skill) => { onAdd(s); setText(""); };

  return (
    <div className="space-y-1">
      <Label htmlFor="add-skill">Add a skill yourself</Label>
      <Input
        id="add-skill" value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" maxLength={60}
        placeholder={loading ? "Loading skills…" : "Type a skill, e.g. React or Excel"} disabled={loading}
        onKeyDown={(e) => { if (e.key === "Enter" && found[0]) { e.preventDefault(); add(found[0].s); } }}
      />
      {q && (
        found.length ? (
          <ul className="divide-y border" aria-label="Matching skills">
            {found.slice(0, MAX).map(({ s }) => (
              <li key={s.id}>
                <button type="button" onClick={() => add(s)} className="flex min-h-10 w-full items-center justify-between gap-3 px-3 py-2 text-left text-sm outline-none hover:bg-muted focus-visible:bg-muted">
                  <span>{s.name}</span>
                  <Plus className="size-4 shrink-0 text-primary" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        ) : <p className="text-xs text-muted-foreground">No skill with that name in our list, or you already have it.</p>
      )}
      <p role="status" className="sr-only">{q ? `${found.length} skills found` : ""}</p>
    </div>
  );
}
