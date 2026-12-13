
import { ChatGoogle } from "@langchain/google/node";
import { z } from "zod";
import {
    HiringRequest,
    SearchPlanSchema,
} from "../schemas/request.schema.js";
import { MarketReportSchema } from "../schemas/report.schema.js";


export const model = new ChatGoogle({
    model: process.env.GEMINI_MODEL ?? "gemini-2.5-flash",
    apiKey: process.env.GOOGLE_API_KEY,
    temperature: 0,
    maxRetries: 2,
});


const ClarificationSchema = z.object({
    isClear: z.boolean(),
    questions: z.array(z.string()).max(3),
    reason: z.string(),
});

export async function assessRequest(request: HiringRequest) {
    const structuredModel = model.withStructuredOutput(
        ClarificationSchema
    );

    return structuredModel.invoke(`
    You are a recruitment market research assistant.

    Examine this hiring request:

    ${JSON.stringify(request)}

    Determine whether it is sufficiently specific
    to research the hiring market.

    Examples of ambiguity:
    - Engineer without an engineering discipline.
    - A very broad geographical area when specificity
    is necessary.
    - A role with insufficient identifying information.

    Ask at most 3 targeted questions.

    Do not ask unnecessary questions.
  `);
}

// Used to create the search strategy.
export async function createSearchPlan(request: HiringRequest) {
    const structuredModel = model.withStructuredOutput(SearchPlanSchema);

    return structuredModel.invoke(`
    Create a job market research search plan.

    Hiring request:
    ${JSON.stringify(request)}

    Requirements:
    - Generate 3 to 5 relevant job title variants.
    - Preserve the seniority.
    - Use the supplied location.
    - Search postings from the last 30 days.
    - Target 100 postings.
    - Use the supplied country code.

    Return a valid search plan.
  `);
}

// Used to generate the final report.
export async function generateMarketReport(
    analysis: unknown,
    runNotes: unknown
) {
    const structuredModel = model.withStructuredOutput(
        MarketReportSchema
    );

    return structuredModel.invoke(`
    You are a recruitment market intelligence analyst.

    Generate a hiring market brief using the following
    computed market analysis:

    ${JSON.stringify(analysis)}

    Execution notes:
    ${JSON.stringify(runNotes)}

    Important:
    - Do not invent statistics.
    - Use null when salary data is unavailable.
    - Base confidence on evidence volume and quality.
    - Distinguish observations from recommendations.
    - Return the requested structured report.
    `);
}
