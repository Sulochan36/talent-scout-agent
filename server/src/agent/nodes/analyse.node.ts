import type { ScoutStateType } from "../state.js";
import {
    deduplicateJobs,
    analyseMarket,
} from "../../services/analysis.service.js";

export async function analyseNode(state: ScoutStateType) {
    const uniqueJobs = deduplicateJobs(state.postings);

    const targetPostings = state.searchPlan?.targetPostings ?? 100;

    const analysis = analyseMarket(
        uniqueJobs,
        targetPostings
    );

    return {
        postings: uniqueJobs,
        analysis,
    };
}