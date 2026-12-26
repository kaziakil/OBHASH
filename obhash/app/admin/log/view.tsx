"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/ui-bits";
import { ACTION_LABEL, dayTimeText } from "@/components/admin/format";
import { Empty, Failed, Loading } from "@/components/admin/states";
import { Pager } from "@/components/admin/pager";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useAdminLog } from "@/store/queries/admin";

// Read only: nobody can edit or delete a row, here or anywhere else.
export default function LogView() {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useAdminLog(page);
  return (
    <>
      <PageHeader title="Log" intro="What the team did in the admin panel, newest first. Rows are never changed or removed." />
      {isPending && <Loading />}
      {isError && <Failed error={error} onRetry={() => void refetch()} />}
      {data && data.rows.length === 0 && <Empty>Nothing has been logged yet.</Empty>}
      {data && data.rows.length > 0 && (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>When</TableHead>
                <TableHead>Admin</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Learner or message</TableHead>
                <TableHead>Reason</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell>{dayTimeText(r.createdAt)}</TableCell>
                  <TableCell className="wrap-anywhere">{r.adminEmail}</TableCell>
                  <TableCell>{ACTION_LABEL[r.action] ?? r.action}</TableCell>
                  <TableCell><code className="wrap-anywhere text-xs">{r.targetId ?? "None"}</code></TableCell>
                  <TableCell className="wrap-anywhere">{r.reason ?? ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}
