// Finds the parts of a CV ("Education", "Work", "Projects") in its text. A CV pasted from a phone or a web form often has no
// line breaks, and the model then takes every part for a job. Try changes with `npm run check:cv-reading`.
// No "@/" imports, so that script can load this file.
import type { CvProfile } from "../../store/types";

type Part = "work" | "education" | "projects" | "other";
const HEADINGS: [Part, string][] = [
  ["work", "(?:work|professional|job|employment|relevant)(?: (?:experience|history))?|experience|employment|internships?|career history|work and experience"],
  ["education", "education(?:al)?(?: (?:background|qualifications?|history))?|academic (?:background|qualifications?)|qualifications?|studies"],
  ["projects", "(?:(?:academic|personal|class|key|school|university|selected|side) )?projects?|portfolio"],
  ["other", "(?:(?:technical|key|soft|computer|core|other) )?skills|languages?(?: skills)?|certifi(?:cations?|cates?)|courses?|training|awards?|achievements?|activities|volunteer(?:ing| work)?|interests|hobbies|references?|summary|objective|career objective|profile|about(?: me)?|contact"],
];
const ANY = HEADINGS.map(([, h]) => h).join("|");
/** A heading in the middle of a line: after the end of a sentence or a separator, with a capital, and followed by ":" */
const INLINE = new RegExp(`(?<=[.;|•)\\]!?]\\s{0,3}|\\d\\s{1,3})(?=(?:${ANY})\\s*:)`, "gi");
/** A line that starts with a heading, or is one */
const AT_START = HEADINGS.map(([part, h]) => [part, new RegExp(`^[\\s#*•-]*(?:${h})\\s*(?::|[-–—]\\s|$)`, "i")] as const);

/** The CV with every heading on a line of its own start. Text that already has lines stays as it is. */
export const withLines = (text: string): string =>
  text.split("\n").map((line) => line.replace(INLINE, (_, at: number) => (/\p{Lu}/u.test(line[at] ?? "") ? "\n" : ""))).join("\n");

/** The text of each part. What comes before the first heading is "other". */
export function sections(text: string): Record<Part, string> {
  const out: Record<Part, string[]> = { work: [], education: [], projects: [], other: [] };
  let part: Part = "other";
  for (const line of withLines(text).split("\n")) {
    const hit = AT_START.find(([, re]) => re.test(line));
    if (hit) part = hit[0];
    out[part].push(hit ? line.replace(hit[1], "").trim() : line);
  }
  return { work: out.work.join("\n").trim(), education: out.education.join("\n").trim(), projects: out.projects.join("\n").trim(), other: out.other.join("\n").trim() };
}

const flat = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const DEGREE = /\b(diploma|degree|bachelor|master|b\.?\s?sc|m\.?\s?sc|bba|mba|b\.?\s?a|b\.?\s?com|hsc|ssc|a[\s-]?levels?|o[\s-]?levels?|gcse|secondary|certificate|ph\.?d)\b/i;
const YEARS = /\b(?:19|20)\d{2}(?:\s*(?:-|–|—|to|until)\s*(?:(?:19|20)\d{2}|present|now))?\b/i;

/** Corrects what the model took for a job or left out, using the CV's own headings. Changes nothing the CV gives no reason for. */
export function correctHistory<P extends Pick<CvProfile, "experience" | "education">>(profile: P, text: string): P {
  const part = sections(text);
  const work = flat(part.work), projects = flat(part.projects), all = flat(text);
  const notWork = flat(`${part.projects}\n${part.education}`), other = flat(part.other);
  const seen = new Set<string>();
  const experience = profile.experience.flatMap((j) => {
    const title = flat(j.title.replace(/^projects?\s*:\s*/i, "")), company = flat(j.company);
    // Neither the title nor the employer is in the CV: the model made this job up.
    if (!(title && all.includes(title)) && !(company && all.includes(company))) return [];
    // Only the employer is there, and the CV names it as a project or a school: "Library app" became "Library App Developer".
    if (!(title && all.includes(title)) && notWork.includes(company) && !work.includes(company) && !other.includes(company)) return [];
    // A project is not a job, unless the work part names it too.
    if (/^projects?\s*:/i.test(j.title) && !(title && work.includes(title))) return [];
    // One with an employer from the CV stays: it can stand after the projects under a heading we don't know.
    const employer = company && company !== title && all.includes(company);
    if (title && projects.includes(title) && !work.includes(title) && !employer) return [];
    const key = `${title}|${company}|${flat(j.start)}`;
    if (seen.has(key)) return [];
    seen.add(key);
    // The next part of the CV does not belong to the job.
    const lines = withLines(j.summary).split("\n");
    const next = lines.findIndex((l, i) => i > 0 && AT_START.some(([p, re]) => p !== "other" && re.test(l)));
    const summary = (next === -1 ? j.summary : lines.slice(0, next).join(" ")).trim();
    return [{ ...j, summary }];
  });
  let education = profile.education;
  if (!education.length && part.education) {
    education = part.education.split(/\n+|;\s*/).flatMap((line) => {
      const year = YEARS.exec(line)?.[0] ?? "";
      const bits = line.replace(year, "").split(/\s*[,|]\s*|\s+[-–—]\s+|\.\s+/).map((b) => b.replace(/[()\s.,]+$/g, "").replace(/^[()\s.,•*-]+/, "")).filter(Boolean);
      const at = bits.findIndex((b) => DEGREE.test(b));
      return at === -1 ? [] : [{ degree: bits[at].slice(0, 100), school: (bits.find((_, i) => i !== at) ?? "").slice(0, 100), year }];
    }).slice(0, 8);
  }
  return { ...profile, experience, education };
}
