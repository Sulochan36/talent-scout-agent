
import type { ScoutStateType } from "../state.js";
import {createSearchPlan} from "../../services/llm.service.js";

export async function planSearchNode(state: ScoutStateType) {
    const generatedPlan = await createSearchPlan(state.request);

    const searchPlan = {
        ...generatedPlan,
        location: state.request.location,
        countryCode: state.request.countryCode,
    };

    console.log("[PLAN SEARCH] Final search plan:", searchPlan);

    return { searchPlan };
}
