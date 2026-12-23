// Fails when /.well-known/security.txt expires in under 30 days, or in a year or more. Run: npm run check:security-txt
import { EXPIRES } from "../lib/security-txt.ts";

const days = Math.floor((Date.parse(EXPIRES) - Date.now()) / 86_400_000);
const problem =
  Number.isNaN(days) ? `"${EXPIRES}" is not a date.`
  : days < 30 ? `security.txt ${days < 0 ? "has expired" : `expires in ${days} days`} (${EXPIRES}). Check that the contact form works and /security is true, then move EXPIRES in lib/security-txt.ts.`
  : days >= 365 ? `security.txt expires in ${days} days. Keep it under a year ahead.`
  : null;

console.log(problem ?? `security.txt is valid for ${days} more days (${EXPIRES}).`);
process.exitCode = problem ? 1 : 0;
