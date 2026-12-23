// The one switch for job matches. JOB_SOURCE names the source that agreed in writing; empty or unknown means off:
// no menu link, no page, no API answer and no import. next.config.ts checks it once, for the server and the browser.

/** Sources we have an adapter for (lib/jobs/import.ts), with the name learners see. Being listed here is not a permission. */
export const JOB_SOURCES = { remotive: "Remotive" } as const;
export type JobSourceName = keyof typeof JOB_SOURCES;

export const knownSource = (name: string | undefined): JobSourceName | "" => (name && Object.hasOwn(JOB_SOURCES, name) ? (name as JobSourceName) : "");

/** The approved source, or "" while job matches are off. */
export const jobSource = knownSource(process.env.ACTIVE_JOB_SOURCE);
export const jobsOpen = jobSource !== "";
