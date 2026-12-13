
import { z } from "zod";

export const InsightSchema = z.object({
    finding: z.string(),
    confidence: z.enum(["high", "medium", "low"]),
    postingsCount: z.number().int().nonnegative(),
});

export const MarketReportSchema = z.object({
    summary: z.string(),

    insights: z.array(InsightSchema),

    recommendations: z.object({
        suggestedTitle: z.string(),

        salaryBand: z.object({
            min: z.number().nullable(),
            max: z.number().nullable(),
            median: z.number().nullable(),
            currency: z.string().nullable(),
            period: z.string(),
        }),

        topSkills: z.array(z.string()),
    }),

    hiringOutlook: z.enum([
        "Favourable",
        "Competitive",
        "Hard to fill",
    ]),

    hiringOutlookReason: z.string(),

    demand: z.object({
        totalPostings: z.number(),
        targetPostings: z.number(),
        targetReached: z.boolean(),
        recentPostings: z.number(),
        titleDistribution: z.array(z.object({
            name: z.string(),
            count: z.number(),
        })),
        locationDistribution: z.array(z.object({
            name: z.string(),
            count: z.number(),
        })),
        topEmployers: z.array(z.string()),
    }),

    skillsAnalysis: z.array(z.object({
        skill: z.string(),
        count: z.number(),
        percentage: z.number(),
        confidence: z.enum(["high", "medium", "low"]),
    })),

    salaryStatistics: z.object({
        median: z.number().nullable(),
        percentile25: z.number().nullable(),
        percentile75: z.number().nullable(),
        currency: z.string().nullable(),
        period: z.string(),
        disclosedCount: z.number(),
        missingCount: z.number(),
        disclosurePercentage: z.number(),
        confidence: z.enum(["high", "medium", "low"]),
    }),

    runNotes: z.object({
        questionsAsked: z.array(z.string()),
        answersGiven: z.array(z.string()),
        postingsAnalysed: z.number(),
        targetPostings: z.number(),
        assumptions: z.array(z.string()),
        limitations: z.array(z.string()),
    }),
});

export type MarketReport = z.infer<typeof MarketReportSchema>;
