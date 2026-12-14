# Talent Market Scout — Technical Design Notes

## 1. Architecture

Talent Market Scout is built using TypeScript, LangGraph.js, LangChain.js, Google Gemini, Express.js, and MongoDB.

The backend uses LangGraph's `StateGraph` to orchestrate the hiring market research process. Instead of handling the entire task through a single LLM call, the workflow is divided into specialized nodes.

### Agent Workflow

```mermaid
flowchart TD
    A[Hiring Request] --> B[Intake Node]
    B --> C{Needs Clarification?}

    C -->|Yes| D[Interrupt and Ask Questions]
    D -->|Resume with Answers| E[Search Planning]

    C -->|No| E

    E --> F[Fetch Jobs]
    F --> G{Enough Postings?}

    G -->|No, retries available| H[Broaden Search]
    H --> F

    G -->|Yes or retry limit reached| I[Deduplicate and Analyse]

    I --> J[Generate Market Brief]
    J --> K[Structured Report]
    K --> L[MongoDB Persistence]
```

### Graph Nodes

| Node | Responsibility |
|---|---|
| Intake | Evaluates the hiring request. |
| Clarify | Pauses execution and collects missing information when required. |
| Plan Search | Generates job title variations and search parameters. |
| Fetch Jobs | Retrieves job postings using the Adzuna API tool. |
| Broaden Search | Expands search parameters when results are insufficient. |
| Analyse | Deduplicates postings and calculates market statistics. |
| Generate Brief | Produces the final structured report using Gemini. |

### State Management

The graph uses a shared typed state defined with LangGraph's `Annotation.Root()`.

The state contains:

- `request` — original hiring request.
- `needsClarification` — whether clarification is required.
- `clarificationQuestions` — questions returned by the agent.
- `clarificationAnswers` — information supplied by the recruiter.
- `searchPlan` — generated search parameters.
- `postings` — collected job postings.
- `retryCount` — tracks search broadening attempts.
- `analysis` — calculated market statistics.
- `report` — final structured market report.
- `errors` and `warnings` — execution issues and relevant observations.

I chose a shared state because multiple nodes need access to information collected during earlier stages. Typed state also makes the data exchanged between nodes easier to reason about and maintain.

The workflow uses conditional edges to decide whether to clarify a request, proceed with planning, or broaden the search. This keeps routing logic separate from the node implementations.

### Why This Architecture?

The main design decision was to separate research into smaller, independently understandable stages.

This makes it easier to identify failures, change individual steps, and extend the workflow without rewriting the entire agent. It also allows the graph to pause and resume execution while retaining its intermediate state.

## 2. Human-in-the-Loop

Human interaction is implemented using LangGraph's `interrupt()` and `Command({ resume })`.

The clarification process works as follows:

```mermaid
sequenceDiagram
    participant R as Recruiter
    participant F as Frontend
    participant A as Backend API
    participant G as LangGraph

    R->>F: Submit hiring request
    F->>A: POST /api/scout
    A->>G: Invoke graph with threadId
    G->>G: Evaluate request
    G-->>A: Interrupt with questions
    A-->>F: Return clarification questions
    F-->>R: Display questions

    R->>F: Submit answers
    F->>A: POST /api/scout/:id/resume
    A->>G: Command({ resume: answers })
    Note over G: Resume same thread with saved state
    G->>G: Continue search workflow
    G-->>A: Generate final report
    A-->>F: Return report
```

During intake, the agent evaluates whether the request is sufficiently specific. If important information is missing or ambiguous, it pauses and returns up to three targeted questions.

The recruiter answers through the frontend. The backend resumes the same graph execution using the original `threadId` and `Command({ resume: answers })`.

A `MemorySaver` checkpointer preserves graph execution state during runtime, allowing the workflow to continue from the interruption point rather than starting again.

Clear requests skip this interruption and proceed directly to search planning.

This approach ensures that human input is requested only when necessary.

## 3. Key Engineering Concepts

- **Stateful AI Workflows:** LangGraph's `StateGraph` manages execution across multiple nodes using shared typed state.
- **Conditional Routing:** Conditional edges control clarification and search-retry decisions.
- **Human-in-the-Loop:** `interrupt()` pauses execution, while `Command({ resume })` continues the same thread.
- **Tool Calling:** The job search service is exposed as a LangChain tool so the agent can retrieve external job data.
- **Structured Output:** Gemini generates structured report data validated using Zod schemas.
- **Data Processing:** Deduplication, skill normalization, frequency analysis, and salary calculations are performed on collected postings.
- **Persistence:** MongoDB and Mongoose store research requests and generated reports.

## 4. Failure Modes and Limitations

Some failure scenarios and limitations identified during development:

| Failure mode | Why it happens | Impact |
|---|---|---|
| Insufficient job results | Limited API coverage, niche roles, or restrictive search terms. | Market insights may be based on a small sample. |
| API rate limits | External provider request quotas. | Search collection may fail or return incomplete results. |
| Missing salary data | Many employers do not disclose compensation. | Salary statistics may not represent the wider market. |
| Skill extraction gaps | Current implementation uses predefined skills and aliases. | Emerging or context-dependent skills can be missed. |
| Irrelevant postings | Generated title variations may be too broad. | Analysis can include less relevant jobs. |
| Incorrect LLM interpretation | Language models can generate inaccurate conclusions. | Recommendations may need human review. |

Zod validation ensures the expected structure of generated reports, but it does not guarantee factual correctness.

Similarly, confidence levels help communicate limitations in the available data, but cannot eliminate sampling bias or API coverage issues.

The report should therefore be treated as research assistance rather than a definitive representation of the entire hiring market.

## 5. What's Next

With more development time, I would focus on the following improvements:

1. **Search-plan approval:** Add another human-in-the-loop checkpoint so recruiters can review and edit the generated search plan before fetching job postings.
2. **Parallel analysis:** Use LangGraph's `Send` API to distribute large datasets across parallel analysis workers and aggregate their results.
3. **Improved reliability:** Add corrective retries for malformed structured output and a fallback model when the primary model repeatedly fails.
4. **Better skill extraction:** Move beyond predefined aliases to recognize emerging technologies and context-dependent skills.
5. **Historical market insights:** Compare research runs to identify changes in hiring demand, salary ranges, and skill requirements over time.

The overall goal is to make Talent Market Scout a reliable and transparent research assistant that turns real job posting data into useful hiring decisions.

---

**Technology:** TypeScript · LangGraph.js · LangChain.js · Google Gemini · Next.js · Express.js · MongoDB