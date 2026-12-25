// The one switch for job matches. JOB_SOURCE names the approved sources, with commas between them; empty or unknown means off:
// no menu link, no page, no API answer and no import. next.config.ts checks it once, for the server and the browser.

/** Sources we have an adapter for (lib/jobs/import.ts), with the name learners see. Being listed here is not a permission. */
export const JOB_SOURCES = { remotive: "Remotive", himalayas: "Himalayas", jobicy: "Jobicy" } as const;
export type JobSourceName = keyof typeof JOB_SOURCES;

/** The names we know in a list such as "himalayas, jobicy", each once. */
export const knownSources = (list: string | undefined): JobSourceName[] =>
  [...new Set((list ?? "").split(",").map((name) => name.trim()))].filter((name): name is JobSourceName => Object.hasOwn(JOB_SOURCES, name));

/** The approved sources. None while job matches are off. */
export const jobSources = knownSources(process.env.ACTIVE_JOB_SOURCE);
export const jobsOpen = jobSources.length > 0;
