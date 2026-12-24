import { Bar } from "@/components/app/ui-bits";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

/** UTC on the public page, so everyone sees the same date. The learner's own pages pass `local`. */
export function fmtDate(iso: string, local = false) {
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", ...(!local && { timeZone: "UTC" }) });
}

export function skillStatus(before: number, after: number) {
  if (before < 70 && after >= 70) return "Gap closed";
  if (after >= 80) return after < before ? "Strong, but lower" : "Strong";
  if (after > before) return "Improving";
  if (after < before) return "Lower";
  return "No change";
}

/** Before and after per skill, with bars. Used on the report and the public page. */
export function SkillTable({ before, after, skillName }: { before: Record<string, number>; after: Record<string, number>; skillName: (id: string) => string }) {
  const ids = Object.keys({ ...before, ...after }).sort((a, b) => (after[b] ?? 0) - (before[b] ?? 0) - ((after[a] ?? 0) - (before[a] ?? 0)));
  return (
    <div className="border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Skill</TableHead>
            <TableHead>Before</TableHead>
            <TableHead>After</TableHead>
            <TableHead className="hidden sm:table-cell">Change</TableHead>
            <TableHead className="hidden sm:table-cell">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {ids.map((id) => {
            // A skill that only one test asked about has no change to show.
            if (before[id] === undefined || after[id] === undefined) {
              return (
                <TableRow key={id}>
                  <TableCell className="whitespace-normal font-medium">{skillName(id)}</TableCell>
                  <TableCell className="text-xs">{before[id] ?? "Not tested"}</TableCell>
                  <TableCell className="text-xs">{after[id] ?? "Not tested"}</TableCell>
                  <TableCell className="hidden sm:table-cell" colSpan={2}>Only in one test</TableCell>
                </TableRow>
              );
            }
            const b = before[id];
            const a = after[id];
            return (
              <TableRow key={id}>
                <TableCell className="whitespace-normal font-medium">
                  {skillName(id)}
                  {/* Small screens have no room for the last two columns. */}
                  <div className="text-xs font-normal text-muted-foreground sm:hidden">{a > b ? "+" : ""}{a - b}, {skillStatus(b, a).toLowerCase()}</div>
                </TableCell>
                <TableCell className="min-w-24">
                  <div className="text-xs tabular-nums">{b}</div>
                  <Bar value={b} label={`${skillName(id)}, before`} className="h-1.5 [&>div]:bg-muted-foreground" />
                </TableCell>
                <TableCell className="min-w-24">
                  <div className="text-xs tabular-nums">{a}</div>
                  <Bar value={a} label={`${skillName(id)}, after`} className="h-1.5" />
                </TableCell>
                <TableCell className="hidden tabular-nums sm:table-cell">{a > b ? "+" : ""}{a - b}</TableCell>
                <TableCell className="hidden sm:table-cell">{skillStatus(b, a)}</TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

export function AiFreeBadge({ children = "AI-free" }: { children?: React.ReactNode }) {
  return <span className="inline-flex items-center border border-primary/40 bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">{children}</span>;
}
