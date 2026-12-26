import "server-only";
import type { Prisma } from "@/lib/generated/prisma/client";
import type { Admin } from "@/lib/admin/access";
import { type AdminLogList, LOG_PAGE_SIZE, pagesOf } from "@/lib/admin/shared";
import { db } from "@/lib/prisma";

// The only writer of AdminLog. Rows are only ever added: there is no update or delete here, on purpose.

export type LogAction = "view" | "block" | "unblock" | "delete_started" | "delete_done" | "message_handled" | "message_reopened";

/** Adds one row. Pass `tx` to write it in the same transaction as the change it records. */
export async function addLog(admin: Admin, action: LogAction, targetId: string | null, reason: string | null = null, tx: Prisma.TransactionClient | ReturnType<typeof db> = db()) {
  await tx.adminLog.create({ data: { adminEmail: admin.email, action, targetId, reason } });
}

/** One page of the log, newest first */
export async function listLog(page: number): Promise<AdminLogList> {
  const [total, rows] = await Promise.all([
    db().adminLog.count(),
    db().adminLog.findMany({
      select: { id: true, createdAt: true, adminEmail: true, action: true, targetId: true, reason: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (page - 1) * LOG_PAGE_SIZE,
      take: LOG_PAGE_SIZE,
    }),
  ]);
  return {
    rows: rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    total,
    page,
    pages: pagesOf(total, LOG_PAGE_SIZE),
  };
}
