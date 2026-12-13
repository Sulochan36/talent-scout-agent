import { HumanMessage } from "@langchain/core/messages";
import { model } from "../../services/llm.service.js";
import {searchJobsTool,SearchJobsSchema} from "../../tools/search-jobs.tool.js";
import { JobPostingSchema } from "../../schemas/job.schema.js";
import type { JobPosting } from "../../schemas/job.schema.js";
import type { ScoutStateType } from "../state.js";
import { deduplicateJobs } from "../../services/analysis.service.js";

const modelWithTools = model.bindTools([searchJobsTool]);

export async function fetchJobsNode(state: ScoutStateType) {
    if (!state.searchPlan) {
        throw new Error("Search plan is missing");
    }

    const plan = state.searchPlan;

    const searchTitle =
        plan.titleVariants[state.retryCount] ??
        plan.titleVariants[0] ??
        state.request.role;

    console.log("\n========== FETCH JOBS NODE ==========");
    console.log("Search plan:", plan);

    // Ask Gemini to select search arguments.
    const response = await modelWithTools.invoke([
        new HumanMessage(`
            You are a job search assistant.

            You MUST call the search_jobs tool exactly once.

            Search for this job title:
            ${searchTitle}

            Location: ${plan.location}
            Country code: ${plan.countryCode}
            Days back: ${plan.daysBack}

            Do not make multiple tool calls.
        `),
    ]);

    const toolCall = (response.tool_calls ?? []).find(
        (call) => call.name === "search_jobs"
    );

    let searchArgs;

    if (toolCall) {
        console.log("[FETCH NODE] Gemini selected search tool");

        try {
            searchArgs = SearchJobsSchema.parse({
                ...toolCall.args,
                query: searchTitle,
                location: plan.location,
                countryCode: plan.countryCode,
            });
        } catch (error) {
            console.warn(
                "[FETCH NODE] Invalid Gemini arguments. Using fallback.",
                error
            );
        }
    } else {
        console.warn(
            "[FETCH NODE] Gemini did not call tool. Using fallback."
        );
    }

    // Deterministic fallback.
    if (!searchArgs) {
        searchArgs = SearchJobsSchema.parse({
            query: searchTitle,
            location: plan.location,
            countryCode: plan.countryCode,
            page: 1,
            daysBack: plan.daysBack,
        });
    }

    console.log("[FETCH NODE] Final search arguments:", searchArgs);

    // Exactly ONE Adzuna invocation in this node execution.
    const result = await searchJobsTool.invoke(searchArgs);

    const newJobs: JobPosting[] = JobPostingSchema.array().parse(
        JSON.parse(result as string)
    );

    console.log("[FETCH NODE] New jobs:", newJobs.length);
    console.log("[FETCH NODE] Previous jobs:", state.postings.length);

    const combinedJobs = [
        ...state.postings,
        ...newJobs,
    ];

    const allJobs = deduplicateJobs(combinedJobs);

    const duplicatesRemoved = combinedJobs.length - allJobs.length;

    console.log("[FETCH NODE] New jobs:", newJobs.length);
    console.log("[FETCH NODE] Previous jobs:", state.postings.length);
    console.log("[FETCH NODE] Duplicates removed:", duplicatesRemoved);
    console.log("[FETCH NODE] Total unique jobs:", allJobs.length);

    console.log("[FETCH NODE] Total jobs in state:", allJobs.length);
    console.log("=====================================\n");

    return {
        postings: allJobs,
    };
}