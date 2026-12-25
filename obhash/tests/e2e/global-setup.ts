import type { FullConfig } from "@playwright/test";

/** Stops early with a clear message, and never runs against a real site. */
export default async function globalSetup(config: FullConfig) {
  const url = new URL(config.projects[0].use.baseURL ?? "http://localhost:3000");
  if (!["localhost", "127.0.0.1"].includes(url.hostname)) throw new Error(`E2E tests run only against a local server, not ${url.hostname}.`);
  const up = await fetch(url, { signal: AbortSignal.timeout(60_000) }).then(() => true, () => false);
  if (!up) throw new Error(`Nothing answers at ${url.origin}. Start the app first: npm run dev`);
}
