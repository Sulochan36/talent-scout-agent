
import {
    StateGraph,
    START,
    END,
    MemorySaver,
} from "@langchain/langgraph";

import { ScoutState } from "./state.js";

import { intakeNode } from "./nodes/intake.node.js";
import { clarifyNode } from "./nodes/clarify.node.js";
import { planSearchNode } from "./nodes/plan-search.node.js";
import { fetchJobsNode } from "./nodes/fetch-jobs.node.js";
import { analyseNode } from "./nodes/analyse.node.js";
import { generateBriefNode } from "./nodes/generate-brief.node.js";
import { broadenSearchNode } from "./nodes/broaden-search.node.js";

import {
    routeAfterIntake,
    routeAfterFetch,
} from "./edges.js";

const checkpointer = new MemorySaver();

const graphBuilder = new StateGraph(ScoutState)
    .addNode("intake", intakeNode)
    .addNode("clarify", clarifyNode)
    .addNode("planSearch", planSearchNode)
    .addNode("fetchJobs", fetchJobsNode)
    .addNode("broadenSearch", broadenSearchNode)
    .addNode("analyse", analyseNode)
    .addNode("generateBrief", generateBriefNode);

// Starting point.
graphBuilder.addEdge(START, "intake");

// Decision 1: Clarify or skip.
graphBuilder.addConditionalEdges(
    "intake",
    routeAfterIntake,
    {
        clarify: "clarify",
        planSearch: "planSearch",
    }
);

// After clarification, create search plan.
graphBuilder.addEdge("clarify", "planSearch");

// Search plan -> fetch jobs.
graphBuilder.addEdge("planSearch", "fetchJobs");

// Decision 2: Enough postings or broaden search.
graphBuilder.addConditionalEdges(
    "fetchJobs",
    routeAfterFetch,
    {
        analyse: "analyse",
        broadenSearch: "broadenSearch",
    }
);

// Retry loop.
graphBuilder.addEdge(
    "broadenSearch",
    "fetchJobs"
);

// Analysis -> report.
graphBuilder.addEdge("analyse", "generateBrief");

graphBuilder.addEdge("generateBrief", END);

// Compile with checkpointer.
export const scoutGraph = graphBuilder.compile({
    checkpointer,
});
