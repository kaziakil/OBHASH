// Runs the skill seed, then the role seed (roles point at skills), passing flags such as --confirm-production to both.
import { execFileSync } from "node:child_process";

for (const script of ["seed-skills.mjs", "seed-roles.mjs"]) {
  execFileSync(process.execPath, [`scripts/${script}`, ...process.argv.slice(2)], { stdio: "inherit" });
}
