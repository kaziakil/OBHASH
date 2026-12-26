// Learners' own AI apps: /api/mcp, its sign-in details and /api/agent-connections. The tokens are really signed and really checked;
// only the network to Neon Auth is replaced. The most important rule: an app gets the data of the learner in the token, and nobody else's.
import assert from "node:assert/strict";
import { beforeEach, test } from "node:test";
import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { call, db, learner, load, reset, role, route, runLater, setFetch, signIn } from "../helpers/server.mjs";

const ISSUER = "https://auth.test/neondb/auth", ADDRESS = "http://localhost:3000/api/mcp";
const APP = "https://claude.example/client.json", OTHER_APP = "https://other.example/client.json", ROLE = "junior-data-analyst";
const ALL = ["readiness", "skills", "uplift", "path"], PERSONAL = ["read_readiness", "read_skills", "read_uplift", "read_path"];
const keys = await generateKeyPair("EdDSA"), wrongKeys = await generateKeyPair("EdDSA");
const jwk = { ...(await exportJWK(keys.publicKey)), kid: "1", alg: "EdDSA" };

const { POST: mcp, GET: mcpGet } = await route("mcp");
const { GET: list, PUT: allow, PATCH: change } = await route("agent-connections");
const { GET: details } = await load("app/.well-known/oauth-protected-resource/[[...path]]/route.ts");

const token = (sub, { client = APP, iss = ISSUER, aud = ADDRESS, exp = "1h", key = keys.privateKey, ...claims } = {}) =>
  new SignJWT({ ...(client && { client_id: client }), scope: "openid", ...claims }).setProtectedHeader({ alg: "EdDSA", kid: "1" })
    .setIssuer(iss).setAudience(aud).setIssuedAt().setExpirationTime(exp).setSubject(sub).sign(key);
const send = async (bearer, message, headers = {}) => call(mcp, { json: { jsonrpc: "2.0", id: 1, ...message }, headers: { accept: "application/json, text/event-stream", ...(bearer && { authorization: `Bearer ${bearer}` }), ...headers } });
/** One tool call: { ok, text, data } */
async function ask(bearer, name, args = {}, headers) {
  const { status, body, text } = await send(bearer, { method: "tools/call", params: { name, arguments: args } }, headers);
  assert.equal(status, 200, text);
  const said = body.result.content[0].text;
  return { ok: !body.result.isError, text: said, data: body.result.isError ? null : JSON.parse(said) };
}

/** A learner with results that carry their own marks, so any mix-up shows */
async function person(id, score, data = {}) {
  const p = await learner(id, { name: `NAME-${id}`, targetRoleId: ROLE, cvProfile: { headline: `CV-${id}` }, ...data });
  await db.learnerSkill.create({ data: { learnerId: p.id, skillId: "sql", confidence: "high", evidence: `EVIDENCE-${id}`, position: 0 } });
  const test = (takenAt, scorePct) => ({ takenAt, scorePct, bySkill: { sql: scorePct, excel: scorePct }, integrity: { tabSwitches: 0, pastes: 0 } });
  await db.testResult.create({ data: { learnerId: p.id, roleId: ROLE, form: "A", ...test(new Date("2026-12-01"), score), answers: { q: `ANSWER-${id}` }, scoringVersion: 3 } });
  await db.upliftReport.create({ data: { learnerId: p.id, roleId: ROLE, before: test("2026-12-01", score), after: test("2026-12-20", score + 1), cvMatchPct: 50, scoringVersion: 3, displayName: `SHOWN-${id}` } });
  const lesson = await db.lesson.create({ data: { skillId: "sql", position: score, kind: "learn", title: `Lesson of ${id}`, why: "", body: "BODY", minutes: 5, status: "hidden" } });
  await db.lessonProgress.create({ data: { learnerId: p.id, lessonId: lesson.id, doneAt: new Date(), reflection: `REFLECTION-${id}` } });
  return p;
}
const allowFor = async (id, permissions = ALL, clientId = APP) => { signIn(id); const r = await call(allow, { json: { clientId, appName: "Claude", permissions } }); signIn(null); return r; };

