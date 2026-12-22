import { initBotId } from "botid/client/core";

// Vercel's invisible bot check. Every route listed here must call checkBotId() with the same level, and every route
// that calls checkBotId() must be listed here, or real visitors are treated as bots.
// "basic" is the free level; "deepAnalysis" is paid.
try {
  initBotId({ protect: [{ path: "/api/contact", method: "POST", advancedOptions: { checkLevel: "basic" } }] });
} catch (e) {
  console.error("[botid]", (e as Error).name); // the rest of the site must still load
}
