"use client";

import { OtherName } from "@/components/app/ui-bits";
import { useEffect, useRef, useState } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { ChevronDown } from "lucide-react";
import { Label } from "@/components/ui/label";
import { useRoleSearch } from "@/store/queries";
import type { Role } from "@/store/types";
import { OTHER_ROLE } from "@/lib/roles/shared";

/**
 * Dropdown over every role. Opens on click with the main roles, and searches job titles
 * (and other titles for the same job) on the server while typing. Picking a role calls onSelect.
 * The open list hides the rest of the page, label included, from screen readers, so the field also carries its name itself.
 * Pass errorId while an error with that id is shown, to link it to the field.
 */
export function RoleSearch({ id = "role-search", label = "Search roles", labelHidden, required, errorId, onSelect }: { id?: string; label?: string; labelHidden?: boolean; required?: boolean; errorId?: string; onSelect: (role: Role) => void }) {
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  const [opened, setOpened] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const t = setTimeout(() => setQuery(text), 200);
    return () => clearTimeout(t);
  }, [text]);

  const found = useRoleSearch(query);
  // No result should only be said once the search for the current text has finished.
  const failed = found.isError;
  // "Other" is not offered up front: searching "other" finds it on the server, and when the list fails it is offered from code so the learner is never stuck.
  const roles: Role[] = failed ? [OTHER_ROLE] : (found.data ?? []);
  const waiting = !failed && (found.isFetching || text !== query);

  return (
    <div className="space-y-1">
      <Label htmlFor={id} className={labelHidden ? "sr-only" : undefined}>{label}</Label>
      <Combobox.Root<Role>
        items={roles} filteredItems={roles} filter={null} value={null} inputValue={text} autoHighlight
        itemToStringLabel={(r) => r.title} isItemEqualToValue={(a, b) => a.id === b.id}
        onInputValueChange={setText} onOpenChange={(o) => { if (o) setOpened(true); }}
        onValueChange={(r) => { if (r) { onSelect(r); setText(""); setQuery(""); } }}
      >
        <Combobox.InputGroup className="flex h-11 w-full items-center border border-input bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
          <Combobox.Input ref={input} id={id} aria-label={label} aria-required={required} placeholder="Search 900+ jobs, e.g. nurse or electrician" maxLength={80} autoComplete="off" aria-invalid={errorId ? true : undefined} aria-describedby={errorId} className="h-full min-w-0 flex-1 bg-transparent px-3 text-base outline-none sm:text-sm" />
          <Combobox.Trigger aria-label="Show roles" className="grid h-full w-11 shrink-0 place-items-center text-muted-foreground outline-none">
            <ChevronDown className="size-4" aria-hidden />
          </Combobox.Trigger>
        </Combobox.InputGroup>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={4} className="z-50 outline-none">
            <Combobox.Popup className="w-(--anchor-width) max-w-(--available-width) border bg-popover text-popover-foreground shadow-md">
              {failed && (
                <p className="border-b p-3 text-sm">We couldn&rsquo;t load roles. Choose Other and pick a role later, or close this list to try again.</p>
              )}
              {!waiting && roles[0]?.byMeaning && <p className="border-b px-3 py-2 text-xs text-muted-foreground">No job has these words. These may be close.</p>}
              <Combobox.Empty>
                <p className="p-3 text-sm text-muted-foreground empty:hidden">{waiting ? "Searching…" : `No job found for “${text.trim()}”. Try a shorter word, or type “other” if your job isn’t listed.`}</p>
              </Combobox.Empty>
              <Combobox.List className="max-h-[min(20rem,var(--available-height))] overflow-y-auto overscroll-contain outline-none data-empty:hidden">
                {(r: Role) => (
                  <Combobox.Item key={r.id} value={r} className="flex min-h-11 cursor-default flex-col justify-center gap-0.5 px-3 py-2 text-sm outline-none select-none data-highlighted:bg-muted">
                    <span className="font-medium">{r.title}</span>
                    {r.matchedTitle && <span className="text-xs text-muted-foreground"><OtherName name={r.matchedTitle} /></span>}
                  </Combobox.Item>
                )}
              </Combobox.List>
              {waiting && roles.length > 0 && <p className="border-t px-3 py-1.5 text-xs text-muted-foreground">Searching…</p>}
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
      {/* Outside the list, because Tab closes the list and never reaches a button inside it. Retrying removes this line, so focus goes to the field first. */}
      {failed && opened && (
        <p role="alert" className="text-sm">
          We couldn&rsquo;t load roles. <button type="button" onClick={() => { input.current?.focus(); found.refetch(); }} className="text-primary underline underline-offset-2">Try again</button>, or choose Other and pick a role later.
        </p>
      )}
    </div>
  );
}
