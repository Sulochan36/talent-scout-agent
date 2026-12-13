
import { z } from "zod";

export const JobPostingSchema = z.object({
    id: z.string(),

    title: z.string(),

    company: z.string(),

    location: z.string(),

    description: z.string(),

    salaryMin: z.number().optional(),

    salaryMax: z.number().optional(),

    currency: z.string().optional(),

    salaryPeriod: z.enum([
        "hourly",
        "monthly",
        "annual",
        "unknown",
    ]).optional(),

    postedAt: z.string().optional(),

    url: z.string(),

    source: z.string().default("adzuna"),
});

export type JobPosting = z.infer<typeof JobPostingSchema>;
