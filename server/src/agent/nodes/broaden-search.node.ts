
import type { ScoutStateType } from "../state.js";

export async function broadenSearchNode(
    state: ScoutStateType
) {
    if (!state.searchPlan) {
        throw new Error("Search plan is missing");
    }

    const retryCount = state.retryCount + 1;

    // Expand title variants without changing the
    // original hiring request.
    const expandedTitles = [
        ...state.searchPlan.titleVariants,
        `${state.request.role} Engineer`,
        `${state.request.role} Developer`,
    ];

    return {
        retryCount,

        searchPlan: {
            ...state.searchPlan,
            titleVariants: [...new Set(expandedTitles)],
        },
    };
}
