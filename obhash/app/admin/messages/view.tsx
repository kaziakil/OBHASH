"use client";

import { useState } from "react";
import { PageHeader } from "@/components/app/ui-bits";
import { Empty, Failed, Loading } from "@/components/admin/states";
import { Pager } from "@/components/admin/pager";
import { dayTimeText } from "@/components/admin/format";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAdminMessages, useSetMessageHandled } from "@/store/queries/admin";

export default function MessagesView() {
  const [page, setPage] = useState(1);
  const { data, isPending, isError, error, refetch } = useAdminMessages(page);
  const handle = useSetMessageHandled();
  const [failed, setFailed] = useState("");

  const change = async (id: string, handled: boolean) => {
    setFailed("");
    try {
      await handle.mutateAsync({ id, handled });
    } catch (e) {
      setFailed((e as Error).message || "Something went wrong. Try again.");
    }
  };

  return (
    <>
      <PageHeader title="Messages" intro="Contact messages. Waiting ones come first. Reply by email, then mark the message as answered." />
      {failed && <p role="alert" className="mb-4 text-sm text-destructive">{failed}</p>}
      {isPending && <Loading />}
      {isError && <Failed error={error} onRetry={() => void refetch()} />}
      {data && data.rows.length === 0 && <Empty>No contact messages yet.</Empty>}
      {data && data.rows.length > 0 && (
        <>
          <ul className="grid grid-cols-1 gap-4">
            {data.rows.map((m) => (
              <li key={m.id}>
                <article aria-labelledby={`msg-${m.id}`} className="border bg-card p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id={`msg-${m.id}`} className="font-heading text-base font-semibold">{m.name}</h2>
                    <Badge variant={m.handledAt ? "outline" : "secondary"}>{m.handledAt ? `Answered on ${dayTimeText(m.handledAt)}` : "Waiting"}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">
                    <span className="wrap-anywhere">{m.email}</span> · Topic: {m.topic} · Sent {dayTimeText(m.createdAt)}
                  </p>
                  <p className="mt-3 whitespace-pre-wrap wrap-anywhere text-sm">{m.message}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <a href={`mailto:${encodeURIComponent(m.email)}?subject=${encodeURIComponent(`Re: your OBHASH message (${m.topic})`)}`} className="inline-flex h-8 items-center border px-3 text-sm hover:bg-muted">
                      Reply by email<span className="sr-only"> to {m.name}</span>
                    </a>
                    {m.handledAt
                      ? <Button variant="outline" disabled={handle.isPending} onClick={() => void change(m.id, false)}>Mark as waiting again<span className="sr-only"> for {m.name}</span></Button>
                      : <Button disabled={handle.isPending} onClick={() => void change(m.id, true)}>Mark as answered<span className="sr-only"> from {m.name}</span></Button>}
                  </div>
                </article>
              </li>
            ))}
          </ul>
          <Pager page={data.page} pages={data.pages} onPage={setPage} />
        </>
      )}
    </>
  );
}