beforeEach(async () => {
  await reset();
  Object.assign(process.env, { AGENT_ACCESS: "on", NEON_AUTH_BASE_URL: ISSUER });
  setFetch((url) => url.endsWith("/jwks.json") ? Response.json({ keys: [jwk] })
    : url.startsWith(`${ISSUER}/.well-known/`) ? Response.json({ issuer: ISSUER, jwks_uri: `${ISSUER}/.well-known/jwks.json` }) : assert.fail(`Unexpected request: ${url}`));
  await role(ROLE, ["sql", "excel", "python", "statistics", "dashboards"]); // enough skills for a learning path
});

test("two learners with the same app each get only their own data, one after the other and at the same moment", async () => {
  await person("amina", 31); await person("bilal", 62);
  await allowFor("amina"); await allowFor("bilal");
  const [a, b] = [await token("amina"), await token("bilal")];
  const check = (id, other, score, results) => {
    const [ready, skills, uplift, path] = results.map((r) => { assert.ok(r.ok, r.text); assert.ok(!r.text.includes(other), r.text); return r.data; });
    assert.equal(ready.testScorePercent, score);
    assert.equal(skills.skills.find((s) => s.skill === "sql").testScorePercent, score);
    assert.deepEqual([uplift.before.scorePercent, uplift.after.scorePercent], [score, score + 1]);
    assert.deepEqual(path.lessons.map((l) => l.title), [`Lesson of ${id}`]);
  };
  const all = (t) => Promise.all(PERSONAL.map((name) => ask(t, name)));
  check("amina", "bilal", 31, await all(a));
  check("bilal", "amina", 62, await all(b));
  const [again, other] = await Promise.all([all(a), all(b)]);
  check("amina", "bilal", 31, again); check("bilal", "amina", 62, other);
});

test("an app can't ask for another learner, whatever it sends", async () => {
  await person("amina", 31); const bilal = await person("bilal", 62);
  await allowFor("amina"); await allowFor("bilal");
  signIn("bilal"); // even a cookie of someone else must not matter
  const args = Object.fromEntries(["user", "userId", "authUserId", "learnerId", "sub", "email", "id"].map((k) => [k, k === "learnerId" ? bilal.id : "bilal"]));
  for (const name of PERSONAL) {
    const r = await ask(await token("amina", { learnerId: bilal.id }), name, args, { "x-user-id": "bilal", cookie: "session=bilal", "mcp-session-id": "bilal" });
    assert.ok(r.ok && !r.text.includes("bilal") && !r.text.includes("62"), r.text);
  }
  const { body } = await send(await token("amina"), { method: "tools/list" });
  assert.deepEqual(body.result.tools.map((t) => t.name).sort(), ["list_roles", ...PERSONAL].sort());
  for (const t of body.result.tools) {
    assert.deepEqual(Object.keys(t.inputSchema.properties ?? {}), t.name === "list_roles" ? ["search"] : [], t.name);
    assert.deepEqual([t.annotations.readOnlyHint, t.annotations.destructiveHint, t.annotations.openWorldHint], [true, false, false]);
  }
});

test("one learner's yes counts only for them and only for that app", async () => {
  await person("amina", 31); await person("bilal", 62);
  await allowFor("amina");
  for (const t of [await token("bilal"), await token("amina", { client: OTHER_APP }), await token("amina", { client: null }), await token("nobody")])
    for (const name of ["list_roles", ...PERSONAL]) assert.equal((await ask(t, name)).ok, false);
  assert.equal(await db.agentCall.count(), 0);
});

test("a false, ended or foreign token gets 401 and no data", async () => {
  await person("amina", 31); await allowFor("amina");
  const good = await token("amina"), [head, , sign] = good.split(".");
  const changed = Buffer.from(JSON.stringify({ sub: "amina", client_id: APP, iss: ISSUER, aud: ADDRESS, exp: 9e9 })).toString("base64url");
  const none = `${Buffer.from('{"alg":"none"}').toString("base64url")}.${changed}.`;
  const bad = { missing: null, text: "obh_made_up", changed: `${head}.${changed}.${sign}`, none,
    key: await token("amina", { key: wrongKeys.privateKey }), ended: await token("amina", { exp: Math.floor(Date.now() / 1000) - 60 }),
    branch: await token("amina", { iss: "https://other-branch.test/neondb/auth" }), address: await token("amina", { aud: "https://elsewhere.test/api/mcp" }) };
  for (const [what, t] of Object.entries(bad)) {
    const { status, headers, text } = await send(t, { method: "tools/call", params: { name: "read_readiness", arguments: {} } });
    assert.equal(status, 401, what);
    assert.match(headers.get("www-authenticate"), /resource_metadata="http:\/\/localhost:3000\/\.well-known\/oauth-protected-resource\/api\/mcp"/);
    assert.match(headers.get("cache-control"), /no-store/);
    assert.ok(!text.includes("31"), what);
  }
});

