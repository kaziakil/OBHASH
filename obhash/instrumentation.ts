import type { Instrumentation } from "next";

// Notes each server error that no code of ours caught, so they can be found and counted in the logs on Vercel: its type and the
// route's pattern. Never its message, the real address or the headers, which can hold personal data. No email is sent from here.

const plain = (v: unknown) => (typeof v === "string" && /^\w{1,60}$/.test(v) ? v : "");

export const onRequestError: Instrumentation.onRequestError = (error, _request, context) => {
  try {
    const { name, code } = (error ?? {}) as { name?: unknown; code?: unknown };
    console.error("[unhandled]", plain(name) || "Error", plain(code), context.routeType, context.routePath);
  } catch {
    // a log line must never cause an error of its own
  }
};
