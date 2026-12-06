import { z } from "zod";

const singleLine = (label: string, max: number) => z.string().trim()
  .min(2, `Please enter your ${label}.`).max(max)
  .refine(value => !/[\u0000-\u001f\u007f]/.test(value), "Please use a single line.");

export const waitlistSchema = z.object({
  name: singleLine("name", 100),
  email: z.string().trim().max(254).toLowerCase().pipe(z.email("Please enter a valid email address.")),
  company: singleLine("company or research lab", 160),
  website: z.string().max(0).optional(),
}).strict();

export type WaitlistInput = z.infer<typeof waitlistSchema>;