test("a permission that was not given is refused and shown in the calls", async () => {
  await person("amina", 31); await allowFor("amina", ["readiness"]);
  const t = await token("amina");
  assert.ok((await ask(t, "read_readiness")).ok);
  for (const name of ["read_skills", "read_uplift", "read_path"]) assert.equal((await ask(t, name)).ok, false, name);
  signIn("amina");
  const { calls } = (await call(list)).body;
  assert.deepEqual(calls.map((c) => c.result).sort(), ["allowed", "no_permission", "no_permission", "no_permission"]);
});

test("no tool returns a name, CV text, answers, questions or anything a learner wrote", async () => {
  const p = await person("amina", 31); await allowFor("amina");
  await db.learnerSkill.create({ data: { learnerId: p.id, skillId: "WRITTEN-skill", confidence: "check", evidence: "x", position: 1 } });
  for (const name of PERSONAL) {
    const { ok, text } = await ask(await token("amina"), name);
    assert.ok(ok, text);
    if (name === "read_path") assert.match(text, /Lesson of amina/);
    for (const secret of ["NAME-", "SHOWN-", "CV-", "EVIDENCE-", "ANSWER-", "REFLECTION-", "WRITTEN-", "BODY", p.id]) assert.ok(!text.includes(secret), `${name}: ${secret}`);
  }
});

test("the readiness numbers are the ones the screen calculates", async () => {
  await person("amina", 31); await allowFor("amina");
  const { data } = await ask(await token("amina"), "read_readiness");
  // Three core skills (3 points each) and two important ones (2 each), and only SQL is confirmed: 3 of 13 is 23%. 0.4 x 23 + 0.6 x 31 = 27.8
  assert.deepEqual([data.readinessScore, data.skillMatchPercent, data.testScorePercent], [28, 23, 31]);
  assert.deepEqual(data.topGaps.map((g) => [g.skill, g.score]), [["python", 0], ["sql", 31], ["excel", 31]]);
});

test("removing an app works on the next call, and another learner can't switch it", async () => {
  await person("amina", 31); await person("bilal", 62); await allowFor("amina"); await allowFor("bilal");
  const t = await token("amina");
  assert.ok((await ask(t, "read_readiness")).ok);
  signIn("amina");
  const [mine] = (await call(list)).body.connections;
  signIn("bilal");
  assert.equal((await call(change, { json: { id: mine.id, allowed: false } })).status, 404);
  assert.ok(!(await call(list)).text.includes(mine.id));
  assert.equal((await call(list)).body.calls.length, 0);
  signIn("amina");
  assert.equal((await call(change, { json: { id: mine.id, allowed: false } })).body.connections[0].state, "removed");
  assert.equal((await ask(t, "read_readiness")).ok, false);
  assert.ok((await ask(await token("bilal"), "read_readiness")).ok);
  signIn("bilal");
  assert.equal((await call(change, { json: { id: mine.id, allowed: true } })).status, 404);
  signIn("amina");
  await call(change, { json: { id: mine.id, allowed: true } });
  assert.ok((await ask(t, "read_readiness")).ok);
});

test("closing the account removes its apps for good; an account without a confirmed age is refused", async () => {
  await person("amina", 31); await person("bilal", 62); await allowFor("amina"); await allowFor("bilal");
  const t = await token("amina"), { closeAccount, reopenAccount, deleteProfile } = await load("lib/profile/server.ts");
  await closeAccount("amina");
  assert.equal((await ask(t, "read_readiness")).ok, false);
  await reopenAccount("amina");
  assert.equal((await ask(t, "read_readiness")).ok, false);
  assert.ok((await ask(await token("bilal"), "read_readiness")).ok);
  await db.learnerProfile.update({ where: { authUserId: "bilal" }, data: { ageConfirmedAt: null } });
  assert.equal((await ask(await token("bilal"), "read_readiness")).ok, false);
  await deleteProfile("amina"); await deleteProfile("bilal");
  assert.deepEqual([await db.agentConnection.count(), await db.agentCall.count()], [0, 0]);
});

