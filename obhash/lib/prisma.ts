import "server-only";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/lib/generated/prisma/client";

const create = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL, max: 5 }) });

// One client per server process. Dev reloads modules on every edit, so it is kept on globalThis there.
// The class is kept too: after `prisma generate` the module (and class) is new, and the old client would lack new models.
const store = globalThis as unknown as { prisma?: ReturnType<typeof create>; prismaClass?: unknown };

/** Created on first use, so the build does not need a database. */
export function db() {
  if (!store.prisma || store.prismaClass !== PrismaClient) {
    void store.prisma?.$disconnect().catch(() => {});
    store.prisma = create();
    store.prismaClass = PrismaClient;
  }
  return store.prisma;
}
