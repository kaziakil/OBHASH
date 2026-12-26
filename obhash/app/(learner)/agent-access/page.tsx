import type { Metadata } from "next";
import { agentAccessOpen } from "@/lib/agent/access";
import { mcpAddress } from "@/lib/agent/token";
import { Connections, NotYet } from "./view";

export const metadata: Metadata = { title: "Agent access" };

// The learner shell shows a loading state until the browser-saved sign-in is read,
// so this page is not part of the instant-navigation shell.
export const instant = false;

export default function Page() {
  return agentAccessOpen() ? <Connections address={mcpAddress()} /> : <NotYet />;
}
