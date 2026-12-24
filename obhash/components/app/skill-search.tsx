"use client";

import { useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { ChevronDown, Plus } from "lucide-react";
import { Label } from "@/components/ui/label";
import { searchSkills } from "@/lib/skills/match";
import type { Skill } from "@/store/types";

const SHOWN = 50;
/** The id of the list entry that adds the typed words */
const OWN = "own-words";
const tidy = (s: string) => s.trim().replace(/\s+/g, " ");
const KIND: Record<NonNullable<Skill["kind"]>, string> = {
  tested: "In our tests", software: "Software", work: "Job skill", essential: "Basic skill", transferable: "Work skill", knowledge: "Knowledge",
};

/**
 * Dropdown over the whole skill list: opens on click, filters while typing, and picking a skill adds it.
 * With `own`, words that are not in the list can be added too. Enter never submits the form around the field.
 * The open list hides the rest of the page, label included, from screen readers, so the field also carries its name itself.
 */
export function SkillSearch({ label = "Add a skill yourself", skills, loading, onAdd, own, errorId }: {
  label?: string; skills: Skill[]; loading: boolean; onAdd: (s: Skill) => void;
  /** `chosen` are the names already added. `onText` tells the form about words that are typed but not added yet. */
  own?: { chosen: string[]; onAdd: (text: string) => void; onText: (text: string) => void };
  errorId?: string;
}) {
  const [text, setTextOnly] = useState("");
  const setText = (v: string) => { setTextOnly(v); own?.onText(tidy(v)); };
  const found = searchSkills(skills, text);
  const words = tidy(text);
  const low = words.toLowerCase();
  const listed = [found[0]?.name, ...(found[0]?.aliases ?? [])].some((n) => n?.toLowerCase() === low); // an exact match comes first
  const offerOwn = !!own && !!words && !listed && !own.chosen.some((n) => n.toLowerCase() === low);
  const shown = [...found.slice(0, SHOWN), ...(offerOwn ? [{ id: OWN, name: words }] : [])];

  function pick(s: Skill) {
    if (s.id === OWN) own?.onAdd(s.name); else onAdd(s);
    setText("");
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter") return;
    e.preventDefault(); // or the form around it is saved without this skill
    // The open list picks its marked entry itself. With the list closed, Enter adds the words, but only when nothing in the list is like them.
    const marked = e.currentTarget.getAttribute("aria-activedescendant");
    if (!marked && offerOwn && !found.length && !e.nativeEvent.isComposing) pick({ id: OWN, name: words });
  }

  return (
    <div className="space-y-1">
      <Label htmlFor="add-skill">{label}</Label>
      <Combobox.Root<Skill>
        items={skills} filteredItems={shown} filter={null} value={null} inputValue={text} disabled={loading} autoHighlight
        itemToStringLabel={(s) => s.name} isItemEqualToValue={(a, b) => a.id === b.id}
        // Picking a skill also writes its name here. Ignored, or "No skill like that" is read out right after it is added.
        // With `own`, typed words also stay when the list closes, so they are never lost unseen.
        onInputValueChange={(v, d) => { if (d.reason !== "item-press" && !(own && !v && d.reason !== "input-change")) setText(v); }}
        onValueChange={(s) => { if (s) pick(s); }}
      >
        <Combobox.InputGroup className="flex h-11 w-full items-center border border-input bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 has-disabled:opacity-60">
          <Combobox.Input id="add-skill" aria-label={label} aria-invalid={errorId ? true : undefined} aria-describedby={errorId} onKeyDown={onKeyDown} placeholder={loading ? "Loading skills…" : "Choose or type a skill"} maxLength={80} className="h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none sm:text-sm" />
          <Combobox.Trigger aria-label="Show skills" className="grid h-full w-11 shrink-0 place-items-center text-muted-foreground outline-none">
            <ChevronDown className="size-4" aria-hidden />
          </Combobox.Trigger>
        </Combobox.InputGroup>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={4} className="z-50 outline-none">
            <Combobox.Popup className="w-(--anchor-width) max-w-(--available-width) border bg-popover text-popover-foreground shadow-md">
              <Combobox.Empty>
                <p className="p-3 text-sm text-muted-foreground empty:hidden">No skill like that in our list, or you already have it.</p>
              </Combobox.Empty>
              <Combobox.List className="max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain outline-none data-empty:hidden">
                {(s: Skill) => (
                  <Combobox.Item key={s.id} value={s} className="flex min-h-10 cursor-default items-center gap-3 px-3 py-2 text-sm outline-none select-none data-highlighted:bg-muted">
                    <Plus className="size-4 shrink-0 text-primary" aria-hidden />
                    <span className="min-w-0 flex-1 wrap-anywhere">{s.id === OWN ? `Add “${s.name}”` : s.name}</span>
                    <span className="shrink-0 text-xs text-muted-foreground">{s.id === OWN ? "Your own words" : s.industry ?? KIND[s.kind ?? "tested"]}</span>
                  </Combobox.Item>
                )}
              </Combobox.List>
              {found.length > SHOWN && (
                <p className="border-t px-3 py-2 text-xs text-muted-foreground">Showing {SHOWN} of {found.length.toLocaleString("en")}. Type to find more, e.g. nursing, welding or Excel.</p>
              )}
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </div>
  );
}
