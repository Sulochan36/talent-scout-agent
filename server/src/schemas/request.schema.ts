
import { z } from "zod";

export const HiringRequestSchema = z.object({
    role: z.string().min(2, "Role is required"),
    location: z.string().min(2, "Location is required"),
    seniority: z.string().optional(),
    workType: z.enum([
        "remote",
        "onsite",
        "hybrid",
        "any",
    ]).optional(),

    currency: z.string().optional(),
    countryCode: z.string().length(2),
});

export type HiringRequest = z.infer<typeof HiringRequestSchema>;

export const SearchPlanSchema = z.object({
    titleVariants: z.array(z.string()).min(1),
    location: z.string(),
    daysBack: z.number().int().min(1).max(365),
    targetPostings: z.number().int().min(1).max(500),
    countryCode: z.string().length(2),
});

export type SearchPlan = z.infer<
    typeof SearchPlanSchema
>;
