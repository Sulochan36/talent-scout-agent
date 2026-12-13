import { Annotation } from "@langchain/langgraph";
import type {
    HiringRequest,
    SearchPlan,
} from "../schemas/request.schema.js";
import type { JobPosting } from "../schemas/job.schema.js";
import type { MarketReport } from "../schemas/report.schema.js";
import type { MarketAnalysis } from "../services/analysis.service.js";

export const ScoutState = Annotation.Root({

    request: Annotation<HiringRequest>(),

    needsClarification: Annotation<boolean>({
        value: (_current, update) => update,
        default: () => false,
    }),

    clarificationQuestions: Annotation<string[]>({
        value: (_current, update) => update,
        default: (): string[] => [],
    }),

    clarificationAnswers: Annotation<Partial<HiringRequest>>({
        value: (current, update) => ({ ...current, ...update }),
        default: () => ({}),
    }),

    searchPlan: Annotation<SearchPlan | null>({
        value: (_current, update) => update,
        default: () => null,
    }),

    postings: Annotation<JobPosting[]>({
        value: (_current, update) => update,
        default: (): JobPosting[] => [],
    }),

    retryCount: Annotation<number>({
        value: (_current, update) => update,
        default: () => 0,
    }),

    analysis: Annotation<MarketAnalysis | null>({
        reducer: (_, update) => update,
        default: () => null,
    }),

    report: Annotation<MarketReport | null>({
        value: (_current, update) => update,
        default: () => null,
    }),

    errors: Annotation<string[]>({
        value: (current, update) => [...current, ...update],
        default: (): string[] => [],
    }),

    warnings: Annotation<string[]>({
        value: (current, update) => [...current, ...update],
        default: (): string[] => [],
    }),

});

export type ScoutStateType = typeof ScoutState.State;