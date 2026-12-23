import { z } from "zod";

export const TOPICS = {
  learner: "Learner question",
  university: "Universities and training centres",
  employer: "Employers",
  problem: "Report a problem",
  security: "Report a security problem",
} as const;

/** The topic a link asks for, such as /contact?topic=security. Anything else gives the first topic. */
export const topicFrom = (asked: string | null) => (asked && Object.hasOwn(TOPICS, asked) ? asked : "learner") as keyof typeof TOPICS;

export const MAX = { name: 100, email: 200, message: 4000 } as const;

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(MAX.name),
  email: z.string().trim().toLowerCase().max(MAX.email).pipe(z.email()),
  topic: z.enum(Object.keys(TOPICS) as [keyof typeof TOPICS, ...(keyof typeof TOPICS)[]]),
  message: z.string().trim().min(1).max(MAX.message),
  // Hidden from people. Only bots fill it in.
  website: z.string().max(500).optional(),
});
