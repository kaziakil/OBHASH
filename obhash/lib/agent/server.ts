import "server-only";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { admit, type Admitted, type TokenOwner } from "@/lib/agent/access";
import { readPathTitles, readReadiness, readSkills, readUplift } from "@/lib/agent/results";
import type { Permission } from "@/lib/agent/shared";
import { findRoles } from "@/lib/roles/server";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

/**
 * The tools for ONE request of ONE learner. It must be made again for each request and never shared or kept: `owner` is fixed
 * in it. No tool takes a learner, user or account as input, so an app can't ask for someone else.
 */
export function serverFor(owner: TokenOwner): McpServer {
  const server = new McpServer({ name: "obhash", title: "OBHASH SkillBridge", version: "1.0.0" }, {
    instructions: "Read-only access to the OBHASH results of the person who connected this app. Scores come from OBHASH's own tests. Skills marked confirmedByLearner without a test score are the learner's own claim.",
  });

  async function answer(tool: string, permission: Permission | null, read: (who: Admitted) => Promise<unknown>) {
    const say = (text: string, isError = false) => ({ content: [{ type: "text" as const, text }], ...(isError && { isError }) });
    try {
      const who = await admit(owner, tool, permission);
      return typeof who === "string" ? say(who, true) : say(JSON.stringify(await read(who)));
    } catch (e) {
      // The SDK would send the error's own text to the app, and Prisma errors can quote saved values.
      console.error("[mcp]", tool, (e as Error).name, (e as { code?: string }).code ?? "");
      return say("OBHASH could not read this now. Try again later.", true);
    }
  }

  const mine = (tool: string, permission: Permission, title: string, description: string, read: (who: Admitted) => Promise<unknown>) =>
    server.registerTool(tool, { title, description, annotations: READ_ONLY }, () => answer(tool, permission, read));

  server.registerTool("list_roles", {
    title: "Find job roles", description: "Searches the public OBHASH list of job roles. Returns up to 20.",
    inputSchema: { search: z.string().max(80).describe("A job title, such as \"data analyst\". Empty for the main roles.").default("") }, annotations: READ_ONLY,
  }, ({ search }) => answer("list_roles", null, async () => ({ roles: (await findRoles(search)).map((r) => ({ title: r.title, description: r.description })) })));
  mine("read_readiness", "readiness", "Read readiness", "The learner's target role, readiness score with its two parts, top 3 skill gaps and test date.", readReadiness);
  mine("read_skills", "skills", "Read skills", "The learner's skills: which ones they confirmed themselves, and test scores where there are any.", readSkills);
  mine("read_uplift", "uplift", "Read uplift", "The learner's test scores before and after learning, for their target role.", readUplift);
  mine("read_path", "path", "Read learning path", "The titles of the learner's lessons, and which are done.", readPathTitles);
  return server;
}
