import { register } from "node:module";
import { pathToFileURL } from "node:url";

const loaderCode = `
import { existsSync, statSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { resolve as pathResolve } from "node:path";

const rootDir = process.cwd();

function tryResolveTs(fsPath) {
  if (existsSync(fsPath) && statSync(fsPath).isFile()) return fsPath;
  if (existsSync(fsPath + ".ts")) return fsPath + ".ts";
  if (existsSync(fsPath + ".tsx")) return fsPath + ".tsx";
  if (existsSync(pathResolve(fsPath, "index.ts"))) return pathResolve(fsPath, "index.ts");
  return null;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier === "next/headers" || specifier === "next/server" || specifier === "next/cache") {
    return nextResolve(specifier + ".js", context);
  }
  if (specifier.startsWith("@/")) {
    const target = pathResolve(rootDir, "src", specifier.slice(2));
    const resolved = tryResolveTs(target);
    if (resolved) {
      return { shortCircuit: true, url: pathToFileURL(resolved).href };
    }
  }
  if ((specifier.startsWith("./") || specifier.startsWith("../")) && context.parentURL) {
    const parentDir = pathResolve(fileURLToPath(context.parentURL), "..");
    const target = pathResolve(parentDir, specifier);
    const resolved = tryResolveTs(target);
    if (resolved) {
      return { shortCircuit: true, url: pathToFileURL(resolved).href };
    }
  }
  return nextResolve(specifier, context);
}
`;

register(`data:text/javascript;base64,${Buffer.from(loaderCode).toString("base64")}`, pathToFileURL("./"));
