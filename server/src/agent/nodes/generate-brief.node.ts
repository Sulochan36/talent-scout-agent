
import type { ScoutStateType } from "../state.js";
import { generateMarketReport } from "../../services/llm.service.js";
import { MarketReportSchema } from "../../schemas/report.schema.js";

export async function generateBriefNode(state: ScoutStateType) {
    if (!state.analysis) {
        throw new Error("Analysis is missing");
    }

    const analysis = state.analysis;

    const runNotes = {
        questionsAsked: state.clarificationQuestions,

        answersGiven: Object.entries(
            state.clarificationAnswers
        ).map(([key, value]) => `${key}: ${value}`),

        postingsAnalysed: analysis.totalPostings,
        targetPostings: analysis.targetPostings,

        assumptions: [
            "Skill frequency is based on a predefined list of known skills.",
            "Salary statistics include only postings with comparable annual salary data and a single known currency.",
        ],

        limitations: [
            ...(analysis.totalPostings === 0
                ? ["No job postings were available for analysis."]
                : []),

            ...(!analysis.targetReached
                ? [
                    `Only ${analysis.totalPostings} postings were analysed against a target of ${analysis.targetPostings}.`,
                ]
                : []),

            ...(analysis.salary.disclosedCount === 0
                ? ["No comparable annual salary data was available."]
                : []),
        ],
    };

    const generatedReport = await generateMarketReport(
        analysis,
        runNotes
    );

    // Validate the report structure.
    const parsedReport = MarketReportSchema.parse({
        ...generatedReport,

        // Use calculated data, not LLM-generated statistics.
        demand: {
            totalPostings: analysis.totalPostings,
            targetPostings: analysis.targetPostings,
            targetReached: analysis.targetReached,
            recentPostings: analysis.recentPostings,
            titleDistribution: analysis.titleDistribution,
            locationDistribution: analysis.locationDistribution,
            topEmployers: analysis.topEmployers.map(
                (item) => item.company
            ),
        },

        skillsAnalysis: analysis.topSkills,

        salaryStatistics: {
            ...analysis.salary,
            missingCount:
                analysis.totalPostings - analysis.salary.disclosedCount,
        },

        runNotes,
    });

    return {
        report: parsedReport,
    };
}
