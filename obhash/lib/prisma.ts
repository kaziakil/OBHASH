import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

const create = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5 }) });

// One client per server process. Dev reloads modules on every edit, so it is kept on globalThis there.
const store = globalThis as unknown as { prisma?: ReturnType<typeof create> };

/** Created on first use, so the build does not need a database. */
export function db() {
  return (store.prisma ??= create());
}
