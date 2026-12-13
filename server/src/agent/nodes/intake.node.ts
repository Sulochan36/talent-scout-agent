
import type { ScoutStateType } from "../state.js";

import { assessRequest } from "../../services/llm.service.js";

export async function intakeNode(state: ScoutStateType) {
    const result = await assessRequest(state.request);

    return {
        needsClarification: !result.isClear,

        clarificationQuestions: result.questions,
    };
}
