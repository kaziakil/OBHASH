// Loads our own TypeScript files in unit tests, without a database, a network or real keys.
// Import this file first, then: const { x } = await load("lib/scoring.ts");
import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import net from "node:net";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const KEEP = /^(PATH|HOME|TMPDIR|TZ|LANG|TERM|FORCE_COLOR|NO_COLOR|NODE_TEST_CONTEXT)$/;
for (const name of Object.keys(process.env)) if (!KEEP.test(name)) delete process.env[name];

const refuse = (what) => () => { throw new Error(`Unit tests may not use the network (${what})`); };
net.Socket.prototype.connect = refuse("socket");
globalThis.fetch = refuse("fetch"); // a test may put its own function here

const ROOT = new URL("../../", import.meta.url);
const isFile = (url) => existsSync(url) && statSync(url).isFile();

const stubs = new Map([
  ["server-only", ""],
  ["next/cache", "export const cacheLife = () => {}; export const cacheTag = () => {};"],
  ["next/server", "export const after = () => {}; export const connection = async () => {};"],
  ["@/lib/prisma", "export const db = () => { throw new Error('Unit tests have no database'); };"],
]);
/** Replaces a module by its import name, such as "@/lib/ai/log", with JavaScript source. Call it before load(). */
export const stub = (name, source) => { stubs.set(name, source); };

registerHooks({
  resolve(name, context, next) {
    if (stubs.has(name)) return { url: `unit-stub:${name}`, format: "module", shortCircuit: true };
    const ours = context.parentURL?.startsWith(ROOT.href) && !context.parentURL.includes("/node_modules/");
    if (ours && /^(@\/|\.)/.test(name)) {
      const base = name.startsWith("@/") ? new URL(name.slice(2), ROOT).href : new URL(name, context.parentURL).href;
      const found = ["", ".ts", ".tsx", "/index.ts"].map((end) => base + end).find((url) => isFile(new URL(url)));
      if (found) return { url: found, shortCircuit: true };
    }
    return next(name, context);
  },
  load(url, context, next) {
    if (url.startsWith("unit-stub:")) return { format: "module", source: stubs.get(url.slice(10)), shortCircuit: true };
    if (!url.startsWith(ROOT.href) || url.includes("/node_modules/")) return next(url, context);
    if (url.endsWith(".json")) return { format: "module", source: `export default ${readFileSync(new URL(url), "utf8")}`, shortCircuit: true };
    if (!/\.tsx?$/.test(url)) return next(url, context);
    const { outputText } = ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      fileName: fileURLToPath(url),
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023, jsx: ts.JsxEmit.ReactJSX, inlineSourceMap: true },
    });
    return { format: "module", source: outputText, shortCircuit: true };
  },
});

/** Loads a file of ours, such as "lib/uplift/name.ts" */
export const load = (path) => import(new URL(path, ROOT).href);
/** Reads a JSON file of ours, such as "data/lessons/junior-data-analyst.json" */
export const json = (path) => JSON.parse(readFileSync(new URL(path, ROOT), "utf8"));
