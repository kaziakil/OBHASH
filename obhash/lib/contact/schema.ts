import { z } from "zod";

export const TOPICS = {
  learner: "Learner question",
  university: "Universities and training centres",
  employer: "Employers",
  problem: "Report a problem",
} as const;

export const MAX = { name: 100, email: 200, message: 4000 } as const;

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(MAX.name),
  email: z.string().trim().toLowerCase().max(MAX.email).pipe(z.email()),
  topic: z.enum(Object.keys(TOPICS) as [keyof typeof TOPICS, ...(keyof typeof TOPICS)[]]),
  message: z.string().trim().min(1).max(MAX.message),
  // Hidden from people. Only bots fill it in.
  website: z.string().max(500).optional(),
});
