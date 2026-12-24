// Runs the skill seed, the role seed (roles point at skills), then the handwritten test, the prepared question sets and the starter lessons, passing flags such as --confirm-production to each.
import { execFileSync } from "node:child_process";

for (const script of ["seed-skills.mjs", "seed-roles.mjs", "seed-tests.mjs", "seed-questions.mjs", "seed-lessons.mjs"]) {
  execFileSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", `scripts/${script}`, ...process.argv.slice(2)], { stdio: "inherit" });
}
