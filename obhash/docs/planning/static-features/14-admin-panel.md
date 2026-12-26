# Plan 14: Admin panel for learner data

**Built, not released.** Written 26 Dec 2026 for an AI coding agent: do the steps in order. Shared rules: [init.md](init.md). The wider admin idea is in [feature-flows.md](../../product/feature-flows.md) (FR-25).

**Goal:** the OBHASH team finds any learner in one place, sees their progress, blocks or deletes an account, and answers contact messages. Every action is logged.

**Not in this plan:** institutions, editing questions, lessons, roles or links, reported content, cancelling a test attempt, adding admins on screen.

## Read this first

1. **Never run `npm run db:migrate`, `db:deploy` or a seed script.** `.env` points at the live database. You write the migration file by hand, and the owner runs it.
2. Use Node 24: `source ~/.nvm/nvm.sh && nvm use 24`. Work in `obhash/`.
3. This Next.js version differs from what you know. Read the guide in `node_modules/next/dist/docs/` before you use a Next.js feature that no existing file here shows you.
4. Don't start a dev server or a hidden browser. The owner runs `npm run dev`.
5. Don't commit unless the owner asks. Never add a `Co-Authored-By` line.
6. Copy the style of the files named in each step. Add no package except `better-auth` in step 1.
7. After each step run `npm run check:types`, `npm run lint` and `npm test`. Fix failures before the next step. Never weaken a test to make it pass.
8. If something here does not match the code, stop and ask. Don't guess.

## What an admin may see

| May see | Never sent to the admin panel |
|---|---|
| Name, email, status, education, weekly hours, language, dates | CV text, CV file, or any line quoted from the CV (`cvProfile`, `cvFile`, `LearnerSkill.evidence`) |
| Target role and skill names | Test questions and answers (`answers`, `sheet`) |
| Test scores, uplift scores, window changes, pastes | Interview answers and feedback (`turns`) |
| Number of finished lessons, study minutes, interview scores | Reflections (`LessonProgress.reflection`) |
| Whether a CV is saved, as yes or no | Assistant and coach chats, portfolio content, push device addresses |

An admin can **never** change a score, edit a profile, sign in as a learner, or make a result public. Don't build a route for any of these.

## Admin login

