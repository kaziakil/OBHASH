import "server-only";
import { sendNotification } from "web-push";
import { z } from "zod";
import { db } from "@/lib/prisma";
import { nextReminder, type Schedule } from "@/lib/reminders/schedule";
import { roleHasPath } from "@/lib/path/allowed";
import { site } from "@/lib/seo";

/** Browser makers' push services. The endpoint comes from the browser and our server posts to it, so no other host is allowed. */
const PUSH_HOSTS = /^(?:fcm\.googleapis\.com|jmt17\.google\.com|(?:[\w-]+\.)*push\.services\.mozilla\.com|(?:[\w-]+\.)*push\.apple\.com|(?:[\w-]+\.)*notify\.windows\.com)$/;
const isPushUrl = (s: string) => { try { const u = new URL(s); return u.protocol === "https:" && !u.port && !u.username && PUSH_HOSTS.test(u.hostname); } catch { return false; } };

export const deviceSchema = z.object({
  endpoint: z.string().max(1000).refine(isPushUrl),
  keys: z.object({ p256dh: z.string().regex(/^[\w-]{80,100}={0,2}$/), auth: z.string().regex(/^[\w-]{16,40}={0,2}$/) }),
});
export type Device = z.infer<typeof deviceSchema>;

const MAX_DEVICES = 5;
/** A reminder this late is skipped, and a push service drops one it can't deliver in this time: never one in the night. */
const MAX_LATE_MS = 2 * 3_600_000;
const RUN_MS = 45_000; // below the route's maxDuration
const AT_ONCE = 20;

export const publicKey = () => (process.env.VAPID_PRIVATE_KEY && process.env.VAPID_PUBLIC_KEY) || null;

export type ReminderState = { schedule: Schedule | null; endpoints: string[]; publicKey: string | null };

export async function readReminder(authUserId: string): Promise<ReminderState> {
  const row = await db().learnerProfile.findUnique({
    where: { authUserId },
    select: { reminder: { select: { days: true, time: true, timeZone: true } }, pushDevices: { select: { endpoint: true } } },
  });
  return { schedule: (row?.reminder as Schedule | null) ?? null, endpoints: row?.pushDevices.map((d) => d.endpoint) ?? [], publicKey: publicKey() };
}

/** Turns reminders on or changes them, and adds the device if there is one. Returns false without a saved profile. */
export async function saveReminder(authUserId: string, s: Schedule, device?: Device): Promise<boolean> {
  return db().$transaction(async (tx) => {
    const learner = await tx.learnerProfile.findUnique({ where: { authUserId }, select: { id: true } });
    if (!learner) return false;
    const learnerId = learner.id;
    const row = { ...s, nextAt: nextReminder(s, new Date()) };
    await tx.reminder.upsert({ where: { learnerId }, create: { learnerId, ...row }, update: row });
    if (device) {
      // One browser has one endpoint: it moves to whoever turned reminders on last.
      const d = { learnerId, ...device.keys };
      await tx.pushDevice.upsert({ where: { endpoint: device.endpoint }, create: { endpoint: device.endpoint, ...d }, update: d });
      const old = await tx.pushDevice.findMany({ where: { learnerId, endpoint: { not: device.endpoint } }, orderBy: { createdAt: "desc" }, skip: MAX_DEVICES - 1, select: { endpoint: true } });
      if (old.length) await tx.pushDevice.deleteMany({ where: { endpoint: { in: old.map((o) => o.endpoint) } } });
    }
    return true;
  });
}

/** Turns reminders off on every device */
export async function stopReminder(authUserId: string): Promise<void> {
  await db().$transaction([
    db().reminder.deleteMany({ where: { learner: { authUserId } } }),
    db().pushDevice.deleteMany({ where: { learner: { authUserId } } }),
  ]);
}

type Message = { title: string; body: string; url: string };

/** What to do next. No scores or job names: a notification can show on a locked screen. */
export function messageFor(roleId: string | null, forms: string[], hasPath: boolean): Message {
  const title = "Time to study";
  if (!roleId) return { title, body: "Choose a target job to see which skills it needs.", url: "/roles" };
  if (!forms.includes("A")) return { title, body: "Take your baseline test to find your skill gaps.", url: "/assessment/check" };
  if (forms.includes("B")) return { title, body: "Look at how far you have come and pick what to practise next.", url: "/uplift" };
  if (hasPath) return { title, body: "Your next lesson is waiting.", url: "/path" };
  return { title, body: "Pick one skill gap from your report and practise it today.", url: "/readiness" };
}

type StoredDevice = { endpoint: string; p256dh: string; auth: string };

/** Sends to one device. A device that no longer exists is removed. */
async function send(d: StoredDevice, m: Message): Promise<"sent" | "gone" | "failed"> {
  try {
    await sendNotification({ endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } }, JSON.stringify(m), {
      TTL: MAX_LATE_MS / 1000, timeout: 5_000,
      vapidDetails: {
        // Push services want an https address here, so not localhost.
        subject: site.url.startsWith("https://") ? site.url : "https://example.com",
        publicKey: process.env.VAPID_PUBLIC_KEY!, privateKey: process.env.VAPID_PRIVATE_KEY!,
      },
    });
    return "sent";
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) {
      await db().pushDevice.deleteMany({ where: { endpoint: d.endpoint } });
      return "gone";
    }
    console.error("[reminders] send failed:", (e as Error).name, status ?? ""); // the error itself holds the device address
    return "failed";
  }
}

/** Sends a test to one of the learner's own devices */
export async function sendTest(authUserId: string, endpoint: string): Promise<"sent" | "gone" | "failed"> {
  const d = await db().pushDevice.findFirst({ where: { endpoint, learner: { authUserId } } });
  return d ? send(d, { title: "Reminders work", body: "Your study reminders will look like this.", url: "/reminders" }) : "gone";
}

export type SendReport = { sent: number; gone: number; failed: number; skipped: number; left: boolean };

/** Sends every reminder that is due. Safe to run twice or late. */
export async function sendDueReminders(now = new Date()): Promise<SendReport> {
  const report: SendReport = { sent: 0, gone: 0, failed: 0, skipped: 0, left: false };
  const stopAt = Date.now() + RUN_MS;
  for (;;) {
    const due = await db().reminder.findMany({
      where: { nextAt: { lte: now } }, orderBy: { nextAt: "asc" }, take: AT_ONCE,
      include: { learner: { select: { targetRoleId: true, deletionRequestedAt: true, blockedAt: true, pushDevices: true, testResults: { select: { roleId: true, form: true } } } } },
    });
    if (!due.length) return report;
    if (Date.now() > stopAt) return { ...report, left: true };
    await Promise.all(due.map(async ({ learner, ...r }) => {
      // Moved on first, and only by one run: better to miss one than to send it twice.
      const { count } = await db().reminder.updateMany({ where: { learnerId: r.learnerId, nextAt: r.nextAt }, data: { nextAt: nextReminder(r as Schedule, now) } });
      if (!count) return;
      if (learner.deletionRequestedAt || learner.blockedAt || now.getTime() - r.nextAt.getTime() > MAX_LATE_MS) { report.skipped++; return; }
      const hasPath = !!learner.targetRoleId && (await roleHasPath(learner.targetRoleId).catch(() => false));
      const message = messageFor(learner.targetRoleId, learner.testResults.filter((t) => t.roleId === learner.targetRoleId).map((t) => t.form), hasPath);
      for (const result of await Promise.all(learner.pushDevices.map((d) => send(d, message)))) report[result]++;
    }));
  }
}
