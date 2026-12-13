
import type { ScoutStateType } from "./state.js";

export function routeAfterIntake(state: ScoutStateType) {
    return state.needsClarification ? "clarify" : "planSearch";
}

export function routeAfterFetch(state: ScoutStateType) {

    // Temporary testing mode
    if (process.env.SCOUT_SINGLE_PASS === "true") {
        return "analyse";
    }


    const target = state.searchPlan?.targetPostings ?? 100;

    if (state.postings.length >= target) {
        return "analyse";
    }

    if (state.retryCount < 2) {
        return "broadenSearch";
    }

    return "analyse";
}
