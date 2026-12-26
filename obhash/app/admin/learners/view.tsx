"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { PageHeader } from "@/components/app/ui-bits";
import { Empty, Failed, Loading } from "@/components/admin/states";
import { Pager } from "@/components/admin/pager";
import { dayText, stateText } from "@/components/admin/format";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminLearners } from "@/store/queries/admin";

const STATES = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "closed", label: "Closed" },
  { value: "blocked", label: "Blocked" },
];
const SEARCH_WAIT = 300;

export default function LearnersView() {
  const router = useRouter();
  const path = usePathname();
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const state = STATES.some((s) => s.value === params.get("state")) ? (params.get("state") as string) : "all";
  const page = Math.max(1, Number(params.get("page")) || 1);
  const [text, setText] = useState(q);
  const searchId = useId(), stateId = useId();
  // The search text this box last sent to the address. A change of the address that is not this one (back, forward, a link) replaces the text.
  const [sent, setSent] = useState(q);

  /** Search, filter and page live in the address, so "back" works */
  const go = (next: { q: string; state: string; page: number }, keep: "push" | "replace") => {
    setSent(next.q);
    const url = `${path}?${new URLSearchParams({ q: next.q, state: next.state, page: String(next.page) })}`;
    if (keep === "push") router.push(url, { scroll: false }); else router.replace(url, { scroll: false });
  };

  // The address changed from outside this box: show its text. Done while rendering, not in an effect.
  const [seenQ, setSeenQ] = useState(q);
  if (q !== seenQ) { setSeenQ(q); if (q !== sent) setText(q); }
  // Searching waits until the typing pauses, and a new search starts at page 1. The timer reads the current filter
  // and text: changing the filter within the wait sends the new filter with the text as typed.
  useEffect(() => {
    if (text.trim() === q) return;
    const t = setTimeout(() => go({ q: text.trim(), state, page: 1 }, "replace"), SEARCH_WAIT);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, q, state]);

  const { data, isPending, isError, error, refetch, isFetching } = useAdminLearners(q, state, page);

  return (
    <>
      <PageHeader title="Learners" intro="Find a learner by name or email. Opening a learner is written to the log." />
      <div className="mb-4 grid gap-3 sm:grid-cols-[1fr_12rem] sm:items-end">
        <div className="grid gap-1.5">
          <Label htmlFor={searchId}>Search by name or email</Label>
          <Input id={searchId} type="search" value={text} maxLength={80} autoComplete="off" onChange={(e) => setText(e.target.value)} />
        </div>
        <div className="grid gap-1.5">
          <Label id={stateId}>State</Label>
          <Select items={STATES} value={state} onValueChange={(v) => { if (v) go({ q: text.trim(), state: v, page: 1 }, "push"); }}>
            <SelectTrigger aria-labelledby={stateId} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {STATES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </div>
      {data && !data.emailsAvailable && (
        <p className="mb-4 text-sm text-muted-foreground">Emails can&apos;t be shown right now. Search finds names only.</p>
      )}
      {isPending && <Loading />}
      {isError && <Failed error={error} onRetry={() => void refetch()} />}
      {data && data.rows.length === 0 && (
        <Empty>{q || state !== "all" ? "No learner matches these filters." : "No learners have joined yet."}</Empty>
      )}
      {data && data.rows.length > 0 && (
        <div aria-busy={isFetching}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Target role</TableHead>
                <TableHead>State</TableHead>
                <TableHead>Joined</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell><Link href={`/admin/learners/${r.id}`} className="font-medium underline underline-offset-2">{r.name}</Link></TableCell>
                  <TableCell className="wrap-anywhere">{r.email ?? "Not shown"}</TableCell>
                  <TableCell>{r.targetRole ?? "None yet"}</TableCell>
                  <TableCell><Badge variant={r.state === "active" ? "secondary" : "outline"}>{stateText(r.state)}</Badge></TableCell>
                  <TableCell>{dayText(r.joined)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager page={data.page} pages={data.pages} onPage={(p) => go({ q, state, page: p }, "push")} />
        </div>
      )}
    </>
  );
}