Admins sign in **only with an email and password**, on `/admin/sign-in`. It uses [Better Auth](https://www.better-auth.com) as a **second, separate instance** with its own tables, cookie and secret.

**Why not a role in Neon Auth,** which is Better Auth too? Learners sign in there with Google. In one shared system an admin account could also be reached through Google, so "password only" could not be guaranteed. Don't use or change Neon Auth, `/sign-in` or `/api/auth` for this.

- **Password only:** the admin instance has no Google or other provider, and sign-up is off.
- **Restricted role:** the panel opens only for `role = "admin"`. No role, or any other role, opens nothing. The role is checked in the database on every request.
- **Few open doors:** only our own sign-in and sign-out are reachable. Never add Better Auth's catch-all route (`toNextJsHandler`): it would also open the calls that change roles and passwords.
- **Making admins:** the owner runs a script, which creates a long random password and shows it once. Running it again gives a new password and ends the old sessions.
- **Sessions** last 8 hours. A failed login always gets the same answer, so it does not show which emails exist.

## Pages

All are in `app/admin/`, outside `(learner)`, so the learner shell, its onboarding check and its assistant don't run there.

| Page | Shows | Actions |
|---|---|---|
| `/admin/sign-in` | Email and password. The only admin page without the menu | Sign in |
| `/admin` | Numbers: all learners, new in 7 days, closed, blocked, tests taken in 7 days, messages waiting, failed AI calls in 24 hours. Top 10 target roles, only roles with 10 or more learners | Links to the other pages |
| `/admin/learners` | Table: name, email, target role, state, joined. 25 on a page, newest first | Search by name or email, filter by state, next and previous page |
| `/admin/learners/[id]` | Sections: Profile, Skills, Tests, Uplift, Learning, Interviews, Account | Block, unblock, delete the data. Each needs a reason |
| `/admin/messages` | Contact messages, waiting ones first. 25 on a page | Mark as answered, or as waiting again. Reply through a `mailto:` link |
| `/admin/log` | Date, admin, action, learner or message id, reason. 50 on a page, newest first | None. Nobody can edit or delete a row |

`[id]` is `LearnerProfile.id`. Never put `authUserId` in an address or an answer.

## API routes

| Route | Input | Answer |
|---|---|---|
| `PUT /api/admin/session` (sign in) | `{ email, password }`, email up to 200 characters, password up to 128 | `{ email }`, or 401 |
| `DELETE /api/admin/session` (sign out) | none | `{ ok: true }` |
| `GET /api/admin/me` | none | `{ email }` |
| `GET /api/admin/overview` | none | `AdminOverview` |
| `GET /api/admin/learners` | `q` (cut at 80), `state` (`all`, `active`, `closed`, `blocked`), `page` (from 1) | `AdminLearnerList` |
| `GET /api/admin/learners/[id]` | id (UUID) | `AdminLearner`, or 404 |
| `DELETE /api/admin/learners/[id]` | `{ reason }`, 3 to 300 characters | `{ ok: true }` |
| `PUT /api/admin/learners/[id]/block` | `{ blocked: boolean, reason }` | `{ ok: true }` |
| `GET /api/admin/messages` | `page` | `AdminMessageList` |
| `PUT /api/admin/messages/[id]` | `{ handled: boolean }` | `{ ok: true }` |
| `GET /api/admin/log` | `page` | `AdminLogList` |

- **Without an admin session every route except the two for `/session` answers 401** `{ error: "Sign in first." }`, also for a learner who is signed in with Google.
- Every answer has `cache-control: private, no-store`.
- Use `PUT` and `DELETE`, never `POST`, as in [close/route.ts](../../../app/api/account/close/route.ts).

## Step 1: Login, admin check and log

- [ ] **`prisma/schema.prisma`:** add to `LearnerProfile`, after `deletionRequestedAt`:

```prisma
  /// Set when an admin blocks the account (lib/admin/learners.ts). The reason is in AdminLog, not here: the learner's export includes this row.
  blockedAt            DateTime?
```

and these models at the end:

```prisma
/// A person on our team who may use /admin. Not a learner and not in Neon Auth. Fields as Better Auth wants them.
/// Written only by scripts/admin-user.mjs.
model AdminUser {
  id            String         @id
  name          String
  /// Lower case
  email         String         @unique
  emailVerified Boolean        @default(false)
  image         String?
  /// Only "admin" may use the panel. Anything else, or nothing, opens nothing
  role          String?
  /// true: this admin is switched off
  banned        Boolean?       @default(false)
  banReason     String?
  banExpires    DateTime?
  createdAt     DateTime       @default(now())
  updatedAt     DateTime       @default(now()) @updatedAt
  sessions      AdminSession[]
  accounts      AdminAccount[]
}

/// One admin login
model AdminSession {
  id             String    @id
  token          String    @unique
  userId         String
  expiresAt      DateTime
  ipAddress      String?
  userAgent      String?
  impersonatedBy String?
  createdAt      DateTime  @default(now())
  updatedAt      DateTime  @default(now()) @updatedAt
  user           AdminUser @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

/// How an admin signs in: always providerId "credential" with a password hash. The token fields stay empty, but Better Auth expects them.
model AdminAccount {
  id                    String    @id
  accountId             String
  providerId            String
  userId                String
  password              String?
  accessToken           String?
  refreshToken          String?
  idToken               String?
  accessTokenExpiresAt  DateTime?
  refreshTokenExpiresAt DateTime?
  scope                 String?
  createdAt             DateTime  @default(now())
  updatedAt             DateTime  @default(now()) @updatedAt
  user                  AdminUser @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([providerId, accountId])
  @@index([userId])
}

/// Stays empty: Better Auth refuses to start without it. It would hold email codes, which we don't use.
model AdminVerification {
  id         String   @id
  identifier String
  value      String
  expiresAt  DateTime
  createdAt  DateTime @default(now())
  updatedAt  DateTime @default(now()) @updatedAt

  @@index([identifier])
}

/// What an admin did, when and why. Rows are only ever added. Written only by lib/admin/log.ts.
model AdminLog {
  id         String   @id @default(uuid(7))
  adminEmail String
  /// view | block | unblock | delete_started | delete_done | message_handled | message_reopened
  action     String
  /// LearnerProfile.id or ContactMessage.id. No foreign key, so the row outlives what it is about
  targetId   String?
  reason     String?
  createdAt  DateTime @default(now())

  @@index([createdAt])
  @@index([targetId, createdAt])
}
```

- [ ] **Package:** `npm install better-auth@1.7.30 --save-exact`. This is the version that `@neon/auth` already uses here.
- [ ] **Migration, by hand:** `prisma/migrations/20261228090000_admin_panel/migration.sql`. Use exactly this name: it must sort after `20261227090000_agent_access`.

```sql
-- AlterTable
ALTER TABLE "LearnerProfile" ADD COLUMN     "blockedAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "AdminUser" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "emailVerified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "role" TEXT,
    "banned" BOOLEAN DEFAULT false,
    "banReason" TEXT,
    "banExpires" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminSession" (
    "id" TEXT NOT NULL,
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "impersonatedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminAccount" (
    "id" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "providerId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "password" TEXT,
    "accessToken" TEXT,
    "refreshToken" TEXT,
    "idToken" TEXT,
    "accessTokenExpiresAt" TIMESTAMP(3),
    "refreshTokenExpiresAt" TIMESTAMP(3),
    "scope" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminVerification" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminVerification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminLog" (
    "id" TEXT NOT NULL,
    "adminEmail" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "targetId" TEXT,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminLog_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminUser_email_key" ON "AdminUser"("email");

-- CreateIndex
CREATE UNIQUE INDEX "AdminSession_token_key" ON "AdminSession"("token");

-- CreateIndex
CREATE INDEX "AdminSession_userId_idx" ON "AdminSession"("userId");

-- CreateIndex
CREATE INDEX "AdminAccount_userId_idx" ON "AdminAccount"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "AdminAccount_providerId_accountId_key" ON "AdminAccount"("providerId", "accountId");

-- CreateIndex
CREATE INDEX "AdminVerification_identifier_idx" ON "AdminVerification"("identifier");

-- CreateIndex
CREATE INDEX "AdminLog_createdAt_idx" ON "AdminLog"("createdAt");

-- CreateIndex
CREATE INDEX "AdminLog_targetId_createdAt_idx" ON "AdminLog"("targetId", "createdAt");

-- AddForeignKey
ALTER TABLE "AdminSession" ADD CONSTRAINT "AdminSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminAccount" ADD CONSTRAINT "AdminAccount_userId_fkey" FOREIGN KEY ("userId") REFERENCES "AdminUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;
```

Then run `npx prisma generate`. It does not touch the database. The integration tests run every migration in an in-memory Postgres.

- [ ] **`.env.example`:** add `ADMIN_AUTH_SECRET=` with a comment: signs the admin sign-in cookie. 32 or more characters, made with `openssl rand -base64 32`. Not the same as `NEON_AUTH_COOKIE_SECRET`. Empty = nobody can sign in to `/admin`.

**The next five files and the test were run and passed on 26 Dec 2026, in a copy of this project. Copy them as they are.**

- [ ] **`lib/admin/auth.ts`**

```ts
import "server-only";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { db } from "@/lib/prisma";

// Sign-in for our own team, apart from the learners' Neon Auth (lib/auth). Email and password only: there is no Google or
// other provider here, and sign-up is off. Its other calls (set a role, change an email) are never given an address:
// only app/api/admin/session/route.ts and lib/admin/access.ts may import this file.

const create = () => betterAuth({
  baseURL: process.env.NEXT_PUBLIC_SITE_URL,
  basePath: "/api/admin/session",
  secret: process.env.ADMIN_AUTH_SECRET,
  database: prismaAdapter(db(), { provider: "postgresql" }),
  emailAndPassword: { enabled: true, disableSignUp: true },
  user: { modelName: "adminUser" },
  account: { modelName: "adminAccount", accountLinking: { enabled: false } },
  verification: { modelName: "adminVerification" },
  // 8 hours from sign-in, never made longer
  session: { modelName: "adminSession", expiresIn: 8 * 3600, disableSessionRefresh: true },
  plugins: [admin({ defaultRole: "none", adminRoles: ["admin"] })],
  advanced: {
    cookiePrefix: "obhash-admin", useSecureCookies: true,
    defaultCookieAttributes: { httpOnly: true, secure: true, sameSite: "strict", path: "/" },
    ipAddress: { disableIpTracking: true },
  },
  logger: { disabled: true }, // its messages can hold an email address
  telemetry: { enabled: false },
});

let made: ReturnType<typeof create> | undefined;
/** Made on first use, so the build needs no database or secret. */
export function adminAuth() {
  if ((process.env.ADMIN_AUTH_SECRET ?? "").length < 32) throw new Error("ADMIN_AUTH_SECRET is not set");
  return (made ??= create());
}
```

- [ ] **`lib/admin/access.ts`**

```ts
import "server-only";
import { connection } from "next/server";
import { adminAuth } from "@/lib/admin/auth";
import { perMinute } from "@/lib/request";

export type Admin = { id: string; email: string };

export const adminReply = (body: unknown, status = 200, headers?: Headers) => {
  const all = new Headers(headers);
  all.set("cache-control", "private, no-store");
  return Response.json(body, { status, headers: all });
};
const limited = perMinute(120);

/** The admin of this request, or null. Asks the database every time, so switching an admin off works at once. */
async function currentAdmin(req: Request): Promise<Admin | null> {
  const user = (await adminAuth().api.getSession({ headers: req.headers }))?.user;
  if (!user || user.role !== "admin" || user.banned) return null;
  return { id: user.id, email: user.email };
}

/** Runs the work and turns a failure into an answer. Only /api/admin/session uses this directly. */
export async function answered(work: () => Promise<Response>): Promise<Response> {
  await connection();
  if (!process.env.DATABASE_URL) return adminReply({ error: "The database is not set up." }, 503);
  try {
    return await work();
  } catch (e) {
    // Prisma errors can quote saved values, so only the error's type is logged.
    console.error("[admin]", (e as Error).name, (e as { code?: string }).code ?? "");
    return adminReply({ error: "Something went wrong. Try again." }, 500);
  }
}

/** Every other admin route goes through this. There is no other way in. */
export const adminRoute = (req: Request, work: (admin: Admin) => Promise<Response>) => answered(async () => {
  const admin = await currentAdmin(req);
  if (!admin) return adminReply({ error: "Sign in first." }, 401);
  if (limited(admin.id)) return adminReply({ error: "Too many requests. Wait a minute." }, 429);
  return work(admin);
});
```

- [ ] **`app/api/admin/session/route.ts`**

```ts
import { APIError } from "better-auth/api";
import { z } from "zod";
import { adminReply, answered } from "@/lib/admin/access";
import { adminAuth } from "@/lib/admin/auth";
import { perMinute, readJson } from "@/lib/request";

// Signs an admin in (PUT) or out (DELETE). These two calls are all of the admin sign-in that the internet can reach.

const bodySchema = z.object({ email: z.string().trim().toLowerCase().max(200), password: z.string().min(1).max(128) });
const tooMany = perMinute(10); // tries for each network address
const address = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "local";
const wrong = () => adminReply({ error: "Wrong email or password." }, 401);

export const PUT = (req: Request) => answered(async () => {
  if (!req.headers.get("content-type")?.startsWith("application/json")) return adminReply({ error: "Invalid request." }, 415);
  if (tooMany(address(req))) return adminReply({ error: "Too many tries. Wait a minute." }, 429);
  const body = bodySchema.safeParse(await readJson(req, 2_000));
  if (!body.success) return wrong();
  try {
    const { headers, response } = await adminAuth().api.signInEmail({ body: body.data, headers: req.headers, returnHeaders: true });
    const cookies = new Headers();
    for (const c of headers.getSetCookie()) cookies.append("set-cookie", c);
    return adminReply({ email: response.user.email }, 200, cookies);
  } catch (e) {
    // A wrong password, an unknown email and a switched-off admin look the same.
    if (e instanceof APIError && e.statusCode < 500) return wrong();
    throw e;
  }
});

export const DELETE = (req: Request) => answered(async () => {
  const { headers } = await adminAuth().api.signOut({ headers: req.headers, returnHeaders: true });
  const cookies = new Headers();
  for (const c of headers.getSetCookie()) cookies.append("set-cookie", c);
  return adminReply({ ok: true }, 200, cookies);
});
```

- [ ] **`app/api/admin/me/route.ts`**

```ts
import { adminReply, adminRoute } from "@/lib/admin/access";

export const GET = (req: Request) => adminRoute(req, async (admin) => adminReply({ email: admin.email }));
```

- [ ] **`scripts/admin-user.mjs`**. **You don't run it:** `.env` points at the live database.

```js
// Makes an admin for /admin, gives one a new password, or switches one off. Touches no learner data.
// Usage: node scripts/admin-user.mjs add|disable name@example.com [--confirm-production]
import { randomBytes, randomUUID } from "node:crypto";
import { hashPassword } from "better-auth/crypto";
import { config } from "dotenv";
import pg from "pg";

const [action, given] = process.argv.slice(2);
const email = given?.trim().toLowerCase();
if (!["add", "disable"].includes(action) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? "")) {
  console.error("Usage: node scripts/admin-user.mjs add|disable name@example.com [--confirm-production]");
  process.exit(1);
}
config({ path: [".env.local", ".env"], quiet: true });
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is not set.");
const { hostname } = new URL(url);
if (!["localhost", "127.0.0.1"].includes(hostname) && !process.argv.includes("--confirm-production")) {
  throw new Error(`Stopped: ${hostname} is not a local database. Add --confirm-production if you mean it.`);
}

const client = new pg.Client({ connectionString: url });
await client.connect();
try {
  await client.query("BEGIN");
  const password = randomBytes(18).toString("base64url"); // 24 characters
  let id;
  if (action === "add") {
    ({ rows: [{ id }] } = await client.query(
      `INSERT INTO "AdminUser" ("id", "name", "email", "emailVerified", "role") VALUES ($1, $2, $2, true, 'admin')
       ON CONFLICT ("email") DO UPDATE SET "role" = 'admin', "banned" = false, "updatedAt" = now() RETURNING "id"`, [randomUUID(), email]));
    await client.query(`DELETE FROM "AdminAccount" WHERE "userId" = $1`, [id]);
    await client.query(`INSERT INTO "AdminAccount" ("id", "accountId", "providerId", "userId", "password") VALUES ($1, $2, 'credential', $2, $3)`,
      [randomUUID(), id, await hashPassword(password)]);
  } else {
    ({ rows: [{ id } = {}] } = await client.query(`UPDATE "AdminUser" SET "banned" = true, "updatedAt" = now() WHERE "email" = $1 RETURNING "id"`, [email]));
    if (!id) throw new Error("There is no admin with this email.");
  }
  await client.query(`DELETE FROM "AdminSession" WHERE "userId" = $1`, [id]);
  await client.query("COMMIT");
  console.log(action === "add" ? `Admin ${email} in ${hostname}. Password, shown only once: ${password}` : `Admin ${email} is switched off in ${hostname}.`);
} catch (e) {
  await client.query("ROLLBACK");
  throw e;
} finally {
  await client.end();
}
```

- [ ] **`lib/admin/log.ts`:** `addLog(admin, action, targetId, reason?, tx = db())` makes one row. `listLog(page)` reads 50. Export no update or delete.
- [ ] **`lib/admin/shared.ts`:** types for the answers (`AdminOverview`, `AdminLearnerRow`, `AdminLearnerList`, `AdminLearner`, `AdminMessageList`, `AdminLogList`), `PAGE_SIZE = 25`, and `reasonSchema` (zod: trimmed, 3 to 300 characters). No `server-only` here: the screens import it too. Dates are ISO strings.
- [ ] **Route:** `app/api/admin/log/route.ts`, built like `me`.

**Test:** `tests/integration/admin.test.mjs`. Start with this file. **Add every new admin handler to `HANDLERS` in the later steps**, so the 401 test covers it. Sign in with `enter()` for the other tests.

```js
// The admin sign-in and every /api/admin route
import { call, db, learner, load, reset, route, signIn } from "../helpers/server.mjs";
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { hashPassword } from "better-auth/crypto";

process.env.ADMIN_AUTH_SECRET = "test-admin-secret-1234567890-abcdefgh";
const session = await route("admin/session"), me = await route("admin/me");
const { adminAuth } = await load("lib/admin/auth.ts");

const PASSWORD = "right-password-1234567890", HASH = await hashPassword(PASSWORD); // slow on purpose, so only once
let net = 0;
const admin = (email = "boss@example.com", more = {}) => db.adminUser.create({ data: {
  id: `id-${email}`, name: email, email, role: "admin", ...more,
  accounts: { create: { id: `acc-${email}`, accountId: `id-${email}`, providerId: "credential", password: HASH } },
} });
const login = (json, ip = `10.0.0.${++net}`) => call(session.PUT, { method: "PUT", json, headers: { "x-forwarded-for": ip } });
const cookieOf = (r) => r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
/** Signs in and returns the headers for later requests */
const enter = async (email = "boss@example.com") => { const r = await login({ email, password: PASSWORD }); assert.equal(r.status, 200, r.text); return { cookie: cookieOf(r) }; };

/** Every admin handler except /session. Add each new one here. */
const HANDLERS = { "GET me": me.GET };

beforeEach(reset);

test("the right password opens the panel, also with capitals in the email", async () => {
  await admin();
  const r = await login({ email: " Boss@Example.com ", password: PASSWORD });
  assert.equal(r.status, 200); assert.deepEqual(r.body, { email: "boss@example.com" });
  const set = r.headers.getSetCookie().join("\n");
  assert.match(set, /^__Secure-obhash-admin\.session_token=/m);
  assert.match(set, /HttpOnly/i); assert.match(set, /Secure/); assert.match(set, /SameSite=Strict/i); assert.match(set, /Max-Age=28800/);
  assert.deepEqual((await call(me.GET, { headers: { cookie: cookieOf(r) } })).body, { email: "boss@example.com" });
});

test("wrong password, unknown email and a switched-off admin look the same", async () => {
  await admin(); await admin("off@example.com", { banned: true });
  for (const json of [{ email: "boss@example.com", password: "wrong" }, { email: "nobody@example.com", password: PASSWORD }, { email: "off@example.com", password: PASSWORD }, {}]) {
    const r = await login(json);
    assert.equal(r.status, 401); assert.deepEqual(r.body, { error: "Wrong email or password." }); assert.deepEqual(r.headers.getSetCookie(), []);
  }
  assert.equal(await db.adminSession.count(), 0);
});

test("the 11th try in a minute from one address is refused", async () => {
  for (let i = 0; i < 10; i++) assert.equal((await login({ email: "a@example.com", password: "x" }, "9.9.9.9")).status, 401);
  assert.equal((await login({ email: "a@example.com", password: "x" }, "9.9.9.9")).status, 429);
});

test("only the role admin counts", async () => {
  await admin("none@example.com", { role: null }); await admin("user@example.com", { role: "user" });
  for (const email of ["none@example.com", "user@example.com"]) assert.equal((await call(me.GET, { headers: await enter(email) })).status, 401);
});

test("every route refuses strangers, learners, and ended or false sessions", async () => {
  await admin(); await learner("me"); signIn("me", "Nadia"); // signed in with Google
  const out = await enter(); assert.equal((await call(session.DELETE, { method: "DELETE", headers: out })).status, 200);
  const old = await enter(); await db.adminSession.updateMany({ data: { expiresAt: new Date(0) } });
  const row = await db.adminSession.findFirst();
  const unsigned = { cookie: `__Secure-obhash-admin.session_token=${row.token}` };
  await db.adminSession.deleteMany(); const off = await enter(); await db.adminUser.updateMany({ data: { banned: true } });
  for (const [name, handler] of Object.entries(HANDLERS)) for (const headers of [{}, out, old, unsigned, off, { cookie: "__Secure-obhash-admin.session_token=made.up" }]) {
    const r = await call(handler, { headers, params: { id: "00000000-0000-7000-8000-000000000000" } });
    assert.equal(r.status, 401, name); assert.deepEqual(r.body, { error: "Sign in first." }); assert.equal(r.headers.get("cache-control"), "private, no-store");
  }
});

test("a password is the only way in: no sign-up, no Google", async () => {
  const { api, options } = adminAuth();
  assert.equal(options.socialProviders, undefined);
  await assert.rejects(api.signUpEmail({ body: { email: "new@example.com", password: PASSWORD, name: "New" } }));
  await assert.rejects(api.signInSocial({ body: { provider: "google" } }));
  assert.equal(await db.adminUser.count(), 0);
});
```

## Step 2: Blocking works everywhere

A blocked learner can't use the app. They can still download or delete their own data, as with a closed account.

- [ ] **`lib/profile/server.ts`:** add `accountState(authUserId): Promise<"open" | "closed" | "blocked">`. Blocked wins over closed. Keep `isClosed`, because `closeAccount` uses it.
- [ ] Add the check in each of these places. The text for learners is `This account is blocked. Contact us if you think this is a mistake.`

| File | Change |
|---|---|
| [lib/profile/access.ts](../../../lib/profile/access.ts), `requireLearner` | Select `blockedAt`, answer 403 |
| [lib/assessment/session.ts](../../../lib/assessment/session.ts), `learnerId` | Select `blockedAt`, throw `HttpError(403, …)` |
| [lib/agent/access.ts](../../../lib/agent/access.ts), `admit` | Select `blockedAt`, return `"This OBHASH account is blocked."` |
| [lib/reminders/server.ts](../../../lib/reminders/server.ts), `sendDueReminders` | Select `blockedAt`, skip as for a closed account |
| [lib/uplift/public.ts](../../../lib/uplift/public.ts), `readPublicResult` | Add `blockedAt: null` to the `learner` filter |
| [app/api/profile/route.ts](../../../app/api/profile/route.ts), `GET` | Use `accountState`. For closed or blocked, send today's closed answer plus `blocked: true` or `false` |
| The same file, `PUT` | 403 with `closed: true`, plus `blocked: true` when blocked. `closed` stops the browser from trying again |

- [ ] **`lib/profile/sync.ts`:** add `blocked: boolean` to `useProfileSync`, false at the start. Set it from the answer in both places that set `closed: true`, and back to false where `closed` is reset.
- [ ] **`components/auth/closed-account.tsx`:** when `blocked`, show the heading "Your account is blocked", a text with a link to `/contact`, and no "Reopen" button. Download, delete and sign out stay.

**Test:** with `blockedAt` set, one route that uses `requireLearner` and one that uses `learnerId` give 403. `GET /api/profile` says `blocked: true` and sends no profile. `PUT /api/profile` changes nothing. `DELETE /api/account/close` does not unblock. The export still works. A due reminder is skipped.

## Step 3: Learner list and details

- [ ] **`lib/admin/emails.ts`:** emails are not in our tables. Neon Auth keeps them in `neon_auth."user"`. Prisma does not manage that table, so read it with `$queryRaw`, and **never write to it**.

```ts
import "server-only";
import { Prisma } from "@/lib/generated/prisma/client";
import { db } from "@/lib/prisma";

/** Emails by Neon Auth user id. Null when the auth table can't be read: the page then says so, and still works. */
export async function emailsOf(ids: string[]): Promise<Map<string, string> | null> {
  if (!ids.length) return new Map();
  try {
    const rows = await db().$queryRaw<{ id: string; email: string }[]>`
      SELECT "id"::text AS "id", "email" FROM neon_auth."user" WHERE "id"::text IN (${Prisma.join(ids)})`;
    return new Map(rows.map((r) => [r.id, r.email]));
  } catch (e) {
    console.error("[admin] emails:", (e as Error).name, (e as { code?: string }).code ?? "");
    return null;
  }
}

/** User ids whose email contains the text, at most 200. Null when the auth table can't be read. */
export async function idsByEmail(text: string): Promise<string[] | null> {
  try {
    const rows = await db().$queryRaw<{ id: string }[]>`
      SELECT "id"::text AS "id" FROM neon_auth."user" WHERE position(lower(${text}) in lower("email")) > 0 LIMIT 200`;
    return rows.map((r) => r.id);
  } catch (e) {
    console.error("[admin] email search:", (e as Error).name, (e as { code?: string }).code ?? "");
    return null;
  }
}
```

- [ ] **`lib/admin/learners.ts`, `listLearners({ q, state, page })`**
  - Search: `name` contains `q` (`mode: "insensitive"`), or `authUserId` is in `idsByEmail(q)`.
  - States: `blocked` = `blockedAt` set. `closed` = `deletionRequestedAt` set and not blocked. `active` = neither.
  - Order by `createdAt` descending, then `id`, so pages don't overlap.
  - Read role titles in one query with the ids of the page, and show them through `shownTitle()` from [shared.ts](../../../lib/roles/shared.ts).
  - Answer: `{ rows, total, page, pages, emailsAvailable }`. Rows hold no `authUserId`.
- [ ] **The same file, `readLearner(id)`**
  - Use `select` with named fields everywhere. **Never use `include` or return a whole row**: that is how private fields leak.
  - Tests: role title, form, date, score, window changes, pastes. Also unfinished sessions (role, form, start, `submittedAt`, `marking`), the newest 20.
  - Uplift: only `scorePct` from `before` and `after`, and the date.
  - Learning: count of `doneAt` set, sum of `seconds` as minutes.
  - Interviews: role title, mode, score, start, finish. The newest 20.
  - Yes or no: CV read (`cvConsent`), CV file kept, reminders on. Work out "file kept" on the server and send only the boolean.
  - Skills: names from `Skill`, by id. There is no relation, so make a second query. If a name is missing, show the id.
- [ ] **Routes:** `GET` for the list and for one learner. Check the id with `z.uuid()`, and answer 404 for a wrong shape too.
- [ ] Opening a learner adds a `view` row to the log, unless the same admin already has one for this learner in the last 15 minutes.

**Test:** the in-memory database has no `neon_auth`. First test the list without it: names still show and `emailsAvailable` is false. Then make it in the test:

```js
await db.$executeRawUnsafe(`CREATE SCHEMA IF NOT EXISTS neon_auth`);
await db.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS neon_auth."user" ("id" uuid PRIMARY KEY, "email" text NOT NULL)`);
```

`reset()` empties only the `public` tables, so delete the rows of this table yourself, and drop the schema after the test.

- Search finds a learner by part of the name and by part of the email. `%` and `_` in the search are normal characters.
- Page 2 repeats nobody from page 1. Each state filter gives the right people.
- **Leak test:** make a learner with marker texts such as `SECRET-CV`, `SECRET-ANSWER`, `SECRET-EVIDENCE`, `SECRET-REFLECTION` and `SECRET-TURN` in every private field from the table above. No marker, and no `authUserId`, may appear in the text of any admin answer.

## Step 4: Block and delete

- [ ] **`setBlocked(admin, id, blocked, reason)`:** in one transaction, change `blockedAt` and add the log row. Blocking twice keeps the first date and adds no second row.
  - Add `updatedAt: row.updatedAt` to the update, as `setAiTextChoice` in [server.ts](../../../lib/profile/server.ts) does. Otherwise the profile version changes, and the learner's open page counts as out of date.
- [ ] **`deleteLearner(admin, id, reason)`**, in this order:
  1. Log `delete_started` with the reason
  2. `deleteCvFiles(authUserId, await savedCvPath(authUserId))`. If it fails, answer 502 and stop, so nothing else is deleted
  3. `deleteProfile(authUserId)`
  4. Log `delete_done`

  Use these existing functions. Don't write a new delete: `deleteProfile` also erases saved chats, and lists those in BigQuery for the daily job.
- [ ] Routes as in the table. Read the body with `readJson`, check it with zod.

**Test:** blocking logs the admin, the id and the reason. Another learner stays unchanged. Deleting removes the profile, its rows and the CV files. When storage is down (`blob.fail = true`), the profile is still there and there is no `delete_done`. An empty reason gives 400 and changes nothing.

## Step 5: Overview and messages

- [ ] **`lib/admin/overview.ts`:** counts with `Promise.all`. For the top roles use `groupBy` on `targetRoleId`, and leave out groups below 10.
- [ ] **`lib/admin/messages.ts`:** list, and set or clear `handledAt`, with a log row in the same transaction. Order: waiting first, then newest.
- [ ] Both routes.

**Test:** the counts are right with a small set. A role with 9 learners is left out, one with 10 is shown. Marking a message sets the date, and undoing clears it.

## Step 6: Screens

Data flow: view, then hook in `store/queries/admin.ts`, then function in `store/api/admin.ts`, then route. Copy [agent.ts](../../../store/queries/agent.ts) and [portfolio.ts](../../../store/api/portfolio.ts). Add the keys to [keys.ts](../../../store/queries/keys.ts), all starting with `"admin"`. The default `staleTime` is 5 minutes, so set 0 for admin queries.

```
app/admin/layout.tsx                 metadata: title "Admin", robots: { index: false }. Renders AdminShell inside Suspense
app/admin/sign-in/page.tsx           + view.tsx
app/admin/page.tsx                   + view.tsx
app/admin/learners/page.tsx          + view.tsx
app/admin/learners/[id]/page.tsx     + view.tsx
app/admin/messages/page.tsx          + view.tsx
app/admin/log/page.tsx               + view.tsx
components/admin/admin-shell.tsx     check, menu, sign out
components/admin/pager.tsx           "Page 2 of 7", previous and next
components/admin/reason-dialog.tsx   a dialog with a required reason
```

- [ ] **Pages** look like [reminders/page.tsx](../../../app/(learner)/reminders/page.tsx): `metadata`, `export const instant = false`, and `<View />`. For `[id]`, copy how [roles/[id]](../../../app/(learner)/roles/[id]/page.tsx) reads its id.
- [ ] **`AdminShell`** calls `GET /api/admin/me`. While it loads: "Loading…" and nothing else. On 401, here or from any later admin request: go to `/admin/sign-in` with `router.replace`. On another error: a message with "Try again". Only when it succeeds: the menu and the page. On `/admin/sign-in` it shows only the page and asks for nothing.
  - **Don't check the session in the layout.** The browser tests fake `/api` only, so a check there can't be tested. It is safe, because the pages hold no data: every number comes from a route that makes its own check.
  - Menu: Overview, Learners, Messages, Log, and the admin's email with "Sign out": `DELETE /api/admin/session`, then remove all admin queries from the cache and go to `/admin/sign-in`. Don't use `leaveAccount()`: that is for learners, and clears their data in this browser. Copy the sidebar, the phone menu and `aria-current` from [learner-shell.tsx](../../../components/app/learner-shell.tsx). Leave out the assistant, the phases and the grey effect.
- [ ] **Sign-in page:** a real `<form>` with labels, `type="email"` with `autoComplete="username"`, and `type="password"` with `autoComplete="current-password"`. Pasting must work. Show the error with `role="alert"`, keep the email and empty the password. After success: clear the admin queries and go to `/admin`. Someone who is already signed in may simply sign in again.
- [ ] **Use what exists:** `PageHeader` and `Stat` from `ui-bits.tsx`, and `Table`, `Badge`, `Button`, `Input`, `Select`, `Label`, `Textarea`, `Dialog` from `components/ui`.
- [ ] **Learner list:** the search waits 300 ms after typing. Search, filter and page are in the address (`?q=&state=&page=`), so "back" works. A new search starts at page 1. `useSearchParams` needs a `<Suspense>` around it. When `emailsAvailable` is false, say "Emails can't be shown right now. Search finds names only."
- [ ] **Learner page:** each section says so when it is empty, such as "No tests yet". Don't hide it.
- [ ] **Block and delete:** both use `ReasonDialog`. The button works only with 3 or more characters, and once.
  - Under the reason field: "Don't write names or private details here. The log is kept after the data is deleted."
  - Delete also asks the admin to type `DELETE`, and says: "This can't be undone. The sign-in account and contact messages stay. Write down the email first if you also have to remove those by hand."
  - After a delete, go to `/admin/learners`.
- [ ] **Accessibility (WCAG 2.1 AA):** one `h1` on each page, a label for every field, `role="status"` for loading, `role="alert"` for errors, and never colour alone for a state. The dialogs must work with the keyboard.
- [ ] Show learner text only as text. Never use `dangerouslySetInnerHTML`.
- [ ] Don't link to `/admin` from the learner app, and don't add it to `robots.ts` or the sitemap.

**Browser test** `tests/e2e/admin.spec.ts`, with `api.on(...)` from [fixtures.ts](../../../tests/e2e/fixtures.ts):

- With `me` = 401, `/admin/learners` goes to the sign-in page and asks for no other admin data.
- A wrong password shows the error. The right one opens `/admin`.
- An admin searches, opens a learner, and blocks them with a reason. The request holds the reason.
- Delete stays off until `DELETE` is typed.

The owner runs it, because it needs their dev server.

## Step 7: Documents

- [ ] [privacy page](../../../app/privacy/page.tsx), "Who can see your results": say that our team can see account details, progress and scores in an admin panel, that this panel does not show CVs, answers or chats, and that each opened account is logged. Keep the sentence about people who run the database: it is still true.
- [ ] [s2-gdpr.md](../../compliance/s2-gdpr.md): rows for `AdminUser`, `AdminAccount`, `AdminSession`, `AdminLog` and `blockedAt`. Say that `AdminLog` is not in the export, and has no time limit yet.
- [ ] [s5-owasp-asvs.md](../../compliance/s5-owasp-asvs.md): V6.1.1, V6.2.1 to V6.2.8, V6.3.1, V6.4.1 and V7.2.1 to V7.4.2 say or assume that there are no passwords and only Neon sessions, and V6.3.2 and V8.2.1 that there is no admin role. Check each one again for the admin login. Be honest about what is missing: no second sign-in step, and no page to change a password (V6.2.2).
- [ ] [feature-flows.md](../../product/feature-flows.md): the `/admin/users` row is now `/admin/learners`, and also shows scores and progress. The rules "Everyone else sees 'Page not found'" and "Admins can add others" change too: there is a sign-in page, and only the owner adds admins. Mark what is built.
- [ ] [requirements.md](../../product/requirements.md) FR-25, [input-rules.md](../../technical/input-rules.md), [database-schema.md](../../technical/database-schema.md), [testing.md](../../technical/testing.md), [init.md](init.md) and [docs/init.md](../../init.md).

## Release, by the owner

1. **Check the auth table** in the Neon SQL editor. This plan expects `id` and `email`, which was not checked on the live database:

   ```sql
   select column_name, data_type from information_schema.columns where table_schema = 'neon_auth' and table_name = 'user';
   ```

2. Make a Neon backup branch.
3. Run `npm run db:deploy` **before** the new code goes live. The new code reads `blockedAt` on almost every learner request, so without the column the app fails for everyone. This also runs the waiting agent access migration.
4. Set `ADMIN_AUTH_SECRET` on Vercel (`openssl rand -base64 32`), check that `NEXT_PUBLIC_SITE_URL` is the real address, and deploy.
5. Make each admin, and save the password in a password manager. It is shown only once:

   ```
   node scripts/admin-user.mjs add name@example.com --confirm-production
   ```

6. Open `/admin/sign-in`. Test block and delete on a spare learner account only.

To remove an admin: the same command with `disable` instead of `add`. It works at once, without a deploy.

## Known limits

- A blocked learner can delete their data and sign up again. Stopping this means keeping an ID after deletion, which needs a privacy decision.
- Deleting leaves the sign-in account and the contact messages, as the learner's own delete does today. See [S2](../../compliance/s2-gdpr.md#deleting-an-account).
- All admins have the same rights.
- **The password is the only protection.** There is no second step, so a stolen password opens every learner's details. Better Auth has a `twoFactor` plugin for authenticator app codes: the best next addition.

## Decisions for the owner

The plan uses the recommended answers.

1. **May admins see scores and progress?** Recommended: yes. The first admin rules allowed only name, email, dates and target role, which is too little to manage learners.
2. **May admins read CVs, answers or chats?** Recommended: no. It breaks today's admin rules, and it would need a new privacy text and a lawyer's check.
3. **Who makes admins?** Recommended: only the owner, with the script. A page to add admins or change a password can come later.
4. **How long do we keep the log?** Recommended: 24 months, deleted by a daily job later.

## Done when

- [ ] Every admin route except sign-in and sign-out gives 401 without an admin session, and a test runs over all of them
- [ ] A Google sign-in opens nothing in `/admin`, and an account without the role `admin` opens nothing either
- [ ] Signing out or disabling an admin ends the session at once
- [ ] The leak test passes for every admin answer
- [ ] A blocked learner is stopped in every place in step 2
- [ ] Deleting removes the same data as the learner's own "Delete my CV and data"
- [ ] Every opened learner, block, delete and answered message is in the log
- [ ] `npm run check:types`, `npm run lint` and `npm test` pass, and the owner ran the browser tests
- [ ] The documents in step 7 are updated
