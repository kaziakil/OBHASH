/** Today where the learner is, as YYYY-MM-DD. The UTC day can be a day off. */
export function today(): string {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}
