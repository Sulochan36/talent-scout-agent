
import {interrupt} from "@langchain/langgraph";
import type { ScoutStateType } from "../state.js";
import {HiringRequestSchema,} from "../../schemas/request.schema.js";

export async function clarifyNode(state: ScoutStateType) {

    const answers = interrupt({
        type: "clarification_required",

        message: "Please clarify your hiring request.",

        questions: state.clarificationQuestions,
    });

    const validatedAnswers =
        HiringRequestSchema.partial().parse(answers);

    const updatedRequest = HiringRequestSchema.parse({
        ...state.request,
        ...validatedAnswers,
    });

    return {
        request: updatedRequest,
        clarificationAnswers: validatedAnswers,
        needsClarification: false,
    };
}