test("every tool refuses while the learner has a test open", async () => {
  const p = await person("amina", 31); await person("bilal", 62); await allowFor("amina"); await allowFor("bilal");
  await db.testSession.create({ data: { learnerId: p.id, roleId: ROLE, form: "A", deadline: new Date(Date.now() + 600_000), questionIds: [] } });
  for (const name of ["list_roles", ...PERSONAL]) assert.equal((await ask(await token("amina"), name)).ok, false, name);
  assert.ok((await ask(await token("bilal"), "read_readiness")).ok);
});

test("the 31st call in a minute is refused, over all apps of one learner, and others are not held up", async () => {
  await person("amina", 31); await person("bilal", 62); await allowFor("amina"); await allowFor("amina", ALL, OTHER_APP); await allowFor("bilal");
  const [one, two] = [await token("amina"), await token("amina", { client: OTHER_APP })];
  const results = await Promise.all(Array.from({ length: 31 }, (_, i) => ask(i % 2 ? one : two, "list_roles", { search: "data" })));
  assert.equal(results.filter((r) => r.ok).length, 30);
  assert.ok((await ask(await token("bilal"), "list_roles")).ok);
});

test("an app that was not used for 90 days has to be allowed again, and old calls are deleted", async () => {
  await person("amina", 31); await allowFor("amina");
  const t = await token("amina"), old = new Date(Date.now() - 91 * 86_400_000);
  await ask(t, "read_readiness");
  await db.agentConnection.updateMany({ data: { allowedAt: old, lastUsedAt: old } });
  assert.equal((await ask(t, "read_readiness")).ok, false);
  await db.agentCall.updateMany({ data: { at: old } });
  await (await load("lib/agent/access.ts")).clearOldCalls();
  assert.equal(await db.agentCall.count(), 0);
});

test("a token can't manage connections, and wrong input or a visitor is refused", async () => {
  await person("amina", 31);
  const good = { clientId: APP, appName: "Claude", permissions: ["skills"] };
  assert.equal((await call(allow, { json: good, headers: { authorization: `Bearer ${await token("amina")}` } })).status, 401);
  signIn("amina");
  for (const json of [{}, { ...good, clientId: "" }, { ...good, permissions: ["cv"] }, { ...good, permissions: "skills" }]) assert.equal((await call(allow, { json })).status, 400);
  assert.equal(await db.agentConnection.count(), 0);
  await call(allow, { json: { ...good, appName: "Cla\u202Eude\n\n", permissions: ["skills", "skills"] } });
  const saved = await db.agentConnection.findFirstOrThrow();
  assert.deepEqual([saved.appName, saved.permissions], ["Cla ude", ["skills"]]);
});

test("reading the path starts no lesson writing, so an app can't use up our AI", async () => {
  await person("amina", 31); await allowFor("amina");
  assert.ok((await ask(await token("amina"), "read_path")).ok);
  await runLater(); // any request to AI is an error in tests
  assert.equal(await db.lessonPrep.count(), 0);
});

test("a problem in the database is not told to the app", async () => {
  await person("amina", 31); await allowFor("amina");
  await db.testResult.updateMany({ data: { takenAt: new Date() } });
  await db.$executeRawUnsafe(`ALTER TABLE "RoleSkill" RENAME TO "Gone"`);
  try {
    const r = await ask(await token("amina"), "read_readiness");
    assert.deepEqual([r.ok, r.text], [false, "OBHASH could not read this now. Try again later."]);
  } finally { await db.$executeRawUnsafe(`ALTER TABLE "Gone" RENAME TO "RoleSkill"`); }
});

test("the sign-in details name our address and Neon, and everything is off without the setting", async () => {
  const at = (path) => details(new Request(`http://localhost:3000/.well-known/oauth-protected-resource${path}`));
  assert.deepEqual(await (await at("/api/mcp")).json(), { resource: ADDRESS, authorization_servers: [ISSUER], scopes_supported: ["openid", "offline_access"] });
  assert.equal((await at("/other")).status, 404);
  assert.equal((await call(mcpGet, { headers: { authorization: `Bearer ${await token("amina")}` } })).status, 405);
  process.env.AGENT_ACCESS = "";
  assert.deepEqual([(await at("/api/mcp")).status, (await send(await token("amina"), { method: "tools/list" })).status, (await call(list)).status], [404, 404, 404]);
});
