import "server-only";
import type { Admin } from "@/lib/admin/access";
import { addLog } from "@/lib/admin/log";
import { type AdminMessageList, type AdminMessageRow, PAGE_SIZE, pagesOf } from "@/lib/admin/shared";
import { db } from "@/lib/prisma";

// Contact messages for the team. Waiting ones come first, then the newest. Each change is logged in the same transaction.

const newestFirst = [{ createdAt: "desc" as const }, { id: "desc" as const }];
const shape = (m: { id: string; name: string; email: string; topic: string; message: string; createdAt: Date; handledAt: Date | null }): AdminMessageRow => ({
  id: m.id, name: m.name, email: m.email, topic: m.topic, message: m.message, createdAt: m.createdAt.toISOString(), handledAt: m.handledAt?.toISOString() ?? null,
});

/**
 * One page: the waiting messages (newest first), then the answered ones (newest first). A page can hold the end of the
 * waiting ones and the start of the answered ones.
 */
export async function listMessages(page: number): Promise<AdminMessageList> {
  const from = (page - 1) * PAGE_SIZE;
  const [waiting, total] = await Promise.all([
    db().contactMessage.count({ where: { handledAt: null } }),
    db().contactMessage.count(),
  ]);
  const rows = from < waiting
    ? await db().contactMessage.findMany({ where: { handledAt: null }, orderBy: newestFirst, skip: from, take: PAGE_SIZE })
    : [];
  if (rows.length < PAGE_SIZE) {
    const answered = await db().contactMessage.findMany({
      where: { handledAt: { not: null } }, orderBy: newestFirst, skip: Math.max(0, from - waiting), take: PAGE_SIZE - rows.length,
    });
    rows.push(...answered);
  }
  return { rows: rows.map(shape), total, page, pages: pagesOf(total) };
}

/**
 * Marks a message answered (true) or waiting again (false), and logs it. Marking it twice keeps the first date and adds no
 * second row. Returns false when there is no such message.
 */
export async function setHandled(admin: Admin, id: string, handled: boolean): Promise<boolean> {
  return db().$transaction(async (tx) => {
    const row = await tx.contactMessage.findUnique({ where: { id }, select: { handledAt: true } });
    if (!row) return false;
    if (!!row.handledAt === handled) return true;
    await tx.contactMessage.update({ where: { id }, data: { handledAt: handled ? new Date() : null }, select: { id: true } });
    await addLog(admin, handled ? "message_handled" : "message_reopened", id, null, tx);
    return true;
  });
}
