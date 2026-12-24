// The sites a lesson link may point to. Also used by scripts/seed-lessons.mjs, so nothing server-only here.
const TRUSTED = ["learn.microsoft.com", "support.microsoft.com", "developer.mozilla.org", "www.freecodecamp.org", "www.khanacademy.org", "docs.python.org", "pandas.pydata.org", "www.postgresql.org", "openstax.org", "owl.purdue.edu", "opentextbc.ca"];

/** https, on the trusted list, and not only a site's home page */
export function trusted(address: string): boolean {
  try {
    const u = new URL(address);
    return u.protocol === "https:" && !u.port && !u.username && TRUSTED.includes(u.hostname) && u.pathname.replace(/\/+$/, "") !== "";
  } catch { return false; }
}
