"use client";

import { Analytics } from "@vercel/analytics/next";

const SHARED_RESULT = /\/verify\/(?!example(?:[/?#]|$))[^/?#]/;

/** Visit statistics. Shared results are not counted: their address is all it takes to open them, so it must not be sent on. */
export function VisitStatistics() {
  return <Analytics beforeSend={(event) => (SHARED_RESULT.test(event.url) ? null : event)} />;
}
